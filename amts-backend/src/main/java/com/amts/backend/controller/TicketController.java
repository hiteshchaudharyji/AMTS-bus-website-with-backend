package com.amts.backend.controller;

import com.amts.backend.model.RouteDocument;
import com.amts.backend.model.TicketDocument;
import com.amts.backend.repository.TicketRepository;
import com.amts.backend.security.AuthInterceptor;
import com.amts.backend.security.AuthUser;
import com.amts.backend.service.RouteCacheService;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.data.mongodb.core.FindAndModifyOptions;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.data.mongodb.core.query.Update;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.lang.NonNull;
import org.springframework.web.bind.annotation.*;

import java.security.SecureRandom;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/api/tickets")
public class TicketController {

    private static final SecureRandom SECURE_RANDOM = new SecureRandom();
    private static final int MAX_PASSENGERS = 6;
    private static final int MAX_INSERT_ATTEMPTS = 10;

    private final TicketRepository ticketRepository;
    private final MongoTemplate mongoTemplate;
    private final RouteCacheService routeCacheService;

    public TicketController(TicketRepository ticketRepository, MongoTemplate mongoTemplate, RouteCacheService routeCacheService) {
        this.ticketRepository = ticketRepository;
        this.mongoTemplate = mongoTemplate;
        this.routeCacheService = routeCacheService;
    }

    public record PassengerRequest(String name, Integer age, String seatType) {}
    public record BookTicketRequest(String routeId, String travelDate, List<PassengerRequest> passengers) {}

    @GetMapping
    public ResponseEntity<?> getTickets(HttpServletRequest request) {
        AuthUser authUser = AuthInterceptor.getCurrentUser(request);
        if (authUser == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("message", "Authentication required"));
        }
        if (authUser.isAdmin()) {
            return ResponseEntity.ok(ticketRepository.findAll());
        }
        return ResponseEntity.ok(ticketRepository.findByOwnerUserId(authUser.id()));
    }

    @GetMapping("/{id}")
    public ResponseEntity<?> getTicketById(@PathVariable @NonNull String id, HttpServletRequest request) {
        AuthUser authUser = AuthInterceptor.getCurrentUser(request);
        if (authUser == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("message", "Authentication required"));
        }
        Optional<TicketDocument> opt = ticketRepository.findById(id);
        if (opt.isEmpty()) {
            return ResponseEntity.notFound().build();
        }
        TicketDocument ticket = opt.get();
        if (!authUser.isAdmin() && !authUser.id().equals(ticket.getOwnerUserId())) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("message", "Access denied"));
        }
        return ResponseEntity.ok(ticket);
    }

    @PostMapping
    public ResponseEntity<?> bookTicket(@RequestBody @NonNull BookTicketRequest body, HttpServletRequest request) {
        AuthUser authUser = AuthInterceptor.getCurrentUser(request);
        if (authUser == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("message", "Authentication required"));
        }

        String routeId = body.routeId() != null ? body.routeId().trim() : "";
        if (routeId.isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("message", "Route ID is required"));
        }

        LocalDate travelDate;
        try {
            travelDate = LocalDate.parse(body.travelDate() != null ? body.travelDate().trim() : "");
        } catch (DateTimeParseException ex) {
            return ResponseEntity.badRequest().body(Map.of("message", "A valid travel date (YYYY-MM-DD) is required"));
        }
        if (travelDate.isBefore(LocalDate.now())) {
            return ResponseEntity.badRequest().body(Map.of("message", "Travel date cannot be in the past"));
        }

        List<PassengerRequest> requestedPassengers = body.passengers();
        if (requestedPassengers == null || requestedPassengers.isEmpty() || requestedPassengers.size() > MAX_PASSENGERS) {
            return ResponseEntity.badRequest().body(Map.of("message", "Provide between 1 and " + MAX_PASSENGERS + " passengers"));
        }

        for (int i = 0; i < requestedPassengers.size(); i++) {
            PassengerRequest p = requestedPassengers.get(i);
            if (p == null || p.name() == null || p.name().isBlank() || p.name().trim().length() > 100) {
                return ResponseEntity.badRequest().body(Map.of("message", "Passenger " + (i + 1) + " requires a valid name"));
            }
            if (p.age() == null || p.age() < 1 || p.age() > 120) {
                return ResponseEntity.badRequest().body(Map.of("message", "Passenger " + (i + 1) + " age must be between 1 and 120"));
            }
        }

        int seatCount = requestedPassengers.size();
        RouteDocument route = mongoTemplate.findById(routeId, RouteDocument.class);
        if (route == null) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("message", "Selected route not found"));
        }

        // Atomically decrement available seats so concurrent bookings cannot oversell
        Query seatQuery = Query.query(Criteria.where("_id").is(routeId).and("seats").gte(seatCount));
        Update seatUpdate = new Update().inc("seats", -seatCount);
        RouteDocument updatedRoute = mongoTemplate.findAndModify(
                seatQuery,
                seatUpdate,
                FindAndModifyOptions.options().returnNew(true),
                RouteDocument.class
        );
        if (updatedRoute == null) {
            return ResponseEntity.status(HttpStatus.CONFLICT)
                    .body(Map.of("message", "Not enough seats available on this route"));
        }

        List<TicketDocument.Passenger> savedPassengers = new ArrayList<>();
        double totalFareRaw = 0.0;
        double routeBaseFare = updatedRoute.getFare() > 0
                ? updatedRoute.getFare()
                : computeAmtsSlabFare(updatedRoute.getDistance());
        for (int i = 0; i < seatCount; i++) {
            PassengerRequest p = requestedPassengers.get(i);
            String seatType = "Window".equalsIgnoreCase(p.seatType()) ? "Window" : "Regular";
            double base = routeBaseFare;
            if ("Window".equals(seatType)) base += 5.0;
            if (p.age() <= 12) base *= 0.5;
            else if (p.age() >= 60) base *= 0.7;

            int pFare = (int) Math.round(base);
            totalFareRaw += base;
            String seatNumber = String.valueOf((char) ('A' + (i / 4))) + ((i % 4) + 1);
            savedPassengers.add(new TicketDocument.Passenger(
                    p.name().trim(), p.age(), seatType, seatNumber, pFare
            ));
        }

        TicketDocument ticket = new TicketDocument();
        ticket.setOwnerUserId(authUser.id());
        ticket.setOwnerEmail(authUser.email() != null ? authUser.email().trim().toLowerCase(Locale.ROOT) : "");
        ticket.setRouteId(updatedRoute.getId());
        ticket.setRouteCode(updatedRoute.getCode());
        ticket.setFrom(updatedRoute.getFrom());
        ticket.setTo(updatedRoute.getTo());
        ticket.setDuration(updatedRoute.getDuration());
        ticket.setDistance(updatedRoute.getDistance());
        ticket.setTravelDate(travelDate.toString());
        ticket.setTotalFare((int) Math.round(totalFareRaw));
        ticket.setStatus("CONFIRMED");
        ticket.setCreatedAt(LocalDateTime.now().toString());
        ticket.setPassengers(savedPassengers);

        try {
            TicketDocument inserted = insertWithUniqueId(ticket);
            routeCacheService.invalidate();
            return ResponseEntity.status(HttpStatus.CREATED).body(Map.of(
                    "ticket", inserted,
                    "remainingSeats", updatedRoute.getSeats()
            ));
        } catch (RuntimeException ex) {
            // Roll back reserved seats if ticket insertion fails
            mongoTemplate.updateFirst(
                    Query.query(Criteria.where("_id").is(routeId)),
                    new Update().inc("seats", seatCount),
                    RouteDocument.class
            );
            throw ex;
        }
    }

    private double computeAmtsSlabFare(double distanceKm) {
        if (distanceKm <= 3.0) return 5.0;
        if (distanceKm <= 6.0) return 10.0;
        if (distanceKm <= 10.0) return 15.0;
        if (distanceKm <= 15.0) return 20.0;
        if (distanceKm <= 22.0) return 25.0;
        return 30.0;
    }

    private TicketDocument insertWithUniqueId(TicketDocument doc) {
        for (int attempt = 0; attempt < MAX_INSERT_ATTEMPTS; attempt++) {
            int num = 100000 + SECURE_RANDOM.nextInt(900000);
            doc.setId("AMTS-TKT-" + num);
            try {
                return ticketRepository.insert(doc);
            } catch (DuplicateKeyException ignored) {
                // retry with another random ID
            }
        }
        throw new IllegalStateException("Unable to allocate a unique ticket ID");
    }
}

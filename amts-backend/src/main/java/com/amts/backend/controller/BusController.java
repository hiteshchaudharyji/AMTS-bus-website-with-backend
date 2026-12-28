package com.amts.backend.controller;

import com.amts.backend.model.BusDocument;
import com.amts.backend.repository.BusRepository;
import com.amts.backend.security.AuthInterceptor;
import com.amts.backend.security.AuthUser;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.lang.NonNull;
import org.springframework.web.bind.annotation.*;

import java.util.Locale;
import java.util.Map;
import java.util.Set;

@RestController
@RequestMapping("/api/buses")
public class BusController {

    private static final Set<String> ALLOWED_TYPES = Set.of("AC", "Non-AC", "Electric");
    private static final Set<String> ALLOWED_STATUSES = Set.of("Active", "Maintenance", "Inactive");

    private final BusRepository busRepository;

    public BusController(BusRepository busRepository) {
        this.busRepository = busRepository;
    }

    public record BusRequest(
            String registrationNumber,
            String type,
            Integer capacity,
            String status,
            String depot,
            String assignedRouteCode
    ) {}

    @GetMapping
    public ResponseEntity<?> listBuses(HttpServletRequest request) {
        ResponseEntity<?> adminCheck = checkAdmin(request);
        if (adminCheck != null) return adminCheck;
        return ResponseEntity.ok(busRepository.findAll());
    }

    @PostMapping
    public ResponseEntity<?> createBus(@RequestBody @NonNull BusRequest body, HttpServletRequest request) {
        ResponseEntity<?> adminCheck = checkAdmin(request);
        if (adminCheck != null) return adminCheck;

        String error = validate(body);
        if (error != null) {
            return ResponseEntity.badRequest().body(Map.of("message", error));
        }

        String reg = body.registrationNumber().trim().toUpperCase(Locale.ROOT);
        if (busRepository.existsByRegistrationNumberIgnoreCase(reg)) {
            return ResponseEntity.status(HttpStatus.CONFLICT)
                    .body(Map.of("message", "A bus with this registration number already exists"));
        }

        BusDocument doc = new BusDocument();
        doc.setRegistrationNumber(reg);
        doc.setType(body.type().trim());
        doc.setCapacity(body.capacity());
        doc.setStatus(body.status().trim());
        doc.setDepot(body.depot().trim());
        doc.setAssignedRouteCode(
                body.assignedRouteCode() != null ? body.assignedRouteCode().trim() : ""
        );

        try {
            return ResponseEntity.status(HttpStatus.CREATED).body(busRepository.insert(doc));
        } catch (DuplicateKeyException ex) {
            return ResponseEntity.status(HttpStatus.CONFLICT)
                    .body(Map.of("message", "A bus with this registration number already exists"));
        }
    }

    @PutMapping("/{id}")
    public ResponseEntity<?> updateBus(
            @PathVariable @NonNull String id,
            @RequestBody @NonNull BusRequest body,
            HttpServletRequest request
    ) {
        ResponseEntity<?> adminCheck = checkAdmin(request);
        if (adminCheck != null) return adminCheck;

        String error = validate(body);
        if (error != null) {
            return ResponseEntity.badRequest().body(Map.of("message", error));
        }

        String reg = body.registrationNumber().trim().toUpperCase(Locale.ROOT);
        return busRepository.findById(id)
                .<ResponseEntity<?>>map(existing -> {
                    if (!reg.equalsIgnoreCase(existing.getRegistrationNumber())
                            && busRepository.existsByRegistrationNumberIgnoreCase(reg)) {
                        return ResponseEntity.status(HttpStatus.CONFLICT)
                                .body(Map.of("message", "A bus with this registration number already exists"));
                    }
                    existing.setRegistrationNumber(reg);
                    existing.setType(body.type().trim());
                    existing.setCapacity(body.capacity());
                    existing.setStatus(body.status().trim());
                    existing.setDepot(body.depot().trim());
                    existing.setAssignedRouteCode(
                            body.assignedRouteCode() != null ? body.assignedRouteCode().trim() : ""
                    );
                    try {
                        return ResponseEntity.ok(busRepository.save(existing));
                    } catch (DuplicateKeyException ex) {
                        return ResponseEntity.status(HttpStatus.CONFLICT)
                                .body(Map.of("message", "A bus with this registration number already exists"));
                    }
                })
                .orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteBus(@PathVariable @NonNull String id, HttpServletRequest request) {
        ResponseEntity<?> adminCheck = checkAdmin(request);
        if (adminCheck != null) return adminCheck;

        if (busRepository.existsById(id)) {
            busRepository.deleteById(id);
            return ResponseEntity.noContent().build();
        }
        return ResponseEntity.notFound().build();
    }

    private String validate(BusRequest body) {
        String reg = body.registrationNumber() != null ? body.registrationNumber().trim() : "";
        if (reg.length() < 6 || reg.length() > 20) {
            return "Registration number must be between 6 and 20 characters";
        }
        if (body.type() == null || !ALLOWED_TYPES.contains(body.type().trim())) {
            return "Bus type must be AC, Non-AC, or Electric";
        }
        if (body.capacity() == null || body.capacity() < 10 || body.capacity() > 120) {
            return "Capacity must be between 10 and 120 seats";
        }
        if (body.status() == null || !ALLOWED_STATUSES.contains(body.status().trim())) {
            return "Status must be Active, Maintenance, or Inactive";
        }
        if (body.depot() == null || body.depot().trim().length() < 2 || body.depot().trim().length() > 80) {
            return "Depot name must be between 2 and 80 characters";
        }
        return null;
    }

    private ResponseEntity<?> checkAdmin(HttpServletRequest request) {
        AuthUser authUser = AuthInterceptor.getCurrentUser(request);
        if (authUser == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("message", "Authentication required"));
        }
        if (!authUser.isAdmin()) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("message", "Admin access required"));
        }
        return null;
    }
}

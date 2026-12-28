package com.amts.backend.controller;

import com.amts.backend.model.RouteDocument;
import com.amts.backend.repository.RouteRepository;
import com.amts.backend.security.AuthInterceptor;
import com.amts.backend.security.AuthUser;
import com.amts.backend.service.RouteCacheService;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.lang.NonNull;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.TimeUnit;

@RestController
@RequestMapping("/api/routes")
public class RouteController {

    private static final CacheControl PUBLIC_ROUTES_CACHE = CacheControl.maxAge(15, TimeUnit.SECONDS).cachePublic();

    private final RouteRepository routeRepository;
    private final RouteCacheService routeCacheService;

    public RouteController(RouteRepository routeRepository, RouteCacheService routeCacheService) {
        this.routeRepository = routeRepository;
        this.routeCacheService = routeCacheService;
    }

    @GetMapping
    public ResponseEntity<List<RouteDocument>> getAllRoutes(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) String type
    ) {
        List<RouteDocument> all = routeCacheService.getAllRoutes();
        String query = q != null ? q.trim().toLowerCase(Locale.ROOT) : "";
        String typeFilter = type != null ? type.trim() : "";

        if (query.isEmpty() && (typeFilter.isEmpty() || "all".equalsIgnoreCase(typeFilter))) {
            return ResponseEntity.ok().cacheControl(PUBLIC_ROUTES_CACHE).body(all);
        }

        List<RouteDocument> filtered = all.stream()
                .filter(r -> typeFilter.isEmpty() || "all".equalsIgnoreCase(typeFilter)
                        || (r.getType() != null && r.getType().equalsIgnoreCase(typeFilter)))
                .filter(r -> query.isEmpty() || matchesQuery(r, query))
                .toList();
        return ResponseEntity.ok().cacheControl(PUBLIC_ROUTES_CACHE).body(filtered);
    }

    private boolean matchesQuery(RouteDocument r, String query) {
        if (containsIgnoreCase(r.getCode(), query)
                || containsIgnoreCase(r.getFrom(), query)
                || containsIgnoreCase(r.getTo(), query)
                || containsIgnoreCase(r.getTitle(), query)) {
            return true;
        }
        return r.getStations() != null && r.getStations().stream()
                .anyMatch(s -> containsIgnoreCase(s.getName(), query));
    }

    private boolean containsIgnoreCase(String value, String lowerQuery) {
        return value != null && value.toLowerCase(Locale.ROOT).contains(lowerQuery);
    }

    @GetMapping("/{id}")
    public ResponseEntity<RouteDocument> getRouteById(@PathVariable @NonNull String id) {
        return routeCacheService.getAllRoutes().stream()
                .filter(r -> id.equals(r.getId()))
                .findFirst()
                .map(route -> ResponseEntity.ok().cacheControl(PUBLIC_ROUTES_CACHE).body(route))
                .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping
    public ResponseEntity<?> createRoute(@RequestBody @NonNull RouteDocument route, HttpServletRequest request) {
        ResponseEntity<?> adminCheck = checkAdmin(request);
        if (adminCheck != null) {
            return adminCheck;
        }
        String from = route.getFrom() != null ? route.getFrom().trim() : "";
        String to = route.getTo() != null ? route.getTo().trim() : "";
        if (route.getTitle() == null || route.getTitle().isBlank()) {
            if (from.isEmpty() || to.isEmpty()) {
                return ResponseEntity.badRequest().body(Map.of("message", "Route origin and destination are required"));
            }
            route.setTitle(from + " → " + to);
        }
        route.setFrom(from);
        route.setTo(to);
        if (route.getId() != null && route.getId().isBlank()) {
            route.setId(null);
        }
        try {
            RouteDocument saved = routeRepository.insert(route);
            routeCacheService.invalidate();
            return ResponseEntity.status(HttpStatus.CREATED).body(saved);
        } catch (DuplicateKeyException ex) {
            return ResponseEntity.status(HttpStatus.CONFLICT)
                    .body(Map.of("message", "A route with this ID already exists"));
        }
    }

    @PutMapping("/{id}")
    public ResponseEntity<?> updateRoute(
            @PathVariable @NonNull String id,
            @RequestBody @NonNull RouteDocument updates,
            HttpServletRequest request
    ) {
        ResponseEntity<?> adminCheck = checkAdmin(request);
        if (adminCheck != null) {
            return adminCheck;
        }
        return routeRepository.findById(id)
                .<ResponseEntity<?>>map(existing -> {
                    String from = updates.getFrom() != null && !updates.getFrom().isBlank()
                            ? updates.getFrom().trim()
                            : existing.getFrom();
                    String to = updates.getTo() != null && !updates.getTo().isBlank()
                            ? updates.getTo().trim()
                            : existing.getTo();
                    if (from == null || from.isBlank() || to == null || to.isBlank()) {
                        return ResponseEntity.badRequest().body(Map.of("message", "Route origin and destination are required"));
                    }
                    existing.setCode(updates.getCode() != null && !updates.getCode().isBlank() ? updates.getCode().trim() : existing.getCode());
                    existing.setFrom(from);
                    existing.setTo(to);
                    existing.setTitle(updates.getTitle() != null && !updates.getTitle().isBlank() ? updates.getTitle().trim() : from + " → " + to);
                    existing.setType(updates.getType() != null && !updates.getType().isBlank() ? updates.getType().trim() : existing.getType());
                    existing.setStart(updates.getStart() != null && !updates.getStart().isBlank() ? updates.getStart().trim() : existing.getStart());
                    existing.setEnd(updates.getEnd() != null && !updates.getEnd().isBlank() ? updates.getEnd().trim() : existing.getEnd());
                    if (updates.getDuration() != null && !updates.getDuration().isBlank()) {
                        existing.setDuration(updates.getDuration().trim());
                    } else if (existing.getStart() != null && !existing.getStart().isBlank()
                            && existing.getEnd() != null && !existing.getEnd().isBlank()) {
                        existing.setDuration(existing.getStart() + " - " + existing.getEnd());
                    }
                    if (updates.getFirstBus() != null && !updates.getFirstBus().isBlank()) existing.setFirstBus(updates.getFirstBus().trim());
                    if (updates.getLastBus() != null && !updates.getLastBus().isBlank()) existing.setLastBus(updates.getLastBus().trim());
                    if (updates.getHeadwayMinutes() != null && updates.getHeadwayMinutes() > 0) existing.setHeadwayMinutes(updates.getHeadwayMinutes());
                    if (updates.getDistance() > 0) existing.setDistance(updates.getDistance());
                    if (updates.getSeats() >= 0) existing.setSeats(updates.getSeats());
                    if (updates.getFare() >= 0) existing.setFare(updates.getFare());
                    if (updates.getFrequency() != null && !updates.getFrequency().isBlank()) existing.setFrequency(updates.getFrequency().trim());
                    if (updates.getLiveBus() != null) existing.setLiveBus(updates.getLiveBus());
                    if (updates.getStations() != null && !updates.getStations().isEmpty()) existing.setStations(updates.getStations());
                    RouteDocument saved = routeRepository.save(existing);
                    routeCacheService.invalidate();
                    return ResponseEntity.ok(saved);
                })
                .orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteRoute(@PathVariable @NonNull String id, HttpServletRequest request) {
        ResponseEntity<?> adminCheck = checkAdmin(request);
        if (adminCheck != null) {
            return adminCheck;
        }
        if (routeRepository.existsById(id)) {
            routeRepository.deleteById(id);
            routeCacheService.invalidate();
            return ResponseEntity.noContent().build();
        }
        return ResponseEntity.notFound().build();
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

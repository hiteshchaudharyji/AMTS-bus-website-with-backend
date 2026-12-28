package com.amts.backend.service;

import com.amts.backend.model.RouteDocument;
import com.amts.backend.repository.RouteRepository;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.concurrent.atomic.AtomicLong;

/**
 * Lightweight in-memory TTL cache for public route listings to minimize MongoDB read load.
 * Uses a version counter so concurrent reads cannot overwrite a newer invalidation.
 */
@Service
public class RouteCacheService {

    private static final long CACHE_TTL_MS = 60_000L;

    private record CacheEntry(List<RouteDocument> routes, long expiresAtMs, long version) {}

    private final RouteRepository routeRepository;
    private final AtomicLong version = new AtomicLong(0);
    private volatile CacheEntry cached;

    public RouteCacheService(RouteRepository routeRepository) {
        this.routeRepository = routeRepository;
    }

    public List<RouteDocument> getAllRoutes() {
        long now = System.currentTimeMillis();
        long currentVersion = version.get();
        CacheEntry entry = cached;
        if (entry != null && entry.version() == currentVersion && now < entry.expiresAtMs()) {
            return entry.routes();
        }
        List<RouteDocument> fresh = List.copyOf(routeRepository.findAll());
        if (version.get() == currentVersion) {
            cached = new CacheEntry(fresh, now + CACHE_TTL_MS, currentVersion);
        }
        return fresh;
    }

    public void invalidate() {
        version.incrementAndGet();
        cached = null;
    }
}

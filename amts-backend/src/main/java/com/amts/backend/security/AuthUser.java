package com.amts.backend.security;

import java.util.UUID;

public record AuthUser(String id, String email, String name, String role, String jti, long expiresAtEpochSec) {
    public AuthUser(String id, String email, String name, String role) {
        this(id, email, name, role, UUID.randomUUID().toString(), 0L);
    }

    public boolean isAdmin() {
        return "ADMIN".equalsIgnoreCase(role);
    }
}

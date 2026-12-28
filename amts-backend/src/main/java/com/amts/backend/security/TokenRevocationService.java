package com.amts.backend.security;

import com.amts.backend.model.RevokedTokenDocument;
import com.amts.backend.repository.RevokedTokenRepository;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.Objects;

@Service
public class TokenRevocationService {

    private final RevokedTokenRepository revokedTokenRepository;

    public TokenRevocationService(RevokedTokenRepository revokedTokenRepository) {
        this.revokedTokenRepository = revokedTokenRepository;
    }

    public void revoke(String jti, long expiresAtEpochSec) {
        if (jti == null || jti.isBlank()) {
            return;
        }
        Instant now = Instant.now();
        Instant tokenExpiry = expiresAtEpochSec > 0 ? Instant.ofEpochSecond(expiresAtEpochSec) : now.plusSeconds(60);
        Instant retainUntil = tokenExpiry.isAfter(now) ? tokenExpiry : now.plusSeconds(60);
        // Persisted in MongoDB with a TTL index on expiresAt so revocations survive restarts and scale across instances
        revokedTokenRepository.save(new RevokedTokenDocument(jti, retainUntil));
    }

    public boolean isRevoked(String jti) {
        if (jti == null || jti.isBlank()) {
            return false;
        }
        String tokenId = Objects.requireNonNull(jti);
        return revokedTokenRepository.findById(tokenId)
                .map(doc -> doc.getExpiresAt() != null && doc.getExpiresAt().isAfter(Instant.now()))
                .orElse(false);
    }
}

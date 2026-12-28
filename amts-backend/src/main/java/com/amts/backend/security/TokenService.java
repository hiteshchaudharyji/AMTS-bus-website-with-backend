package com.amts.backend.security;

import com.amts.backend.model.UserDocument;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.Instant;
import java.util.Base64;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

@Service
public class TokenService {

    private static final Logger log = LoggerFactory.getLogger(TokenService.class);
    private static final String HMAC_ALGORITHM = "HmacSHA256";
    private static final int MIN_SECRET_BYTES = 32;
    private static final Base64.Encoder URL_ENCODER = Base64.getUrlEncoder().withoutPadding();
    private static final Base64.Decoder URL_DECODER = Base64.getUrlDecoder();
    private static final String HEADER_JSON = "{\"alg\":\"HS256\",\"typ\":\"JWT\"}";

    private final ObjectMapper objectMapper;
    private final byte[] secretKeyBytes;
    private final long ttlSeconds;

    public TokenService(
            ObjectMapper objectMapper,
            @Value("${app.security.token-secret:}") String configuredSecret,
            @Value("${app.security.token-ttl-seconds:86400}") long ttlSeconds
    ) {
        this.objectMapper = objectMapper;
        this.ttlSeconds = ttlSeconds > 0 ? ttlSeconds : 86400L;

        if (configuredSecret == null || configuredSecret.isBlank()) {
            byte[] generated = new byte[MIN_SECRET_BYTES];
            new SecureRandom().nextBytes(generated);
            this.secretKeyBytes = generated;
            log.warn("AMTS_TOKEN_SECRET is not set. Using an ephemeral random signing key; active tokens will become invalid on restart.");
        } else {
            byte[] bytes = configuredSecret.getBytes(StandardCharsets.UTF_8);
            if (bytes.length < MIN_SECRET_BYTES) {
                throw new IllegalStateException("app.security.token-secret / AMTS_TOKEN_SECRET must be at least 32 bytes long.");
            }
            this.secretKeyBytes = bytes;
        }
    }

    public String generateToken(UserDocument user) {
        long now = Instant.now().getEpochSecond();
        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("sub", user.getId());
        payload.put("jti", UUID.randomUUID().toString());
        payload.put("email", user.getEmail());
        payload.put("name", user.getName());
        payload.put("role", user.getRole());
        payload.put("iat", now);
        payload.put("exp", now + ttlSeconds);

        try {
            String encodedHeader = URL_ENCODER.encodeToString(HEADER_JSON.getBytes(StandardCharsets.UTF_8));
            String encodedPayload = URL_ENCODER.encodeToString(objectMapper.writeValueAsBytes(payload));
            String signingInput = encodedHeader + "." + encodedPayload;
            String signature = URL_ENCODER.encodeToString(sign(signingInput));
            return signingInput + "." + signature;
        } catch (Exception ex) {
            throw new IllegalStateException("Failed to sign auth token", ex);
        }
    }

    public Optional<AuthUser> verifyToken(String token) {
        if (token == null || token.isBlank()) {
            return Optional.empty();
        }
        String[] parts = token.split("\\.");
        if (parts.length != 3) {
            return Optional.empty();
        }
        try {
            String signingInput = parts[0] + "." + parts[1];
            byte[] providedSignature = URL_DECODER.decode(parts[2]);
            byte[] expectedSignature = sign(signingInput);
            if (!MessageDigest.isEqual(providedSignature, expectedSignature)) {
                return Optional.empty();
            }

            Map<String, Object> header = objectMapper.readValue(
                    URL_DECODER.decode(parts[0]),
                    new TypeReference<>() {}
            );
            if (!"HS256".equals(header.get("alg"))) {
                return Optional.empty();
            }

            Map<String, Object> claims = objectMapper.readValue(
                    URL_DECODER.decode(parts[1]),
                    new TypeReference<>() {}
            );

            Object expObj = claims.get("exp");
            if (!(expObj instanceof Number expNum)) {
                return Optional.empty();
            }
            long expiresAt = expNum.longValue();
            if (expiresAt <= Instant.now().getEpochSecond()) {
                return Optional.empty();
            }

            String id = asNonBlankString(claims.get("sub"));
            String jti = asNonBlankString(claims.get("jti"));
            String email = asNonBlankString(claims.get("email"));
            String role = asNonBlankString(claims.get("role"));
            String name = claims.get("name") instanceof String s ? s : "";
            if (id == null || jti == null || email == null || role == null) {
                return Optional.empty();
            }

            return Optional.of(new AuthUser(id, email, name, role, jti, expiresAt));
        } catch (Exception ex) {
            return Optional.empty();
        }
    }

    private byte[] sign(String input) throws GeneralSecurityException {
        Mac mac = Mac.getInstance(HMAC_ALGORITHM);
        mac.init(new SecretKeySpec(secretKeyBytes, HMAC_ALGORITHM));
        return mac.doFinal(input.getBytes(StandardCharsets.UTF_8));
    }

    private String asNonBlankString(Object value) {
        if (value instanceof String str && !str.isBlank()) {
            return str;
        }
        return null;
    }
}

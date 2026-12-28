package com.amts.backend.controller;

import com.amts.backend.model.NewsletterSubscriberDocument;
import com.amts.backend.repository.NewsletterRepository;
import com.amts.backend.security.AuthInterceptor;
import com.amts.backend.security.AuthUser;
import com.amts.backend.security.LoginRateLimiter;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.Locale;
import java.util.Map;
import java.util.regex.Pattern;

@RestController
@RequestMapping("/api/newsletter")
public class NewsletterController {

    private static final Pattern EMAIL_PATTERN = Pattern.compile("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$");
    private static final int MAX_ATTEMPTS = 10;
    private static final long WINDOW_SECONDS = 900L;

    private final NewsletterRepository newsletterRepository;
    private final LoginRateLimiter rateLimiter;

    public NewsletterController(NewsletterRepository newsletterRepository, LoginRateLimiter rateLimiter) {
        this.newsletterRepository = newsletterRepository;
        this.rateLimiter = rateLimiter;
    }

    public record SubscribeRequest(String email) {}

    @PostMapping
    public ResponseEntity<?> subscribe(@RequestBody SubscribeRequest request, HttpServletRequest httpRequest) {
        LoginRateLimiter.Decision limit = rateLimiter.checkAndRecord(
                "news|" + httpRequest.getRemoteAddr(), MAX_ATTEMPTS, WINDOW_SECONDS
        );
        if (!limit.allowed()) {
            return ResponseEntity.status(HttpStatus.TOO_MANY_REQUESTS)
                    .header(HttpHeaders.RETRY_AFTER, String.valueOf(limit.retryAfterSeconds()))
                    .body(Map.of("message", "Too many requests. Please try again later."));
        }

        String email = request != null && request.email() != null
                ? request.email().trim().toLowerCase(Locale.ROOT)
                : "";
        if (email.isEmpty() || email.length() > 160 || !EMAIL_PATTERN.matcher(email).matches()) {
            return ResponseEntity.badRequest().body(Map.of("message", "A valid email address is required"));
        }

        try {
            newsletterRepository.insert(new NewsletterSubscriberDocument(email, LocalDateTime.now().toString()));
            return ResponseEntity.status(HttpStatus.CREATED)
                    .body(Map.of("message", "Subscribed for route updates."));
        } catch (DuplicateKeyException ex) {
            return ResponseEntity.ok(Map.of("message", "This email is already subscribed."));
        }
    }

    @GetMapping
    public ResponseEntity<?> listSubscribers(HttpServletRequest request) {
        AuthUser authUser = AuthInterceptor.getCurrentUser(request);
        if (authUser == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("message", "Authentication required"));
        }
        if (!authUser.isAdmin()) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("message", "Admin access required"));
        }
        return ResponseEntity.ok(newsletterRepository.findAll());
    }
}

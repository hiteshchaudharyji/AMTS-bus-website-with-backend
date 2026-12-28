package com.amts.backend.controller;

import com.amts.backend.model.UserDocument;
import com.amts.backend.repository.UserRepository;
import com.amts.backend.security.AuthInterceptor;
import com.amts.backend.security.AuthUser;
import com.amts.backend.security.LoginRateLimiter;
import com.amts.backend.security.PasswordService;
import com.amts.backend.security.TokenRevocationService;
import com.amts.backend.security.TokenService;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.lang.NonNull;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.regex.Pattern;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private static final Pattern EMAIL_PATTERN = Pattern.compile("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$");
    private static final int MIN_PASSWORD_LENGTH = 8;
    private static final int MAX_LOGIN_ATTEMPTS_PER_WINDOW = 10;
    private static final long LOGIN_WINDOW_SECONDS = 300L; // 5 minutes
    private static final int MAX_REGISTER_ATTEMPTS_PER_WINDOW = 10;
    private static final long REGISTER_WINDOW_SECONDS = 900L; // 15 minutes

    private final UserRepository userRepository;
    private final PasswordService passwordService;
    private final TokenService tokenService;
    private final TokenRevocationService tokenRevocationService;
    private final LoginRateLimiter loginRateLimiter;

    public AuthController(
            UserRepository userRepository,
            PasswordService passwordService,
            TokenService tokenService,
            TokenRevocationService tokenRevocationService,
            LoginRateLimiter loginRateLimiter
    ) {
        this.userRepository = userRepository;
        this.passwordService = passwordService;
        this.tokenService = tokenService;
        this.tokenRevocationService = tokenRevocationService;
        this.loginRateLimiter = loginRateLimiter;
    }

    public record RegisterRequest(String name, String email, String password, String phone) {}
    public record LoginRequest(String email, String password) {}
    public record UserResponse(String id, String name, String email, String role, String phone, String createdAt) {
        static UserResponse from(UserDocument doc) {
            return new UserResponse(
                    doc.getId(),
                    doc.getName(),
                    doc.getEmail(),
                    doc.getRole(),
                    doc.getPhone(),
                    doc.getCreatedAt()
            );
        }
    }

    @PostMapping("/register")
    public ResponseEntity<?> registerUser(@RequestBody @NonNull RegisterRequest request, HttpServletRequest httpRequest) {
        String ipKey = "reg|" + httpRequest.getRemoteAddr();
        LoginRateLimiter.Decision limit = loginRateLimiter.checkAndRecord(
                ipKey, MAX_REGISTER_ATTEMPTS_PER_WINDOW, REGISTER_WINDOW_SECONDS
        );
        if (!limit.allowed()) {
            return ResponseEntity.status(HttpStatus.TOO_MANY_REQUESTS)
                    .header(HttpHeaders.RETRY_AFTER, String.valueOf(limit.retryAfterSeconds()))
                    .body(Map.of("message", "Too many registration attempts. Please try again later."));
        }

        String name = request.name() != null ? request.name().trim() : "";
        String email = request.email() != null ? request.email().trim().toLowerCase(Locale.ROOT) : "";
        String password = request.password() != null ? request.password() : "";
        String phone = request.phone() != null ? request.phone().trim() : "";

        if (name.isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("message", "Full name is required"));
        }
        if (email.isEmpty() || !EMAIL_PATTERN.matcher(email).matches()) {
            return ResponseEntity.badRequest().body(Map.of("message", "A valid email address is required"));
        }
        if (password.length() < MIN_PASSWORD_LENGTH) {
            return ResponseEntity.badRequest().body(Map.of("message", "Password must be at least " + MIN_PASSWORD_LENGTH + " characters"));
        }

        if (userRepository.existsByEmail(email)) {
            return ResponseEntity.status(HttpStatus.CONFLICT).body(Map.of("message", "Email is already registered"));
        }

        UserDocument user = new UserDocument();
        user.setName(name);
        user.setEmail(email);
        user.setPassword(passwordService.hash(password));
        user.setRole("USER");
        user.setPhone(phone);
        user.setCreatedAt(LocalDateTime.now().toString());

        UserDocument savedUser;
        try {
            savedUser = userRepository.save(user);
        } catch (DuplicateKeyException ex) {
            return ResponseEntity.status(HttpStatus.CONFLICT).body(Map.of("message", "Email is already registered"));
        }

        String token = tokenService.generateToken(savedUser);
        Map<String, Object> response = new LinkedHashMap<>();
        response.put("message", "Registration successful");
        response.put("token", token);
        response.put("user", UserResponse.from(savedUser));
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @PostMapping("/login")
    public ResponseEntity<?> loginUser(@RequestBody @NonNull LoginRequest request, HttpServletRequest httpRequest) {
        String email = request.email() != null ? request.email().trim().toLowerCase(Locale.ROOT) : "";
        String password = request.password() != null ? request.password() : "";

        if (email.isEmpty() || password.isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("message", "Email and password are required"));
        }

        String limitKey = "login|" + httpRequest.getRemoteAddr() + "|" + email;
        LoginRateLimiter.Decision limit = loginRateLimiter.checkAndRecord(
                limitKey, MAX_LOGIN_ATTEMPTS_PER_WINDOW, LOGIN_WINDOW_SECONDS
        );
        if (!limit.allowed()) {
            return ResponseEntity.status(HttpStatus.TOO_MANY_REQUESTS)
                    .header(HttpHeaders.RETRY_AFTER, String.valueOf(limit.retryAfterSeconds()))
                    .body(Map.of("message", "Too many sign-in attempts. Please wait before trying again."));
        }

        Optional<UserDocument> userOpt = userRepository.findByEmail(email);
        if (userOpt.isEmpty() || !passwordService.matches(password, userOpt.get().getPassword())) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("message", "Invalid email or password"));
        }

        loginRateLimiter.reset(limitKey);

        UserDocument user = userOpt.get();
        String token = tokenService.generateToken(user);
        Map<String, Object> response = new LinkedHashMap<>();
        response.put("message", "Login successful");
        response.put("token", token);
        response.put("user", UserResponse.from(user));
        return ResponseEntity.ok(response);
    }

    @PostMapping("/logout")
    public ResponseEntity<?> logoutUser(HttpServletRequest request) {
        AuthUser authUser = AuthInterceptor.getCurrentUser(request);
        if (authUser == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("message", "Authentication required"));
        }
        tokenRevocationService.revoke(authUser.jti(), authUser.expiresAtEpochSec());
        return ResponseEntity.ok(Map.of("message", "Signed out successfully"));
    }

    @GetMapping("/me")
    public ResponseEntity<?> currentUser(HttpServletRequest request) {
        AuthUser authUser = AuthInterceptor.getCurrentUser(request);
        if (authUser == null || authUser.id() == null || authUser.id().isBlank()) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("message", "Authentication required"));
        }
        return userRepository.findById(Objects.requireNonNull(authUser.id()))
                .<ResponseEntity<?>>map(doc -> ResponseEntity.ok(Map.of("user", UserResponse.from(doc))))
                .orElseGet(() -> ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("message", "Authentication required")));
    }
}

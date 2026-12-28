package com.amts.backend.controller;

import com.amts.backend.controller.AuthController.UserResponse;
import com.amts.backend.model.UserDocument;
import com.amts.backend.repository.UserRepository;
import com.amts.backend.security.AuthInterceptor;
import com.amts.backend.security.AuthUser;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.lang.NonNull;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.Set;

@RestController
@RequestMapping("/api/users")
public class UserController {

    private static final Set<String> ALLOWED_ROLES = Set.of("USER", "ADMIN");

    private final UserRepository userRepository;

    public UserController(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    public record RoleUpdateRequest(String role) {}

    @GetMapping
    public ResponseEntity<?> listUsers(HttpServletRequest request) {
        ResponseEntity<?> adminCheck = checkAdmin(request);
        if (adminCheck != null) return adminCheck;

        List<UserResponse> users = userRepository.findAll().stream()
                .map(UserResponse::from)
                .toList();
        return ResponseEntity.ok(users);
    }

    @PutMapping("/{id}/role")
    public ResponseEntity<?> updateRole(
            @PathVariable @NonNull String id,
            @RequestBody @NonNull RoleUpdateRequest body,
            HttpServletRequest request
    ) {
        ResponseEntity<?> adminCheck = checkAdmin(request);
        if (adminCheck != null) return adminCheck;

        AuthUser actor = AuthInterceptor.getCurrentUser(request);
        String nextRole = body.role() != null ? body.role().trim().toUpperCase(Locale.ROOT) : "";
        if (!ALLOWED_ROLES.contains(nextRole)) {
            return ResponseEntity.badRequest().body(Map.of("message", "Role must be USER or ADMIN"));
        }

        Optional<UserDocument> targetOpt = userRepository.findById(id);
        if (targetOpt.isEmpty()) {
            return ResponseEntity.notFound().build();
        }
        UserDocument target = targetOpt.get();

        // Prevent self-demotion lockout
        if (actor != null && actor.id().equals(target.getId()) && !"ADMIN".equals(nextRole)) {
            return ResponseEntity.status(HttpStatus.CONFLICT)
                    .body(Map.of("message", "You cannot remove your own ADMIN role"));
        }

        target.setRole(nextRole);
        UserDocument saved = userRepository.save(target);
        return ResponseEntity.ok(UserResponse.from(saved));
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

package com.amts.backend.security;

import com.amts.backend.model.UserDocument;
import com.amts.backend.repository.UserRepository;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.lang.NonNull;
import org.springframework.stereotype.Component;
import org.springframework.web.servlet.HandlerInterceptor;

import java.io.IOException;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;

@Component
public class AuthInterceptor implements HandlerInterceptor {

    public static final String AUTH_USER_ATTR = "com.amts.backend.AUTH_USER";

    private final TokenService tokenService;
    private final TokenRevocationService tokenRevocationService;
    private final UserRepository userRepository;
    private final ObjectMapper objectMapper;

    public AuthInterceptor(
            TokenService tokenService,
            TokenRevocationService tokenRevocationService,
            UserRepository userRepository,
            ObjectMapper objectMapper
    ) {
        this.tokenService = tokenService;
        this.tokenRevocationService = tokenRevocationService;
        this.userRepository = userRepository;
        this.objectMapper = objectMapper;
    }

    @Override
    public boolean preHandle(
            @NonNull HttpServletRequest request,
            @NonNull HttpServletResponse response,
            @NonNull Object handler
    ) throws Exception {
        String method = request.getMethod();
        if (HttpMethod.OPTIONS.matches(method)) {
            return true;
        }

        String path = normalizePath(request);

        if (isPublicEndpoint(method, path)) {
            return true;
        }

        Optional<AuthUser> authUserOpt = authenticateRequest(request);
        if (authUserOpt.isEmpty()) {
            writeJsonError(response, HttpServletResponse.SC_UNAUTHORIZED, "Authentication required");
            return false;
        }

        AuthUser authUser = authUserOpt.get();
        request.setAttribute(AUTH_USER_ATTR, authUser);

        if (requiresAdmin(method, path) && !authUser.isAdmin()) {
            writeJsonError(response, HttpServletResponse.SC_FORBIDDEN, "Admin access required");
            return false;
        }

        return true;
    }

    public static AuthUser getCurrentUser(HttpServletRequest request) {
        Object attr = request.getAttribute(AUTH_USER_ATTR);
        return attr instanceof AuthUser user ? user : null;
    }

    private Optional<AuthUser> authenticateRequest(HttpServletRequest request) {
        String header = request.getHeader("Authorization");
        if (header == null || !header.startsWith("Bearer ")) {
            return Optional.empty();
        }
        String token = header.substring(7).trim();
        Optional<AuthUser> tokenUserOpt = tokenService.verifyToken(token);
        if (tokenUserOpt.isEmpty()) {
            return Optional.empty();
        }
        AuthUser tokenUser = tokenUserOpt.get();
        if (tokenRevocationService.isRevoked(tokenUser.jti())) {
            return Optional.empty();
        }
        String userId = tokenUser.id();
        if (userId == null || userId.isBlank()) {
            return Optional.empty();
        }
        Optional<UserDocument> dbUserOpt = userRepository.findById(Objects.requireNonNull(userId));
        if (dbUserOpt.isEmpty()) {
            return Optional.empty();
        }
        UserDocument dbUser = dbUserOpt.get();
        String role = dbUser.getRole() != null ? dbUser.getRole() : "USER";
        String name = dbUser.getName() != null ? dbUser.getName() : "";
        return Optional.of(new AuthUser(
                dbUser.getId(),
                dbUser.getEmail(),
                name,
                role,
                tokenUser.jti(),
                tokenUser.expiresAtEpochSec()
        ));
    }

    private boolean isPublicEndpoint(String method, String path) {
        if (HttpMethod.POST.matches(method) && (
                "/api/auth/login".equals(path)
                || "/api/auth/register".equals(path)
                || "/api/newsletter".equals(path)
        )) {
            return true;
        }
        return HttpMethod.GET.matches(method) && ("/api/routes".equals(path) || path.startsWith("/api/routes/"));
    }

    private boolean requiresAdmin(String method, String path) {
        if (path.equals("/api/routes") || path.startsWith("/api/routes/")) {
            return !HttpMethod.GET.matches(method);
        }
        if (path.equals("/api/newsletter") && HttpMethod.GET.matches(method)) {
            return true;
        }
        if (path.equals("/api/buses") || path.startsWith("/api/buses/")) {
            return true;
        }
        if (path.equals("/api/users") || path.startsWith("/api/users/")) {
            return true;
        }
        if (path.equals("/api/passes/pending") && HttpMethod.GET.matches(method)) {
            return true;
        }
        if (path.equals("/api/passes") && HttpMethod.POST.matches(method)) {
            return true;
        }
        if (path.startsWith("/api/passes/")) {
            if (HttpMethod.DELETE.matches(method)) {
                return true;
            }
            if (HttpMethod.PUT.matches(method) && (path.endsWith("/approve") || path.endsWith("/reject"))) {
                return true;
            }
        }
        return false;
    }

    private String normalizePath(HttpServletRequest request) {
        String uri = request.getRequestURI();
        String contextPath = request.getContextPath();
        if (contextPath != null && !contextPath.isEmpty() && uri.startsWith(contextPath)) {
            uri = uri.substring(contextPath.length());
        }
        while (uri.contains("//")) {
            uri = uri.replace("//", "/");
        }
        if (uri.length() > 1 && uri.endsWith("/")) {
            uri = uri.substring(0, uri.length() - 1);
        }
        return uri;
    }

    private void writeJsonError(HttpServletResponse response, int status, String message) throws IOException {
        response.setStatus(status);
        response.setContentType(MediaType.APPLICATION_JSON_VALUE);
        objectMapper.writeValue(response.getOutputStream(), Map.of("message", message));
    }
}

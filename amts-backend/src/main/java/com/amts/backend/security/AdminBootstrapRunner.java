package com.amts.backend.security;

import com.amts.backend.model.UserDocument;
import com.amts.backend.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;

import java.time.LocalDateTime;
import java.util.Locale;

@Component
public class AdminBootstrapRunner implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(AdminBootstrapRunner.class);

    private final UserRepository userRepository;
    private final PasswordService passwordService;
    private final String adminEmail;
    private final String adminPassword;
    private final String adminName;

    public AdminBootstrapRunner(
            UserRepository userRepository,
            PasswordService passwordService,
            @Value("${app.security.admin-email:}") String adminEmail,
            @Value("${app.security.admin-password:}") String adminPassword,
            @Value("${app.security.admin-name:AMTS Administrator}") String adminName
    ) {
        this.userRepository = userRepository;
        this.passwordService = passwordService;
        this.adminEmail = adminEmail;
        this.adminPassword = adminPassword;
        this.adminName = adminName;
    }

    @Override
    public void run(ApplicationArguments args) {
        if (adminEmail == null || adminEmail.isBlank() || adminPassword == null || adminPassword.isBlank()) {
            log.info("No bootstrap admin configured. Set AMTS_ADMIN_EMAIL and AMTS_ADMIN_PASSWORD to seed an initial ADMIN account.");
            return;
        }
        if (adminPassword.length() < 8) {
            log.warn("AMTS_ADMIN_PASSWORD must be at least 8 characters; skipping bootstrap admin creation.");
            return;
        }
        String normalizedEmail = adminEmail.trim().toLowerCase(Locale.ROOT);
        if (userRepository.existsByEmail(normalizedEmail)) {
            return;
        }
        UserDocument admin = new UserDocument();
        admin.setName(adminName != null && !adminName.isBlank() ? adminName.trim() : "AMTS Administrator");
        admin.setEmail(normalizedEmail);
        admin.setPassword(passwordService.hash(adminPassword));
        admin.setRole("ADMIN");
        admin.setCreatedAt(LocalDateTime.now().toString());
        userRepository.save(admin);
        log.info("Bootstrapped initial ADMIN account for {}.", normalizedEmail);
    }
}

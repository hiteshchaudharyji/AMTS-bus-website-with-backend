package com.amts.backend.controller;

import com.amts.backend.model.PassDocument;
import com.amts.backend.repository.PassRepository;
import com.amts.backend.security.AuthInterceptor;
import com.amts.backend.security.AuthUser;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.lang.NonNull;
import org.springframework.web.bind.annotation.*;

import java.security.SecureRandom;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Base64;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.regex.Pattern;

@RestController
@RequestMapping("/api/passes")
public class PassController {

    private static final String STATUS_PENDING = "Pending Verification";
    private static final String STATUS_ACTIVE = "Active";
    private static final String STATUS_REJECTED = "Rejected";
    private static final int MAX_DOCUMENT_BYTES = 2 * 1024 * 1024;
    private static final int MAX_INSERT_ATTEMPTS = 10;
    private static final SecureRandom SECURE_RANDOM = new SecureRandom();
    private static final Pattern PHONE_PATTERN = Pattern.compile("^[+\\d\\s()-]{7,18}$");

    private record PassPlan(String balance, Integer validityMonths) {}

    private static final Map<String, PassPlan> APPLICANT_PASS_PLANS = Map.of(
            "Monthly Commuter", new PassPlan("₹600", 1),
            "Quarterly Pass", new PassPlan("₹1500", 3),
            "Yearly All-Zone", new PassPlan("₹5000", 12),
            "Student Concession", new PassPlan("₹400", 1),
            "Senior Citizen", new PassPlan("₹0", null),
            "Divyang / Manpasand", new PassPlan("₹300", 1)
    );

    private static final Map<String, PassPlan> ADMIN_PASS_PLANS = Map.of(
            "Monthly Student", new PassPlan("₹400", 1),
            "Monthly Senior Citizen", new PassPlan("₹0", 1),
            "Quarterly Commuter", new PassPlan("₹1500", 3),
            "Annual All-Zone Pass", new PassPlan("₹5000", 12)
    );

    private static final Set<String> ALLOWED_ZONES = Set.of(
            "All Zones", "Central Zone", "West Zone", "East Zone"
    );

    private static final Set<String> ALLOWED_DOC_TYPES = Set.of(
            "Aadhar Card Proof",
            "College / School ID Card",
            "Senior Citizen Identity Proof",
            "Divyangjan Identity Card"
    );

    private static final List<String> ALLOWED_DATA_PREFIXES = List.of(
            "data:image/jpeg;base64,",
            "data:image/png;base64,",
            "data:image/webp;base64,",
            "data:application/pdf;base64,"
    );

    private final PassRepository passRepository;

    public PassController(PassRepository passRepository) {
        this.passRepository = passRepository;
    }

    @GetMapping
    public ResponseEntity<?> getAllPasses(HttpServletRequest request) {
        AuthUser authUser = AuthInterceptor.getCurrentUser(request);
        if (authUser == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("message", "Authentication required"));
        }
        if (authUser.isAdmin()) {
            return ResponseEntity.ok(passRepository.findAll());
        }
        List<PassDocument> owned = new ArrayList<>(passRepository.findByOwnerUserId(authUser.id()));
        if (authUser.email() != null && !authUser.email().isBlank()) {
            owned.addAll(passRepository.findByOwnerUserIdIsNullAndEmailIgnoreCase(authUser.email()));
        }
        return ResponseEntity.ok(owned);
    }

    @GetMapping("/pending")
    public ResponseEntity<?> getPendingPasses(HttpServletRequest request) {
        ResponseEntity<?> adminCheck = checkAdmin(request);
        if (adminCheck != null) {
            return adminCheck;
        }
        return ResponseEntity.ok(passRepository.findByStatus(STATUS_PENDING));
    }

    @GetMapping("/{id}")
    public ResponseEntity<?> getPassById(@PathVariable @NonNull String id, HttpServletRequest request) {
        AuthUser authUser = AuthInterceptor.getCurrentUser(request);
        if (authUser == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("message", "Authentication required"));
        }
        Optional<PassDocument> passOpt = passRepository.findById(id);
        if (passOpt.isEmpty()) {
            return ResponseEntity.notFound().build();
        }
        PassDocument pass = passOpt.get();
        if (!authUser.isAdmin() && !isOwner(pass, authUser)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("message", "Access denied"));
        }
        return ResponseEntity.ok(pass);
    }

    @PostMapping("/apply")
    public ResponseEntity<?> applyPass(@RequestBody @NonNull PassDocument passRequest, HttpServletRequest request) {
        AuthUser authUser = AuthInterceptor.getCurrentUser(request);
        if (authUser == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("message", "Authentication required"));
        }

        String applicantName = passRequest.getName() != null && !passRequest.getName().isBlank()
                ? passRequest.getName().trim()
                : authUser.name();
        if (applicantName == null || applicantName.isBlank() || applicantName.length() > 120) {
            return ResponseEntity.badRequest().body(Map.of("message", "A valid applicant name (1–120 characters) is required"));
        }

        String phone = passRequest.getPhone() != null ? passRequest.getPhone().trim() : "";
        if (!PHONE_PATTERN.matcher(phone).matches()) {
            return ResponseEntity.badRequest().body(Map.of("message", "A valid phone number is required"));
        }

        String passType = passRequest.getType() != null ? passRequest.getType().trim() : "";
        PassPlan plan = APPLICANT_PASS_PLANS.get(passType);
        if (plan == null) {
            return ResponseEntity.badRequest().body(Map.of("message", "Invalid pass category"));
        }

        String zone = passRequest.getZone() != null && !passRequest.getZone().isBlank()
                ? passRequest.getZone().trim()
                : "All Zones";
        if (!ALLOWED_ZONES.contains(zone)) {
            return ResponseEntity.badRequest().body(Map.of("message", "Invalid zone selection"));
        }

        String documentType = passRequest.getDocumentType() != null ? passRequest.getDocumentType().trim() : "";
        if (!ALLOWED_DOC_TYPES.contains(documentType)) {
            return ResponseEntity.badRequest().body(Map.of("message", "Invalid verification document type"));
        }

        String docValidationError = validateDocumentUrl(passRequest.getDocumentUrl());
        if (docValidationError != null) {
            return ResponseEntity.badRequest().body(Map.of("message", docValidationError));
        }

        String address = passRequest.getAddress() != null ? passRequest.getAddress().trim() : "";
        if (address.length() > 250) {
            return ResponseEntity.badRequest().body(Map.of("message", "Address must be 250 characters or fewer"));
        }

        LocalDate today = LocalDate.now();
        String expiry = plan.validityMonths() == null
                ? "Lifetime"
                : today.plusMonths(plan.validityMonths()).toString();

        PassDocument sanitized = new PassDocument();
        sanitized.setOwnerUserId(authUser.id());
        sanitized.setName(applicantName);
        sanitized.setEmail(authUser.email() != null ? authUser.email().trim().toLowerCase(Locale.ROOT) : "");
        sanitized.setPhone(phone);
        sanitized.setAddress(address);
        sanitized.setType(passType);
        sanitized.setZone(zone);
        // Server computes authoritative balance, expiry, status, and issued date
        sanitized.setExpiry(expiry);
        sanitized.setIssued(today.toString());
        sanitized.setBalance(plan.balance());
        sanitized.setStatus(STATUS_PENDING);
        sanitized.setDocumentType(documentType);
        sanitized.setDocumentName(sanitizeFileName(passRequest.getDocumentName()));
        sanitized.setDocumentUrl(passRequest.getDocumentUrl());
        sanitized.setRejectionReason(null);

        PassDocument saved = insertWithUniqueId(sanitized, "AMTS-REQ-", applicantName);
        return ResponseEntity.status(HttpStatus.CREATED).body(saved);
    }

    @PostMapping
    public ResponseEntity<?> issuePassDirect(@RequestBody @NonNull PassDocument passRequest, HttpServletRequest request) {
        ResponseEntity<?> adminCheck = checkAdmin(request);
        if (adminCheck != null) {
            return adminCheck;
        }
        String holderName = passRequest.getName() != null ? passRequest.getName().trim() : "";
        if (holderName.isEmpty() || holderName.length() > 120) {
            return ResponseEntity.badRequest().body(Map.of("message", "A valid pass holder name is required"));
        }

        String passType = passRequest.getType() != null ? passRequest.getType().trim() : "Monthly Student";
        PassPlan plan = ADMIN_PASS_PLANS.getOrDefault(passType, APPLICANT_PASS_PLANS.get(passType));
        if (plan == null) {
            return ResponseEntity.badRequest().body(Map.of("message", "Invalid pass category"));
        }

        if (passRequest.getDocumentUrl() != null && !passRequest.getDocumentUrl().isBlank()) {
            String docError = validateDocumentUrl(passRequest.getDocumentUrl());
            if (docError != null) {
                return ResponseEntity.badRequest().body(Map.of("message", docError));
            }
        }

        String zone = passRequest.getZone() != null && !passRequest.getZone().isBlank()
                ? passRequest.getZone().trim()
                : "All Zones";
        if (!ALLOWED_ZONES.contains(zone)) {
            return ResponseEntity.badRequest().body(Map.of("message", "Invalid zone selection"));
        }

        LocalDate today = LocalDate.now();
        String expiry = plan.validityMonths() == null
                ? "Lifetime"
                : today.plusMonths(plan.validityMonths()).toString();

        PassDocument pass = new PassDocument();
        pass.setOwnerUserId(passRequest.getOwnerUserId());
        pass.setName(holderName);
        pass.setEmail(passRequest.getEmail() != null ? passRequest.getEmail().trim().toLowerCase(Locale.ROOT) : "");
        pass.setPhone(passRequest.getPhone() != null ? passRequest.getPhone().trim() : "");
        pass.setAddress(passRequest.getAddress() != null ? passRequest.getAddress().trim() : "");
        pass.setType(passType);
        pass.setZone(zone);
        pass.setExpiry(expiry);
        pass.setIssued(today.toString());
        pass.setBalance(plan.balance());
        pass.setStatus(STATUS_PENDING.equals(passRequest.getStatus()) ? STATUS_PENDING : STATUS_ACTIVE);
        pass.setDocumentType(passRequest.getDocumentType());
        pass.setDocumentName(sanitizeFileName(passRequest.getDocumentName()));
        pass.setDocumentUrl(passRequest.getDocumentUrl());

        PassDocument saved = insertWithUniqueId(pass, "AMTS-PASS-", holderName);
        return ResponseEntity.status(HttpStatus.CREATED).body(saved);
    }

    @PutMapping("/{id}/approve")
    public ResponseEntity<?> approvePass(@PathVariable @NonNull String id, HttpServletRequest request) {
        ResponseEntity<?> adminCheck = checkAdmin(request);
        if (adminCheck != null) {
            return adminCheck;
        }
        Optional<PassDocument> passOpt = passRepository.findById(id);
        if (passOpt.isEmpty()) {
            return ResponseEntity.notFound().build();
        }
        PassDocument pass = passOpt.get();
        if (!STATUS_PENDING.equals(pass.getStatus())) {
            return ResponseEntity.status(HttpStatus.CONFLICT)
                    .body(Map.of("message", "Only pending passes can be approved"));
        }
        pass.setStatus(STATUS_ACTIVE);
        pass.setRejectionReason(null);
        return ResponseEntity.ok(passRepository.save(pass));
    }

    @PutMapping("/{id}/reject")
    public ResponseEntity<?> rejectPass(
            @PathVariable @NonNull String id,
            @RequestBody(required = false) Map<String, String> body,
            HttpServletRequest request
    ) {
        ResponseEntity<?> adminCheck = checkAdmin(request);
        if (adminCheck != null) {
            return adminCheck;
        }
        Optional<PassDocument> passOpt = passRepository.findById(id);
        if (passOpt.isEmpty()) {
            return ResponseEntity.notFound().build();
        }
        PassDocument pass = passOpt.get();
        if (!STATUS_PENDING.equals(pass.getStatus())) {
            return ResponseEntity.status(HttpStatus.CONFLICT)
                    .body(Map.of("message", "Only pending passes can be rejected"));
        }
        pass.setStatus(STATUS_REJECTED);
        String reason = body != null ? body.get("reason") : null;
        String safeReason = reason != null && !reason.isBlank()
                ? reason.trim()
                : "Document proof failed verification.";
        pass.setRejectionReason(safeReason.length() > 300 ? safeReason.substring(0, 300) : safeReason);
        return ResponseEntity.ok(passRepository.save(pass));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> deletePass(@PathVariable @NonNull String id, HttpServletRequest request) {
        ResponseEntity<?> adminCheck = checkAdmin(request);
        if (adminCheck != null) {
            return adminCheck;
        }
        if (passRepository.existsById(id)) {
            passRepository.deleteById(id);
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

    private boolean isOwner(PassDocument pass, AuthUser authUser) {
        if (pass.getOwnerUserId() != null && !pass.getOwnerUserId().isBlank()) {
            return pass.getOwnerUserId().equals(authUser.id());
        }
        return pass.getEmail() != null
                && authUser.email() != null
                && pass.getEmail().equalsIgnoreCase(authUser.email());
    }

    private String validateDocumentUrl(String documentUrl) {
        if (documentUrl == null || documentUrl.isBlank()) {
            return "Verification document upload is required";
        }
        String matchedPrefix = null;
        for (String prefix : ALLOWED_DATA_PREFIXES) {
            if (documentUrl.startsWith(prefix)) {
                matchedPrefix = prefix;
                break;
            }
        }
        if (matchedPrefix == null) {
            return "Document must be a JPEG, PNG, WebP image or PDF data upload";
        }
        String base64Body = documentUrl.substring(matchedPrefix.length());
        try {
            byte[] decoded = Base64.getDecoder().decode(base64Body);
            if (decoded.length == 0) {
                return "Uploaded document appears to be empty";
            }
            if (decoded.length > MAX_DOCUMENT_BYTES) {
                return "Uploaded document must be 2 MB or smaller";
            }
            return null;
        } catch (IllegalArgumentException ex) {
            return "Uploaded document encoding is invalid";
        }
    }

    private String sanitizeFileName(String rawName) {
        if (rawName == null || rawName.isBlank()) {
            return "document";
        }
        String stripped = rawName.replaceAll(".*[/\\\\]", "").replaceAll("[^A-Za-z0-9._-]", "_");
        if (stripped.isEmpty()) {
            return "document";
        }
        return stripped.length() > 120 ? stripped.substring(0, 120) : stripped;
    }

    private PassDocument insertWithUniqueId(PassDocument doc, String prefix, String holderName) {
        for (int attempt = 0; attempt < MAX_INSERT_ATTEMPTS; attempt++) {
            int num = 100000 + SECURE_RANDOM.nextInt(900000);
            String candidateId = prefix + num;
            doc.setId(candidateId);
            doc.setQrData("AMTS:" + candidateId + ":" + holderName);
            try {
                return passRepository.insert(doc);
            } catch (DuplicateKeyException ignored) {
                // Retry with another random ID atomically
            }
        }
        throw new IllegalStateException("Unable to allocate a unique pass ID");
    }
}

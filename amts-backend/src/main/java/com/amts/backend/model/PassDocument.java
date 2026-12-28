package com.amts.backend.model;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

@Document(collection = "passes")
public class PassDocument {

    @Id
    private String id;
    @Indexed
    private String ownerUserId;
    private String name;
    private String email;
    private String phone;
    private String type;
    private String zone;
    private String expiry;
    private String issued;
    private String balance;
    @Indexed
    private String status; // "Pending Verification", "Active", "Rejected"
    private String documentType;
    private String documentName;
    private String documentUrl;
    private String qrData;
    private String address;
    private String rejectionReason;

    public PassDocument() {}

    public PassDocument(String id, String name, String email, String phone, String type, String zone, 
                        String expiry, String issued, String balance, String status, String documentType, 
                        String documentName, String documentUrl, String qrData, String address) {
        this.id = id;
        this.name = name;
        this.email = email;
        this.phone = phone;
        this.type = type;
        this.zone = zone;
        this.expiry = expiry;
        this.issued = issued;
        this.balance = balance;
        this.status = status;
        this.documentType = documentType;
        this.documentName = documentName;
        this.documentUrl = documentUrl;
        this.qrData = qrData;
        this.address = address;
    }

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getOwnerUserId() { return ownerUserId; }
    public void setOwnerUserId(String ownerUserId) { this.ownerUserId = ownerUserId; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }

    public String getPhone() { return phone; }
    public void setPhone(String phone) { this.phone = phone; }

    public String getType() { return type; }
    public void setType(String type) { this.type = type; }

    public String getZone() { return zone; }
    public void setZone(String zone) { this.zone = zone; }

    public String getExpiry() { return expiry; }
    public void setExpiry(String expiry) { this.expiry = expiry; }

    public String getIssued() { return issued; }
    public void setIssued(String issued) { this.issued = issued; }

    public String getBalance() { return balance; }
    public void setBalance(String balance) { this.balance = balance; }

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }

    public String getDocumentType() { return documentType; }
    public void setDocumentType(String documentType) { this.documentType = documentType; }

    public String getDocumentName() { return documentName; }
    public void setDocumentName(String documentName) { this.documentName = documentName; }

    public String getDocumentUrl() { return documentUrl; }
    public void setDocumentUrl(String documentUrl) { this.documentUrl = documentUrl; }

    public String getQrData() { return qrData; }
    public void setQrData(String qrData) { this.qrData = qrData; }

    public String getAddress() { return address; }
    public void setAddress(String address) { this.address = address; }

    public String getRejectionReason() { return rejectionReason; }
    public void setRejectionReason(String rejectionReason) { this.rejectionReason = rejectionReason; }
}

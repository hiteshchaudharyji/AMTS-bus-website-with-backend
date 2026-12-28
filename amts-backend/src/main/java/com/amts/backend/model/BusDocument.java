package com.amts.backend.model;

import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

@Document(collection = "buses")
public class BusDocument {

    @Id
    private String id;

    @Indexed(unique = true)
    private String registrationNumber;
    private String type; // "AC", "Non-AC", "Electric"
    private int capacity;
    private String status; // "Active", "Maintenance", "Inactive"
    private String depot;
    private String assignedRouteCode;

    public BusDocument() {}

    public String getId() { return id; }
    public void setId(String id) { this.id = id; }

    public String getRegistrationNumber() { return registrationNumber; }
    public void setRegistrationNumber(String registrationNumber) { this.registrationNumber = registrationNumber; }

    public String getType() { return type; }
    public void setType(String type) { this.type = type; }

    public int getCapacity() { return capacity; }
    public void setCapacity(int capacity) { this.capacity = capacity; }

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }

    public String getDepot() { return depot; }
    public void setDepot(String depot) { this.depot = depot; }

    public String getAssignedRouteCode() { return assignedRouteCode; }
    public void setAssignedRouteCode(String assignedRouteCode) { this.assignedRouteCode = assignedRouteCode; }
}

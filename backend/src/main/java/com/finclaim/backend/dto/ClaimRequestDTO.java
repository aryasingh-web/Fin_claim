package com.finclaim.backend.dto;

import com.finclaim.backend.entity.Department;

public class ClaimRequestDTO {

    private Department department;
    private Double amount;
    private String category;
    private String description;
    private String employeeName;

    // --- ADDED THIS FIELD ---
    private String proofUrl;

    // --- MANUAL GETTERS AND SETTERS ---

    public Department getDepartment() { return department; }
    public void setDepartment(Department department) { this.department = department; }

    public Double getAmount() { return amount; }
    public void setAmount(Double amount) { this.amount = amount; }

    public String getCategory() { return category; }
    public void setCategory(String category) { this.category = category; }

    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }

    public String getEmployeeName() { return employeeName; }
    public void setEmployeeName(String employeeName) { this.employeeName = employeeName; }

    // --- ADDED GETTER AND SETTER FOR PROOF URL ---
    public String getProofUrl() { return proofUrl; }
    public void setProofUrl(String proofUrl) { this.proofUrl = proofUrl; }
}
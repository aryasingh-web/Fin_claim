package com.finclaim.backend.entity;

import jakarta.persistence.*;

@Entity
public class Budget {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Enumerated(EnumType.STRING)
    @Column(unique = true) // Ensures only 1 budget row per department
    private Department department;

    private Double totalLimit;
    private Double usedAmount;

    // --- MANUAL GETTERS AND SETTERS (Fixes the Blank Chart Issue) ---
    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    // Replace the old getDepartmentName with this:
    public Department getDepartment() { return department; }
    public void setDepartment(Department department) { this.department = department; }

    public Double getTotalLimit() { return totalLimit; }
    public void setTotalLimit(Double totalLimit) { this.totalLimit = totalLimit; }

    public Double getUsedAmount() { return usedAmount; }
    public void setUsedAmount(Double usedAmount) { this.usedAmount = usedAmount; }
}
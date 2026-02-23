package com.finclaim.backend.entity;

public enum ClaimStatus {
    DRAFT,
    SUBMITTED,        // Pending initial checks
    PENDING_MANAGER,  // Waiting for Manager
    PENDING_FINANCE,  // Waiting for Finance
    APPROVED,         // Fully Approved
    REJECTED,
    PAID
}
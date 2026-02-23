package com.finclaim.backend.entity;


import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Entity
@Data
@NoArgsConstructor
@AllArgsConstructor
public class AuditLog {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String actor;  // Who did it? e.g., "Manager John"
    private String action; // What did they do? e.g., "APPROVED"
    private LocalDateTime timestamp;

    // MAPPING: Many Logs -> One Claim
    @ManyToOne
    @JoinColumn(name = "claim_id", nullable = false)
    private Claim claim;
}
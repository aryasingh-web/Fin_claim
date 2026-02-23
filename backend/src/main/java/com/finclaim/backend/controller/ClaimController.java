package com.finclaim.backend.controller;

import com.finclaim.backend.dto.ClaimRequestDTO;
import com.finclaim.backend.entity.Claim;
import com.finclaim.backend.entity.UserRole;
import com.finclaim.backend.service.ClaimService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.data.domain.Page;

import java.util.List;

@RestController
@RequestMapping("/api/claims")
@CrossOrigin(origins = "*")
public class ClaimController {

    @Autowired
    private ClaimService claimService;

    @PostMapping
    public ResponseEntity<?> submitClaim(@RequestBody ClaimRequestDTO request) {
        try {
            // FIX: Now using getDepartment() instead of the old getBudgetId()
            // Inside ClaimController.java submitClaim method:
            Claim claim = claimService.submitClaim(
                    request.getDepartment(),
                    request.getAmount(),
                    request.getCategory(),
                    request.getDescription(),
                    request.getEmployeeName(),
                    request.getProofUrl() // <--- ADD THIS
            );
            return ResponseEntity.ok(claim);
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    @PutMapping("/{id}/approve")
    public ResponseEntity<?> approveClaim(
            @PathVariable Long id,
            @RequestParam UserRole role,
            @RequestParam String name) {
        try {
            Claim claim = claimService.approveClaim(id, role, name);
            return ResponseEntity.ok(claim);
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    // Add this below your approveClaim method
    @PutMapping("/{id}/reject")
    public ResponseEntity<?> rejectClaim(
            @PathVariable Long id,
            @RequestParam String name,
            @RequestParam String remark) {
        try {
            Claim claim = claimService.rejectClaim(id, name, remark);
            return ResponseEntity.ok(claim);
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    @PutMapping("/{id}/pay")
    public ResponseEntity<?> processPayment(
            @PathVariable Long id,
            @RequestParam String name) {
        try {
            Claim claim = claimService.processPayment(id, name);
            return ResponseEntity.ok(claim);
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    @GetMapping
    public List<Claim> getAllClaims() {
        return claimService.getAllClaims();
    }
    // ... inside ClaimController.java ...

    // GET /api/claims/history?department=IT&page=0&size=5
    @GetMapping("/history")
    public ResponseEntity<Page<Claim>> getClaimHistory(
            @RequestParam(defaultValue = "ALL") String department,
            @RequestParam(defaultValue = "0") int page, // Spring pages start at 0!
            @RequestParam(defaultValue = "5") int size) {

        Page<Claim> historyPage = claimService.getPaginatedHistory(department, page, size);
        return ResponseEntity.ok(historyPage);
    }
}
package com.finclaim.backend.service;

import com.finclaim.backend.entity.AuditLog;
import com.finclaim.backend.entity.Budget;
import com.finclaim.backend.entity.Claim;
import com.finclaim.backend.entity.ClaimStatus;
import com.finclaim.backend.entity.Department;
import com.finclaim.backend.entity.UserRole;
import com.finclaim.backend.repository.AuditLogRepository;
import com.finclaim.backend.repository.BudgetRepository;
import com.finclaim.backend.repository.ClaimRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import java.util.Arrays;

import java.time.LocalDateTime;
import java.util.List;

@Service
public class ClaimService {

    @Autowired
    private ClaimRepository claimRepository;

    @Autowired
    private BudgetRepository budgetRepository;

    @Autowired
    private AuditLogRepository auditLogRepository;

    // ===================================================================================
    // 1. SUBMIT CLAIM (Employee)
    // ===================================================================================
    @Transactional
    public Claim submitClaim(Department department, Double amount, String category, String description, String employeeName, String proofUrl) {

        if (proofUrl == null || proofUrl.trim().isEmpty()) {
            throw new RuntimeException("Validation Failed: Proof URL is mandatory.");
        }
        if (claimRepository.existsByProofUrl(proofUrl)) {
            throw new RuntimeException("Duplicate Fraud Check: A claim with this Proof URL already exists!");
        }

        Budget budget = budgetRepository.findByDepartment(department)
                .orElseThrow(() -> new RuntimeException("Budget not found for department: " + department.name()));

        if (claimRepository.existsByAmountAndDescriptionAndBudget_Id(amount, description, budget.getId())) {
            throw new RuntimeException("Duplicate Claim: You have already submitted a claim with this amount and description.");
        }

        if ("Food".equalsIgnoreCase(category) && amount > 50) {
            if (description == null || description.trim().isEmpty()) {
                throw new RuntimeException("Policy Violation: Food expenses over $50 must have a description.");
            }
        }

        Claim newClaim = new Claim();
        newClaim.setBudget(budget);
        newClaim.setAmount(amount);
        newClaim.setCategory(category);
        newClaim.setDescription(description);
        newClaim.setEmployeeName(employeeName);
        newClaim.setProofUrl(proofUrl);

        // --- NEW STRICT AUTO-PAY LOGIC (With Race Condition Lock) ---
        if (amount <= 50) {
            // 1. LOCK THE BUDGET: Prevent two $40 claims from reading the $60 balance at the same time.
            Budget lockedBudget = budgetRepository.findByIdWithLock(budget.getId())
                    .orElseThrow(() -> new RuntimeException("Budget not found"));

            // 2. CHECK THE LIMIT: If Employee A took $40, Employee B will see only $20 left and fail here.
            if (lockedBudget.getUsedAmount() + amount > lockedBudget.getTotalLimit()) {
                throw new RuntimeException("Auto-Approval Failed: Department budget exhausted! Remaining budget is only $" + (lockedBudget.getTotalLimit() - lockedBudget.getUsedAmount()));
            }

            // 3. FULLY PROCESS PAYMENT: Deduct money and set to PAID instantly.
            lockedBudget.setUsedAmount(lockedBudget.getUsedAmount() + amount);
            budgetRepository.save(lockedBudget);

            newClaim.setStatus(ClaimStatus.PAID); // Completely bypasses Manager AND Admin!
        } else {
            // IF > $50, IT NEEDS MANAGER VERIFICATION
            newClaim.setStatus(ClaimStatus.PENDING_MANAGER);
        }

        Claim savedClaim = claimRepository.saveAndFlush(newClaim);

        if (savedClaim.getStatus() == ClaimStatus.PAID) {
            createAuditLog(savedClaim, "SYSTEM", "AUTO_PAID", "Claim fully auto-approved and paid (<= $50)");
        } else {
            createAuditLog(savedClaim, employeeName, "SUBMITTED", "Claim submitted for verification");
        }

        return savedClaim;
    }

    // ===================================================================================
    // 2. APPROVE CLAIM (Manager / Finance) - STRICTLY VERIFICATION ONLY
    // ===================================================================================
    @Transactional
    public Claim approveClaim(Long claimId, UserRole approverRole, String approverName) {

        Claim claim = claimRepository.findById(claimId)
                .orElseThrow(() -> new RuntimeException("Claim not found"));

        if (claim.getStatus() == ClaimStatus.DRAFT || claim.getStatus() == ClaimStatus.APPROVED || claim.getStatus() == ClaimStatus.PAID) {
            throw new RuntimeException("Invalid Action: Claim is not in a pending state.");
        }

        // LOGIC FOR MANAGER (VERIFICATION ONLY)
        if (approverRole == UserRole.MANAGER) {
            if (claim.getStatus() != ClaimStatus.PENDING_MANAGER) {
                throw new RuntimeException("Manager can only approve claims pending manager review.");
            }

            if (claim.getAmount() > 1000) {
                claim.setStatus(ClaimStatus.PENDING_FINANCE);
            } else {
                claim.setStatus(ClaimStatus.APPROVED); // Ready for Admin to process payment
            }
            // BUDGET DEDUCTION REMOVED FROM HERE!
        }
        // LOGIC FOR ADMIN (2ND LEVEL EXCEPTION VERIFICATION)
        else if (approverRole == UserRole.ADMIN) {
            if (claim.getStatus() != ClaimStatus.PENDING_FINANCE) {
                throw new RuntimeException("Admin can only approve claims pending finance review.");
            }
            claim.setStatus(ClaimStatus.APPROVED); // Ready for Admin to process payment
        }
        else {
            throw new RuntimeException("Invalid Approver Role: Must be MANAGER or ADMIN");
        }

        Claim savedClaim = claimRepository.save(claim);
        createAuditLog(savedClaim, approverName, "VERIFIED", "Claim verified by " + approverRole.name());
        return savedClaim;
    }

    // ===================================================================================
    // 3. REJECT CLAIM
    // ===================================================================================
    // ===================================================================================
    // 3. REJECT CLAIM WITH REMARK
    // ===================================================================================
    @Transactional
    public Claim rejectClaim(Long claimId, String approverName, String remark) {
        Claim claim = claimRepository.findById(claimId)
                .orElseThrow(() -> new RuntimeException("Claim not found"));

        if (claim.getStatus() == ClaimStatus.PAID || claim.getStatus() == ClaimStatus.REJECTED) {
            throw new RuntimeException("Cannot reject a PAID or already REJECTED claim.");
        }

        claim.setStatus(ClaimStatus.REJECTED);
        claim.setRemark(remark); // <-- Save the remark

        Claim savedClaim = claimRepository.save(claim);
        createAuditLog(savedClaim, approverName, "REJECTED", "Reason: " + remark);

        return savedClaim;
    }

    // ===================================================================================
    // 4. PROCESS PAYMENT (Admin - Final Disbursement)
    // ===================================================================================
    @Transactional
    public Claim processPayment(Long claimId, String adminName) {
        Claim claim = claimRepository.findById(claimId)
                .orElseThrow(() -> new RuntimeException("Claim not found"));

        if (claim.getStatus() != ClaimStatus.APPROVED) {
            throw new RuntimeException("Cannot pay. Claim must be fully APPROVED first.");
        }

        // --- THE MONEY IS OFFICIALLY DEDUCTED HERE ---
        Budget budget = budgetRepository.findByIdWithLock(claim.getBudget().getId())
                .orElseThrow(() -> new RuntimeException("Budget not found"));

        if (budget.getUsedAmount() + claim.getAmount() > budget.getTotalLimit()) {
            throw new RuntimeException("Payment Failed: Department budget exhausted! Please increase budget limit.");
        }

        budget.setUsedAmount(budget.getUsedAmount() + claim.getAmount());
        budgetRepository.save(budget);

        claim.setStatus(ClaimStatus.PAID);
        Claim savedClaim = claimRepository.save(claim);
        createAuditLog(savedClaim, adminName, "PAID", "Payment processed to employee");

        return savedClaim;
    }

    // ===================================================================================
    // 5. HELPER METHODS
    // ===================================================================================
    private void createAuditLog(Claim claim, String actor, String action, String details) {
        AuditLog log = new AuditLog();
        log.setClaim(claim);
        log.setActor(actor);
        log.setAction(action);
        log.setTimestamp(LocalDateTime.now());
        auditLogRepository.save(log);
    }


    public List<Claim> getAllClaims() {
        return claimRepository.findAll();
    }

    // ===================================================================================
    // 6. GET PAGINATED HISTORY
    // ===================================================================================
    public Page<Claim> getPaginatedHistory(String departmentStr, int page, int size) {
        // Create a PageRequest. Sort by ID descending so the newest claims show up first!
        Pageable pageable = PageRequest.of(page, size, Sort.by("id").descending());

        // Define what "History" means (PAID or REJECTED)
        List<ClaimStatus> historyStatuses = Arrays.asList(ClaimStatus.PAID, ClaimStatus.REJECTED);

        if ("ALL".equalsIgnoreCase(departmentStr)) {
            // Admin looking at everything
            return claimRepository.findByStatusIn(historyStatuses, pageable);
        } else {
            // Filtered to a specific department
            Department deptEnum = Department.valueOf(departmentStr.toUpperCase());
            return claimRepository.findByBudget_DepartmentAndStatusIn(deptEnum, historyStatuses, pageable);
        }
    }

}
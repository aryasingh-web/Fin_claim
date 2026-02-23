package com.finclaim.backend.repository;

import com.finclaim.backend.entity.Claim;
import com.finclaim.backend.entity.ClaimStatus;
import com.finclaim.backend.entity.Department;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
public interface ClaimRepository extends JpaRepository<Claim, Long> {

    // 1. Duplicate check
    boolean existsByAmountAndDescriptionAndBudget_Id(Double amount, String description, Long budgetId);

    // 2. Find claims by budget ID
    List<Claim> findByBudgetId(Long budgetId);

    // 3. FIX IS HERE: Now searches using the Department Enum instead of String
    List<Claim> findByBudget_Department(Department department);

    // 4. FIX IS HERE: Now searches by Status and Department Enum
    List<Claim> findByStatusAndBudget_Department(ClaimStatus status, Department department);

    // Add this line inside com.finclaim.backend.repository.ClaimRepository
    boolean existsByProofUrl(String proofUrl);

    // --- NEW PAGINATED METHODS FOR HISTORY ---

    // 1. For Admin: Get paginated history for ALL departments
    Page<Claim> findByStatusIn(List<ClaimStatus> statuses, Pageable pageable);

    // 2. For Admin (filtered) & Manager: Get paginated history for a SPECIFIC department
    Page<Claim> findByBudget_DepartmentAndStatusIn(Department department, List<ClaimStatus> statuses, Pageable pageable);
}
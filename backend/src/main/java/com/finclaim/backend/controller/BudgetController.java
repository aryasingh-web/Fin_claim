package com.finclaim.backend.controller;

import com.finclaim.backend.entity.Budget;
import com.finclaim.backend.entity.Department;
import com.finclaim.backend.repository.BudgetRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/budgets")
@CrossOrigin(origins = "*")
public class BudgetController {

    @Autowired
    private BudgetRepository budgetRepository;

    // 1. Get all budgets (For Admin Dashboard)
    @GetMapping
    public List<Budget> getAllBudgets() {
        return budgetRepository.findAll();
    }

    // 2. Get a specific budget by ID
    @GetMapping("/{id}")
    public ResponseEntity<?> getBudgetById(@PathVariable Long id) {
        Budget budget = budgetRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Budget not found"));
        return ResponseEntity.ok(budget);
    }

    // 3. Admin Update Budget Limit
    @PutMapping("/{id}")
    public ResponseEntity<?> updateBudgetLimit(@PathVariable Long id, @RequestParam Double newLimit) {
        Budget budget = budgetRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Budget not found"));
        budget.setTotalLimit(newLimit);
        return ResponseEntity.ok(budgetRepository.save(budget));
    }

    // 4. FIX IS HERE: Get Budget by Department Enum
    @GetMapping("/department/{deptName}")
    public ResponseEntity<?> getBudgetByDept(@PathVariable String deptName) {
        try {
            // Convert the String (e.g., "hr") to the Enum (Department.HR)
            Department deptEnum = Department.valueOf(deptName.toUpperCase());

            Budget budget = budgetRepository.findByDepartment(deptEnum)
                    .orElseThrow(() -> new RuntimeException("Budget not found for: " + deptName));

            return ResponseEntity.ok(budget);
        } catch (IllegalArgumentException e) {
            // If they type a department that doesn't exist in our Enum
            return ResponseEntity.badRequest().body("Invalid department name provided.");
        }
    }
}
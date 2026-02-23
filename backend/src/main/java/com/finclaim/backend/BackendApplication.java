package com.finclaim.backend;

import com.finclaim.backend.entity.Budget;
import com.finclaim.backend.repository.BudgetRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.context.annotation.Bean;

@SpringBootApplication
public class BackendApplication {

	public static void main(String[] args) {
		SpringApplication.run(BackendApplication.class, args);
	}

	// --- THIS IS THE MAGIC SEEDER ---
	// It runs automatically when the server starts.
	@Bean
	public CommandLineRunner seedData(com.finclaim.backend.repository.BudgetRepository budgetRepository) {
		return args -> {
			// Loop through all our Enums dynamically!
			for (com.finclaim.backend.entity.Department dept : com.finclaim.backend.entity.Department.values()) {
				if (budgetRepository.findByDepartment(dept).isEmpty()) {
					com.finclaim.backend.entity.Budget budget = new com.finclaim.backend.entity.Budget();
					budget.setDepartment(dept);
					budget.setTotalLimit(5000.00); // Give every department $5000 to start
					budget.setUsedAmount(0.00);
					budgetRepository.save(budget);
					System.out.println("✅ Seeded Budget for: " + dept.name());
				}
			}
		};
	}
}
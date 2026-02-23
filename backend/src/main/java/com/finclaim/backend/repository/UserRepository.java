package com.finclaim.backend.repository;

import com.finclaim.backend.entity.User;
import com.finclaim.backend.entity.UserRole;
import com.finclaim.backend.entity.Department;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;

public interface UserRepository extends JpaRepository<User, Long> {
    Optional<User> findByUsername(String username);
    boolean existsByRoleAndDepartment(UserRole role, Department department); // Uses Enum now!

    // --- ADD THIS LINE ---
    boolean existsByRole(UserRole role); // Checks if ANY user has this role
}
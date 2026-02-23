package com.finclaim.backend.repository;

import com.finclaim.backend.entity.Budget;
import com.finclaim.backend.entity.Department;
import org.springframework.data.jpa.repository.JpaRepository;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.Optional;

public interface BudgetRepository extends JpaRepository<Budget, Long> {

    Optional<Budget> findByDepartment(Department department); // Uses Enum now!

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT b FROM Budget b WHERE b.id = :id")
    Optional<Budget> findByIdWithLock(@Param("id") Long id);
}
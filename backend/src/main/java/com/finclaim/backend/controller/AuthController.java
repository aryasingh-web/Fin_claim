package com.finclaim.backend.controller;

import com.finclaim.backend.config.JwtUtil;
import com.finclaim.backend.dto.AuthResponseDTO;
import com.finclaim.backend.dto.LoginRequestDTO;
import com.finclaim.backend.entity.Department;
import com.finclaim.backend.entity.User;
import com.finclaim.backend.entity.UserRole;
import com.finclaim.backend.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.util.Optional;

@RestController
@RequestMapping("/api/auth")
@CrossOrigin(origins = "*")
public class AuthController {

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private JwtUtil jwtUtil;

    // ===================================================================================
    // 1. SIGNUP
    // ===================================================================================
    @PostMapping("/signup")
    public ResponseEntity<?> signup(@RequestBody User user) {

        // 1. Check for duplicate username
        if (userRepository.findByUsername(user.getUsername()).isPresent()) {
            return ResponseEntity.badRequest().body("Registration Failed: That username is already taken!");
        }

        // 2. Enforce 1 Admin rule
        if (user.getRole() == UserRole.ADMIN && userRepository.existsByRole(UserRole.ADMIN)) {
            return ResponseEntity.badRequest().body("Registration Failed: An Admin already exists. Only 1 Admin is allowed.");
        }

        // 3. Enforce 1 Manager per Department rule
        if (user.getRole() == UserRole.MANAGER) {
            boolean managerExists = userRepository.existsByRoleAndDepartment(UserRole.MANAGER, user.getDepartment());
            if (managerExists) {
                return ResponseEntity.badRequest().body("Registration Failed: A Manager already exists for the " + user.getDepartment() + " department.");
            }
        }

        // 4. Hash the password before saving
        String hashedPassword = passwordEncoder.encode(user.getPassword());
        user.setPassword(hashedPassword);

        userRepository.save(user);
        return ResponseEntity.ok(user);
    }

    // ===================================================================================
    // 2. LOGIN (Using DTOs)
    // ===================================================================================
    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody LoginRequestDTO loginRequest) {

        // 1. Find user by the username provided in the DTO
        Optional<User> userOpt = userRepository.findByUsername(loginRequest.getUsername());

        // 2. Verify existence and check password hash safely
        if (userOpt.isEmpty() || !passwordEncoder.matches(loginRequest.getPassword(), userOpt.get().getPassword())) {
            return ResponseEntity.status(401).body("Invalid username or password.");
        }

        User user = userOpt.get();

        // 3. Generate the JWT token
        String token = jwtUtil.generateToken(user.getUsername(), user.getRole().name(), user.getDepartment().name());

        // 4. Return the beautifully packaged AuthResponseDTO
        return ResponseEntity.ok(new AuthResponseDTO(token, user));
    }

    // ===================================================================================
    // 3. GET MANAGER NAME BY DEPARTMENT
    // ===================================================================================
    @GetMapping("/manager/{department}")
    public ResponseEntity<?> getManagerByDepartment(@PathVariable String department) {
        Department deptEnum = Department.valueOf(department.toUpperCase());

        return userRepository.findAll().stream()
                .filter(u -> u.getRole() == UserRole.MANAGER && u.getDepartment() == deptEnum)
                .findFirst()
                .map(u -> ResponseEntity.ok(u.getName()))
                .orElse(ResponseEntity.ok("Pending Assignment"));
    }
}


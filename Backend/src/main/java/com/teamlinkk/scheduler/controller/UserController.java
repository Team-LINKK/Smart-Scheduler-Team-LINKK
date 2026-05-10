package com.teamlinkk.scheduler.controller;

import com.teamlinkk.scheduler.dao.AuthenticationRepository;
import com.teamlinkk.scheduler.dao.UserRepository;
import com.teamlinkk.scheduler.models.Authentication;
import com.teamlinkk.scheduler.models.User;
import org.springframework.lang.NonNull;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.bind.annotation.RequestParam;

import java.util.List;
import java.util.Map;
import java.util.regex.Pattern;

@RestController
@RequestMapping("/users")
public class UserController {

    private static final Pattern EMAIL_PATTERN =
            Pattern.compile("^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}$");

    private final UserRepository userRepository;
    private final AuthenticationRepository authenticationRepository;
    private final BCryptPasswordEncoder passwordEncoder;

    public UserController(UserRepository userRepository, AuthenticationRepository authenticationRepository) {
        this.userRepository = userRepository;
        this.authenticationRepository = authenticationRepository;
        this.passwordEncoder = new BCryptPasswordEncoder();
    }

    @PostMapping("/register")
    public org.springframework.http.ResponseEntity<?> register(@RequestBody @NonNull Map<String, String> registrationData) {
        String rawName = registrationData.get("name");
        String rawEmail = registrationData.get("email");
        String password = registrationData.get("password");

        if (rawName == null || rawName.trim().isEmpty()) {
            return org.springframework.http.ResponseEntity.badRequest()
                    .body(Map.of("message", "Name is required"));
        }
        if (rawEmail == null || rawEmail.trim().isEmpty()) {
            return org.springframework.http.ResponseEntity.badRequest()
                    .body(Map.of("message", "Email is required"));
        }
        if (password == null || password.isEmpty()) {
            return org.springframework.http.ResponseEntity.badRequest()
                    .body(Map.of("message", "Password is required"));
        }

        String name = rawName.trim();
        String email = rawEmail.trim().toLowerCase();

        if (name.length() < 2 || name.length() > 50) {
            return org.springframework.http.ResponseEntity.badRequest()
                    .body(Map.of("message", "Name must be between 2 and 50 characters"));
        }
        if (!EMAIL_PATTERN.matcher(email).matches()) {
            return org.springframework.http.ResponseEntity.badRequest()
                    .body(Map.of("message", "Invalid email format"));
        }
        if (password.length() < 6) {
            return org.springframework.http.ResponseEntity.badRequest()
                    .body(Map.of("message", "Password must be at least 6 characters"));
        }

        // Check if user with this email already exists
        if (userRepository.findByEmail(email).isPresent()) {
            return org.springframework.http.ResponseEntity
                    .badRequest()
                    .body(Map.of("message", "An account with this email already exists"));
        }
        
        // Create and save user
        User user = new User();
        user.setName(name);
        user.setEmail(email);
        User savedUser = userRepository.save(user);
        
        // Hash password and save authentication
        String hashedPassword = passwordEncoder.encode(password);
        Authentication authentication = new Authentication(savedUser, hashedPassword);
        authenticationRepository.save(authentication);
        
        return org.springframework.http.ResponseEntity.ok(savedUser);
    }

    @PostMapping("/login")
    public Map<String, Object> login(@RequestBody @NonNull Map<String, String> loginData) {
        
        String email = loginData.get("email").trim().toLowerCase(); 
        String password = loginData.get("password");
        
        // Find user by email
        var userOptional = userRepository.findByEmail(email);
        
        if (userOptional.isEmpty()) {
            return Map.of("success", false, "message", "Invalid email or password");
        }
        
        User user = userOptional.get();
        
        // Find authentication record
        var authOptional = authenticationRepository.findByUser(user);
        
        if (authOptional.isEmpty()) {
            return Map.of("success", false, "message", "Invalid email or password");
        }
        
        Authentication auth = authOptional.get();
        
        // Verify password
        if (passwordEncoder.matches(password, auth.getHashedPassword())) {
            return Map.of("success", true, "message", "Login successful", "user", user);
        } else {
            return Map.of("success", false, "message", "Invalid email or password");
        }
    }

    @GetMapping("/all")
    public List<User> getAllUsers() {
        return userRepository.findAll();
    }

    @GetMapping("/search")
    public List<User> searchUsers(@RequestParam String query,
                                  @RequestParam(required = false) Long excludeUserId) {
        String normalizedQuery = query == null ? "" : query.trim();
        if (normalizedQuery.isEmpty()) {
            return List.of();
        }
        return userRepository.searchUsers(normalizedQuery, excludeUserId);
    }
}
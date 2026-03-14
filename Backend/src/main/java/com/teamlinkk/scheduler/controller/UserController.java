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

@RestController
@RequestMapping("/users")
public class UserController {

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
        // Extract user data
        String name = registrationData.get("name").trim();
        String email = registrationData.get("email").trim().toLowerCase(); 
        String password = registrationData.get("password");
        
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
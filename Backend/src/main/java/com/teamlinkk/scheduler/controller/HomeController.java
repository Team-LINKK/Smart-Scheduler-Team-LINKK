package com.teamlinkk.scheduler.controller;

import com.teamlinkk.scheduler.dao.UserRepository;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class HomeController {

    private final UserRepository userRepository;

    public HomeController(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    @GetMapping("/")
    public String home() {
        return "Welcome to the Team LINKK Smart Scheduler API! The server is online.";
    }

    @GetMapping("/test-db")
    public String testDb() {
        long count = userRepository.count();
        return "Database connected! Total users: " + count;
    }
}

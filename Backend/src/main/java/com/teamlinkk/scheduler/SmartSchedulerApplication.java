package com.teamlinkk.scheduler;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

/**
 * Spring Boot entry point for the Smart Scheduler application.
 */
@SpringBootApplication
@org.springframework.boot.autoconfigure.domain.EntityScan(basePackages = {"com.teamlinkk.scheduler.models"})
@org.springframework.data.jpa.repository.config.EnableJpaRepositories(basePackages = {"com.teamlinkk.scheduler.dao"})
@org.springframework.context.annotation.ComponentScan(basePackages = {"com.teamlinkk.scheduler"})
public class SmartSchedulerApplication {

    public static void main(String[] args) {
        SpringApplication.run(SmartSchedulerApplication.class, args);
    }
}


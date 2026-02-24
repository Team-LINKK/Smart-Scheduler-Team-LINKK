package com.agendamanager;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

/**
 * Main Application Class for Agenda Management System
 * 
 * This application provides a calendar system that integrates event requests
 * and resolves conflicts based on dual priority relationships:
 * 1. User priority to event (how important is this event to the user)
 * 2. Event priority to user (how important is the user to this event)
 */
@SpringBootApplication
public class AgendaManagementSystemApplication {

    public static void main(String[] args) {
        SpringApplication.run(AgendaManagementSystemApplication.class, args);
    }
}

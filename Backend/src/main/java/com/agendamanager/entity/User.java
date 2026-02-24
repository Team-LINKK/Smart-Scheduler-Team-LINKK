package com.agendamanager.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

import java.util.ArrayList;
import java.util.List;

/**
 * User Entity
 * 
 * Represents a user in the Agenda Management System.
 * Users can participate in multiple events with different priority levels.
 */
@Entity
@Table(name = "users")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 50)
    private String username;

    @Column(nullable = false, unique = true, length = 100)
    private String email;

    /**
     * List of event participations for this user.
     * This relationship is managed through the EventParticipants join table
     * which contains the priority information.
     */
    @OneToMany(mappedBy = "user", cascade = CascadeType.ALL, orphanRemoval = true, fetch = FetchType.LAZY)
    @JsonIgnoreProperties("user")
    private List<EventParticipants> eventParticipations = new ArrayList<>();

    // Constructors
    public User(String username, String email) {
        this.username = username;
        this.email = email;
    }

    // Helper methods
    /**
     * Adds an event participation for this user
     */
    public void addEventParticipation(EventParticipants participation) {
        eventParticipations.add(participation);
        participation.setUser(this);
    }

    /**
     * Removes an event participation for this user
     */
    public void removeEventParticipation(EventParticipants participation) {
        eventParticipations.remove(participation);
        participation.setUser(null);
    }

    @Override
    public String toString() {
        return "User{" +
                "id=" + id +
                ", username='" + username + '\'' +
                ", email='" + email + '\'' +
                '}';
    }
}

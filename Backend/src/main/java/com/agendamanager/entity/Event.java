package com.agendamanager.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

/**
 * Event Entity
 * 
 * Represents an event in the Agenda Management System.
 * Events can have multiple participants with different priority levels.
 */
@Entity
@Table(name = "events")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class Event {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 200)
    private String title;

    @Column(length = 1000)
    private String description;

    @Column(nullable = false)
    private LocalDateTime startTime;

    @Column(nullable = false)
    private LocalDateTime endTime;

    @Column(length = 200)
    private String location;

    @Column(length = 50)
    private String eventType;  // e.g., "meeting", "personal", "deadline", etc.

    /**
     * List of event participants.
     * This relationship is managed through the EventParticipants join table
     * which contains the priority information.
     */
    @OneToMany(mappedBy = "event", cascade = CascadeType.ALL, orphanRemoval = true, fetch = FetchType.LAZY)
    @JsonIgnoreProperties("event")
    private List<EventParticipants> eventParticipants = new ArrayList<>();

    // Constructors
    public Event(String title, String description, LocalDateTime startTime, LocalDateTime endTime) {
        this.title = title;
        this.description = description;
        this.startTime = startTime;
        this.endTime = endTime;
    }

    // Helper methods
    /**
     * Adds a participant to this event
     */
    public void addParticipant(EventParticipants participant) {
        eventParticipants.add(participant);
        participant.setEvent(this);
    }

    /**
     * Removes a participant from this event
     */
    public void removeParticipant(EventParticipants participant) {
        eventParticipants.remove(participant);
        participant.setEvent(null);
    }

    @Override
    public String toString() {
        return "Event{" +
                "id=" + id +
                ", title='" + title + '\'' +
                ", startTime=" + startTime +
                ", endTime=" + endTime +
                '}';
    }
}

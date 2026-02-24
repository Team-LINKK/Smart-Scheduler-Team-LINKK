package com.agendamanager.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

/**
 * EventParticipants Entity (Join Table)
 * 
 * This entity manages the many-to-many relationship between Users and Events
 * with additional priority information. It implements a dual-priority system:
 * 
 * 1. userPriority: How important this event is to the user (1-10, 10 = highest)
 *    - Represents the user's personal priority for attending this event
 *    - Used to resolve conflicts from the user's perspective
 * 
 * 2. eventPriority: How important this user is to the event (1-10, 10 = highest)
 *    - Represents the event organizer's priority for this user's attendance
 *    - Used to resolve conflicts from the event's perspective
 * 
 * Both priorities are crucial for intelligent conflict resolution.
 */
@Entity
@Table(name = "event_participants")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class EventParticipants {

    @EmbeddedId
    private EventParticipantsId id = new EventParticipantsId();

    @ManyToOne(fetch = FetchType.LAZY)
    @MapsId("userId")
    @JoinColumn(name = "user_id", nullable = false)
    @JsonIgnoreProperties({"eventParticipations", "hibernateLazyInitializer"})
    private User user;

    @ManyToOne(fetch = FetchType.LAZY)
    @MapsId("eventId")
    @JoinColumn(name = "event_id", nullable = false)
    @JsonIgnoreProperties({"eventParticipants", "hibernateLazyInitializer"})
    private Event event;

    /**
     * User's priority for this event (1-10)
     * How important is this event to the user?
     */
    @Column(nullable = false)
    private Integer userPriority;

    /**
     * Event's priority for this user (1-10)
     * How important is this user's attendance to the event?
     */
    @Column(nullable = false)
    private Integer eventPriority;

    @Column(length = 500)
    private String notes;  // Optional notes about the participation

    @Column(length = 20)
    private String status;  // e.g., "accepted", "pending", "declined"

    // Constructors
    public EventParticipants(User user, Event event, Integer userPriority, Integer eventPriority) {
        this.user = user;
        this.event = event;
        this.userPriority = userPriority;
        this.eventPriority = eventPriority;
        this.id = new EventParticipantsId(user.getId(), event.getId());
        this.status = "pending";
    }

    /**
     * Calculate a combined priority score for conflict resolution
     * This can be customized based on business logic
     */
    public Double getCombinedPriority() {
        // Simple average, but could be weighted differently
        return (userPriority + eventPriority) / 2.0;
    }

    /**
     * Validate priority values are within acceptable range
     */
    @PrePersist
    @PreUpdate
    private void validatePriorities() {
        if (userPriority < 1 || userPriority > 10) {
            throw new IllegalArgumentException("User priority must be between 1 and 10");
        }
        if (eventPriority < 1 || eventPriority > 10) {
            throw new IllegalArgumentException("Event priority must be between 1 and 10");
        }
    }

    @Override
    public String toString() {
        return "EventParticipants{" +
                "userId=" + (user != null ? user.getId() : null) +
                ", eventId=" + (event != null ? event.getId() : null) +
                ", userPriority=" + userPriority +
                ", eventPriority=" + eventPriority +
                ", status='" + status + '\'' +
                '}';
    }
}

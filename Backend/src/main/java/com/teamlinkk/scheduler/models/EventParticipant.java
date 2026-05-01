package com.teamlinkk.scheduler.models;

import java.time.LocalDateTime;

import com.teamlinkk.scheduler.enums.MeetingState;
import com.teamlinkk.scheduler.enums.Priority;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table; // <-- ADDED THIS IMPORT

/**
 * Wraps a User participating in a specific event.
 * Demonstrates composition: an EventParticipant "has a" User.
 * Also captures user and event specific priorities plus response state.
 */
@Entity
@Table(name = "event_participants")
public class EventParticipant {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "event_id", nullable = false)
    private Event event;

    @Enumerated(EnumType.STRING)
    @Column(name = "user_priority", nullable = false, length = 50)
    private Priority userPriority;

    @Enumerated(EnumType.STRING)
    @Column(name = "event_priority", nullable = false, length = 50)
    private Priority eventPriority;

    @Enumerated(EnumType.STRING)
    // Ensure response_state matches the others for consistency
    @Column(name = "response_state", nullable = false, length = 50)
    private MeetingState responseState;

    // Kavindu's Mandatory Flag
    @Column(name = "is_mandatory", nullable = false)
    private boolean isMandatory = false;

    // --- YOUR NEW ARCHITECTURE: COUNTER-PROPOSAL MEMORY ---
    @Column(name = "proposed_start_time")
    private LocalDateTime proposedStartTime;

    @Column(name = "proposed_end_time")
    private LocalDateTime proposedEndTime;

    public EventParticipant() {
    }

    public EventParticipant(User user,
                            Priority userPriority,
                            Priority eventPriority,
                            MeetingState responseState) {
        this.user = user;
        this.userPriority = userPriority;
        this.eventPriority = eventPriority;
        this.responseState = responseState;
    }

    public long getId() {
        return id;
    }

    public User getUser() {
        return user;
    }

    public void setUser(User user) {
        this.user = user;
    }

    public Event getEvent() {
        return event;
    }

    public void setEvent(Event event) {
        this.event = event;
    }

    public Priority getUserPriority() {
        return userPriority;
    }

    public void setUserPriority(Priority userPriority) {
        this.userPriority = userPriority;
    }

    public Priority getEventPriority() {
        return eventPriority;
    }

    public void setEventPriority(Priority eventPriority) {
        this.eventPriority = eventPriority;
    }

    public MeetingState getResponseState() {
        return responseState;
    }

    public void setResponseState(MeetingState responseState) {
        this.responseState = responseState;
    }

    /**
     * Updates the priority of this event from the user's perspective.
     *
     * @param priority new user priority
     */
    public void updateUserPriority(Priority priority) {
        this.userPriority = priority;
    }

    /**
     * Updates the intrinsic priority of this event for this participant.
     *
     * @param priority new event priority
     */
    public void updateEventPriority(Priority priority) {
        this.eventPriority = priority;
    }

    public boolean isMandatory() {
        return isMandatory;
    }

    public void setMandatory(boolean mandatory) {
        this.isMandatory = mandatory;
    }

    // --- YOUR NEW GETTERS AND SETTERS ---
    public LocalDateTime getProposedStartTime() {
        return proposedStartTime;
    }

    public void setProposedStartTime(LocalDateTime proposedStartTime) {
        this.proposedStartTime = proposedStartTime;
    }

    public LocalDateTime getProposedEndTime() {
        return proposedEndTime;
    }

    public void setProposedEndTime(LocalDateTime proposedEndTime) {
        this.proposedEndTime = proposedEndTime;
    }
}
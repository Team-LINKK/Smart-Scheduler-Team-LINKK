package com.teamlinkk.scheduler.models;

import java.time.LocalDateTime;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;

/**
 * Audit-log entry recording a single change to a meeting/event.
 *
 * Closes proposal FR 3.2 ("maintain meeting history"):
 * every create / cancel / reschedule / status-change is appended here
 * so the user can see who did what to a meeting and when.
 */
@Entity
@Table(name = "meeting_history")
public class MeetingHistory {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /** The Event that this history row refers to. */
    @Column(name = "event_id", nullable = false)
    private Long eventId;

    /** What kind of change happened: CREATED, UPDATED, CANCELLED, RESCHEDULED, CONFIRMED, STATUS_CHANGED. */
    @Column(nullable = false, length = 50)
    private String action;

    /** ID of the user who performed the action (organizer or participant). May be null for system actions. */
    @Column(name = "performed_by_user_id")
    private Long performedByUserId;

    @Column(name = "old_start_time")
    private LocalDateTime oldStartTime;

    @Column(name = "old_end_time")
    private LocalDateTime oldEndTime;

    @Column(name = "new_start_time")
    private LocalDateTime newStartTime;

    @Column(name = "new_end_time")
    private LocalDateTime newEndTime;

    @Column(name = "old_status", length = 50)
    private String oldStatus;

    @Column(name = "new_status", length = 50)
    private String newStatus;

    /** Free-text note describing the change, e.g. "Cancelled by organizer". */
    @Column(columnDefinition = "TEXT")
    private String notes;

    /** When the action happened. Set automatically in {@link #prePersist()}. */
    @Column(name = "timestamp", nullable = false, updatable = false)
    private LocalDateTime timestamp;

    public MeetingHistory() {}

    public MeetingHistory(Long eventId, String action, Long performedByUserId, String notes) {
        this.eventId = eventId;
        this.action = action;
        this.performedByUserId = performedByUserId;
        this.notes = notes;
    }

    @PrePersist
    protected void prePersist() {
        if (timestamp == null) {
            timestamp = LocalDateTime.now();
        }
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public Long getEventId() { return eventId; }
    public void setEventId(Long eventId) { this.eventId = eventId; }

    public String getAction() { return action; }
    public void setAction(String action) { this.action = action; }

    public Long getPerformedByUserId() { return performedByUserId; }
    public void setPerformedByUserId(Long performedByUserId) { this.performedByUserId = performedByUserId; }

    public LocalDateTime getOldStartTime() { return oldStartTime; }
    public void setOldStartTime(LocalDateTime oldStartTime) { this.oldStartTime = oldStartTime; }

    public LocalDateTime getOldEndTime() { return oldEndTime; }
    public void setOldEndTime(LocalDateTime oldEndTime) { this.oldEndTime = oldEndTime; }

    public LocalDateTime getNewStartTime() { return newStartTime; }
    public void setNewStartTime(LocalDateTime newStartTime) { this.newStartTime = newStartTime; }

    public LocalDateTime getNewEndTime() { return newEndTime; }
    public void setNewEndTime(LocalDateTime newEndTime) { this.newEndTime = newEndTime; }

    public String getOldStatus() { return oldStatus; }
    public void setOldStatus(String oldStatus) { this.oldStatus = oldStatus; }

    public String getNewStatus() { return newStatus; }
    public void setNewStatus(String newStatus) { this.newStatus = newStatus; }

    public String getNotes() { return notes; }
    public void setNotes(String notes) { this.notes = notes; }

    public LocalDateTime getTimestamp() { return timestamp; }
    public void setTimestamp(LocalDateTime timestamp) { this.timestamp = timestamp; }
}

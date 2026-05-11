package com.teamlinkk.scheduler.models;

import java.time.LocalDateTime;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonSubTypes;
import com.fasterxml.jackson.annotation.JsonTypeInfo;
import com.teamlinkk.scheduler.enums.MeetingState;
import com.teamlinkk.scheduler.enums.Priority;

import jakarta.persistence.Column;
import jakarta.persistence.DiscriminatorColumn;
import jakarta.persistence.DiscriminatorType;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Inheritance;
import jakarta.persistence.InheritanceType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

/**
 * Base abstraction for all scheduled events in the system.
 */
@Entity
@Table(name = "events")
@Inheritance(strategy = InheritanceType.SINGLE_TABLE)
// FIXED: Added length = 50 to ensure meeting type strings (PERSONAL, ONE_ON_ONE, etc.) fit
@DiscriminatorColumn(name = "event_type", discriminatorType = DiscriminatorType.STRING, length = 50)
@JsonTypeInfo(use = JsonTypeInfo.Id.NAME, property = "eventType")
@JsonSubTypes({
    @JsonSubTypes.Type(value = PersonalMeeting.class, name = "PERSONAL"),
    @JsonSubTypes.Type(value = OneOnOneMeeting.class, name = "ONE_ON_ONE"),
    @JsonSubTypes.Type(value = GroupMeeting.class, name = "GROUP")
})
@JsonIgnoreProperties(value = {"hibernateLazyInitializer", "handler"}, ignoreUnknown = true)
public abstract class Event implements Cloneable {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private long id;

    @Column(nullable = false)
    private String title;

    @Column
    private String description;

    @Column(name = "start_time", nullable = false)
    private LocalDateTime startTime;

    @Column(name = "end_time", nullable = false)
    private LocalDateTime endTime;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "organizer_id", nullable = false)
    @JsonIgnoreProperties({"hibernateLazyInitializer", "handler", "events"})
    private User organizer;

    @Enumerated(EnumType.STRING)
    // FIXED: Added length = 50 for Status (e.g., CONFIRMED, PROPOSED)
    @Column(nullable = false, length = 50)
    private MeetingState status;

    @Enumerated(EnumType.STRING)
    // FIXED: Added length = 50 for Priority (e.g., MEDIUM, HIGH)
    @Column(nullable = false, length = 50)
    private Priority priority;

    @com.fasterxml.jackson.annotation.JsonProperty("guestEmails")
    @jakarta.persistence.Transient
    private java.util.List<String> guestEmails;

    @com.fasterxml.jackson.annotation.JsonProperty("mandatoryGuestEmails")
    @jakarta.persistence.Transient
    private java.util.List<String> mandatoryGuestEmails;

    @Column(name = "proposed_start_time")
    private LocalDateTime proposedStartTime;

    @Column(name = "proposed_end_time")
    private LocalDateTime proposedEndTime;

    // 👇 FIXED: Removed 'is' from the variable name completely
    @jakarta.persistence.Transient
    private boolean prioritized;

    // 👇 The link back to the Recurring Series Template
    @Column(name = "parent_recurring_id")
    private Long parentRecurringId;

    protected Event() {
    }

    protected Event(long id,
                    String title,
                    String description,
                    LocalDateTime startTime,
                    LocalDateTime endTime,
                    User organizer,
                    MeetingState status,
                    Priority priority) {
        this.id = id;
        this.title = title;
        this.description = description;
        this.startTime = startTime;
        this.endTime = endTime;
        this.organizer = organizer;
        this.status = status;
        this.priority = priority;
    }

    public long getId() { return id; }
    public void setId(long id) { this.id = id; }
    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
    public LocalDateTime getStartTime() { return startTime; }
    public void setStartTime(LocalDateTime startTime) { this.startTime = startTime; }
    public LocalDateTime getEndTime() { return endTime; }
    public void setEndTime(LocalDateTime endTime) { this.endTime = endTime; }
    public User getOrganizer() { return organizer; }
    public void setOrganizer(User organizer) { this.organizer = organizer; }
    public MeetingState getStatus() { return status; }
    public void setStatus(MeetingState status) { this.status = status; }
    public Priority getPriority() { return priority; }
    public void setPriority(Priority priority) { this.priority = priority; }
    public abstract void confirm();
    public abstract void cancel();

    @Override
    public Event clone() {
        try {
            Event copy = (Event) super.clone();
            copy.id = 0;
            if (this.guestEmails != null) {
                copy.guestEmails = new java.util.ArrayList<>(this.guestEmails);
            }
            if (this.mandatoryGuestEmails != null) {
                copy.mandatoryGuestEmails = new java.util.ArrayList<>(this.mandatoryGuestEmails);
            }
            return copy;
        } catch (CloneNotSupportedException e) {
            throw new AssertionError("Event supports cloning", e);
        }
    }
    public java.util.List<String> getGuestEmails() { return guestEmails; }
    public void setGuestEmails(java.util.List<String> guestEmails) { this.guestEmails = guestEmails; }
    public java.util.List<String> getMandatoryGuestEmails() { return mandatoryGuestEmails; }
    public void setMandatoryGuestEmails(java.util.List<String> mandatoryGuestEmails) { this.mandatoryGuestEmails = mandatoryGuestEmails; }
    public boolean isPrioritized() { return prioritized; }

    @com.fasterxml.jackson.annotation.JsonAlias({"prioritized", "isPrioritized"})
    public void setPrioritized(boolean prioritized) { this.prioritized = prioritized; }

    // 👇 Getters and Setters for the recurring link
    public Long getParentRecurringId() { return parentRecurringId; }
    public void setParentRecurringId(Long parentRecurringId) { this.parentRecurringId = parentRecurringId; }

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
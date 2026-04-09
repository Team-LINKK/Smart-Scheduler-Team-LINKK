package com.teamlinkk.scheduler.models;

import com.teamlinkk.scheduler.enums.Priority;
import com.teamlinkk.scheduler.enums.RecurrenceType;
import jakarta.persistence.*;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.List;

/**
 * RecurringMeeting — a template that defines a repeating meeting series.
 *
 * This addresses the mentor's request to add recurring meetings and directly
 * extends FR 1.1 ("create, edit, delete, categorize meetings") from the proposal,
 * since real-world meetings often repeat weekly, daily, or monthly.
 *
 * How it works:
 * 1. The primary user creates a RecurringMeeting template (title, time, recurrence rule).
 * 2. RecurringMeetingService.expandOccurrences() generates individual Event instances
 * for each occurrence within the look-ahead window.
 * 3. Each generated Event stores a foreign key back to this template (parentRecurringId),
 * so the user can edit or cancel "this and all future" occurrences.
 * 4. The conflict engine (MeetingManager) treats each generated Event like any other Event,
 * so all existing priority / quorum / overrun logic applies automatically.
 *
 * Recurrence rules supported (maps to the existing RecurrenceType enum):
 * - DAILY   : every day at the specified time
 * - WEEKLY  : every week on the same day-of-week
 * - WEEKDAYS: Monday–Friday at the specified time (e.g. stand-ups)
 *
 * The series ends either on seriesEndDate or after maxOccurrences — whichever comes first.
 */
@Entity
@Table(name = "recurring_meetings")
public class RecurringMeeting {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private long id;

   

    /** Human-readable title that will be copied to each generated Event. */
    @Column(nullable = false)
    private String title;

    /** Optional description / agenda for the series. */
    @Column(columnDefinition = "TEXT")
    private String description;

    /**
     * The organiser (primary user) who owns this series.
     * Lazy-loaded to avoid N+1 when listing many series.
     */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "organiser_id", nullable = false)
    private User organiser;

    // ── Time fields ──────────────────────────────────────────────────────────

    /** The time-of-day at which every occurrence starts (e.g. 09:30). */
    @Column(name = "start_time", nullable = false)
    private LocalTime startTime;

    /**
     * Duration of each occurrence in minutes.
     * Stored as a plain int so it survives serialisation cleanly.
     * The end-time of each Event = startTime + durationMinutes.
     */
    @Column(name = "duration_minutes", nullable = false)
    private int durationMinutes = 60;

    /** The recurrence rule — DAILY, WEEKLY, or WEEKDAYS. */
    @Enumerated(EnumType.STRING)
    @Column(name = "recurrence_type", nullable = false)
    private RecurrenceType recurrenceType;

    /** The calendar date on which the very first occurrence should be generated. */
    @Column(name = "series_start_date", nullable = false)
    private LocalDate seriesStartDate;

    /**
     * Optional hard end date for the series.
     * If null, only maxOccurrences is used to bound the series.
     */
    @Column(name = "series_end_date")
    private LocalDate seriesEndDate;

    /**
     * Maximum total occurrences to generate (safety ceiling).
     * Default 52 = roughly one year of weekly meetings.
     */
    @Column(name = "max_occurrences", nullable = false)
    private int maxOccurrences = 52;


    /**
     * Priority copied to every generated Event.
     * Allows the conflict engine to compare recurring series meetings
     * against one-off high-priority meetings.
     */
    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Priority priority = Priority.MEDIUM;

    @Column(name = "guest_emails", columnDefinition = "TEXT")
    private String guestEmails;

    /**
     * Comma-separated email list of essential (must-have) attendees.
     * RecurringMeetingService copies this into each generated Event's
     * mandatoryGuestEmails field so the quorum engine works per-occurrence.
     */
    @Column(name = "mandatory_guest_emails", columnDefinition = "TEXT")
    private String mandatoryGuestEmails;

    // ── State ────────────────────────────────────────────────────────────────

    /**
     * Whether this series template is still active.
     * Setting to false is a soft-delete — existing generated Events are
     * NOT automatically cancelled (use RecurringMeetingService.cancelSeries()
     * if you want to also cancel future occurrences).
     */
    @Column(nullable = false)
    private boolean active = true;

    /**
     * Timestamp when this series was created. Used for audit logging.
     */
    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    /**
     * Tracks the last date up to which occurrences have been expanded into Events.
     * RecurringMeetingService uses this to avoid re-generating already-created Events.
     */
    @Column(name = "last_expanded_up_to")
    private LocalDate lastExpandedUpTo;



    /**
     * All Event objects that have been generated from this template.
     * Mapped by Event.parentRecurringId. Cascade remove: if the template is
     * deleted, the orphaned Events are also deleted from the DB.
     *
     * NOTE: Only use this collection for auditing; do NOT iterate it in hot paths
     * as it can grow very large. Use EventRepository.findByParentRecurringId() instead.
     */
    @OneToMany(mappedBy = "parentRecurringId", cascade = CascadeType.ALL, orphanRemoval = false)
    private List<Event> generatedEvents = new ArrayList<>();

    protected RecurringMeeting() {}

    public RecurringMeeting(User organiser, String title, LocalTime startTime,
                             int durationMinutes, RecurrenceType recurrenceType,
                             LocalDate seriesStartDate) {
        this.organiser        = organiser;
        this.title            = title;
        this.startTime        = startTime;
        this.durationMinutes  = durationMinutes;
        this.recurrenceType   = recurrenceType;
        this.seriesStartDate  = seriesStartDate;
        this.createdAt        = LocalDateTime.now();
    }

    @PrePersist
    protected void prePersist() {
        if (createdAt == null) createdAt = LocalDateTime.now();
    }



    public long getId() { return id; }
    public void setId(long id) { this.id = id; }

    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }

    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }

    public User getOrganiser() { return organiser; }
    public void setOrganiser(User organiser) { this.organiser = organiser; }

    public LocalTime getStartTime() { return startTime; }
    public void setStartTime(LocalTime startTime) { this.startTime = startTime; }

    public int getDurationMinutes() { return durationMinutes; }
    public void setDurationMinutes(int durationMinutes) { this.durationMinutes = durationMinutes; }

    public RecurrenceType getRecurrenceType() { return recurrenceType; }
    public void setRecurrenceType(RecurrenceType recurrenceType) { this.recurrenceType = recurrenceType; }

    public LocalDate getSeriesStartDate() { return seriesStartDate; }
    public void setSeriesStartDate(LocalDate seriesStartDate) { this.seriesStartDate = seriesStartDate; }

    public LocalDate getSeriesEndDate() { return seriesEndDate; }
    public void setSeriesEndDate(LocalDate seriesEndDate) { this.seriesEndDate = seriesEndDate; }

    public int getMaxOccurrences() { return maxOccurrences; }
    public void setMaxOccurrences(int maxOccurrences) { this.maxOccurrences = maxOccurrences; }

    public Priority getPriority() { return priority; }
    public void setPriority(Priority priority) { this.priority = priority; }

    public String getGuestEmails() { return guestEmails; }
    public void setGuestEmails(String guestEmails) { this.guestEmails = guestEmails; }

    public String getMandatoryGuestEmails() { return mandatoryGuestEmails; }
    public void setMandatoryGuestEmails(String mandatoryGuestEmails) { this.mandatoryGuestEmails = mandatoryGuestEmails; }

    public boolean isActive() { return active; }
    public void setActive(boolean active) { this.active = active; }

    public LocalDateTime getCreatedAt() { return createdAt; }

    public LocalDate getLastExpandedUpTo() { return lastExpandedUpTo; }
    public void setLastExpandedUpTo(LocalDate lastExpandedUpTo) { this.lastExpandedUpTo = lastExpandedUpTo; }

    public List<Event> getGeneratedEvents() { return generatedEvents; }



    /**
     * Returns the computed end time of each occurrence.
     * e.g. if startTime = 09:00 and durationMinutes = 60, returns 10:00.
     */
    public LocalTime getEndTime() {
        return startTime.plusMinutes(durationMinutes);
    }

    @Override
    public String toString() {
        return "RecurringMeeting{id=" + id + ", title='" + title + '\''
                + ", recurrence=" + recurrenceType
                + ", startTime=" + startTime
                + ", seriesStartDate=" + seriesStartDate + '}';
    }
}
package com.teamlinkk.scheduler.engine;

import org.springframework.stereotype.Service;

import com.teamlinkk.scheduler.dao.EventRepository;
import com.teamlinkk.scheduler.dao.UserRepository;
import com.teamlinkk.scheduler.enums.Priority;
import com.teamlinkk.scheduler.models.Event;
import com.teamlinkk.scheduler.models.TimeSlot;
import com.teamlinkk.scheduler.models.User;

/**
 * Core scheduling engine.
 * Encapsulates business logic related to availability and smart conflict handling.
 */
@Service
public class MeetingManager {

    private final EventRepository eventRepository;
    private final UserRepository userRepository;

    public MeetingManager(EventRepository eventRepository, UserRepository userRepository) {
        this.eventRepository = eventRepository;
        this.userRepository = userRepository;
    }

    /**
     * Checks if the given user is available for the specified time slot.
     * Delegates to the EventRepository to identify overlapping events.
     *
     * @param user     user whose availability is being checked
     * @param timeSlot proposed time slot
     * @return true if user is considered available, false otherwise
     */
    public boolean checkAvailability(User user, TimeSlot timeSlot) {
        if (user == null || timeSlot == null) {
            return false;
        }

        boolean hasOverlap = eventRepository.existsOverlappingEvent(
                user.getId(),
                timeSlot.getStart(),
                timeSlot.getEnd()
        );
        return !hasOverlap;
    }

    /**
     * Attempts to add an event. Checks organizer availability first.
     * If the organizer has an overlapping event, throws ScheduleConflictException.
     *
     * @param event the event to schedule
     * @return the saved event
     * @throws com.teamlinkk.scheduler.exception.ScheduleConflictException if organizer has a conflicting event
     */
    public Event addEvent(Event event) {
        if (event == null || event.getOrganizer() == null) {
            throw new IllegalArgumentException("Event and organizer are required");
        }

        // Check if the organizer exists
        User organizer = userRepository.findById(event.getOrganizer().getId())
                .orElseThrow(() -> new IllegalArgumentException("Organizer not found"));

        event.setOrganizer(organizer);
        TimeSlot slot = new TimeSlot(event.getStartTime(), event.getEndTime());
        if (!checkAvailability(organizer, slot)) {
            throw new com.teamlinkk.scheduler.exception.ScheduleConflictException(
                    "Organizer has a conflicting event in this time slot.");
        }
        return eventRepository.save(event);
    }

    /**
     * Cancels a meeting by its ID.
     *
     * @param id the ID of the meeting to cancel
     * @throws IllegalArgumentException if the meeting is not found
     */
    public void cancelMeeting(long id) {
        Event event = eventRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Meeting with ID " + id + " not found"));
        eventRepository.delete(event);
    }

    /**
     * Generates a smart suggestion when a new event conflicts with an existing event.
     * The suggestion is based on relative priority.
     *
     * @param existingEvent the already scheduled event
     * @param newRequest    the new incoming event request
     * @return suggestion string:
     *         "Accept & Reschedule", "Reject", or "Accept & Cancel"
     */
    public String generateSmartSuggestion(Event existingEvent, Event newRequest) {
        if (existingEvent == null && newRequest == null) {
            return "No action required";
        }
        if (existingEvent == null) {
            return "Accept";
        }
        if (newRequest == null) {
            return "Keep Existing";
        }

        Priority existingPriority = existingEvent.getPriority();
        Priority newPriority = newRequest.getPriority();

        if (newPriority == null || existingPriority == null) {
            return "Option 2: Reject";
        }

        int comparison = newPriority.ordinal() - existingPriority.ordinal();

        if (comparison > 0) {
            // New request has higher priority
            return "Option 3: Accept & Cancel";
        } else if (comparison < 0) {
            // Existing event has higher priority
            return "Option 2: Reject";
        } else {
            // Same priority: prefer rescheduling
            return "Option 1: Accept & Reschedule";
        }
    }
}


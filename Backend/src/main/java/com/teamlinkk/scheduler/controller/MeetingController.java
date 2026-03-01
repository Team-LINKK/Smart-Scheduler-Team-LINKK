package com.teamlinkk.scheduler.controller;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import com.teamlinkk.scheduler.dao.EventRepository;
import com.teamlinkk.scheduler.dao.UserRepository;
import com.teamlinkk.scheduler.engine.MeetingManager;
import com.teamlinkk.scheduler.exception.ScheduleConflictException;
import com.teamlinkk.scheduler.models.Event;
import com.teamlinkk.scheduler.models.TimeSlot;
import com.teamlinkk.scheduler.models.User;

/**
 * REST controller exposing meeting-related endpoints.
 * Uses MeetingManager to apply scheduling logic for new meeting requests.
 */
@RestController
@RequestMapping("/meetings")
public class MeetingController {

    private final MeetingManager meetingManager;
    private final EventRepository eventRepository;
    private final UserRepository userRepository;

    public MeetingController(MeetingManager meetingManager, EventRepository eventRepository, UserRepository userRepository) {
        this.meetingManager = meetingManager;
        this.eventRepository = eventRepository;
        this.userRepository = userRepository;
    }

    /**
     * Simple endpoint that checks availability for a proposed meeting time slot.
     * Expects ISO-8601-formatted start and end date-time strings.
     */
    @PostMapping("/check-availability")
    public ResponseEntity<String> checkAvailability(@RequestBody NewMeetingRequest request) {
        User organizer = userRepository.findById(request.organizerId())
                .orElse(null);

        if (organizer == null) {
            return ResponseEntity.badRequest().body("Organizer not found");
        }

        LocalDateTime start = request.startTime();
        LocalDateTime end = request.endTime();
        TimeSlot timeSlot = new TimeSlot(start, end);

        boolean available = meetingManager.checkAvailability(organizer, timeSlot);
        String result = available ? "AVAILABLE" : "NOT_AVAILABLE";
        return ResponseEntity.ok(result);
    }

    @PostMapping("/schedule")
    public ResponseEntity<?> schedule(@RequestBody Event event) {
        try {
            // Check if the organizer exists before proceeding
            if (!userRepository.existsById(event.getOrganizer().getId())) {
                return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of(
                        "message", "Error: Organizer not found."
                ));
            }

            Event savedEvent = meetingManager.addEvent(event);
            return ResponseEntity.ok(Map.of(
                    "message", "Success",
                    "event", savedEvent
            ));
        } catch (ScheduleConflictException e) {
            return ResponseEntity.status(HttpStatus.CONFLICT).body(Map.of(
                    "message", "Conflict",
                    "error", e.getMessage()
            ));
        }
    }

    /**
     * Endpoint to cancel a meeting by its ID.
     */
    @DeleteMapping("/cancel/{id}")
    public ResponseEntity<?> cancelMeeting(@PathVariable long id) {
        try {
            meetingManager.cancelMeeting(id);
            return ResponseEntity.ok(Map.of(
                    "message", "Meeting canceled successfully"
            ));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of(
                    "message", "Meeting not found",
                    "error", e.getMessage()
            ));
        }
    }

    /**
     * Minimal DTO for a new meeting request.
     */
    public record NewMeetingRequest(
            long organizerId,
            LocalDateTime startTime,
            LocalDateTime endTime
    ) {
    }

    /**
     * Endpoint to retrieve all scheduled meetings.
     * This uses the eventRepository that was previously 'unused'.
     */
    @GetMapping("/all")
    public List<Event> getAllMeetings() {
        return eventRepository.findAll();
    }
}


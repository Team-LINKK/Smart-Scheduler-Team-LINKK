package com.teamlinkk.scheduler.controller;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import com.teamlinkk.scheduler.dao.EventParticipantRepository;
import com.teamlinkk.scheduler.dao.EventRepository;
import com.teamlinkk.scheduler.dao.UserRepository;
import com.teamlinkk.scheduler.engine.MeetingManager;
import com.teamlinkk.scheduler.enums.MeetingState;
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
@CrossOrigin(origins = "http://localhost:5173") 
public class MeetingController {

    private final MeetingManager meetingManager;
    private final EventRepository eventRepository;
    private final UserRepository userRepository;
    private final EventParticipantRepository eventParticipantRepository;

    public MeetingController(MeetingManager meetingManager,
                             EventRepository eventRepository,
                             UserRepository userRepository,
                             EventParticipantRepository eventParticipantRepository) {
        this.meetingManager = meetingManager;
        this.eventRepository = eventRepository;
        this.userRepository = userRepository;
        this.eventParticipantRepository = eventParticipantRepository;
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

    /**
     * First step:
     * Validate the event.
     * - SAVE if no conflict
     * - CONFIRM_REPLACE if lower-priority event should be replaced after user confirms
     * - REJECT if existing event has equal/higher priority
     */
    @PostMapping("/schedule")
    public ResponseEntity<?> schedule(@RequestBody Event event) {
        try {

            System.out.println("===== INCOMING MEETING REQUEST =====");
            System.out.println("Type: " + event.getClass().getSimpleName());
            System.out.println("Is Prioritized? " + event.isPrioritized());
            System.out.println("Mandatory Guests: " + event.getMandatoryGuestEmails());
            System.out.println("Normal Guests: " + event.getGuestEmails());
            System.out.println("====================================");

            if (event.getOrganizer() == null || !userRepository.existsById(event.getOrganizer().getId())) {
                return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of(
                        "message", "Error: Organizer not found."
                ));
            }

            Map<String, Object> validation = meetingManager.validateEvent(event);
            String action = (String) validation.get("action");

            if ("SAVE".equals(action)) {
                Event savedEvent = meetingManager.addEvent(event);
                return ResponseEntity.ok(Map.of(
                        "message", "Success",
                        "action", "SAVED",
                        "event", savedEvent
                ));
            }

            if ("CONFIRM_REPLACE".equals(action)) {
                return ResponseEntity.status(HttpStatus.CONFLICT).body(validation);
            }

            return ResponseEntity.status(HttpStatus.CONFLICT).body(validation);

        } catch (ScheduleConflictException e) {
            return ResponseEntity.status(HttpStatus.CONFLICT).body(Map.of(
                    "message", "Conflict",
                    "action", "REJECT",
                    "error", e.getMessage()
            ));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(Map.of(
                    "message", e.getMessage(),
                    "action", "REJECT"
            ));
        }
    }

    @PostMapping("/auto-adjust")
    public ResponseEntity<?> autoAdjust(@RequestBody Event event,
                                        @RequestParam(defaultValue = "7") int lookAheadDays,
                                        @RequestParam(defaultValue = "5") int maxAlternatives) {
        try {
            if (event.getOrganizer() == null || !userRepository.existsById(event.getOrganizer().getId())) {
                return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of(
                        "message", "Error: Organizer not found."
                ));
            }

            Map<String, Object> options = meetingManager.findAutoAdjustOptions(event, lookAheadDays, maxAlternatives);
            return ResponseEntity.ok(options);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(Map.of(
                    "message", e.getMessage(),
                    "action", "REJECT"
            ));
        }
    }

    /**
     * Second step:
     * Frontend calls this only after user confirms replacement.
     */
    @PostMapping("/schedule/confirm-replace")
    public ResponseEntity<?> confirmReplace(@RequestBody Event event) {
        try {
            if (event.getOrganizer() == null || !userRepository.existsById(event.getOrganizer().getId())) {
                return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of(
                        "message", "Error: Organizer not found."
                ));
            }

            Event savedEvent = meetingManager.confirmAndReplace(event);

            return ResponseEntity.ok(Map.of(
                    "message", "Success",
                    "action", "REPLACED",
                    "event", savedEvent
            ));
        } catch (ScheduleConflictException e) {
            return ResponseEntity.status(HttpStatus.CONFLICT).body(Map.of(
                    "message", "Conflict",
                    "action", "REJECT",
                    "error", e.getMessage()
            ));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(Map.of(
                    "message", e.getMessage(),
                    "action", "REJECT"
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
     */
    @GetMapping("/all")
    public List<Event> getAllMeetings() {
        return eventRepository.findAll();
    }

    // THIS IS THE FLAWLESS ENDPOINT YOUR TEAM BUILT
    @GetMapping("/requests/{userId}")
    public ResponseEntity<?> getPendingMeetingRequests(@PathVariable Long userId) {
        if (!userRepository.existsById(userId)) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of(
                    "message", "User not found"
            ));
        }

        List<Event> requestedEvents = eventParticipantRepository
                .findByUserIdAndResponseState(userId, MeetingState.PENDING)
                .stream()
                .map(participant -> participant.getEvent())
                .filter(event -> event != null)
                .collect(Collectors.toList());

        return ResponseEntity.ok(requestedEvents);
    }

    /**
     * Endpoint for guests to Accept or Reject pending meeting invitations.
     * Expects a URL like: POST /meetings/requests/2/respond/5?action=CONFIRMED
     */
    @PostMapping("/requests/{userId}/respond/{eventId}")
    public ResponseEntity<?> respondToInvitation(
            @PathVariable Long userId,
            @PathVariable Long eventId,
            @RequestParam String action) {
        
        try {
            meetingManager.respondToInvitation(userId, eventId, action);
            return ResponseEntity.ok(Map.of(
                    "message", "Successfully updated invitation status to " + action
            ));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of(
                    "error", e.getMessage()
            ));
        }
    }

    
    @GetMapping("/confirmed/{userId}")
    public ResponseEntity<?> getConfirmedGuestMeetings(@PathVariable Long userId) {
        if (!userRepository.existsById(userId)) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of(
                    "message", "User not found"
            ));
        }

        List<Event> confirmedEvents = eventParticipantRepository
                .findByUserIdAndResponseState(userId, MeetingState.CONFIRMED)
                .stream()
                .map(participant -> participant.getEvent())
                .filter(event -> event != null)
                .collect(Collectors.toList());

        return ResponseEntity.ok(confirmedEvents);
    }
}
package com.teamlinkk.scheduler.controller;

import java.time.LocalDateTime;
import java.util.ArrayList;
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
import com.teamlinkk.scheduler.models.EventParticipant;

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

            return ResponseEntity.status(HttpStatus.CONFLICT).body(validation);

        } catch (ScheduleConflictException e) {
            return ResponseEntity.status(HttpStatus.CONFLICT).body(Map.of(
                    "message", "Conflict", "action", "REJECT", "error", e.getMessage()
            ));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(Map.of(
                    "message", e.getMessage() != null ? e.getMessage() : "Unknown Error", "action", "REJECT"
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
                return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("message", "Error: Organizer not found."));
            }
            Event savedEvent = meetingManager.confirmAndReplace(event);
            return ResponseEntity.ok(Map.of("message", "Success", "action", "REPLACED", "event", savedEvent));
        } catch (ScheduleConflictException e) {
            return ResponseEntity.status(HttpStatus.CONFLICT).body(Map.of(
                    "message", "Conflict", "action", "REJECT", "error", e.getMessage()
            ));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(Map.of("message", e.getMessage() != null ? e.getMessage() : "Error", "action", "REJECT"));
        }
    }

    @DeleteMapping("/cancel/{id}")
    public ResponseEntity<?> cancelMeeting(@PathVariable long id) {
        try {
            meetingManager.cancelMeeting(id);
            return ResponseEntity.ok(Map.of("message", "Meeting canceled successfully"));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("message", "Meeting not found", "error", e.getMessage() != null ? e.getMessage() : "Error"));
        }
    }

    public record NewMeetingRequest(long organizerId, LocalDateTime startTime, LocalDateTime endTime) {}

    @GetMapping("/all")
    public List<Event> getAllMeetings() {
        return eventRepository.findAll();
    }

    @GetMapping("/requests/{userId}")
    public ResponseEntity<?> getPendingMeetingRequests(@PathVariable Long userId) {
        if (!userRepository.existsById(userId)) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("message", "User not found"));
        }
        List<Event> requestedEvents = eventParticipantRepository
                .findByUserIdAndResponseState(userId, MeetingState.PENDING)
                .stream().map(participant -> participant.getEvent()).filter(event -> event != null)
                .collect(Collectors.toList());
        return ResponseEntity.ok(requestedEvents);
    }

    @PostMapping("/requests/{userId}/respond/{eventId}")
    public ResponseEntity<?> respondToInvitation(
            @PathVariable Long userId,
            @PathVariable Long eventId,
            @RequestParam String action) {
        try {
            meetingManager.respondToInvitation(userId, eventId, action);
            return ResponseEntity.ok(Map.of("message", "Successfully updated invitation status to " + action));
        } catch (Exception e) {
            e.printStackTrace(); 
            String errorMsg = e.getMessage() != null ? e.getMessage() : "Backend crashed silently";
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(Map.of("error", errorMsg));
        }
    }

    @GetMapping("/confirmed/{userId}")
    public ResponseEntity<?> getConfirmedGuestMeetings(@PathVariable Long userId) {
        if (!userRepository.existsById(userId)) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("message", "User not found"));
        }
        List<Event> confirmedEvents = eventParticipantRepository
                .findByUserIdAndResponseState(userId, MeetingState.CONFIRMED)
                .stream().map(participant -> participant.getEvent()).filter(event -> event != null)
                .collect(Collectors.toList());
        return ResponseEntity.ok(confirmedEvents);
    }

    public record CounterProposalRequest(LocalDateTime newStart, LocalDateTime newEnd) {}

    @PostMapping("/requests/{userId}/propose/{eventId}")
    public ResponseEntity<?> proposeNewTime(
            @PathVariable Long userId,
            @PathVariable Long eventId,
            @RequestBody CounterProposalRequest request) {
        try {
            meetingManager.proposeNewTime(userId, eventId, request.newStart(), request.newEnd());
            return ResponseEntity.ok(Map.of("message", "Counter-proposal submitted successfully."));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(Map.of("error", e.getMessage() != null ? e.getMessage() : "Error"));
        }
    }

    @PostMapping("/requests/{organizerId}/accept-proposal/{eventId}/guest/{guestId}")
    public ResponseEntity<?> acceptCounterProposal(
            @PathVariable Long organizerId,
            @PathVariable Long eventId,
            @PathVariable Long guestId) {
        try {
            meetingManager.acceptCounterProposal(organizerId, eventId, guestId);
            return ResponseEntity.ok(Map.of("message", "Counter-proposal accepted."));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(Map.of("error", e.getMessage() != null ? e.getMessage() : "Error"));
        }
    }

    @GetMapping("/proposals/{organizerId}")
    public ResponseEntity<?> getCounterProposals(@PathVariable Long organizerId) {
        if (!userRepository.existsById(organizerId)) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("message", "User not found"));
        }
        
        List<EventParticipant> proposals = eventParticipantRepository
                .findByEvent_Organizer_IdAndResponseState(organizerId, MeetingState.RESCHEDULE_REQUIRED);
        
        List<Map<String, Object>> response = proposals.stream().map(p -> {
            Map<String, Object> map = new java.util.HashMap<>();
            map.put("participantId", p.getId());
            map.put("eventId", p.getEvent().getId());
            map.put("eventTitle", p.getEvent().getTitle());
            map.put("guestId", p.getUser().getId());
            map.put("guestName", p.getUser().getName());
            map.put("proposedStart", p.getProposedStartTime());
            map.put("proposedEnd", p.getProposedEndTime());
            return map;
        }).collect(Collectors.toList());

        return ResponseEntity.ok(response);
    }

    @GetMapping("/alerts/{userId}")
    public ResponseEntity<?> getAlerts(@PathVariable Long userId) {
        List<EventParticipant> rejectedByGuests = eventParticipantRepository
                .findByEvent_Organizer_IdAndResponseState(userId, MeetingState.REJECTED);
        
        List<EventParticipant> cancelledByOrganizer = eventParticipantRepository
                .findByUserIdAndResponseState(userId, MeetingState.CANCELLED);

        List<Map<String, Object>> alerts = new ArrayList<>();
        
        for (EventParticipant p : rejectedByGuests) {
            alerts.add(Map.of(
                "id", p.getId(), 
                "message", "Guest " + p.getUser().getName() + " rejected your meeting: " + p.getEvent().getTitle()
            ));
        }
        
        for (EventParticipant p : cancelledByOrganizer) {
            alerts.add(Map.of(
                "id", p.getId(),
                "message", "Organizer " + p.getEvent().getOrganizer().getName() + " cancelled the meeting / denied your proposed time: " + p.getEvent().getTitle()
            ));
        }

        return ResponseEntity.ok(alerts);
    }

    @DeleteMapping("/alerts/dismiss/{participantId}")
    public ResponseEntity<?> dismissAlert(@PathVariable Long participantId) {
        eventParticipantRepository.deleteById(participantId);
        return ResponseEntity.ok(Map.of("message", "Alert dismissed"));
    }
}
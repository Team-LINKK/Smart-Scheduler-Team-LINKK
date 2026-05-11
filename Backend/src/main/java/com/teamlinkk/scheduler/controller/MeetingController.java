package com.teamlinkk.scheduler.controller;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.teamlinkk.scheduler.engine.SchedulingFacade;
import com.teamlinkk.scheduler.enums.MeetingState;
import com.teamlinkk.scheduler.exception.ScheduleConflictException;
import com.teamlinkk.scheduler.models.Event;
import com.teamlinkk.scheduler.models.EventParticipant;
import com.teamlinkk.scheduler.models.GroupMeeting;
import com.teamlinkk.scheduler.models.OneOnOneMeeting;
import com.teamlinkk.scheduler.models.TimeSlot;
import com.teamlinkk.scheduler.models.User;

@RestController
@RequestMapping("/meetings")
@CrossOrigin(origins = "http://localhost:5173")
public class MeetingController {

    private final SchedulingFacade facade;

    public MeetingController(SchedulingFacade facade) {
        this.facade = facade;
    }

    @GetMapping("/history/{eventId}")
    public ResponseEntity<?> getMeetingHistory(@PathVariable Long eventId) {
        if (!facade.eventExists(eventId)) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(Map.of("message", "Event not found"));
        }
        return ResponseEntity.ok(facade.getHistoryForEvent(eventId));
    }

    @GetMapping("/history/user/{userId}")
    public ResponseEntity<?> getUserHistory(@PathVariable Long userId) {
        if (!facade.userExists(userId)) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(Map.of("message", "User not found"));
        }
        return ResponseEntity.ok(facade.getHistoryByUser(userId));
    }

    // ==========================================
    // --- SMART DTO CONVERTER ENGINE ---
    // ==========================================
    
    private void populateParticipantMaps(Map<Long, List<String>> guestMap, Map<Long, List<String>> mandatoryMap) {
        List<EventParticipant> allParticipants = facade.findAllParticipants();
        for (EventParticipant p : allParticipants) {
            if (p.getEvent() != null && p.getUser() != null) {
                Long eventId = p.getEvent().getId();
                guestMap.computeIfAbsent(eventId, k -> new ArrayList<>()).add(p.getUser().getEmail());
                
                if (p.isMandatory()) {
                    mandatoryMap.computeIfAbsent(eventId, k -> new ArrayList<>()).add(p.getUser().getEmail());
                }
            }
        }
    }

    private Map<String, Object> toEventDTO(Event event, Map<Long, List<String>> guestMap, Map<Long, List<String>> mandatoryMap, boolean isPending) {
        Map<String, Object> dto = new HashMap<>();
        dto.put("id", event.getId());
        dto.put("title", event.getTitle());
        dto.put("description", event.getDescription());
        dto.put("startTime", event.getStartTime());
        dto.put("endTime", event.getEndTime());
        dto.put("priority", event.getPriority());
        dto.put("status", event.getStatus());
        dto.put("proposedStartTime", event.getProposedStartTime());
        dto.put("proposedEndTime", event.getProposedEndTime());
        dto.put("_isPendingRequest", isPending);
        
        // 👇 THE MISSING LINK: Tell React this is a recurring event!
        dto.put("parentRecurringId", event.getParentRecurringId());
        
        // SAFELY package the organizer to prevent infinite JSON loops!
        if (event.getOrganizer() != null) {
            Map<String, Object> orgDTO = new HashMap<>();
            orgDTO.put("id", event.getOrganizer().getId());
            orgDTO.put("name", event.getOrganizer().getName());
            orgDTO.put("email", event.getOrganizer().getEmail());
            dto.put("organizer", orgDTO);
        } else {
            dto.put("organizer", null);
        }
        
        // Attach the emails!
        List<String> emails = guestMap.getOrDefault(event.getId(), new ArrayList<>());
        dto.put("guestEmails", emails);
        
        List<String> mandatory = mandatoryMap.getOrDefault(event.getId(), new ArrayList<>());
        dto.put("mandatoryGuestEmails", mandatory);
        
        if (event instanceof OneOnOneMeeting) {
            dto.put("eventType", "ONE_ON_ONE");
        } else if (event instanceof GroupMeeting) {
            dto.put("eventType", "GROUP");
        } else {
            dto.put("eventType", "PERSONAL");
        }

        return dto;
    }

    // ==========================================
    // --- GET ENDPOINTS ---
    // ==========================================

    @GetMapping("/requests/{userId}/check-conflict/{eventId}")
    public ResponseEntity<?> checkAcceptanceConflict(
            @PathVariable Long userId,
            @PathVariable Long eventId) {

        if (!facade.userExists(userId)) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("message", "User not found"));
        }

        Event event = facade.findEvent(eventId)
                .orElseThrow(() -> new IllegalArgumentException("Event not found"));

        List<Event> organizerConflicts = facade.findOverlappingEvents(
                userId, event.getStartTime(), event.getEndTime());

        List<Event> guestConflicts = facade.findOverlappingGuestEvents(
                userId, event.getStartTime(), event.getEndTime());

        // Merge, exclude the event being accepted itself
        List<Map<String, Object>> conflicts = new java.util.ArrayList<>();
        for (Event e : organizerConflicts) {
            if (e.getId() != eventId) {
                conflicts.add(Map.of(
                    "id", e.getId(),
                    "title", e.getTitle(),
                    "startTime", e.getStartTime().toString(),
                    "endTime", e.getEndTime().toString()
                ));
            }
        }
        for (Event e : guestConflicts) {
            if (e.getId() != eventId) {
                conflicts.add(Map.of(
                    "id", e.getId(),
                    "title", e.getTitle(),
                    "startTime", e.getStartTime().toString(),
                    "endTime", e.getEndTime().toString()
                ));
            }
        }

        if (conflicts.isEmpty()) {
            return ResponseEntity.ok(Map.of("hasConflict", false));
        }

        return ResponseEntity.ok(Map.of(
            "hasConflict", true,
            "conflicts", conflicts
        ));
    }

    @GetMapping("/all")
    public ResponseEntity<?> getAllMeetings() {
        Map<Long, List<String>> guestMap = new HashMap<>();
        Map<Long, List<String>> mandatoryMap = new HashMap<>();
        populateParticipantMaps(guestMap, mandatoryMap);
        List<Map<String, Object>> dtos = facade.findAllEvents().stream()
                .map(event -> toEventDTO(event, guestMap, mandatoryMap, false))
                .collect(Collectors.toList());
                
        return ResponseEntity.ok(dtos);
    }

    @GetMapping("/organized/{userId}")
    public ResponseEntity<?> getOrganizedMeetings(@PathVariable Long userId) {
        if (!facade.userExists(userId)) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("message", "User not found"));
        }
        Map<Long, List<String>> guestMap = new HashMap<>();
        Map<Long, List<String>> mandatoryMap = new HashMap<>();
        populateParticipantMaps(guestMap, mandatoryMap);

        List<Map<String, Object>> dtos = facade.findAllEvents().stream()
                .filter(event -> event.getOrganizer() != null && event.getOrganizer().getId() == userId)
                .map(event -> toEventDTO(event, guestMap, mandatoryMap, false))
                .collect(Collectors.toList());
                
        return ResponseEntity.ok(dtos);
    }

    @GetMapping("/requests/{userId}")
    public ResponseEntity<?> getPendingMeetingRequests(@PathVariable Long userId) {
        if (!facade.userExists(userId)) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("message", "User not found"));
        }

        Map<Long, List<String>> guestMap = new HashMap<>();
        Map<Long, List<String>> mandatoryMap = new HashMap<>();
        populateParticipantMaps(guestMap, mandatoryMap);

        List<Map<String, Object>> requestedEvents = facade
                .findParticipantsByUserAndState(userId, MeetingState.PENDING)
                .stream()
                .filter(p -> p.getEvent() != null)
                .map(p -> {
                    Map<String, Object> dto = toEventDTO(p.getEvent(), guestMap, mandatoryMap, true);
                    dto.put("_isMandatory", p.isMandatory());
                    return dto;
                })
                .collect(Collectors.toList());
                
        return ResponseEntity.ok(requestedEvents);
    }

    @GetMapping("/confirmed/{userId}")
    public ResponseEntity<?> getConfirmedGuestMeetings(@PathVariable Long userId) {
        if (!facade.userExists(userId)) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("message", "User not found"));
        }

        Map<Long, List<String>> guestMap = new HashMap<>();
        Map<Long, List<String>> mandatoryMap = new HashMap<>();
        populateParticipantMaps(guestMap, mandatoryMap);
        List<MeetingState> activeStates = List.of(MeetingState.CONFIRMED, MeetingState.PROPOSED, MeetingState.RESCHEDULE_REQUIRED);

        List<Map<String, Object>> confirmedEvents = facade
                .findParticipantsByUserAndStates(userId, activeStates)
                .stream().map(EventParticipant::getEvent).filter(event -> event != null)
                .map(event -> toEventDTO(event, guestMap, mandatoryMap, false))
                .collect(Collectors.toList());
                    
        return ResponseEntity.ok(confirmedEvents);
    }

    @GetMapping("/on-hold/{userId}")
    public ResponseEntity<?> getOnHoldMeetings(@PathVariable Long userId) {
        if (!facade.userExists(userId)) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("message", "User not found"));
        }

        Map<Long, List<String>> guestMap = new HashMap<>();
        Map<Long, List<String>> mandatoryMap = new HashMap<>();
        populateParticipantMaps(guestMap, mandatoryMap);

        List<Map<String, Object>> onHoldEvents = facade
                .findParticipantsByUserAndState(userId, MeetingState.ON_HOLD)
                .stream()
                .map(EventParticipant::getEvent)
                .filter(event -> event != null && event.getStatus() != MeetingState.CANCELLED)
                .map(event -> {
                    Map<String, Object> dto = toEventDTO(event, guestMap, mandatoryMap, false);
                    dto.put("_isOnHold", true);

                    List<EventParticipant> allParticipants = facade.findParticipantsByEventId(event.getId());
                    long pendingMandatoryCount = allParticipants.stream()
                            .filter(EventParticipant::isMandatory)
                            .filter(p -> p.getResponseState() == MeetingState.PENDING
                                    || p.getResponseState() == MeetingState.RESCHEDULE_REQUIRED)
                            .count();
                    long totalMandatoryCount = allParticipants.stream()
                            .filter(EventParticipant::isMandatory)
                            .count();

                    dto.put("_pendingMandatoryCount", pendingMandatoryCount);
                    dto.put("_totalMandatoryCount", totalMandatoryCount);
                    dto.put("_onHoldMessage",
                            "This meeting is waiting for " + pendingMandatoryCount + " of " +
                            totalMandatoryCount + " mandatory participant(s) to confirm.");
                    return dto;
                })
                .collect(Collectors.toList());

        return ResponseEntity.ok(onHoldEvents);
    }

    @GetMapping("/renegotiating/{userId}")
    public ResponseEntity<?> getRenegotiatingMeetings(@PathVariable Long userId) {
        if (!facade.userExists(userId)) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("message", "User not found"));
        }

        Map<Long, List<String>> guestMap = new HashMap<>();
        Map<Long, List<String>> mandatoryMap = new HashMap<>();
        populateParticipantMaps(guestMap, mandatoryMap);

        List<EventParticipant> renegotiating = facade
                .findParticipantsByUserAndState(userId, MeetingState.RESCHEDULE_REQUIRED);

        List<Map<String, Object>> result = new ArrayList<>();
        for (EventParticipant p : renegotiating) {
            if (p.getEvent() == null) continue;
            Event event = facade.findEvent(p.getEvent().getId())
                    .orElse(null);
            if (event == null) continue;

            Map<String, Object> dto = toEventDTO(event, guestMap, mandatoryMap, false);
            dto.put("_isRenegotiating", true);
            dto.put("_isMandatoryVoter", p.isMandatory());
            dto.put("_proposedStartTime", event.getProposedStartTime());
            dto.put("_proposedEndTime", event.getProposedEndTime());

            List<EventParticipant> allP = facade.findParticipantsByEventId(event.getId());
            allP.stream()
                .filter(ep -> ep.getResponseState() == MeetingState.PROPOSED)
                .findFirst()
                .ifPresent(proposer -> dto.put("_proposedBy", proposer.getUser().getName()));

            result.add(dto);
        }

        return ResponseEntity.ok(result);
    }

    // ==========================================
    // --- SCHEDULE / PROPOSAL LOGIC ---
    // ==========================================

    @PostMapping("/check-availability")
    public ResponseEntity<String> checkAvailability(@RequestBody NewMeetingRequest request) {
        User organizer = facade.findUser(request.organizerId()).orElse(null);
        if (organizer == null) return ResponseEntity.badRequest().body("Organizer not found");

        LocalDateTime start = request.startTime();
        LocalDateTime end = request.endTime();
        TimeSlot timeSlot = new TimeSlot(start, end);

        boolean available = facade.checkAvailability(organizer, timeSlot);
        String result = available ? "AVAILABLE" : "NOT_AVAILABLE";
        return ResponseEntity.ok(result);
    }

    @PostMapping("/schedule")
    public ResponseEntity<?> schedule(@RequestBody Event event) {
        try {
            if (event.getOrganizer() == null || !facade.userExists(event.getOrganizer().getId())) {
                return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("message", "Error: Organizer not found."));
            }

            Map<String, Object> validation = facade.validateEvent(event);
            String action = (String) validation.get("action");

            if ("SAVE".equals(action)) {
                Event savedEvent = facade.addEvent(event);
                return ResponseEntity.ok(Map.of("message", "Success", "action", "SAVED", "event", savedEvent));
            }

            return ResponseEntity.status(HttpStatus.CONFLICT).body(validation);

        } catch (ScheduleConflictException e) {
            return ResponseEntity.status(HttpStatus.CONFLICT).body(Map.of("message", "Conflict", "action", "REJECT", "error", e.getMessage()));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(Map.of("message", e.getMessage() != null ? e.getMessage() : "Unknown Error", "action", "REJECT"));
        }
    }

    @PostMapping("/auto-adjust")
    public ResponseEntity<?> autoAdjust(@RequestBody Event event,
                                        @RequestParam(defaultValue = "7") int lookAheadDays,
                                        @RequestParam(defaultValue = "5") int maxAlternatives) {
        try {
            if (event.getOrganizer() == null || !facade.userExists(event.getOrganizer().getId())) {
                return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("message", "Error: Organizer not found."));
            }

            Map<String, Object> options = facade.findAutoAdjustOptions(event, lookAheadDays, maxAlternatives);
            return ResponseEntity.ok(options);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(Map.of("message", e.getMessage(), "action", "REJECT"));
        }
    }

    @PostMapping("/schedule/confirm-replace")
    public ResponseEntity<?> confirmReplace(@RequestBody Event event) {
        try {
            if (event.getOrganizer() == null || !facade.userExists(event.getOrganizer().getId())) {
                return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("message", "Error: Organizer not found."));
            }
            Event savedEvent = facade.confirmAndReplace(event);
            return ResponseEntity.ok(Map.of("message", "Success", "action", "REPLACED", "event", savedEvent));
        } catch (ScheduleConflictException e) {
            return ResponseEntity.status(HttpStatus.CONFLICT).body(Map.of("message", "Conflict", "action", "REJECT", "error", e.getMessage()));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(Map.of("message", e.getMessage() != null ? e.getMessage() : "Error", "action", "REJECT"));
        }
    }

    @DeleteMapping("/cancel/{id}")
    public ResponseEntity<?> cancelMeeting(@PathVariable long id) {
        try {
            facade.cancelMeeting(id);
            return ResponseEntity.ok(Map.of("message", "Meeting canceled successfully"));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("message", "Meeting not found", "error", e.getMessage() != null ? e.getMessage() : "Error"));
        }
    }

    public record NewMeetingRequest(long organizerId, LocalDateTime startTime, LocalDateTime endTime) {}

    @PostMapping("/requests/{userId}/respond/{eventId}")
    public ResponseEntity<?> respondToInvitation(
            @PathVariable Long userId,
            @PathVariable Long eventId,
            @RequestParam String action) {
        try {
            // Find the specific event the user clicked on
            Event currentEvent = facade.findEvent(eventId).orElse(null);

            if (currentEvent != null && currentEvent.getParentRecurringId() != null) {
                List<Event> seriesEvents = facade.findAllByParentRecurringId(currentEvent.getParentRecurringId());
                for (Event e : seriesEvents) {
                    try {
                        facade.respondToInvitation(userId, e.getId(), action);
                    } catch (Exception ignored) {
                    }
                }
            } else {
                facade.respondToInvitation(userId, eventId, action);
            }
            
            return ResponseEntity.ok(Map.of("message", "Successfully updated invitation status to " + action));
        } catch (Exception e) {
            e.printStackTrace(); 
            String errorMsg = e.getMessage() != null ? e.getMessage() : "Backend crashed silently";
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(Map.of("error", errorMsg));
        }
    }

    public record CounterProposalRequest(LocalDateTime newStart, LocalDateTime newEnd) {}

    @PostMapping("/requests/{userId}/propose/{eventId}")
    public ResponseEntity<?> proposeNewTime(
            @PathVariable Long userId,
            @PathVariable Long eventId,
            @RequestBody CounterProposalRequest request) {
        try {
            facade.proposeNewTime(userId, eventId, request.newStart(), request.newEnd());
            return ResponseEntity.ok(Map.of("message", "Counter-proposal submitted successfully."));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(Map.of("error", e.getMessage() != null ? e.getMessage() : "Error"));
        }
    }

    public record ProposalVoteRequest(String vote) {}

    @PostMapping("/proposals/{eventId}/vote/{userId}")
    public ResponseEntity<?> voteOnProposal(
            @PathVariable Long eventId,
            @PathVariable Long userId,
            @RequestBody ProposalVoteRequest request) {
        try {
            facade.voteOnProposal(userId, eventId, request.vote());
            return ResponseEntity.ok(Map.of("message", "Vote recorded: " + request.vote()));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(Map.of("error", e.getMessage() != null ? e.getMessage() : "Error"));
        }
    }

    @PostMapping("/requests/{organizerId}/accept-proposal/{eventId}/guest/{guestId}")
    public ResponseEntity<?> acceptCounterProposal(
            @PathVariable Long organizerId,
            @PathVariable Long eventId,
            @PathVariable Long guestId) {
        try {
            facade.acceptCounterProposal(organizerId, eventId, guestId);
            return ResponseEntity.ok(Map.of("message", "Counter-proposal accepted."));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(Map.of("error", e.getMessage() != null ? e.getMessage() : "Error"));
        }
    }

    @GetMapping("/proposals/{organizerId}")
    public ResponseEntity<?> getCounterProposals(@PathVariable Long organizerId) {
        if (!facade.userExists(organizerId)) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("message", "User not found"));
        }

        List<EventParticipant> proposals = facade
                .findParticipantsByOrganizerAndState(organizerId, MeetingState.PROPOSED);
        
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
        List<EventParticipant> rejectedByGuests = facade
                .findParticipantsByOrganizerAndState(userId, MeetingState.REJECTED);

        List<EventParticipant> cancelledByOrganizer = facade
                .findParticipantsByUserAndState(userId, MeetingState.CANCELLED);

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
        facade.deleteParticipant(participantId);
        return ResponseEntity.ok(Map.of("message", "Alert dismissed"));
    }
}
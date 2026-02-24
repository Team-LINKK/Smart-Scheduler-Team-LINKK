package com.agendamanager.controller;

import com.agendamanager.entity.EventParticipants;
import com.agendamanager.service.EventParticipantsService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

/**
 * REST Controller for EventParticipants operations
 * 
 * Provides endpoints for managing user-event relationships and priorities.
 * Base URL: /api/participations
 */
@RestController
@RequestMapping("/api/participations")
@CrossOrigin(origins = "*")
public class EventParticipantsController {

    private final EventParticipantsService eventParticipantsService;

    @Autowired
    public EventParticipantsController(EventParticipantsService eventParticipantsService) {
        this.eventParticipantsService = eventParticipantsService;
    }

    /**
     * Add a user to an event with priorities
     * POST /api/participations
     * Body: { "userId": 1, "eventId": 1, "userPriority": 8, "eventPriority": 7 }
     */
    @PostMapping
    public ResponseEntity<EventParticipants> addParticipant(@RequestBody Map<String, Object> request) {
        try {
            Long userId = Long.valueOf(request.get("userId").toString());
            Long eventId = Long.valueOf(request.get("eventId").toString());
            Integer userPriority = Integer.valueOf(request.get("userPriority").toString());
            Integer eventPriority = Integer.valueOf(request.get("eventPriority").toString());

            EventParticipants participation = eventParticipantsService.addParticipant(
                    userId, eventId, userPriority, eventPriority);
            return new ResponseEntity<>(participation, HttpStatus.CREATED);
        } catch (IllegalArgumentException e) {
            return new ResponseEntity<>(null, HttpStatus.BAD_REQUEST);
        }
    }

    /**
     * Get a specific participation
     * GET /api/participations/{userId}/{eventId}
     */
    @GetMapping("/{userId}/{eventId}")
    public ResponseEntity<EventParticipants> getParticipation(
            @PathVariable Long userId, @PathVariable Long eventId) {
        return eventParticipantsService.getParticipation(userId, eventId)
                .map(participation -> new ResponseEntity<>(participation, HttpStatus.OK))
                .orElse(new ResponseEntity<>(HttpStatus.NOT_FOUND));
    }

    /**
     * Get all events for a user
     * GET /api/participations/user/{userId}
     */
    @GetMapping("/user/{userId}")
    public ResponseEntity<List<EventParticipants>> getUserEvents(@PathVariable Long userId) {
        List<EventParticipants> events = eventParticipantsService.getUserEvents(userId);
        return new ResponseEntity<>(events, HttpStatus.OK);
    }

    /**
     * Get all participants for an event
     * GET /api/participations/event/{eventId}
     */
    @GetMapping("/event/{eventId}")
    public ResponseEntity<List<EventParticipants>> getEventParticipants(@PathVariable Long eventId) {
        List<EventParticipants> participants = eventParticipantsService.getEventParticipants(eventId);
        return new ResponseEntity<>(participants, HttpStatus.OK);
    }

    /**
     * Get user's high priority events
     * GET /api/participations/user/{userId}/high-priority?threshold={threshold}
     */
    @GetMapping("/user/{userId}/high-priority")
    public ResponseEntity<List<EventParticipants>> getHighPriorityEventsForUser(
            @PathVariable Long userId, @RequestParam(defaultValue = "7") Integer threshold) {
        List<EventParticipants> events = eventParticipantsService.getHighPriorityEventsForUser(userId, threshold);
        return new ResponseEntity<>(events, HttpStatus.OK);
    }

    /**
     * Get event's high priority participants
     * GET /api/participations/event/{eventId}/high-priority?threshold={threshold}
     */
    @GetMapping("/event/{eventId}/high-priority")
    public ResponseEntity<List<EventParticipants>> getHighPriorityParticipantsForEvent(
            @PathVariable Long eventId, @RequestParam(defaultValue = "7") Integer threshold) {
        List<EventParticipants> participants = eventParticipantsService.getHighPriorityParticipantsForEvent(eventId, threshold);
        return new ResponseEntity<>(participants, HttpStatus.OK);
    }

    /**
     * Get user's events within a time range
     * GET /api/participations/user/{userId}/range?start={startTime}&end={endTime}
     */
    @GetMapping("/user/{userId}/range")
    public ResponseEntity<List<EventParticipants>> getUserEventsInTimeRange(
            @PathVariable Long userId,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime start,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime end) {
        List<EventParticipants> events = eventParticipantsService.getUserEventsInTimeRange(userId, start, end);
        return new ResponseEntity<>(events, HttpStatus.OK);
    }

    /**
     * Get conflicting events for a user
     * GET /api/participations/user/{userId}/conflicts?start={startTime}&end={endTime}
     */
    @GetMapping("/user/{userId}/conflicts")
    public ResponseEntity<List<EventParticipants>> getConflictingEventsForUser(
            @PathVariable Long userId,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime start,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime end) {
        List<EventParticipants> conflicts = eventParticipantsService.getConflictingEventsForUser(userId, start, end);
        return new ResponseEntity<>(conflicts, HttpStatus.OK);
    }

    /**
     * Resolve conflicts for a new event
     * GET /api/participations/user/{userId}/resolve-conflicts?start={start}&end={end}&priority={priority}
     */
    @GetMapping("/user/{userId}/resolve-conflicts")
    public ResponseEntity<List<EventParticipants>> resolveConflicts(
            @PathVariable Long userId,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime start,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime end,
            @RequestParam Integer priority) {
        List<EventParticipants> resolvable = eventParticipantsService.resolveConflicts(userId, start, end, priority);
        return new ResponseEntity<>(resolvable, HttpStatus.OK);
    }

    /**
     * Get user's events sorted by combined priority
     * GET /api/participations/user/{userId}/sorted-by-priority
     */
    @GetMapping("/user/{userId}/sorted-by-priority")
    public ResponseEntity<List<EventParticipants>> getUserEventsSortedByPriority(@PathVariable Long userId) {
        List<EventParticipants> events = eventParticipantsService.getUserEventsSortedByPriority(userId);
        return new ResponseEntity<>(events, HttpStatus.OK);
    }

    /**
     * Get user's events by status
     * GET /api/participations/user/{userId}/status/{status}
     */
    @GetMapping("/user/{userId}/status/{status}")
    public ResponseEntity<List<EventParticipants>> getUserEventsByStatus(
            @PathVariable Long userId, @PathVariable String status) {
        List<EventParticipants> events = eventParticipantsService.getUserEventsByStatus(userId, status);
        return new ResponseEntity<>(events, HttpStatus.OK);
    }

    /**
     * Update participation priorities
     * PUT /api/participations/{userId}/{eventId}/priorities
     * Body: { "userPriority": 9, "eventPriority": 8 }
     */
    @PutMapping("/{userId}/{eventId}/priorities")
    public ResponseEntity<EventParticipants> updatePriorities(
            @PathVariable Long userId, @PathVariable Long eventId,
            @RequestBody Map<String, Integer> priorities) {
        try {
            Integer userPriority = priorities.get("userPriority");
            Integer eventPriority = priorities.get("eventPriority");
            
            EventParticipants updated = eventParticipantsService.updatePriorities(
                    userId, eventId, userPriority, eventPriority);
            return new ResponseEntity<>(updated, HttpStatus.OK);
        } catch (IllegalArgumentException e) {
            return new ResponseEntity<>(null, HttpStatus.BAD_REQUEST);
        }
    }

    /**
     * Update participation status
     * PUT /api/participations/{userId}/{eventId}/status
     * Body: { "status": "accepted" }
     */
    @PutMapping("/{userId}/{eventId}/status")
    public ResponseEntity<EventParticipants> updateStatus(
            @PathVariable Long userId, @PathVariable Long eventId,
            @RequestBody Map<String, String> statusMap) {
        try {
            String status = statusMap.get("status");
            EventParticipants updated = eventParticipantsService.updateStatus(userId, eventId, status);
            return new ResponseEntity<>(updated, HttpStatus.OK);
        } catch (IllegalArgumentException e) {
            return new ResponseEntity<>(null, HttpStatus.BAD_REQUEST);
        }
    }

    /**
     * Remove a user from an event
     * DELETE /api/participations/{userId}/{eventId}
     */
    @DeleteMapping("/{userId}/{eventId}")
    public ResponseEntity<Void> removeParticipant(@PathVariable Long userId, @PathVariable Long eventId) {
        try {
            eventParticipantsService.removeParticipant(userId, eventId);
            return new ResponseEntity<>(HttpStatus.NO_CONTENT);
        } catch (IllegalArgumentException e) {
            return new ResponseEntity<>(HttpStatus.NOT_FOUND);
        }
    }

    /**
     * Get average user priority for an event
     * GET /api/participations/event/{eventId}/average-user-priority
     */
    @GetMapping("/event/{eventId}/average-user-priority")
    public ResponseEntity<Double> getAverageUserPriorityForEvent(@PathVariable Long eventId) {
        Double average = eventParticipantsService.getAverageUserPriorityForEvent(eventId);
        return new ResponseEntity<>(average != null ? average : 0.0, HttpStatus.OK);
    }

    /**
     * Get average event priority for a user
     * GET /api/participations/user/{userId}/average-event-priority
     */
    @GetMapping("/user/{userId}/average-event-priority")
    public ResponseEntity<Double> getAverageEventPriorityForUser(@PathVariable Long userId) {
        Double average = eventParticipantsService.getAverageEventPriorityForUser(userId);
        return new ResponseEntity<>(average != null ? average : 0.0, HttpStatus.OK);
    }

    /**
     * Check if user can attend an event
     * GET /api/participations/user/{userId}/can-attend?start={start}&end={end}&priority={priority}
     */
    @GetMapping("/user/{userId}/can-attend")
    public ResponseEntity<Boolean> canUserAttendEvent(
            @PathVariable Long userId,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime start,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime end,
            @RequestParam Integer priority) {
        boolean canAttend = eventParticipantsService.canUserAttendEvent(userId, start, end, priority);
        return new ResponseEntity<>(canAttend, HttpStatus.OK);
    }
}

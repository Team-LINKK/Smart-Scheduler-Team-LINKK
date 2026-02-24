package com.agendamanager.service;

import com.agendamanager.entity.Event;
import com.agendamanager.entity.EventParticipants;
import com.agendamanager.entity.EventParticipantsId;
import com.agendamanager.entity.User;
import com.agendamanager.repository.EventParticipantsRepository;
import com.agendamanager.repository.EventRepository;
import com.agendamanager.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.Comparator;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

/**
 * Service class for EventParticipants operations
 * 
 * Contains business logic for managing the relationship between Users and Events,
 * including priority-based conflict resolution.
 */
@Service
@Transactional
public class EventParticipantsService {

    private final EventParticipantsRepository eventParticipantsRepository;
    private final UserRepository userRepository;
    private final EventRepository eventRepository;

    @Autowired
    public EventParticipantsService(EventParticipantsRepository eventParticipantsRepository,
                                   UserRepository userRepository,
                                   EventRepository eventRepository) {
        this.eventParticipantsRepository = eventParticipantsRepository;
        this.userRepository = userRepository;
        this.eventRepository = eventRepository;
    }

    /**
     * Add a user to an event with priority information
     */
    public EventParticipants addParticipant(Long userId, Long eventId, 
                                           Integer userPriority, Integer eventPriority) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("User not found with id: " + userId));
        
        Event event = eventRepository.findById(eventId)
                .orElseThrow(() -> new IllegalArgumentException("Event not found with id: " + eventId));

        // Check if participation already exists
        EventParticipantsId id = new EventParticipantsId(userId, eventId);
        if (eventParticipantsRepository.existsById(id)) {
            throw new IllegalArgumentException("User is already a participant of this event");
        }

        EventParticipants participation = new EventParticipants(user, event, userPriority, eventPriority);
        return eventParticipantsRepository.save(participation);
    }

    /**
     * Get a specific participation
     */
    public Optional<EventParticipants> getParticipation(Long userId, Long eventId) {
        EventParticipantsId id = new EventParticipantsId(userId, eventId);
        return eventParticipantsRepository.findById(id);
    }

    /**
     * Get all events for a user
     */
    public List<EventParticipants> getUserEvents(Long userId) {
        return eventParticipantsRepository.findByUserId(userId);
    }

    /**
     * Get all participants for an event
     */
    public List<EventParticipants> getEventParticipants(Long eventId) {
        return eventParticipantsRepository.findByEventId(eventId);
    }

    /**
     * Get user's high priority events (user priority >= threshold)
     */
    public List<EventParticipants> getHighPriorityEventsForUser(Long userId, Integer threshold) {
        return eventParticipantsRepository.findHighPriorityEventsForUser(userId, threshold);
    }

    /**
     * Get event's high priority participants (event priority >= threshold)
     */
    public List<EventParticipants> getHighPriorityParticipantsForEvent(Long eventId, Integer threshold) {
        return eventParticipantsRepository.findHighPriorityParticipantsForEvent(eventId, threshold);
    }

    /**
     * Get user's events within a time range
     */
    public List<EventParticipants> getUserEventsInTimeRange(Long userId, 
                                                            LocalDateTime startTime, 
                                                            LocalDateTime endTime) {
        return eventParticipantsRepository.findUserEventsInTimeRange(userId, startTime, endTime);
    }

    /**
     * Get conflicting events for a user
     */
    public List<EventParticipants> getConflictingEventsForUser(Long userId, 
                                                               LocalDateTime startTime, 
                                                               LocalDateTime endTime) {
        return eventParticipantsRepository.findConflictingEventsForUser(userId, startTime, endTime);
    }

    /**
     * Update participation priorities
     */
    public EventParticipants updatePriorities(Long userId, Long eventId, 
                                             Integer userPriority, Integer eventPriority) {
        EventParticipantsId id = new EventParticipantsId(userId, eventId);
        EventParticipants participation = eventParticipantsRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Participation not found"));

        participation.setUserPriority(userPriority);
        participation.setEventPriority(eventPriority);
        
        return eventParticipantsRepository.save(participation);
    }

    /**
     * Update participation status
     */
    public EventParticipants updateStatus(Long userId, Long eventId, String status) {
        EventParticipantsId id = new EventParticipantsId(userId, eventId);
        EventParticipants participation = eventParticipantsRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Participation not found"));

        participation.setStatus(status);
        return eventParticipantsRepository.save(participation);
    }

    /**
     * Remove a user from an event
     */
    public void removeParticipant(Long userId, Long eventId) {
        EventParticipantsId id = new EventParticipantsId(userId, eventId);
        if (!eventParticipantsRepository.existsById(id)) {
            throw new IllegalArgumentException("Participation not found");
        }
        eventParticipantsRepository.deleteById(id);
    }

    /**
     * Get participations by status
     */
    public List<EventParticipants> getUserEventsByStatus(Long userId, String status) {
        return eventParticipantsRepository.findByUserIdAndStatus(userId, status);
    }

    /**
     * Resolve conflicts for a new event based on priorities
     * Returns suggested actions for conflict resolution
     */
    public List<EventParticipants> resolveConflicts(Long userId, 
                                                    LocalDateTime startTime, 
                                                    LocalDateTime endTime,
                                                    Integer newEventUserPriority) {
        // Get all conflicting events
        List<EventParticipants> conflicts = getConflictingEventsForUser(userId, startTime, endTime);

        // Filter conflicts where new event has higher user priority
        return conflicts.stream()
                .filter(ep -> ep.getUserPriority() < newEventUserPriority)
                .sorted(Comparator.comparing(EventParticipants::getUserPriority))
                .collect(Collectors.toList());
    }

    /**
     * Get events sorted by combined priority
     */
    public List<EventParticipants> getUserEventsSortedByPriority(Long userId) {
        List<EventParticipants> events = getUserEvents(userId);
        return events.stream()
                .sorted(Comparator.comparing(EventParticipants::getCombinedPriority).reversed())
                .collect(Collectors.toList());
    }

    /**
     * Get average priorities for an event
     */
    public Double getAverageUserPriorityForEvent(Long eventId) {
        return eventParticipantsRepository.getAverageUserPriorityForEvent(eventId);
    }

    /**
     * Get average event priority for a user
     */
    public Double getAverageEventPriorityForUser(Long userId) {
        return eventParticipantsRepository.getAverageEventPriorityForUser(userId);
    }

    /**
     * Check if a user can attend an event (no higher priority conflicts)
     */
    public boolean canUserAttendEvent(Long userId, LocalDateTime startTime, 
                                     LocalDateTime endTime, Integer eventUserPriority) {
        List<EventParticipants> conflicts = getConflictingEventsForUser(userId, startTime, endTime);
        
        // User can attend if no conflicts or all conflicts have lower priority
        return conflicts.stream()
                .allMatch(ep -> ep.getUserPriority() < eventUserPriority);
    }
}

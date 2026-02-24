package com.agendamanager.service;

import com.agendamanager.entity.Event;
import com.agendamanager.repository.EventRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

/**
 * Service class for Event operations
 * 
 * Contains business logic for event management.
 */
@Service
@Transactional
public class EventService {

    private final EventRepository eventRepository;

    @Autowired
    public EventService(EventRepository eventRepository) {
        this.eventRepository = eventRepository;
    }

    /**
     * Create a new event
     */
    public Event createEvent(Event event) {
        // Validate start time is before end time
        if (event.getStartTime().isAfter(event.getEndTime())) {
            throw new IllegalArgumentException("Start time must be before end time");
        }
        return eventRepository.save(event);
    }

    /**
     * Get event by ID
     */
    public Optional<Event> getEventById(Long id) {
        return eventRepository.findById(id);
    }

    /**
     * Get event by ID with all participants
     */
    public Optional<Event> getEventWithParticipants(Long id) {
        return eventRepository.findByIdWithParticipants(id);
    }

    /**
     * Get all events
     */
    public List<Event> getAllEvents() {
        return eventRepository.findAll();
    }

    /**
     * Search events by title
     */
    public List<Event> searchEventsByTitle(String title) {
        return eventRepository.findByTitleContainingIgnoreCase(title);
    }

    /**
     * Get events within a time range
     */
    public List<Event> getEventsBetween(LocalDateTime startTime, LocalDateTime endTime) {
        return eventRepository.findEventsBetween(startTime, endTime);
    }

    /**
     * Get events that overlap with a given time range
     */
    public List<Event> getOverlappingEvents(LocalDateTime startTime, LocalDateTime endTime) {
        return eventRepository.findOverlappingEvents(startTime, endTime);
    }

    /**
     * Get events by type
     */
    public List<Event> getEventsByType(String eventType) {
        return eventRepository.findByEventType(eventType);
    }

    /**
     * Get upcoming events
     */
    public List<Event> getUpcomingEvents() {
        return eventRepository.findUpcomingEvents(LocalDateTime.now());
    }

    /**
     * Get past events
     */
    public List<Event> getPastEvents() {
        return eventRepository.findPastEvents(LocalDateTime.now());
    }

    /**
     * Update event
     */
    public Event updateEvent(Long id, Event updatedEvent) {
        Event event = eventRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Event not found with id: " + id));

        // Validate start time is before end time
        if (updatedEvent.getStartTime().isAfter(updatedEvent.getEndTime())) {
            throw new IllegalArgumentException("Start time must be before end time");
        }

        event.setTitle(updatedEvent.getTitle());
        event.setDescription(updatedEvent.getDescription());
        event.setStartTime(updatedEvent.getStartTime());
        event.setEndTime(updatedEvent.getEndTime());
        event.setLocation(updatedEvent.getLocation());
        event.setEventType(updatedEvent.getEventType());

        return eventRepository.save(event);
    }

    /**
     * Delete event by ID
     */
    public void deleteEvent(Long id) {
        if (!eventRepository.existsById(id)) {
            throw new IllegalArgumentException("Event not found with id: " + id);
        }
        eventRepository.deleteById(id);
    }

    /**
     * Check if event exists
     */
    public boolean eventExists(Long id) {
        return eventRepository.existsById(id);
    }

    /**
     * Check if event has conflicts with existing events
     */
    public boolean hasConflicts(LocalDateTime startTime, LocalDateTime endTime) {
        List<Event> overlapping = eventRepository.findOverlappingEvents(startTime, endTime);
        return !overlapping.isEmpty();
    }
}

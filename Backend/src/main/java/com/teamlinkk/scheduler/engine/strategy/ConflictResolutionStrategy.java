package com.teamlinkk.scheduler.engine.strategy;

import com.teamlinkk.scheduler.dao.EventRepository;
import com.teamlinkk.scheduler.models.Event;

import java.util.List;

public interface ConflictResolutionStrategy {

    /**
     * Returns true if the event conflicts for the given subject.
     * For organizer checks, subjectId is the organizer id.
     * For guest checks, subjectId is the user id.
     */
    boolean hasConflict(Event event, Long subjectId, EventRepository eventRepository);

    /**
     * Returns the actual conflicting events when the caller needs details
     * for priority comparison or response payloads.
     */
    List<Event> findConflicts(Event event, Long subjectId, EventRepository eventRepository);

    /**
     * Strategy lookup key.
     */
    String strategyKey();
}
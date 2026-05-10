package com.teamlinkk.scheduler.engine.strategy;

import com.teamlinkk.scheduler.dao.EventRepository;
import com.teamlinkk.scheduler.enums.MeetingState;
import com.teamlinkk.scheduler.models.Event;
import com.teamlinkk.scheduler.models.TimeSlot;
import org.springframework.stereotype.Component;

import java.util.List;

@Component
public class OrganizerConflictStrategy implements ConflictResolutionStrategy {

    @Override
    public boolean hasConflict(Event event, Long subjectId, EventRepository eventRepository) {
        return !findConflicts(event, subjectId, eventRepository).isEmpty();
    }

    @Override
    public List<Event> findConflicts(Event event, Long subjectId, EventRepository eventRepository) {
        if (event == null || subjectId == null || event.getStartTime() == null || event.getEndTime() == null) {
            return List.of();
        }

        TimeSlot slot = new TimeSlot(event.getStartTime(), event.getEndTime());

        return eventRepository.findOverlappingEvents(subjectId, slot.getStart(), slot.getEnd())
                .stream()
                .filter(e -> e != null && e.getStatus() != MeetingState.CANCELLED)
                .toList();
    }

    @Override
    public String strategyKey() {
        return "ORGANIZER";
    }
}
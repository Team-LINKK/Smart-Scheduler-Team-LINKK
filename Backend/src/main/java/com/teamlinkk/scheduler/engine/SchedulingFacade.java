package com.teamlinkk.scheduler.engine;

import com.teamlinkk.scheduler.dao.EventParticipantRepository;
import com.teamlinkk.scheduler.dao.EventRepository;
import com.teamlinkk.scheduler.dao.UserRepository;
import com.teamlinkk.scheduler.enums.MeetingState;
import com.teamlinkk.scheduler.models.Event;
import com.teamlinkk.scheduler.models.EventParticipant;
import com.teamlinkk.scheduler.models.MeetingHistory;
import com.teamlinkk.scheduler.models.TimeSlot;
import com.teamlinkk.scheduler.models.User;
import com.teamlinkk.scheduler.exception.ScheduleConflictException;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.Optional;

@Service
public class SchedulingFacade {

    private final MeetingManager meetingManager;
    private final EventRepository eventRepository;
    private final UserRepository userRepository;
    private final EventParticipantRepository participantRepository;
    private final AuditService auditService;

    public SchedulingFacade(MeetingManager meetingManager,
                            EventRepository eventRepository,
                            UserRepository userRepository,
                            EventParticipantRepository participantRepository,
                            AuditService auditService) {
        this.meetingManager = meetingManager;
        this.eventRepository = eventRepository;
        this.userRepository = userRepository;
        this.participantRepository = participantRepository;
        this.auditService = auditService;
    }

    // --- User lookups ---

    public boolean userExists(Long userId) {
        return userRepository.existsById(userId);
    }

    public Optional<User> findUser(Long userId) {
        return userRepository.findById(userId);
    }

    // --- Event lookups ---

    public boolean eventExists(Long eventId) {
        return eventRepository.existsById(eventId);
    }

    public Optional<Event> findEvent(Long eventId) {
        return eventRepository.findById(eventId);
    }

    public List<Event> findAllEvents() {
        return eventRepository.findAll();
    }

    public List<Event> findAllByParentRecurringId(Long parentRecurringId) {
        return eventRepository.findAllByParentRecurringId(parentRecurringId);
    }

    // --- Conflict queries ---

    public List<Event> findOverlappingEvents(Long userId, LocalDateTime start, LocalDateTime end) {
        return eventRepository.findOverlappingEvents(userId, start, end);
    }

    public List<Event> findOverlappingGuestEvents(Long userId, LocalDateTime start, LocalDateTime end) {
        return eventRepository.findOverlappingGuestEvents(userId, start, end);
    }

    // --- Participant lookups ---

    public List<EventParticipant> findAllParticipants() {
        return participantRepository.findAll();
    }

    public List<EventParticipant> findParticipantsByEventId(Long eventId) {
        return participantRepository.findByEventId(eventId);
    }

    public List<EventParticipant> findParticipantsByUserAndState(Long userId, MeetingState state) {
        return participantRepository.findByUserIdAndResponseState(userId, state);
    }

    public List<EventParticipant> findParticipantsByUserAndStates(Long userId, List<MeetingState> states) {
        return participantRepository.findAllByUserIdAndResponseStateIn(userId, states);
    }

    public List<EventParticipant> findParticipantsByOrganizerAndState(Long organizerId, MeetingState state) {
        return participantRepository.findByEvent_Organizer_IdAndResponseState(organizerId, state);
    }

    public void deleteParticipant(Long participantId) {
        participantRepository.deleteById(participantId);
    }

    // --- Audit / History ---

    public List<MeetingHistory> getHistoryForEvent(Long eventId) {
        return auditService.getHistoryForEvent(eventId);
    }

    public List<MeetingHistory> getHistoryByUser(Long userId) {
        return auditService.getHistoryByUser(userId);
    }

    // --- Core scheduling (delegates to MeetingManager) ---

    public boolean checkAvailability(User organizer, TimeSlot timeSlot) {
        return meetingManager.checkAvailability(organizer, timeSlot);
    }

    public Map<String, Object> validateEvent(Event event) {
        return meetingManager.validateEvent(event);
    }

    public Event addEvent(Event event) {
        return meetingManager.addEvent(event);
    }

    public Event confirmAndReplace(Event event) {
        return meetingManager.confirmAndReplace(event);
    }

    public void cancelMeeting(long id) {
        meetingManager.cancelMeeting(id);
    }

    public void respondToInvitation(Long userId, Long eventId, String action) {
        meetingManager.respondToInvitation(userId, eventId, action);
    }

    public void proposeNewTime(Long userId, Long eventId, LocalDateTime newStart, LocalDateTime newEnd) {
        meetingManager.proposeNewTime(userId, eventId, newStart, newEnd);
    }

    public void voteOnProposal(Long userId, Long eventId, String vote) {
        meetingManager.voteOnProposal(userId, eventId, vote);
    }

    public void acceptCounterProposal(Long organizerId, Long eventId, Long guestId) {
        meetingManager.acceptCounterProposal(organizerId, eventId, guestId);
    }

    public Map<String, Object> findAutoAdjustOptions(Event event, int lookAheadDays, int maxAlternatives) {
        return meetingManager.findAutoAdjustOptions(event, lookAheadDays, maxAlternatives);
    }
}

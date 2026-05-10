package com.teamlinkk.scheduler.engine;

import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.HashSet;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.time.Duration;

import org.springframework.lang.NonNull;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.teamlinkk.scheduler.dao.EventParticipantRepository; 
import com.teamlinkk.scheduler.dao.EventRepository;
import com.teamlinkk.scheduler.dao.UserRepository;
import com.teamlinkk.scheduler.enums.MeetingState; 
import com.teamlinkk.scheduler.enums.Priority;
import com.teamlinkk.scheduler.models.Event;
import com.teamlinkk.scheduler.models.EventParticipant; 
import com.teamlinkk.scheduler.models.GroupMeeting;
import com.teamlinkk.scheduler.models.PersonalMeeting;
import com.teamlinkk.scheduler.models.OneOnOneMeeting;
import com.teamlinkk.scheduler.models.TimeSlot;
import com.teamlinkk.scheduler.models.User;
import com.teamlinkk.scheduler.exception.ScheduleConflictException;
import com.teamlinkk.scheduler.engine.strategy.ConflictResolutionStrategy;

@Service
public class MeetingManager {

    private final EventRepository eventRepository;
    private final UserRepository userRepository;
    private final EventParticipantRepository participantRepository;
    private final AuditService auditService;
    private final Map<String, ConflictResolutionStrategy> conflictStrategies;

    public MeetingManager(EventRepository eventRepository,
                      UserRepository userRepository,
                      EventParticipantRepository participantRepository,
                      AuditService auditService,
                      List<ConflictResolutionStrategy> strategies) {
    this.eventRepository = eventRepository;
    this.userRepository = userRepository;
    this.participantRepository = participantRepository;
    this.auditService = auditService;
    this.conflictStrategies = strategies.stream()
            .collect(java.util.stream.Collectors.toMap(
                    ConflictResolutionStrategy::strategyKey,
                    strategy -> strategy
            ));
    }

    private ConflictResolutionStrategy organizerStrategy() {
    ConflictResolutionStrategy strategy = conflictStrategies.get("ORGANIZER");
    if (strategy == null) {
        throw new IllegalStateException("Organizer conflict strategy not configured.");
    }
    return strategy;
    }

    private ConflictResolutionStrategy guestStrategy() {
        ConflictResolutionStrategy strategy = conflictStrategies.get("GUEST");
        if (strategy == null) {
            throw new IllegalStateException("Guest conflict strategy not configured.");
        }
        return strategy;
    }

    public boolean checkAvailability(@NonNull User user, @NonNull TimeSlot timeSlot) {
        Event probe = new com.teamlinkk.scheduler.models.PersonalMeeting();
        probe.setStartTime(timeSlot.getStart());
        probe.setEndTime(timeSlot.getEnd());
        return !organizerStrategy().hasConflict(probe, user.getId(), eventRepository);
    }

    @SuppressWarnings("null")
    public Map<String, Object> validateEvent(@NonNull Event event) {
        User organizer = userRepository.findById(event.getOrganizer().getId())
                .orElseThrow(() -> new IllegalArgumentException("Organizer not found"));

        event.setOrganizer(organizer);
        validateNoSelfInvitation(event, organizer);
        validateRequiredMembers(event);

        Map<String, Object> response = new HashMap<>();

        List<Event> conflictingEvents = organizerStrategy().findConflicts(
                event,
                organizer.getId(),
                eventRepository
        );

        if (conflictingEvents.isEmpty()) {
            response.put("action", "SAVE");
            response.put("message", "No conflict. Event can be scheduled.");
            return response;
        }

        Event conflictingEvent = conflictingEvents.get(0);
        int comparison = comparePriority(event.getPriority(), conflictingEvent.getPriority());

        if (comparison > 0) {
            response.put("action", "CONFIRM_REPLACE");
            response.put("message", "A lower-priority conflicting event exists. Confirm replacement.");
            response.put("conflictingEventId", conflictingEvent.getId());
            response.put("conflictingEventTitle", conflictingEvent.getTitle());
            response.put("conflictingEventPriority", conflictingEvent.getPriority());
            response.put("newEventPriority", event.getPriority());
        } else {
            response.put("action", "REJECT");
            response.put("message", "Conflicting event exists with equal or higher priority.");
            response.put("conflictingEventId", conflictingEvent.getId());
            response.put("conflictingEventTitle", conflictingEvent.getTitle());
            response.put("conflictingEventPriority", conflictingEvent.getPriority());
            response.put("newEventPriority", event.getPriority());
        }

        return response;
    }

    @Transactional 
    @SuppressWarnings("null")
    public Event addEvent(Event event) {
        User organizer = userRepository.findById(event.getOrganizer().getId())
                .orElseThrow(() -> new IllegalArgumentException("Organizer not found"));
        event.setOrganizer(organizer);
        validateNoSelfInvitation(event, organizer);
        validateRequiredMembers(event);
        event.setStatus(getInitialStatus(event));

        boolean rescuedPrioritized = event.isPrioritized(); 
        List<String> rescuedNormalEmails = event.getGuestEmails();
        List<String> rescuedMandatoryEmails = event.getMandatoryGuestEmails();

        Event savedEvent = eventRepository.save(event);

        savedEvent.setPrioritized(rescuedPrioritized);
        savedEvent.setGuestEmails(rescuedNormalEmails);
        savedEvent.setMandatoryGuestEmails(rescuedMandatoryEmails);

        processGuestInvitations(savedEvent);

        auditService.logCreate(savedEvent, organizer.getId());

        return savedEvent;
    }

    @Transactional
    @SuppressWarnings("null")
    public Event confirmAndReplace(@NonNull Event event) {
        User organizer = userRepository.findById(event.getOrganizer().getId())
                .orElseThrow(() -> new IllegalArgumentException("Organizer not found"));
        event.setOrganizer(organizer);
        validateNoSelfInvitation(event, organizer);
        validateRequiredMembers(event);

        TimeSlot slot = new TimeSlot(event.getStartTime(), event.getEndTime());
        List<Event> conflictingEvents = excludeCancelledEvents(
            eventRepository.findOverlappingEvents(organizer.getId(), slot.getStart(), slot.getEnd())
        );

        for (Event existingEvent : conflictingEvents) {
            int comparison = comparePriority(event.getPriority(), existingEvent.getPriority());
            if (comparison > 0) {
                auditService.logCancel(existingEvent, organizer.getId());
                eventRepository.delete(existingEvent);
            } else {
                throw new ScheduleConflictException("Replacement failed because an existing event has equal or higher priority.");
            }
        }

        event.setStatus(getInitialStatus(event));

        boolean rescuedPrioritized = event.isPrioritized();
        List<String> rescuedNormalEmails = event.getGuestEmails();
        List<String> rescuedMandatoryEmails = event.getMandatoryGuestEmails();

        Event savedEvent = eventRepository.save(event);
        
        savedEvent.setPrioritized(rescuedPrioritized);
        savedEvent.setGuestEmails(rescuedNormalEmails);
        savedEvent.setMandatoryGuestEmails(rescuedMandatoryEmails);

        processGuestInvitations(savedEvent);

        auditService.logCreate(savedEvent, organizer.getId());

        return savedEvent;
    }

    private void processGuestInvitations(Event savedEvent) {
        // Collect mandatory emails to avoid duplicates
        java.util.Set<String> processedEmails = new java.util.HashSet<>();
        
        if (savedEvent.isPrioritized() && savedEvent.getMandatoryGuestEmails() != null) {
            for (String email : savedEvent.getMandatoryGuestEmails()) {
                String normalizedIdentifier = email == null ? "" : email.trim().toLowerCase();
                if (!normalizedIdentifier.isEmpty()) {
                    User guest = userRepository.findByEmail(normalizedIdentifier)
                            .orElseThrow(() -> new IllegalArgumentException("Non-existing VIP user: " + normalizedIdentifier));

                    EventParticipant invitation = new EventParticipant();
                    invitation.setEvent(savedEvent);
                    invitation.setUser(guest);
                    invitation.setEventPriority(savedEvent.getPriority());
                    invitation.setUserPriority(Priority.MEDIUM); 
                    invitation.setResponseState(MeetingState.PENDING);
                    invitation.setMandatory(true); 

                    participantRepository.save(invitation);
                    processedEmails.add(normalizedIdentifier);
                }
            }
        }

        if (savedEvent.getGuestEmails() != null) {
            for (String email : savedEvent.getGuestEmails()) {
                String normalizedIdentifier = email == null ? "" : email.trim().toLowerCase();
                if (!normalizedIdentifier.isEmpty() && !processedEmails.contains(normalizedIdentifier)) {
                    User guest = userRepository.findByEmail(normalizedIdentifier)
                            .orElseThrow(() -> new IllegalArgumentException("Non-existing user: " + normalizedIdentifier));

                    EventParticipant invitation = new EventParticipant();
                    invitation.setEvent(savedEvent);
                    invitation.setUser(guest);
                    invitation.setEventPriority(savedEvent.getPriority());
                    invitation.setUserPriority(Priority.MEDIUM);
                    invitation.setMandatory(false); 

                    if (savedEvent.isPrioritized() && savedEvent.getMandatoryGuestEmails() != null && !savedEvent.getMandatoryGuestEmails().isEmpty()) {
                        invitation.setResponseState(MeetingState.ON_HOLD);
                    } else {
                        invitation.setResponseState(MeetingState.PENDING);
                    }

                    participantRepository.save(invitation);
                }
            }
        }
    }

    private void validateNoSelfInvitation(Event event, User organizer) {
        if (!(event instanceof OneOnOneMeeting) && !(event instanceof GroupMeeting)) {
            return;
        }

        String organizerEmail = organizer.getEmail() == null ? "" : organizer.getEmail().trim().toLowerCase();
        if (organizerEmail.isEmpty()) {
            return;
        }

        if (containsEmail(event.getGuestEmails(), organizerEmail)
                || containsEmail(event.getMandatoryGuestEmails(), organizerEmail)) {
            throw new IllegalArgumentException("Organizer email cannot be added as a guest.");
        }
    }

    private boolean containsEmail(List<String> emails, String targetEmail) {
        if (emails == null || targetEmail == null || targetEmail.isEmpty()) {
            return false;
        }

        for (String email : emails) {
            String normalizedEmail = email == null ? "" : email.trim().toLowerCase();
            if (targetEmail.equals(normalizedEmail)) {
                return true;
            }
        }

        return false;
    }

    private void validateRequiredMembers(Event event) {
        if (!(event instanceof OneOnOneMeeting) && !(event instanceof GroupMeeting)) {
            return;
        }

        boolean hasGuestMembers = event.getGuestEmails() != null && !event.getGuestEmails().isEmpty();
        boolean hasMandatoryMembers = event.getMandatoryGuestEmails() != null && !event.getMandatoryGuestEmails().isEmpty();

        if (!hasGuestMembers && !hasMandatoryMembers) {
            throw new IllegalArgumentException("One-on-one and group meetings must have at least one member.");
        }
    }

    private MeetingState getInitialStatus(Event event) {
        return event instanceof PersonalMeeting ? MeetingState.CONFIRMED : MeetingState.PENDING;
    }

    private List<Event> excludeCancelledEvents(List<Event> events) {
        if (events == null || events.isEmpty()) {
            return List.of();
        }

        return events.stream()
                .filter(e -> e != null && e.getStatus() != MeetingState.CANCELLED)
                .toList();
    }

    // =========================================================================
    // THE NEGOTIATION ENGINE: BULLETPROOF FIX
    // =========================================================================

    @Transactional
    public void respondToInvitation(Long userId, Long eventId, String responseStr) {
        MeetingState newState = MeetingState.valueOf(responseStr.toUpperCase());

        EventParticipant invitation = participantRepository.findByUserIdAndEventId(userId, eventId)
                .orElseThrow(() -> new IllegalArgumentException("Invitation not found."));

        // Save the individual's response
        invitation.setResponseState(newState);
        participantRepository.save(invitation);

        // FIX: Only cancel the entire event if a MANDATORY participant rejects it.
        // If a normal participant rejects, they just quietly decline and the meeting continues!
        if (newState == MeetingState.REJECTED && invitation.isMandatory()) {
            Event realEvent = eventRepository.findById(eventId).orElseThrow();
            auditService.logCancel(realEvent, userId);
            realEvent.setStatus(MeetingState.CANCELLED);
            eventRepository.save(realEvent);

            List<EventParticipant> allParticipants = participantRepository.findByEventId(eventId);
            for (EventParticipant p : allParticipants) {
                if (p.getId() != invitation.getId()) {
                    p.setResponseState(MeetingState.CANCELLED);
                    participantRepository.save(p);
                }
            }
        }

        // Release ON_HOLD guests if a mandatory person just confirmed
        if (invitation.isMandatory() && newState == MeetingState.CONFIRMED) {
            checkAndReleaseOnHoldGuests(eventId);
        }
    }

    @Transactional
    public void proposeNewTime(Long userId, Long eventId, LocalDateTime newStart, LocalDateTime newEnd) {
        EventParticipant proposer = participantRepository.findByUserIdAndEventId(userId, eventId)
                .orElseThrow(() -> new IllegalArgumentException("Invitation not found for counter-proposal."));

        if (!proposer.isMandatory()) {
            throw new IllegalArgumentException("Only mandatory participants can propose a new time.");
        }

        // Save proposed times on the event itself
        Event event = eventRepository.findById(eventId)
                .orElseThrow(() -> new IllegalArgumentException("Event not found."));
        event.setProposedStartTime(newStart);
        event.setProposedEndTime(newEnd);
        event.setStatus(MeetingState.PROPOSED);
        eventRepository.save(event);

        // Mark the proposer
        proposer.setProposedStartTime(newStart);
        proposer.setProposedEndTime(newEnd);
        proposer.setResponseState(MeetingState.PROPOSED);
        participantRepository.save(proposer);

        // Notify all other mandatory participants — they need to vote
        List<EventParticipant> allParticipants = participantRepository.findByEventId(eventId);
        for (EventParticipant p : allParticipants) {
            if (p.getId() != proposer.getId() && p.isMandatory()) {
                p.setProposedStartTime(newStart);
                p.setProposedEndTime(newEnd);
                p.setResponseState(MeetingState.RESCHEDULE_REQUIRED);
                participantRepository.save(p);
            }
            // Notify normal/ON_HOLD participants that renegotiation is happening
            if (!p.isMandatory() && p.getResponseState() == MeetingState.ON_HOLD) {
                p.setResponseState(MeetingState.RESCHEDULE_REQUIRED);
                participantRepository.save(p);
            }
        }
    }

    @Transactional
    public void voteOnProposal(Long userId, Long eventId, String vote) {
        EventParticipant voter = participantRepository.findByUserIdAndEventId(userId, eventId)
                .orElseThrow(() -> new IllegalArgumentException("Participant not found."));

        Event event = eventRepository.findById(eventId)
                .orElseThrow(() -> new IllegalArgumentException("Event not found."));

        List<EventParticipant> allParticipants = participantRepository.findByEventId(eventId);

        if ("ACCEPT".equalsIgnoreCase(vote)) {
            voter.setResponseState(MeetingState.CONFIRMED);
            voter.setProposedStartTime(null);
            voter.setProposedEndTime(null);
            participantRepository.save(voter);

            // Check if ALL mandatory participants have now confirmed
            boolean allMandatoryAccepted = allParticipants.stream()
                    .filter(EventParticipant::isMandatory)
                    .allMatch(p -> p.getResponseState() == MeetingState.CONFIRMED);

            if (allMandatoryAccepted) {
                // Apply the proposed time to the event permanently
                event.setStartTime(event.getProposedStartTime());
                event.setEndTime(event.getProposedEndTime());
                event.setProposedStartTime(null);
                event.setProposedEndTime(null);
                event.setStatus(MeetingState.CONFIRMED);
                eventRepository.save(event);

                // Release ALL normal participants back to PENDING to approve the new time
                for (EventParticipant p : allParticipants) {
                    if (!p.isMandatory()) {
                        p.setResponseState(MeetingState.PENDING);
                        p.setProposedStartTime(null);
                        p.setProposedEndTime(null);
                        participantRepository.save(p);
                    }
                }
            }

        } else if ("REJECT".equalsIgnoreCase(vote)) {
            // Revert event back to original time and status
            MeetingState previousStatus = event.getStatus();
            event.setProposedStartTime(null);
            event.setProposedEndTime(null);
            event.setStatus(MeetingState.CONFIRMED);
            eventRepository.save(event);
            auditService.logStatusChange(event, previousStatus, userId);

            // Notify everyone with CANCELLED state so they see the rejection alert
            for (EventParticipant p : allParticipants) {
                if (p.isMandatory()) {
                    p.setProposedStartTime(null);
                    p.setProposedEndTime(null);
                    p.setResponseState(MeetingState.CANCELLED);
                    participantRepository.save(p);
                }
                if (!p.isMandatory()) {
                    p.setResponseState(MeetingState.CANCELLED);
                    participantRepository.save(p);
                }
            }
        }
    }

    @Transactional
    public void acceptCounterProposal(Long organizerId, Long eventId, Long guestId) {
        Event event = eventRepository.findById(eventId)
                .orElseThrow(() -> new IllegalArgumentException("Event not found."));

        if (event.getOrganizer().getId() != organizerId) {
            throw new IllegalArgumentException("Only the organizer can approve a time change.");
        }

        EventParticipant invitation = participantRepository.findByUserIdAndEventId(guestId, eventId)
                .orElseThrow(() -> new IllegalArgumentException("Invitation bridge not found."));

        // FIX 1: Look for the actual proposer!
        if (invitation.getResponseState() != MeetingState.PROPOSED) {
            throw new IllegalArgumentException("This guest has not proposed a new time.");
        }

        // FIX 2: Apply the master proposed time safely to the event
        LocalDateTime oldStart = event.getStartTime();
        LocalDateTime oldEnd = event.getEndTime();
        event.setStartTime(event.getProposedStartTime());
        event.setEndTime(event.getProposedEndTime());
        event.setProposedStartTime(null);
        event.setProposedEndTime(null);
        event.setStatus(MeetingState.CONFIRMED);
        eventRepository.save(event);

        auditService.logReschedule(event, oldStart, oldEnd, organizerId);

        // FIX 3: Confirm ALL mandatory participants (both the PROPOSER and the VOTERS)
        List<EventParticipant> allParticipants = participantRepository.findByEventId(eventId);
        for (EventParticipant p : allParticipants) {
            if (p.isMandatory() && (p.getResponseState() == MeetingState.RESCHEDULE_REQUIRED || p.getResponseState() == MeetingState.PROPOSED)) {
                p.setProposedStartTime(null);
                p.setProposedEndTime(null);
                p.setResponseState(MeetingState.CONFIRMED);
                participantRepository.save(p);
            }
        }

        // Release ON_HOLD normal participants
        checkAndReleaseOnHoldGuests(eventId);
    }
    private void checkAndReleaseOnHoldGuests(long eventId) {
            List<EventParticipant> allParticipants = participantRepository.findByEventId(eventId);

            boolean allMandatoryConfirmed = allParticipants.stream()
                    .filter(EventParticipant::isMandatory)
                    .allMatch(p -> p.getResponseState() == MeetingState.CONFIRMED);

            if (allMandatoryConfirmed) {
            Event event = eventRepository.findById(eventId)
                .orElseThrow(() -> new IllegalArgumentException("Event not found."));
            event.setStatus(MeetingState.CONFIRMED);
            eventRepository.save(event);

                for (EventParticipant p : allParticipants) {
                    // FIX: Reset ALL normal participants to PENDING so they get the notification to approve the new time
                    if (!p.isMandatory()) {
                        p.setResponseState(MeetingState.PENDING);
                        p.setProposedStartTime(null);
                        p.setProposedEndTime(null);
                        participantRepository.save(p);
                    }
                }
            }
        }

    @Transactional
    public void cancelMeeting(long id) {
        Event event = eventRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Meeting with ID " + id + " not found"));

        Long performedByUserId = event.getOrganizer() != null ? event.getOrganizer().getId() : null;
        auditService.logCancel(event, performedByUserId);

        event.setStatus(MeetingState.CANCELLED);
        eventRepository.save(event);

        List<EventParticipant> participants = participantRepository.findByEventId(id);
        for (EventParticipant p : participants) {
            p.setResponseState(MeetingState.CANCELLED);
            participantRepository.save(p);
        }
    }

    public String generateSmartSuggestion(@NonNull Event existingEvent, @NonNull Event newRequest) {
        Priority existingPriority = existingEvent.getPriority();
        Priority newPriority = newRequest.getPriority();

        if (newPriority == null || existingPriority == null) {
            return "Option 2: Reject";
        }

        int comparison = comparePriority(newPriority, existingPriority);

        if (comparison > 0) {
            return "Option 3: Accept & Cancel";
        } else if (comparison < 0) {
            return "Option 2: Reject";
        } else {
            return "Option 1: Accept & Reschedule";
        }
    }

    private int comparePriority(Priority p1, Priority p2) {
        if (p1 == null && p2 == null) return 0;
        if (p1 == null) return -1;
        if (p2 == null) return 1;
        return Integer.compare(getPriorityValue(p1), getPriorityValue(p2));
    }

    private int getPriorityValue(Priority priority) {
        return switch (priority) {
            case LOW -> 1;
            case MEDIUM -> 2;
            case HIGH -> 3;
        };
    }

    public Map<String, Object> findAutoAdjustOptions(@NonNull Event event, int lookAheadDays, int maxAlternatives) {
        if (event.getOrganizer() == null || event.getOrganizer().getId() <= 0) {
            throw new IllegalArgumentException("Organizer is required for auto-adjust.");
        }

        if (event.getStartTime() == null || event.getEndTime() == null || !event.getEndTime().isAfter(event.getStartTime())) {
            throw new IllegalArgumentException("Valid start and end times are required for auto-adjust.");
        }

        User organizer = userRepository.findById(event.getOrganizer().getId())
                .orElseThrow(() -> new IllegalArgumentException("Organizer not found"));

        List<User> attendees = resolveAttendees(organizer, event.getGuestEmails(), event.getMandatoryGuestEmails());

        List<Map<String, Object>> impactedAttendees = findImpactedAttendees(attendees, event.getStartTime(), event.getEndTime());

        Duration duration = Duration.between(event.getStartTime(), event.getEndTime());
        long durationMinutes = Math.max(duration.toMinutes(), 30);

        LocalDateTime searchStart = event.getStartTime().isAfter(LocalDateTime.now())
                ? event.getStartTime()
                : LocalDateTime.now().plusMinutes(15);

        LocalDateTime searchEnd = searchStart.plusDays(Math.max(lookAheadDays, 1));

        List<Map<String, Object>> slotOptions = new ArrayList<>();
        LocalDateTime cursor = roundUpToNextHalfHour(searchStart);

        while (!cursor.plusMinutes(durationMinutes).isAfter(searchEnd) && slotOptions.size() < Math.max(maxAlternatives, 1)) {
            if (isWithinWorkingWindow(cursor, cursor.plusMinutes(durationMinutes))
                    && areAllAttendeesAvailable(attendees, cursor, cursor.plusMinutes(durationMinutes))) {
                Map<String, Object> slot = new HashMap<>();
                slot.put("startTime", cursor);
                slot.put("endTime", cursor.plusMinutes(durationMinutes));
                slotOptions.add(slot);
            }
            cursor = cursor.plusMinutes(30);
        }

        Map<String, Object> response = new HashMap<>();
        response.put("attendeeCount", attendees.size());
        response.put("impactedAttendees", impactedAttendees);

        if (slotOptions.isEmpty()) {
            response.put("action", "NO_SLOT_FOUND");
            response.put("message", "No shared slot found in the configured look-ahead window.");
            response.put("bestSlot", null);
            response.put("alternatives", List.of());
            return response;
        }

        Map<String, Object> bestSlot = slotOptions.get(0);
        List<Map<String, Object>> alternatives = slotOptions.size() > 1
                ? slotOptions.subList(1, slotOptions.size())
                : List.of();

        response.put("action", "FOUND");
        response.put("message", "Best slot and alternatives generated.");
        response.put("bestSlot", bestSlot);
        response.put("alternatives", alternatives);
        return response;
    }

    private List<User> resolveAttendees(User organizer, List<String> guestEmails, List<String> mandatoryGuestEmails) {
        Set<Long> attendeeIds = new HashSet<>();
        List<User> attendees = new ArrayList<>();

        attendees.add(organizer);
        attendeeIds.add(organizer.getId());

        List<String> normalizedEmails = new ArrayList<>();
        if (guestEmails != null) {
            normalizedEmails.addAll(guestEmails);
        }
        if (mandatoryGuestEmails != null) {
            normalizedEmails.addAll(mandatoryGuestEmails);
        }

        for (String rawEmail : normalizedEmails) {
            String email = rawEmail == null ? "" : rawEmail.trim().toLowerCase();
            if (email.isEmpty()) continue;

            User user = userRepository.findByEmail(email)
                    .orElseThrow(() -> new IllegalArgumentException("User not found for auto-adjust: " + email));

            if (!attendeeIds.contains(user.getId())) {
                attendees.add(user);
                attendeeIds.add(user.getId());
            }
        }

        return attendees;
    }

    private List<Map<String, Object>> findImpactedAttendees(List<User> attendees, LocalDateTime start, LocalDateTime end) {
        List<Map<String, Object>> impacted = new ArrayList<>();

        for (User attendee : attendees) {
            List<Event> conflicts = eventRepository.findOverlappingEvents(attendee.getId(), start, end);
            if (!conflicts.isEmpty()) {
                Event firstConflict = conflicts.get(0);
                Map<String, Object> item = new HashMap<>();
                item.put("userId", attendee.getId());
                item.put("name", attendee.getName());
                item.put("email", attendee.getEmail());
                item.put("conflictEventId", firstConflict.getId());
                item.put("conflictEventTitle", firstConflict.getTitle());
                impacted.add(item);
            }
        }

        return impacted;
    }

    private boolean areAllAttendeesAvailable(List<User> attendees, LocalDateTime start, LocalDateTime end) {
        for (User attendee : attendees) {
            if (eventRepository.existsOverlappingEvent(attendee.getId(), start, end)) {
                return false;
            }
        }
        return true;
    }

    private LocalDateTime roundUpToNextHalfHour(LocalDateTime value) {
        int minute = value.getMinute();
        int addMinutes = minute == 0 || minute == 30 ? 0 : (minute < 30 ? 30 - minute : 60 - minute);
        return value.plusMinutes(addMinutes).withSecond(0).withNano(0);
    }

    private boolean isWithinWorkingWindow(LocalDateTime start, LocalDateTime end) {
        int startHour = start.getHour();
        int endHour = end.getHour();
        return startHour >= 7 && (endHour < 22 || (endHour == 22 && end.getMinute() == 0));
    }
}
package com.teamlinkk.scheduler.engine;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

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
import com.teamlinkk.scheduler.models.TimeSlot;
import com.teamlinkk.scheduler.models.User;
import com.teamlinkk.scheduler.exception.ScheduleConflictException;

/**
 * Core scheduling engine.
 * Encapsulates business logic related to availability, smart conflict handling,
 * and multi-user meeting invitations.
 */
@Service
public class MeetingManager {

    private final EventRepository eventRepository;
    private final UserRepository userRepository;
    private final EventParticipantRepository participantRepository;

    public MeetingManager(EventRepository eventRepository, UserRepository userRepository, EventParticipantRepository participantRepository) {
        this.eventRepository = eventRepository;
        this.userRepository = userRepository;
        this.participantRepository = participantRepository;
    }

    /**
     * Checks if the given user is available for the specified time slot.
     */
    public boolean checkAvailability(@NonNull User user, @NonNull TimeSlot timeSlot) {
        boolean hasOverlap = eventRepository.existsOverlappingEvent(
                user.getId(),
                timeSlot.getStart(),
                timeSlot.getEnd()
        );
        return !hasOverlap;
    }

    /**
     * Step 1:
     * Validate whether event can be saved directly, rejected, or needs confirmation to replace.
     */
    @SuppressWarnings("null")
    public Map<String, Object> validateEvent(@NonNull Event event) {
        User organizer = userRepository.findById(event.getOrganizer().getId())
                .orElseThrow(() -> new IllegalArgumentException("Organizer not found"));

        event.setOrganizer(organizer);

        TimeSlot slot = new TimeSlot(event.getStartTime(), event.getEndTime());

        List<Event> conflictingEvents = eventRepository.findOverlappingEvents(
                organizer.getId(),
                slot.getStart(),
                slot.getEnd()
        );

        Map<String, Object> response = new HashMap<>();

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

    /**
     * Step 2:
     * Save event directly when no conflict exists.
     */
    @Transactional 
    @SuppressWarnings("null")
    public Event addEvent(Event event) {
        User organizer = userRepository.findById(event.getOrganizer().getId())
                .orElseThrow(() -> new IllegalArgumentException("Organizer not found"));
        event.setOrganizer(organizer);

        event.setStatus(MeetingState.PENDING);

        // --- THE FIX: Rescue ALL transient data before the JPA save clears it ---
        boolean rescuedPrioritized = event.isPrioritized(); 
        List<String> rescuedNormalEmails = event.getGuestEmails();
        List<String> rescuedMandatoryEmails = event.getMandatoryGuestEmails();

        // Save the event to the database (this generates the ID needed for participants)
        Event savedEvent = eventRepository.save(event);

        // --- THE FIX: Put the rescued data BACK into the saved object ---
        savedEvent.setPrioritized(rescuedPrioritized); 
        savedEvent.setGuestEmails(rescuedNormalEmails);
        savedEvent.setMandatoryGuestEmails(rescuedMandatoryEmails);

        // Now process the invitations using the restored lists
        processGuestInvitations(savedEvent);

        return savedEvent;
    }

    /**
     * Step 3:
     * After user confirms, remove lower-priority overlapping event(s) and save new event.
     */
    @Transactional 
    @SuppressWarnings("null")
    public Event confirmAndReplace(@NonNull Event event) {
        User organizer = userRepository.findById(event.getOrganizer().getId())
                .orElseThrow(() -> new IllegalArgumentException("Organizer not found"));

        event.setOrganizer(organizer);

        TimeSlot slot = new TimeSlot(event.getStartTime(), event.getEndTime());

        List<Event> conflictingEvents = eventRepository.findOverlappingEvents(
                organizer.getId(),
                slot.getStart(),
                slot.getEnd()
        );

        for (Event existingEvent : conflictingEvents) {
            int comparison = comparePriority(event.getPriority(), existingEvent.getPriority());

            if (comparison > 0) {
                eventRepository.delete(existingEvent);
            } else {
                throw new ScheduleConflictException(
                        "Replacement failed because an existing event has equal or higher priority."
                );
            }
        }

        event.setStatus(MeetingState.PENDING);

        // --- THE FIX: Rescue all transient data before saving ---
        boolean rescuedPrioritized = event.isPrioritized();
        List<String> rescuedNormalEmails = event.getGuestEmails();
        List<String> rescuedMandatoryEmails = event.getMandatoryGuestEmails();

        Event savedEvent = eventRepository.save(event);
        
        // --- THE FIX: Restore the data so processGuestInvitations can see it ---
        savedEvent.setPrioritized(rescuedPrioritized);
        savedEvent.setGuestEmails(rescuedNormalEmails);
        savedEvent.setMandatoryGuestEmails(rescuedMandatoryEmails);

        processGuestInvitations(savedEvent);
        
        return savedEvent;
    }

    /**
     * Helper Method: Iterates through the transient guest email list provided by the client payload 
     * and generates the corresponding EventParticipant database records.
     */
    private void processGuestInvitations(Event savedEvent) {
        
        // --- 1. PROCESS MANDATORY GUESTS (VIPs) ---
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
                    invitation.setResponseState(MeetingState.PENDING); // VIPs are notified immediately
                    invitation.setMandatory(true); // Tag as VIP

                    participantRepository.save(invitation);
                }
            }
        }

        // --- 2. PROCESS NORMAL GUESTS ---
        if (savedEvent.getGuestEmails() != null) {
            for (String email : savedEvent.getGuestEmails()) {
                String normalizedIdentifier = email == null ? "" : email.trim().toLowerCase();
                if (!normalizedIdentifier.isEmpty()) {
                    User guest = userRepository.findByEmail(normalizedIdentifier)
                            .orElseThrow(() -> new IllegalArgumentException("Non-existing user: " + normalizedIdentifier));

                    EventParticipant invitation = new EventParticipant();
                    invitation.setEvent(savedEvent);
                    invitation.setUser(guest);
                    invitation.setEventPriority(savedEvent.getPriority());
                    invitation.setUserPriority(Priority.MEDIUM);
                    invitation.setMandatory(false); 

                    // If Prioritization is ON and there ARE Mandatory guests, these normals go ON HOLD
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

    /**
     * Updates the response state (CONFIRMED or REJECTED) for a specific guest's invitation.
     * If all mandatory guests confirm, it releases ON_HOLD guests to PENDING.
     */
    @Transactional
    public void respondToInvitation(Long userId, Long eventId, String responseStr) {
        MeetingState newState = MeetingState.valueOf(responseStr.toUpperCase());

        // 1. Find the specific invitation
        EventParticipant invitation = participantRepository.findByUserIdAndEventId(userId, eventId)
                .orElseThrow(() -> new IllegalArgumentException("Invitation not found."));

        // 2. Update the state
        invitation.setResponseState(newState);
        participantRepository.save(invitation);

        // 3. TRIGGER LOGIC: If a mandatory guest just confirmed, check the others
        if (invitation.isMandatory() && newState == MeetingState.CONFIRMED) {
            checkAndReleaseOnHoldGuests(eventId);
        }
    }

    /**
     * Helper: Checks if all mandatory guests for an event are CONFIRMED.
     * If they are, it moves all ON_HOLD guests to PENDING.
     */
    private void checkAndReleaseOnHoldGuests(Long eventId) {
        // Fetch all participants for this specific event
        List<EventParticipant> allParticipants = participantRepository.findByEventId(eventId);

        // Check if there are any mandatory guests who HAVEN'T confirmed yet
        boolean allMandatoryConfirmed = allParticipants.stream()
                .filter(EventParticipant::isMandatory)
                .allMatch(p -> p.getResponseState() == MeetingState.CONFIRMED);

        // If everyone mandatory is on board, release the "Normal" guests
        if (allMandatoryConfirmed) {
            for (EventParticipant p : allParticipants) {
                if (p.getResponseState() == MeetingState.ON_HOLD) {
                    p.setResponseState(MeetingState.PENDING);
                    participantRepository.save(p);
                    // Note: Here is where you'd typically trigger an email/notification 
                    // to the normal guest saying "The meeting is now active for you!"
                }
            }
        }
    }

    /**
     * Cancels a meeting by its ID.
     */
    @SuppressWarnings("null")
    public void cancelMeeting(long id) {
        Event event = eventRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Meeting with ID " + id + " not found"));
        eventRepository.delete(event);
    }

    /**
     * Generates a smart suggestion when a new event conflicts with an existing event.
     */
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
}
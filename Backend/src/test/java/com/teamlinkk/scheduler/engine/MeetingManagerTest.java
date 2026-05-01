package com.teamlinkk.scheduler.engine;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import com.teamlinkk.scheduler.dao.EventParticipantRepository;
import com.teamlinkk.scheduler.dao.EventRepository;
import com.teamlinkk.scheduler.dao.UserRepository;
import com.teamlinkk.scheduler.enums.MeetingState;
import com.teamlinkk.scheduler.enums.Priority;
import com.teamlinkk.scheduler.exception.ScheduleConflictException;
import com.teamlinkk.scheduler.models.EventParticipant;
import com.teamlinkk.scheduler.models.GroupMeeting;
import com.teamlinkk.scheduler.models.Event;
import com.teamlinkk.scheduler.models.TimeSlot;
import com.teamlinkk.scheduler.models.User;

@ExtendWith(MockitoExtension.class)
class MeetingManagerTest {

    @Mock
    private EventRepository eventRepository;

    @Mock
    private UserRepository userRepository;

    @Mock
    private EventParticipantRepository participantRepository;

    @Mock
    private AuditService auditService;

    @InjectMocks
    private MeetingManager meetingManager;

    private User organizer;

    @BeforeEach
    void setUp() {
        // Using Setters to fix constructor compilation errors
        organizer = new User();
        organizer.setId(1L);
        organizer.setName("Organizer");
        organizer.setEmail("organizer@example.com");
    }

    @Test
    void checkAvailabilityReturnsTrueWhenNoOverlap() {
        TimeSlot slot = new TimeSlot(LocalDateTime.of(2026, 3, 16, 10, 0), LocalDateTime.of(2026, 3, 16, 11, 0));
        when(eventRepository.findOverlappingEvents(1L, slot.getStart(), slot.getEnd())).thenReturn(List.of());

        boolean available = meetingManager.checkAvailability(organizer, slot);

        assertTrue(available);
    }

    @Test
    void checkAvailabilityReturnsFalseWhenOverlapExists() {
        TimeSlot slot = new TimeSlot(LocalDateTime.of(2026, 3, 16, 10, 0), LocalDateTime.of(2026, 3, 16, 11, 0));
        Event existing = createMeeting(999L, Priority.MEDIUM);
        existing.setStatus(MeetingState.CONFIRMED);
        when(eventRepository.findOverlappingEvents(1L, slot.getStart(), slot.getEnd())).thenReturn(List.of(existing));

        boolean available = meetingManager.checkAvailability(organizer, slot);

        assertFalse(available);
    }

    @Test
    void validateEventReturnsSaveWhenNoConflicts() {
        Event request = createMeeting(100L, Priority.MEDIUM);

        when(userRepository.findById(1L)).thenReturn(Optional.of(organizer));
        when(eventRepository.findOverlappingEvents(eq(1L), any(), any())).thenReturn(List.of());

        Map<String, Object> response = meetingManager.validateEvent(request);

        assertEquals("SAVE", response.get("action"));
    }

    @Test
    void validateEventReturnsConfirmReplaceWhenNewEventHasHigherPriority() {
        Event request = createMeeting(200L, Priority.HIGH);
        Event conflict = createMeeting(201L, Priority.LOW);

        when(userRepository.findById(1L)).thenReturn(Optional.of(organizer));
        when(eventRepository.findOverlappingEvents(eq(1L), any(), any())).thenReturn(List.of(conflict));

        Map<String, Object> response = meetingManager.validateEvent(request);

        assertEquals("CONFIRM_REPLACE", response.get("action"));
        assertEquals(conflict.getId(), response.get("conflictingEventId"));
    }

    @Test
    void confirmAndReplaceThrowsWhenExistingHasEqualOrHigherPriority() {
        Event request = createMeeting(300L, Priority.MEDIUM);
        Event conflict = createMeeting(301L, Priority.HIGH);

        when(userRepository.findById(1L)).thenReturn(Optional.of(organizer));
        when(eventRepository.findOverlappingEvents(eq(1L), any(), any())).thenReturn(List.of(conflict));

        assertThrows(ScheduleConflictException.class, () -> meetingManager.confirmAndReplace(request));
    }

    @Test
    void addEventCreatesParticipantInvitationFromNormalizedGuestEmail() {
        Event request = createMeeting(400L, Priority.HIGH);
        
        List<String> emails = new ArrayList<>();
        emails.add("  GUEST@EXAMPLE.COM  ");
        request.setGuestEmails(emails);

        User guest = new User();
        guest.setId(2L);
        guest.setName("Guest");
        guest.setEmail("guest@example.com");

        when(userRepository.findById(1L)).thenReturn(Optional.of(organizer));
        when(userRepository.findByEmail("guest@example.com")).thenReturn(Optional.of(guest));
        when(eventRepository.save(request)).thenReturn(request);

        Event saved = meetingManager.addEvent(request);

        assertEquals(MeetingState.PENDING, saved.getStatus());

        ArgumentCaptor<EventParticipant> participantCaptor = ArgumentCaptor.forClass(EventParticipant.class);
        verify(participantRepository).save(participantCaptor.capture());

        EventParticipant invitation = participantCaptor.getValue();
        assertEquals(guest, invitation.getUser());
        assertEquals(Priority.MEDIUM, invitation.getUserPriority());
        assertEquals(Priority.HIGH, invitation.getEventPriority());
        assertEquals(MeetingState.PENDING, invitation.getResponseState());
    }

    @Test
    void addEventIgnoresBlankGuestEmailSafely() {
        Event request = createMeeting(500L, Priority.LOW);
        
        List<String> blankEmails = new ArrayList<>();
        blankEmails.add("   ");
        request.setGuestEmails(blankEmails);

        when(userRepository.findById(1L)).thenReturn(Optional.of(organizer));
        when(eventRepository.save(request)).thenReturn(request);

        // Verify the engine gracefully handles blank emails without crashing
        assertDoesNotThrow(() -> meetingManager.addEvent(request));
        
        // Verify no garbage invitation was saved
        verify(participantRepository, never()).save(any(EventParticipant.class));
    }

    @Test
    void respondToInvitationConfirmsEventWhenAllMandatoryParticipantsAccept() {
        Event event = createMeeting(600L, Priority.HIGH);
        event.setStatus(MeetingState.PENDING);

        EventParticipant mandatoryInvitation = new EventParticipant();
        mandatoryInvitation.setEvent(event);
        mandatoryInvitation.setUser(organizer);
        mandatoryInvitation.setMandatory(true);
        mandatoryInvitation.setResponseState(MeetingState.PENDING);

        EventParticipant normalInvitation = new EventParticipant();
        normalInvitation.setEvent(event);
        normalInvitation.setUser(organizer);
        normalInvitation.setMandatory(false);
        normalInvitation.setResponseState(MeetingState.ON_HOLD);

        when(participantRepository.findByUserIdAndEventId(1L, 600L)).thenReturn(Optional.of(mandatoryInvitation));
        when(participantRepository.findByEventId(600L)).thenReturn(List.of(mandatoryInvitation, normalInvitation));
        when(eventRepository.findById(600L)).thenReturn(Optional.of(event));

        meetingManager.respondToInvitation(1L, 600L, "CONFIRMED");

        verify(eventRepository).save(event);
        assertEquals(MeetingState.CONFIRMED, event.getStatus());
        assertEquals(MeetingState.PENDING, normalInvitation.getResponseState());
    }

    // Helper method using standard Setters
    private Event createMeeting(long id, Priority priority) {
        Event meeting = new GroupMeeting(); 
        meeting.setId(id);
        meeting.setTitle("Meeting");
        meeting.setDescription("Description");
        meeting.setStartTime(LocalDateTime.of(2026, 3, 16, 10, 0));
        meeting.setEndTime(LocalDateTime.of(2026, 3, 16, 11, 0));
        meeting.setOrganizer(organizer);
        meeting.setStatus(MeetingState.PENDING);
        meeting.setPriority(priority);
        return meeting;
    }
}
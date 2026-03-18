package com.teamlinkk.scheduler.engine;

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

    @InjectMocks
    private MeetingManager meetingManager;

    private User organizer;

    @BeforeEach
    void setUp() {
        organizer = new User(1L, "Organizer", "organizer@example.com");
    }

    @Test
    void checkAvailabilityReturnsTrueWhenNoOverlap() {
        TimeSlot slot = new TimeSlot(LocalDateTime.of(2026, 3, 16, 10, 0), LocalDateTime.of(2026, 3, 16, 11, 0));
        when(eventRepository.existsOverlappingEvent(1L, slot.getStart(), slot.getEnd())).thenReturn(false);

        boolean available = meetingManager.checkAvailability(organizer, slot);

        assertTrue(available);
    }

    @Test
    void checkAvailabilityReturnsFalseWhenOverlapExists() {
        TimeSlot slot = new TimeSlot(LocalDateTime.of(2026, 3, 16, 10, 0), LocalDateTime.of(2026, 3, 16, 11, 0));
        when(eventRepository.existsOverlappingEvent(1L, slot.getStart(), slot.getEnd())).thenReturn(true);

        boolean available = meetingManager.checkAvailability(organizer, slot);

        assertFalse(available);
    }

    @Test
    void validateEventReturnsSaveWhenNoConflicts() {
        GroupMeeting request = createMeeting(100L, Priority.MEDIUM);

        when(userRepository.findById(1L)).thenReturn(Optional.of(organizer));
        when(eventRepository.findOverlappingEvents(eq(1L), any(), any())).thenReturn(List.of());

        Map<String, Object> response = meetingManager.validateEvent(request);

        assertEquals("SAVE", response.get("action"));
    }

    @Test
    void validateEventReturnsConfirmReplaceWhenNewEventHasHigherPriority() {
        GroupMeeting request = createMeeting(200L, Priority.HIGH);
        GroupMeeting conflict = createMeeting(201L, Priority.LOW);

        when(userRepository.findById(1L)).thenReturn(Optional.of(organizer));
        when(eventRepository.findOverlappingEvents(eq(1L), any(), any())).thenReturn(List.of(conflict));

        Map<String, Object> response = meetingManager.validateEvent(request);

        assertEquals("CONFIRM_REPLACE", response.get("action"));
        assertEquals(conflict.getId(), response.get("conflictingEventId"));
    }

    @Test
    void confirmAndReplaceThrowsWhenExistingHasEqualOrHigherPriority() {
        GroupMeeting request = createMeeting(300L, Priority.MEDIUM);
        GroupMeeting conflict = createMeeting(301L, Priority.HIGH);

        when(userRepository.findById(1L)).thenReturn(Optional.of(organizer));
        when(eventRepository.findOverlappingEvents(eq(1L), any(), any())).thenReturn(List.of(conflict));

        assertThrows(ScheduleConflictException.class, () -> meetingManager.confirmAndReplace(request));
    }

    @Test
    void addEventCreatesParticipantInvitationFromNormalizedGuestEmail() {
        GroupMeeting request = createMeeting(400L, Priority.HIGH);
        request.setGuestEmails(List.of("  GUEST@EXAMPLE.COM  "));

        User guest = new User(2L, "Guest", "guest@example.com");

        when(userRepository.findById(1L)).thenReturn(Optional.of(organizer));
        when(userRepository.findByEmail("guest@example.com")).thenReturn(Optional.of(guest));
        when(eventRepository.save(request)).thenReturn(request);

        GroupMeeting saved = (GroupMeeting) meetingManager.addEvent(request);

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
    void addEventThrowsForBlankGuestEmail() {
        GroupMeeting request = createMeeting(500L, Priority.LOW);
        request.setGuestEmails(List.of("   "));

        when(userRepository.findById(1L)).thenReturn(Optional.of(organizer));
        when(eventRepository.save(request)).thenReturn(request);

        assertThrows(IllegalArgumentException.class, () -> meetingManager.addEvent(request));
        verify(participantRepository, never()).save(any(EventParticipant.class));
    }

    private GroupMeeting createMeeting(long id, Priority priority) {
        return new GroupMeeting(
                id,
                "Meeting",
                "Description",
                LocalDateTime.of(2026, 3, 16, 10, 0),
                LocalDateTime.of(2026, 3, 16, 11, 0),
                organizer,
                MeetingState.PENDING,
                priority
        );
    }
}

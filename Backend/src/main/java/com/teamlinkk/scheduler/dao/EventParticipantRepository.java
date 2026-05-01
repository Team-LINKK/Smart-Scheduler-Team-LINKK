package com.teamlinkk.scheduler.dao;

import com.teamlinkk.scheduler.models.EventParticipant;
import com.teamlinkk.scheduler.enums.MeetingState;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;
import java.util.Optional; 

@Repository
public interface EventParticipantRepository extends JpaRepository<EventParticipant, Long> {
    List<EventParticipant> findByUserIdAndResponseState(Long userId, MeetingState state);
    List<EventParticipant> findByUserId(Long userId);
    List<EventParticipant> findByEventId(Long eventId);
    List<EventParticipant> findAllByUserIdAndResponseStateIn(Long userId, List<MeetingState> states);
    
    Optional<EventParticipant> findByUserIdAndEventId(Long userId, Long eventId);

    // --- NEW: Queries to find Alerts ---
    List<EventParticipant> findByEvent_Organizer_IdAndResponseState(Long organizerId, MeetingState state);
}
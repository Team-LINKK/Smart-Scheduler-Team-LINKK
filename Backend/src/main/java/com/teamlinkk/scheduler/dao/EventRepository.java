package com.teamlinkk.scheduler.dao;

import com.teamlinkk.scheduler.models.Event;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;

@Repository
public interface EventRepository extends JpaRepository<Event, Long> {

    /**
     * Checks if the specified organizer has any event that overlaps the given time range.
     */
    /**
 * Checks overlapping events for a user who is a GUEST (via event_participants),
 * not the organizer. Used when a guest accepts an invitation.
 */
       @Query("SELECT e FROM Event e " +
              "JOIN EventParticipant ep ON ep.event.id = e.id " +
              "WHERE ep.user.id = :userId " +
              "AND ep.responseState = com.teamlinkk.scheduler.enums.MeetingState.CONFIRMED " +
              "AND e.status <> com.teamlinkk.scheduler.enums.MeetingState.CANCELLED " +
              "AND NOT (e.endTime <= :start OR e.startTime >= :end)")
       List<Event> findOverlappingGuestEvents(@Param("userId") long userId,
                                          @Param("start") LocalDateTime start,
                                          @Param("end") LocalDateTime end);

    @Query("SELECT CASE WHEN COUNT(e) > 0 THEN true ELSE false END " +
           "FROM Event e " +
           "WHERE e.organizer.id = :organizerId " +
           "AND e.status <> com.teamlinkk.scheduler.enums.MeetingState.CANCELLED " +
           "AND NOT (e.endTime <= :start OR e.startTime >= :end)")
    boolean existsOverlappingEvent(@Param("organizerId") long organizerId,
                                   @Param("start") LocalDateTime start,
                                   @Param("end") LocalDateTime end);

    @Query("SELECT e FROM Event e " +
           "WHERE e.organizer.id = :organizerId " +
           "AND e.status <> com.teamlinkk.scheduler.enums.MeetingState.CANCELLED " +
           "AND NOT (e.endTime <= :start OR e.startTime >= :end)")
    List<Event> findOverlappingEvents(@Param("organizerId") long organizerId,
                                      @Param("start") LocalDateTime start,
                                      @Param("end") LocalDateTime end);

    
    List<Event> findAllByParentRecurringId(long parentRecurringId);

    @Query("SELECT e FROM Event e WHERE e.parentRecurringId = :seriesId AND CAST(e.startTime AS date) = :occurrenceDate")
    List<Event> findByParentRecurringIdAndDate(@Param("seriesId") long seriesId, @Param("occurrenceDate") java.time.LocalDate occurrenceDate);

    @Query("SELECT e FROM Event e WHERE e.parentRecurringId = :seriesId AND CAST(e.startTime AS date) >= :fromDate")
    List<Event> findByParentRecurringIdFromDate(@Param("seriesId") long seriesId, @Param("fromDate") java.time.LocalDate fromDate);
}
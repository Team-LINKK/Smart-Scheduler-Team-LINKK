package com.agendamanager.repository;

import com.agendamanager.entity.EventParticipants;
import com.agendamanager.entity.EventParticipantsId;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;

/**
 * Repository interface for EventParticipants entity
 * 
 * Provides CRUD operations and custom queries for managing the relationship
 * between Users and Events, including priority information.
 */
@Repository
public interface EventParticipantsRepository extends JpaRepository<EventParticipants, EventParticipantsId> {

    /**
     * Find all participations for a specific user
     */
    @Query("SELECT ep FROM EventParticipants ep WHERE ep.user.id = :userId")
    List<EventParticipants> findByUserId(@Param("userId") Long userId);

    /**
     * Find all participants for a specific event
     */
    @Query("SELECT ep FROM EventParticipants ep WHERE ep.event.id = :eventId")
    List<EventParticipants> findByEventId(@Param("eventId") Long eventId);

    /**
     * Find participations for a user with high user priority (>= threshold)
     */
    @Query("SELECT ep FROM EventParticipants ep WHERE ep.user.id = :userId AND ep.userPriority >= :threshold")
    List<EventParticipants> findHighPriorityEventsForUser(@Param("userId") Long userId, 
                                                           @Param("threshold") Integer threshold);

    /**
     * Find participants for an event with high event priority (>= threshold)
     */
    @Query("SELECT ep FROM EventParticipants ep WHERE ep.event.id = :eventId AND ep.eventPriority >= :threshold")
    List<EventParticipants> findHighPriorityParticipantsForEvent(@Param("eventId") Long eventId, 
                                                                  @Param("threshold") Integer threshold);

    /**
     * Find events for a user within a time range
     */
    @Query("SELECT ep FROM EventParticipants ep WHERE ep.user.id = :userId " +
           "AND ep.event.startTime >= :startTime AND ep.event.endTime <= :endTime " +
           "ORDER BY ep.event.startTime ASC")
    List<EventParticipants> findUserEventsInTimeRange(@Param("userId") Long userId,
                                                       @Param("startTime") LocalDateTime startTime,
                                                       @Param("endTime") LocalDateTime endTime);

    /**
     * Find conflicting events for a user (events that overlap with given time range)
     */
    @Query("SELECT ep FROM EventParticipants ep WHERE ep.user.id = :userId " +
           "AND ep.event.startTime < :endTime AND ep.event.endTime > :startTime")
    List<EventParticipants> findConflictingEventsForUser(@Param("userId") Long userId,
                                                          @Param("startTime") LocalDateTime startTime,
                                                          @Param("endTime") LocalDateTime endTime);

    /**
     * Find participations by status
     */
    @Query("SELECT ep FROM EventParticipants ep WHERE ep.user.id = :userId AND ep.status = :status")
    List<EventParticipants> findByUserIdAndStatus(@Param("userId") Long userId, 
                                                   @Param("status") String status);

    /**
     * Get average user priority for an event
     */
    @Query("SELECT AVG(ep.userPriority) FROM EventParticipants ep WHERE ep.event.id = :eventId")
    Double getAverageUserPriorityForEvent(@Param("eventId") Long eventId);

    /**
     * Get average event priority for a user across all their events
     */
    @Query("SELECT AVG(ep.eventPriority) FROM EventParticipants ep WHERE ep.user.id = :userId")
    Double getAverageEventPriorityForUser(@Param("userId") Long userId);

    /**
     * Delete all participations for a user
     */
    void deleteByUserId(Long userId);

    /**
     * Delete all participations for an event
     */
    void deleteByEventId(Long eventId);
}

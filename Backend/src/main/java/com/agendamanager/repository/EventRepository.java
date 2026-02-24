package com.agendamanager.repository;

import com.agendamanager.entity.Event;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

/**
 * Repository interface for Event entity
 * 
 * Provides CRUD operations and custom queries for Event management.
 */
@Repository
public interface EventRepository extends JpaRepository<Event, Long> {

    /**
     * Find events by title (case-insensitive partial match)
     */
    List<Event> findByTitleContainingIgnoreCase(String title);

    /**
     * Find events within a time range
     */
    @Query("SELECT e FROM Event e WHERE e.startTime >= :startTime AND e.endTime <= :endTime")
    List<Event> findEventsBetween(@Param("startTime") LocalDateTime startTime, 
                                   @Param("endTime") LocalDateTime endTime);

    /**
     * Find events that overlap with a given time range
     */
    @Query("SELECT e FROM Event e WHERE e.startTime < :endTime AND e.endTime > :startTime")
    List<Event> findOverlappingEvents(@Param("startTime") LocalDateTime startTime, 
                                       @Param("endTime") LocalDateTime endTime);

    /**
     * Find events by type
     */
    List<Event> findByEventType(String eventType);

    /**
     * Find event with participants (fetch join to avoid N+1 problem)
     */
    @Query("SELECT e FROM Event e LEFT JOIN FETCH e.eventParticipants WHERE e.id = :id")
    Optional<Event> findByIdWithParticipants(@Param("id") Long id);

    /**
     * Find upcoming events (events that start after now)
     */
    @Query("SELECT e FROM Event e WHERE e.startTime > :now ORDER BY e.startTime ASC")
    List<Event> findUpcomingEvents(@Param("now") LocalDateTime now);

    /**
     * Find past events (events that ended before now)
     */
    @Query("SELECT e FROM Event e WHERE e.endTime < :now ORDER BY e.startTime DESC")
    List<Event> findPastEvents(@Param("now") LocalDateTime now);
}

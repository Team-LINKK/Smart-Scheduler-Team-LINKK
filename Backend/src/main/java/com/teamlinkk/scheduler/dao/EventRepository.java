package com.teamlinkk.scheduler.dao;

import com.teamlinkk.scheduler.models.Event;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;

/**
 * Spring Data JPA repository for Event entities.
 * Encapsulates queries related to event retrieval and conflict checks.
 */
@Repository
public interface EventRepository extends JpaRepository<Event, Long> {

    /**
     * Checks if the specified organizer has any event that overlaps the given time range.
     * Uses the same interval-overlap condition as before:
     * NOT (existing.endTime <= :start OR existing.startTime >= :end)
     */
    @Query("SELECT CASE WHEN COUNT(e) > 0 THEN true ELSE false END " +
           "FROM Event e " +
           "WHERE e.organizer.id = :organizerId " +
           "AND NOT (e.endTime <= :start OR e.startTime >= :end)")
    boolean existsOverlappingEvent(@Param("organizerId") long organizerId,
                                   @Param("start") LocalDateTime start,
                                   @Param("end") LocalDateTime end);
}


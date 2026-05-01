package com.teamlinkk.scheduler.dao;

import com.teamlinkk.scheduler.models.RecurringMeeting;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;


@Repository
public interface RecurringMeetingRepository extends JpaRepository<RecurringMeeting, Long> {

    /**
     * Find all active recurring meeting series owned by a specific organiser.
     * Used to populate the "Recurring Meetings" management panel in the UI.
     *
     * @param organiserId the ID of the primary user (organiser)
     * @return list of active series, ordered by series start date ascending
     */
    @Query("SELECT r FROM RecurringMeeting r " +
           "WHERE r.organiser.id = :organiserId AND r.active = true " +
           "ORDER BY r.seriesStartDate ASC")
    List<RecurringMeeting> findAllActiveByOrganiser(@Param("organiserId") long organiserId);

    /**
     * Find all series (active or not) owned by an organiser.
     * Used for audit/history views.
     *
     * @param organiserId the ID of the primary user
     * @return all series, including cancelled ones
     */
    @Query("SELECT r FROM RecurringMeeting r " +
           "WHERE r.organiser.id = :organiserId " +
           "ORDER BY r.createdAt DESC")
    List<RecurringMeeting> findAllByOrganiser(@Param("organiserId") long organiserId);

    /**
     * Find all active series that have NOT yet been fully expanded up to the target date.
     * Called by the scheduled expansion job to find series needing new occurrences generated.
     *
     * The condition "r.lastExpandedUpTo IS NULL OR r.lastExpandedUpTo < :targetDate" catches:
     *  - Brand-new series that have never been expanded (lastExpandedUpTo is null)
     *  - Series where the lookahead window has advanced past the last expansion date
     *
     * @param targetDate the date up to which we want occurrences to be generated
     * @return series that need their occurrences refreshed
     */
    @Query("SELECT r FROM RecurringMeeting r " +
           "WHERE r.active = true " +
           "AND (r.seriesEndDate IS NULL OR r.seriesEndDate >= CURRENT_DATE) " +
           "AND (r.lastExpandedUpTo IS NULL OR r.lastExpandedUpTo < :targetDate)")
    List<RecurringMeeting> findSeriesNeedingExpansion(@Param("targetDate") LocalDate targetDate);

    /**
     * Count how many Event occurrences have already been generated for a given series.
     * Used by RecurringMeetingService to enforce the maxOccurrences limit.
     *
     * @param recurringMeetingId the series template ID
     * @return number of Events already generated for this series
     */
    @Query("SELECT COUNT(e) FROM Event e WHERE e.parentRecurringId = :recurringMeetingId")
    long countGeneratedOccurrences(@Param("recurringMeetingId") long recurringMeetingId);

    /**
     * Find all recurring series whose end date has passed or whose active flag is false.
     * Used by a cleanup job to archive old series from the active list.
     *
     * @return list of series that are either expired or manually deactivated
     */
    @Query("SELECT r FROM RecurringMeeting r " +
           "WHERE r.active = false " +
           "OR (r.seriesEndDate IS NOT NULL AND r.seriesEndDate < CURRENT_DATE)")
    List<RecurringMeeting> findExpiredSeries();
}

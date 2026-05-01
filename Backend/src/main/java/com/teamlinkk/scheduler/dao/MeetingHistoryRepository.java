package com.teamlinkk.scheduler.dao;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.teamlinkk.scheduler.models.MeetingHistory;

@Repository
public interface MeetingHistoryRepository extends JpaRepository<MeetingHistory, Long> {

    /** All history entries for a single event, newest first. */
    List<MeetingHistory> findByEventIdOrderByTimestampDesc(Long eventId);

    /** All history entries created by a specific user, newest first. */
    List<MeetingHistory> findByPerformedByUserIdOrderByTimestampDesc(Long performedByUserId);
}

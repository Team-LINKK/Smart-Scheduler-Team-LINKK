package com.teamlinkk.scheduler.engine;

import java.time.LocalDateTime;
import java.util.List;

import org.springframework.stereotype.Service;

import com.teamlinkk.scheduler.dao.MeetingHistoryRepository;
import com.teamlinkk.scheduler.enums.MeetingState;
import com.teamlinkk.scheduler.models.Event;
import com.teamlinkk.scheduler.models.MeetingHistory;

/**
 * Writes and reads audit-log rows for events.
 *
 * Closes proposal FR 3.2 (maintain meeting history). Each public method
 * here corresponds to one type of change MeetingManager performs on an
 * Event, and persists a {@link MeetingHistory} row describing it.
 */
@Service
public class AuditService {

    private final MeetingHistoryRepository historyRepository;

    public AuditService(MeetingHistoryRepository historyRepository) {
        this.historyRepository = historyRepository;
    }

    public void logCreate(Event event, Long performedByUserId) {
        MeetingHistory entry = new MeetingHistory(
                event.getId(),
                "CREATED",
                performedByUserId,
                "Meeting created: " + event.getTitle()
        );
        entry.setNewStartTime(event.getStartTime());
        entry.setNewEndTime(event.getEndTime());
        entry.setNewStatus(event.getStatus() != null ? event.getStatus().name() : null);
        historyRepository.save(entry);
    }

    public void logCancel(Event event, Long performedByUserId) {
        MeetingHistory entry = new MeetingHistory(
                event.getId(),
                "CANCELLED",
                performedByUserId,
                "Meeting cancelled: " + event.getTitle()
        );
        entry.setOldStatus(event.getStatus() != null ? event.getStatus().name() : null);
        entry.setNewStatus(MeetingState.CANCELLED.name());
        entry.setOldStartTime(event.getStartTime());
        entry.setOldEndTime(event.getEndTime());
        historyRepository.save(entry);
    }

    public void logReschedule(Event event,
                              LocalDateTime oldStart,
                              LocalDateTime oldEnd,
                              Long performedByUserId) {
        MeetingHistory entry = new MeetingHistory(
                event.getId(),
                "RESCHEDULED",
                performedByUserId,
                "Meeting time changed for: " + event.getTitle()
        );
        entry.setOldStartTime(oldStart);
        entry.setOldEndTime(oldEnd);
        entry.setNewStartTime(event.getStartTime());
        entry.setNewEndTime(event.getEndTime());
        historyRepository.save(entry);
    }

    public void logStatusChange(Event event, MeetingState oldStatus, Long performedByUserId) {
        MeetingHistory entry = new MeetingHistory(
                event.getId(),
                "STATUS_CHANGED",
                performedByUserId,
                "Status changed for: " + event.getTitle()
        );
        entry.setOldStatus(oldStatus != null ? oldStatus.name() : null);
        entry.setNewStatus(event.getStatus() != null ? event.getStatus().name() : null);
        historyRepository.save(entry);
    }

    public List<MeetingHistory> getHistoryForEvent(Long eventId) {
        return historyRepository.findByEventIdOrderByTimestampDesc(eventId);
    }

    public List<MeetingHistory> getHistoryByUser(Long userId) {
        return historyRepository.findByPerformedByUserIdOrderByTimestampDesc(userId);
    }
}

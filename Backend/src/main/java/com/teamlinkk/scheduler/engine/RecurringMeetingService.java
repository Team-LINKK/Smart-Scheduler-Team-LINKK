package com.teamlinkk.scheduler.engine;

import com.teamlinkk.scheduler.dao.EventRepository;
import com.teamlinkk.scheduler.dao.RecurringMeetingRepository;
import com.teamlinkk.scheduler.enums.MeetingState;
import com.teamlinkk.scheduler.enums.RecurrenceType;
import com.teamlinkk.scheduler.models.Event;
import com.teamlinkk.scheduler.models.RecurringMeeting;
import com.teamlinkk.scheduler.models.User;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.Optional;

@Service
public class RecurringMeetingService {

    // Rolling expansion: how many days ahead to generate occurrences
    private static final int EXPANSION_LOOKAHEAD_DAYS = 60;

    // Safety ceiling: never expand more than this many occurrences in one call
    private static final int MAX_EXPAND_PER_CALL = 200;

    private final RecurringMeetingRepository recurringMeetingRepository;
    private final EventRepository eventRepository;
    private final MeetingManager meetingManager;

    public RecurringMeetingService(RecurringMeetingRepository recurringMeetingRepository,
                                   EventRepository eventRepository,
                                   MeetingManager meetingManager) {
        this.recurringMeetingRepository = recurringMeetingRepository;
        this.eventRepository            = eventRepository;
        this.meetingManager             = meetingManager;
    }

    // =========================================================================
    // CREATE
    // =========================================================================

    @Transactional
    public RecurringMeeting createSeries(User organiser,
                                          String title,
                                          String description,
                                          LocalTime startTime,
                                          int durationMinutes,
                                          RecurrenceType recurrenceType,
                                          LocalDate seriesStartDate,
                                          LocalDate seriesEndDate,
                                          int maxOccurrences,
                                          String guestEmails,
                                          String mandatoryEmails) {
        RecurringMeeting series = new RecurringMeeting(
                organiser, title, startTime, durationMinutes, recurrenceType, seriesStartDate);
        series.setDescription(description);
        series.setSeriesEndDate(seriesEndDate);
        series.setMaxOccurrences(maxOccurrences > 0 ? maxOccurrences : 52);
        series.setGuestEmails(guestEmails);
        series.setMandatoryGuestEmails(mandatoryEmails);

        series = recurringMeetingRepository.save(series);

        // Immediately generate the first batch of occurrences
        expandOccurrences(series);

        return series;
    }



    @Transactional
    public List<Event> expandOccurrences(RecurringMeeting series) {
        LocalDate today      = LocalDate.now();
        LocalDate expandUpTo = today.plusDays(EXPANSION_LOOKAHEAD_DAYS);

        // Don't exceed the series hard end date
        if (series.getSeriesEndDate() != null && series.getSeriesEndDate().isBefore(expandUpTo)) {
            expandUpTo = series.getSeriesEndDate();
        }

        // Starting point: one day after the last expansion (or the series start)
        LocalDate cursor = series.getLastExpandedUpTo() != null
                ? series.getLastExpandedUpTo().plusDays(1)
                : series.getSeriesStartDate();

        // How many occurrences have already been created?
        long alreadyGenerated = recurringMeetingRepository.countGeneratedOccurrences(series.getId());

        List<Event> created = new ArrayList<>();
        int safetyCounter   = 0;

        while (!cursor.isAfter(expandUpTo) && safetyCounter < MAX_EXPAND_PER_CALL) {
            safetyCounter++;

            // Check occurrence cap
            if ((alreadyGenerated + created.size()) >= series.getMaxOccurrences()) break;

            // Should this specific date receive an occurrence?
            if (dateMatchesRecurrence(cursor, series)) {
                Event occurrence = buildOccurrenceEvent(series, cursor);
                try {
                    Event saved = meetingManager.addEvent(occurrence);
                    created.add(saved);
                } catch (Exception e) {
                    Event saved = eventRepository.save(occurrence);
                    created.add(saved);
                }
            }

            cursor = cursor.plusDays(1);
        }

        // Persist how far we expanded
        series.setLastExpandedUpTo(expandUpTo);
        recurringMeetingRepository.save(series);

        return created;
    }



    @Transactional
    public Optional<RecurringMeeting> updateSeriesMetadata(long seriesId,
                                                            String newTitle,
                                                            String newDesc) {
        return recurringMeetingRepository.findById(seriesId).map(series -> {
            if (newTitle != null && !newTitle.isBlank()) series.setTitle(newTitle);
            if (newDesc  != null)                        series.setDescription(newDesc);
            return recurringMeetingRepository.save(series);
        });
    }



    @Transactional
    public boolean skipOccurrence(long seriesId, LocalDate occurrenceDate) {
        // Find the Event generated for this series on the given date
        List<Event> matches = eventRepository
                .findByParentRecurringIdAndDate(seriesId, occurrenceDate);

        if (matches.isEmpty()) return false;

        for (Event e : matches) {
            e.setStatus(MeetingState.CANCELLED);
            eventRepository.save(e);
        }
        return true;
    }

    @Transactional
    public Optional<RecurringMeeting> cancelFromDate(long seriesId, LocalDate fromDate) {
        return recurringMeetingRepository.findById(seriesId).map(series -> {
            // Cancel all generated Events from the given date onwards
            List<Event> futureOccurrences =
                    eventRepository.findByParentRecurringIdFromDate(seriesId, fromDate);
            for (Event e : futureOccurrences) {
                e.setStatus(MeetingState.CANCELLED);
                eventRepository.save(e);
            }
            // Prevent future generation
            series.setSeriesEndDate(fromDate.minusDays(1));
            return recurringMeetingRepository.save(series);
        });
    }

    @Transactional
    public void cancelEntireSeries(long seriesId) {
        recurringMeetingRepository.findById(seriesId).ifPresent(series -> {
            series.setActive(false);
            List<Event> allOccurrences =
                    eventRepository.findAllByParentRecurringId(seriesId);
            for (Event e : allOccurrences) {
                if (e.getStatus() != MeetingState.CANCELLED) {
                    e.setStatus(MeetingState.CANCELLED);
                    eventRepository.save(e);
                }
            }
            recurringMeetingRepository.save(series);
        });
    }


    @Scheduled(cron = "0 5 0 * * *")
    @Transactional
    public void refreshAllSeriesExpansion() {
        LocalDate targetDate = LocalDate.now().plusDays(EXPANSION_LOOKAHEAD_DAYS);
        List<RecurringMeeting> needExpansion =
                recurringMeetingRepository.findSeriesNeedingExpansion(targetDate);

        for (RecurringMeeting series : needExpansion) {
            try {
                expandOccurrences(series);
            } catch (Exception ex) {
                System.err.println("[RecurringMeetingService] Failed to expand series "
                        + series.getId() + ": " + ex.getMessage());
            }
        }
    }



    public List<RecurringMeeting> getSeriesForOrganiser(long organiserId) {
        return recurringMeetingRepository.findAllActiveByOrganiser(organiserId);
    }

    public Optional<RecurringMeeting> getSeriesById(long seriesId) {
        return recurringMeetingRepository.findById(seriesId);
    }

    private boolean dateMatchesRecurrence(LocalDate date, RecurringMeeting series) {
        switch (series.getRecurrenceType()) {
            case DAILY:
                return true; 

            case WEEKLY:
                return date.getDayOfWeek() == series.getSeriesStartDate().getDayOfWeek();

            case WEEKDAYS:
                DayOfWeek dow = date.getDayOfWeek();
                return dow != DayOfWeek.SATURDAY && dow != DayOfWeek.SUNDAY;

            case MONTHLY:
                return date.getDayOfMonth() == series.getSeriesStartDate().getDayOfMonth();

            default:
                return false;
        }
    }

    private Event buildOccurrenceEvent(RecurringMeeting series, LocalDate date) {
        LocalDateTime start = LocalDateTime.of(date, series.getStartTime());
        LocalDateTime end   = start.plusMinutes(series.getDurationMinutes());

        int totalGuests = 0;
        if (series.getGuestEmails() != null && !series.getGuestEmails().trim().isEmpty()) {
            totalGuests += series.getGuestEmails().split(",").length;
        }
        if (series.getMandatoryGuestEmails() != null && !series.getMandatoryGuestEmails().trim().isEmpty()) {
            totalGuests += series.getMandatoryGuestEmails().split(",").length;
        }

        Event event;
        if (totalGuests == 0) {
            event = new com.teamlinkk.scheduler.models.PersonalMeeting();
        } else if (totalGuests == 1) {
            event = new com.teamlinkk.scheduler.models.OneOnOneMeeting();
        } else {
            event = new com.teamlinkk.scheduler.models.GroupMeeting();
        }
        
        event.setTitle(series.getTitle() + " (Recurring)");
        event.setDescription(series.getDescription());
        event.setStartTime(start);
        event.setEndTime(end);
        event.setPriority(series.getPriority());
        event.setStatus(MeetingState.CONFIRMED); 
        
        User organizer = new User();
        organizer.setId(series.getOrganiser().getId());
        event.setOrganizer(organizer); 
        
        if (series.getGuestEmails() != null && !series.getGuestEmails().trim().isEmpty()) {
            event.setGuestEmails(Arrays.asList(series.getGuestEmails().split("\\s*,\\s*")));
        } else {
            event.setGuestEmails(new ArrayList<>());
        }

        if (series.getMandatoryGuestEmails() != null && !series.getMandatoryGuestEmails().trim().isEmpty()) {
            event.setMandatoryGuestEmails(Arrays.asList(series.getMandatoryGuestEmails().split("\\s*,\\s*")));
        } else {
            event.setMandatoryGuestEmails(new ArrayList<>());
        }
        
        event.setParentRecurringId(series.getId());

        return event;
    }
}
package com.teamlinkk.scheduler.controller;

import com.teamlinkk.scheduler.dao.RecurringMeetingRepository;
import com.teamlinkk.scheduler.engine.RecurringMeetingService;
import com.teamlinkk.scheduler.enums.RecurrenceType;
import com.teamlinkk.scheduler.models.RecurringMeeting;
import com.teamlinkk.scheduler.models.User;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.Map;

/**
 * RecurringMeetingController — REST endpoints for managing recurring meeting series.
 */
@RestController
@RequestMapping("/api/recurring")
@CrossOrigin(origins = "*") // Adjust in production to match the frontend origin
public class RecurringMeetingController {

    private final RecurringMeetingService recurringMeetingService;
    private final RecurringMeetingRepository recurringMeetingRepository;

    public RecurringMeetingController(RecurringMeetingService recurringMeetingService,
                                       RecurringMeetingRepository recurringMeetingRepository) {
        this.recurringMeetingService    = recurringMeetingService;
        this.recurringMeetingRepository = recurringMeetingRepository;
    }

    // ── GET: list all active series for an organiser ─────────────────────────

    @GetMapping("/{organiserId}")
    public ResponseEntity<List<RecurringMeeting>> getSeriesForOrganiser(
            @PathVariable long organiserId) {
        List<RecurringMeeting> series =
                recurringMeetingService.getSeriesForOrganiser(organiserId);
        return ResponseEntity.ok(series);
    }

    // ── POST: create a new series ────────────────────────────────────────────

    @PostMapping("/create")
    public ResponseEntity<?> createSeries(@RequestBody Map<String, Object> body) {
        try {
            long   organiserId    = Long.parseLong(body.get("organiserId").toString());
            String title          = body.get("title").toString();
            
            // FIX: Added null safety checks before calling .toString()
            String description    = body.containsKey("description") && body.get("description") != null 
                                    ? body.get("description").toString() : null;
                                    
            LocalTime startTime   = LocalTime.parse(body.get("startTime").toString());
            int duration          = Integer.parseInt(body.get("durationMinutes").toString());
            RecurrenceType rtype  = RecurrenceType.valueOf(body.get("recurrenceType").toString());
            LocalDate startDate   = LocalDate.parse(body.get("seriesStartDate").toString());
            
            LocalDate endDate     = body.containsKey("seriesEndDate") && body.get("seriesEndDate") != null
                                    ? LocalDate.parse(body.get("seriesEndDate").toString()) : null;
                                    
            int maxOcc            = body.containsKey("maxOccurrences") && body.get("maxOccurrences") != null
                                    ? Integer.parseInt(body.get("maxOccurrences").toString()) : 52;
                                    
            String guestEmails    = body.containsKey("guestEmails") && body.get("guestEmails") != null
                                    ? body.get("guestEmails").toString() : null;
            
            // FIX: Added null safety check here too!
            String mandatoryEmails = body.containsKey("mandatoryEmails") && body.get("mandatoryEmails") != null
                                    ? body.get("mandatoryEmails").toString() : null;

            // Resolve the User object
            User organiser = new User();
            organiser.setId(organiserId);

            RecurringMeeting series = recurringMeetingService.createSeries(
                    organiser, title, description, startTime, duration,
                    rtype, startDate, endDate, maxOcc, guestEmails, mandatoryEmails);

            return ResponseEntity.ok(series);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body("Failed to create series: " + e.getMessage());
        }
    }

    // ── PATCH: update title / description ────────────────────────────────────

    @PatchMapping("/{seriesId}/update")
    public ResponseEntity<?> updateSeries(@PathVariable long seriesId,
                                           @RequestBody Map<String, String> body) {
        return recurringMeetingService.updateSeriesMetadata(
                seriesId,
                body.get("title"),
                body.get("description"))
                .map(s -> ResponseEntity.ok((Object) s))
                .orElse(ResponseEntity.notFound().build());
    }

    // ── DELETE: skip one occurrence ───────────────────────────────────────────

    @DeleteMapping("/{seriesId}/skip")
    public ResponseEntity<?> skipOccurrence(@PathVariable long seriesId,
                                             @RequestParam String date) {
        LocalDate occurrenceDate = LocalDate.parse(date);
        boolean skipped = recurringMeetingService.skipOccurrence(seriesId, occurrenceDate);
        if (skipped) {
            return ResponseEntity.ok(Map.of("message", "Occurrence on " + date + " cancelled."));
        }
        return ResponseEntity.notFound().build();
    }

    // ── DELETE: cancel this and all future occurrences ────────────────────────

    @DeleteMapping("/{seriesId}/cancel-from")
    public ResponseEntity<?> cancelFromDate(@PathVariable long seriesId,
                                             @RequestParam String fromDate) {
        return recurringMeetingService.cancelFromDate(seriesId, LocalDate.parse(fromDate))
                .map(s -> ResponseEntity.ok(
                        (Object) Map.of("message", "Series cancelled from " + fromDate)))
                .orElse(ResponseEntity.notFound().build());
    }

    // ── DELETE: cancel the entire series ─────────────────────────────────────

    @DeleteMapping("/{seriesId}/cancel-all")
    public ResponseEntity<?> cancelEntireSeries(@PathVariable long seriesId) {
        recurringMeetingService.cancelEntireSeries(seriesId);
        return ResponseEntity.ok(Map.of("message", "Entire series cancelled."));
    }
}
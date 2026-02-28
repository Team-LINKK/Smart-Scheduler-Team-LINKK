package com.teamlinkk.scheduler.models;

import java.time.LocalDateTime;

/**
 * Simple value object representing a time slot used for availability checks.
 */
public class TimeSlot {

    private LocalDateTime start;
    private LocalDateTime end;

    public TimeSlot() {
    }

    public TimeSlot(LocalDateTime start, LocalDateTime end) {
        this.start = start;
        this.end = end;
    }

    public LocalDateTime getStart() {
        return start;
    }

    public void setStart(LocalDateTime start) {
        this.start = start;
    }

    public LocalDateTime getEnd() {
        return end;
    }

    public void setEnd(LocalDateTime end) {
        this.end = end;
    }
}


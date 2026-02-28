package com.teamlinkk.scheduler.exception;

/**
 * Thrown when an event cannot be scheduled due to a time conflict.
 */
public class ScheduleConflictException extends RuntimeException {

    public ScheduleConflictException(String message) {
        super(message);
    }
}

package com.teamlinkk.scheduler.models;

import com.teamlinkk.scheduler.enums.MeetingState;
import com.teamlinkk.scheduler.enums.Priority;
import jakarta.persistence.DiscriminatorValue;
import jakarta.persistence.Entity;
import jakarta.persistence.Transient;

import java.time.LocalDateTime;

/**
 * Represents a one-on-one meeting between an organizer and a single other participant.
 * Inherits common behavior and data from Event.
 */
@Entity
@DiscriminatorValue("ONE_ON_ONE")
public class OneOnOneMeeting extends Event {

    @Transient
    private EventParticipant otherParticipant;

    public OneOnOneMeeting() {
        super();
    }

    public OneOnOneMeeting(long id,
                           String title,
                           String description,
                           LocalDateTime startTime,
                           LocalDateTime endTime,
                           User organizer,
                           MeetingState status,
                           Priority priority,
                           EventParticipant otherParticipant) {
        super(id, title, description, startTime, endTime, organizer, status, priority);
        this.otherParticipant = otherParticipant;
    }

    public EventParticipant getOtherParticipant() {
        return otherParticipant;
    }

    public void setOtherParticipant(EventParticipant otherParticipant) {
        this.otherParticipant = otherParticipant;
    }

    @Override
    public void confirm() {
        setStatus(MeetingState.CONFIRMED);
    }

    @Override
    public void cancel() {
        setStatus(MeetingState.CANCELLED);
    }

    @Override
    public OneOnOneMeeting clone() {
        return (OneOnOneMeeting) super.clone();
    }
}


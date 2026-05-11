package com.teamlinkk.scheduler.models;

import java.time.LocalDateTime;

import com.teamlinkk.scheduler.enums.MeetingState;
import com.teamlinkk.scheduler.enums.Priority;

import jakarta.persistence.DiscriminatorValue;
import jakarta.persistence.Entity;

@Entity
@DiscriminatorValue("PERSONAL")
public class PersonalMeeting extends Event {

    public PersonalMeeting() {
        super();
    }

    public PersonalMeeting(long id,
                           String title,
                           String description,
                           LocalDateTime startTime,
                           LocalDateTime endTime,
                           User organizer,
                           MeetingState status,
                           Priority priority) {
        super(id, title, description, startTime, endTime, organizer, status, priority);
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
    public PersonalMeeting clone() {
        return (PersonalMeeting) super.clone();
    }
}

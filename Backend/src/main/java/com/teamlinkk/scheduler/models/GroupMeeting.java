package com.teamlinkk.scheduler.models;

import com.teamlinkk.scheduler.enums.MeetingState;
import com.teamlinkk.scheduler.enums.Priority;
import com.teamlinkk.scheduler.models.iterator.ParticipantIterator;
import jakarta.persistence.DiscriminatorValue;
import jakarta.persistence.Entity;
import jakarta.persistence.Transient;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Iterator;
import java.util.List;

@Entity
@DiscriminatorValue("GROUP")
public class GroupMeeting extends Event implements Iterable<EventParticipant> {

    @Transient
    private final List<EventParticipant> participants = new ArrayList<>();

    public GroupMeeting() {
        super();
    }

    public GroupMeeting(long id,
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
    public Iterator<EventParticipant> iterator() {
        return new ParticipantIterator(participants);
    }

    public List<EventParticipant> getParticipants() {
        return Collections.unmodifiableList(participants);
    }

    public void addParticipant(EventParticipant participant) {
        if (participant != null) {
            participants.add(participant);
        }
    }

    public void removeParticipant(EventParticipant participant) {
        participants.remove(participant);
    }

    public boolean hasQuorum(int minimumConfirmed) {
        int confirmedCount = 0;
        for (EventParticipant participant : this) {
            if (participant.getResponseState() == MeetingState.CONFIRMED) {
                confirmedCount++;
            }
        }
        return confirmedCount >= minimumConfirmed;
    }

    public boolean areAllEssentialParticipantsConfirmed() {
        for (EventParticipant participant : this) {
            if (participant.getEventPriority() == Priority.HIGH
                    && participant.getResponseState() != MeetingState.CONFIRMED) {
                return false;
            }
        }
        return true;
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
    public GroupMeeting clone() {
        return (GroupMeeting) super.clone();
    }
}


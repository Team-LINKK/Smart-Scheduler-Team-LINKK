package com.teamlinkk.scheduler.models;

import com.teamlinkk.scheduler.enums.MeetingState;
import com.teamlinkk.scheduler.enums.Priority;
import jakarta.persistence.DiscriminatorValue;
import jakarta.persistence.Entity;
import jakarta.persistence.Transient;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

/**
 * Represents a group meeting with multiple participants.
 * Inherits common behavior from Event and adds group-specific rules.
 */
@Entity
@DiscriminatorValue("GROUP")
public class GroupMeeting extends Event {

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

    /**
     * Checks if the meeting has reached a minimum quorum of confirmed participants.
     *
     * @param minimumConfirmed number of participants required to be confirmed
     * @return true if quorum is met, false otherwise
     */
    public boolean hasQuorum(int minimumConfirmed) {
        int confirmedCount = 0;
        for (EventParticipant participant : participants) {
            if (participant.getResponseState() == MeetingState.CONFIRMED) {
                confirmedCount++;
            }
        }
        return confirmedCount >= minimumConfirmed;
    }

    /**
     * Checks whether all high-priority participants have confirmed.
     * This method reuses the former "essential" semantics by treating
     * HIGH event priority as essential.
     *
     * @return true if all high-priority participants are confirmed, false otherwise
     */
    public boolean areAllEssentialParticipantsConfirmed() {
        for (EventParticipant participant : participants) {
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


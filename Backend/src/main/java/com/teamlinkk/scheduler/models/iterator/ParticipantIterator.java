package com.teamlinkk.scheduler.models.iterator;

import com.teamlinkk.scheduler.models.EventParticipant;

import java.util.Iterator;
import java.util.List;
import java.util.NoSuchElementException;

public class ParticipantIterator implements Iterator<EventParticipant> {

    private final List<EventParticipant> participants;
    private int position = 0;

    public ParticipantIterator(List<EventParticipant> participants) {
        this.participants = participants;
    }

    @Override
    public boolean hasNext() {
        return position < participants.size();
    }

    @Override
    public EventParticipant next() {
        if (!hasNext()) {
            throw new NoSuchElementException("No more participants");
        }
        return participants.get(position++);
    }
}

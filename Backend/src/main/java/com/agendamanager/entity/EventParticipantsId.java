package com.agendamanager.entity;

import java.io.Serializable;
import java.util.Objects;

import jakarta.persistence.Embeddable;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * Composite Primary Key for EventParticipants
 * 
 * This class represents the composite key made up of userId and eventId.
 */
@Embeddable
@Data
@NoArgsConstructor
@AllArgsConstructor
public class EventParticipantsId implements Serializable {

    private Long userId;
    private Long eventId;

    @Override
    public boolean equals(Object o) {
        if (this == o) return true;
        if (o == null || getClass() != o.getClass()) return false;
        EventParticipantsId that = (EventParticipantsId) o;
        return Objects.equals(userId, that.userId) && 
               Objects.equals(eventId, that.eventId);
    }

    @Override
    public int hashCode() {
        return Objects.hash(userId, eventId);
    }
}

package com.teamlinkk.scheduler.models;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.OneToMany;
import jakarta.persistence.Table;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

/**
 * Basic user entity.
 * Demonstrates encapsulation through private fields and public getters/setters.
 * Also demonstrates composition: a User "has many" Events.
 */
@JsonIgnoreProperties({"events"})
@Entity
@Table(name = "users")
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private long id;

    @Column(nullable = false)
    private String name;

    @Column(nullable = false, unique = true)
    private String email;

    @Column(nullable = false)
    private String password;

    @OneToMany(mappedBy = "organizer", cascade = CascadeType.ALL, orphanRemoval = true, fetch = FetchType.LAZY)
    private final List<Event> events = new ArrayList<>();

    public User() {
    }

    public User(long id, String name, String email) {
        this.id = id;
        this.name = name;
        this.email = email;
    }

    public User(long id, String name, String email, String password) {
        this.id = id;
        this.name = name;
        this.email = email;
        this.password = password;
    }

    public long getId() {
        return id;
    }

    public void setId(long id) {
        this.id = id;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    public String getPassword() {
        return password;
    }

    public void setPassword(String password) {
        this.password = password;
    }

    /**
     * Returns an unmodifiable view of the user's events.
     */
    public List<Event> getEvents() {
        return Collections.unmodifiableList(events);
    }

    /**
     * Reloads the user's events from persistence.
     * In a full implementation, this would delegate to an EventRepository.
     */
    public void loadEvents() {
        // Placeholder hook for future repository integration.
    }

    /**
     * Adds an event to this user's collection.
     *
     * @param event event to add
     */
    public void addEvent(Event event) {
        if (event != null && !events.contains(event)) {
            events.add(event);
        }
    }

    /**
     * Removes an event from this user's collection.
     *
     * @param event event to remove
     */
    public void deleteEvent(Event event) {
        events.remove(event);
    }

    /**
     * Replaces an existing event with an updated instance, matching on id.
     *
     * @param updatedEvent updated event
     */
    public void editEvent(Event updatedEvent) {
        if (updatedEvent == null) {
            return;
        }
        for (int i = 0; i < events.size(); i++) {
            Event current = events.get(i);
            if (current.getId() == updatedEvent.getId()) {
                events.set(i, updatedEvent);
                return;
            }
        }
    }
}


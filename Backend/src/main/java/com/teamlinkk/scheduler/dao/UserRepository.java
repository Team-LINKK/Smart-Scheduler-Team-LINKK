package com.teamlinkk.scheduler.dao;

import com.teamlinkk.scheduler.models.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

/**
 * Spring Data JPA repository for User entities.
 */
@Repository
public interface UserRepository extends JpaRepository<User, Long> {
    
    /**
     * Find a user by email.
     * @param email The email address
     * @return Optional containing the user if found
     */
    Optional<User> findByEmail(String email);
}


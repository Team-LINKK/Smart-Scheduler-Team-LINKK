package com.teamlinkk.scheduler.dao;

import com.teamlinkk.scheduler.models.Authentication;
import com.teamlinkk.scheduler.models.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

/**
 * Spring Data JPA repository for Authentication entities.
 */
@Repository
public interface AuthenticationRepository extends JpaRepository<Authentication, Long> {
    
    /**
     * Find authentication record by user.
     * @param user The user entity
     * @return Optional containing the authentication record if found
     */
    Optional<Authentication> findByUser(User user);
    
    /**
     * Find authentication record by user ID.
     * @param userId The user ID
     * @return Optional containing the authentication record if found
     */
    Optional<Authentication> findByUserId(Long userId);
    
    /**
     * Check if authentication exists for a user.
     * @param user The user entity
     * @return true if authentication exists, false otherwise
     */
    boolean existsByUser(User user);
    
    /**
     * Delete authentication record by user.
     * @param user The user entity
     */
    void deleteByUser(User user);
}

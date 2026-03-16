package com.teamlinkk.scheduler.dao;

import com.teamlinkk.scheduler.models.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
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

        @Query("""
                        SELECT u FROM User u
                        WHERE (:excludeUserId IS NULL OR u.id <> :excludeUserId)
                            AND (
                                        LOWER(u.name) LIKE LOWER(CONCAT('%', :query, '%'))
                                 OR LOWER(u.email) LIKE LOWER(CONCAT('%', :query, '%'))
                            )
                        ORDER BY u.name ASC
                        """)
        List<User> searchUsers(@Param("query") String query, @Param("excludeUserId") Long excludeUserId);
}


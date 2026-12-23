package com.productmanagement.server.infrastructure.persistence;

import com.productmanagement.server.model.entity.User;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

/**
 * Internal Spring Data adapter used only by {@link UserRepositoryImpl}.
 * Services depend on {@code repository.UserRepository}, never on this type.
 */
public interface JpaUserRepository extends JpaRepository<User, Long> {

    Optional<User> findByUsername(String username);

    boolean existsByUsername(String username);

    boolean existsByEmail(String email);
}

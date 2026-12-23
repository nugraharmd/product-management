package com.productmanagement.server.repository;

import com.productmanagement.server.model.entity.User;
import java.util.Optional;

/**
 * Repository Pattern port for users (see {@link ProductRepository} for the
 * rationale). JPA implementation:
 * {@code infrastructure.persistence.UserRepositoryImpl}.
 */
public interface UserRepository {

    Optional<User> findByUsername(String username);

    boolean existsByUsername(String username);

    boolean existsByEmail(String email);

    User save(User user);
}

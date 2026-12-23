package com.productmanagement.server.infrastructure.persistence;

import com.productmanagement.server.model.entity.User;
import com.productmanagement.server.repository.UserRepository;
import java.util.Optional;
import org.springframework.stereotype.Repository;

/** JPA implementation of the user repository port (see {@link ProductRepositoryImpl}). */
@Repository
public class UserRepositoryImpl implements UserRepository {

    private final JpaUserRepository jpaUserRepository;

    public UserRepositoryImpl(JpaUserRepository jpaUserRepository) {
        this.jpaUserRepository = jpaUserRepository;
    }

    @Override
    public Optional<User> findByUsername(String username) {
        return jpaUserRepository.findByUsername(username);
    }

    @Override
    public boolean existsByUsername(String username) {
        return jpaUserRepository.existsByUsername(username);
    }

    @Override
    public boolean existsByEmail(String email) {
        return jpaUserRepository.existsByEmail(email);
    }

    @Override
    public User save(User user) {
        return jpaUserRepository.save(user);
    }
}

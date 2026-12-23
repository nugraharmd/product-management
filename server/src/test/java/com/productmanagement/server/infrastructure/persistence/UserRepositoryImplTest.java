package com.productmanagement.server.infrastructure.persistence;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.when;

import com.productmanagement.server.model.entity.User;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class UserRepositoryImplTest {

    @Mock
    private JpaUserRepository jpa;

    @Test
    void allOperationsDelegateToJpa() {
        var repository = new UserRepositoryImpl(jpa);
        var user = new User("alice", "alice@example.com", "hash");
        when(jpa.findByUsername("alice")).thenReturn(Optional.of(user));
        when(jpa.existsByUsername("alice")).thenReturn(true);
        when(jpa.existsByEmail("alice@example.com")).thenReturn(false);
        when(jpa.save(user)).thenReturn(user);

        assertThat(repository.findByUsername("alice")).contains(user);
        assertThat(repository.existsByUsername("alice")).isTrue();
        assertThat(repository.existsByEmail("alice@example.com")).isFalse();
        assertThat(repository.save(user)).isSameAs(user);
    }
}

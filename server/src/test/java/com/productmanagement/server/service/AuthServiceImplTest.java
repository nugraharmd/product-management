package com.productmanagement.server.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.productmanagement.server.exception.DuplicateResourceException;
import com.productmanagement.server.exception.InvalidCredentialsException;
import com.productmanagement.server.model.dto.LoginRequest;
import com.productmanagement.server.model.dto.RegisterRequest;
import com.productmanagement.server.model.entity.User;
import com.productmanagement.server.repository.UserRepository;
import com.productmanagement.server.security.JwtUtil;
import com.productmanagement.server.service.impl.AuthServiceImpl;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.mockito.quality.Strictness;
import org.mockito.junit.jupiter.MockitoSettings;
import org.springframework.security.crypto.password.PasswordEncoder;

// Token stubs are set up once in setUp() but unused by the rejection tests.
@ExtendWith(MockitoExtension.class)
@MockitoSettings(strictness = Strictness.LENIENT)
class AuthServiceImplTest {

    @Mock
    private UserRepository userRepository;

    @Mock
    private PasswordEncoder passwordEncoder;

    @Mock
    private JwtUtil jwtUtil;

    private AuthServiceImpl service;

    @BeforeEach
    void setUp() {
        service = new AuthServiceImpl(userRepository, passwordEncoder, jwtUtil);
        when(jwtUtil.generateToken(any())).thenReturn("signed-token");
        when(jwtUtil.getExpirationMs()).thenReturn(3_600_000L);
    }

    @Test
    void registerHashesPasswordAndReturnsToken() {
        when(passwordEncoder.encode("secret123")).thenReturn("bcrypted");
        when(userRepository.save(any(User.class))).thenAnswer(invocation -> invocation.getArgument(0));

        var response = service.register(new RegisterRequest("alice", "alice@example.com", "secret123"));

        ArgumentCaptor<User> captor = ArgumentCaptor.forClass(User.class);
        verify(userRepository).save(captor.capture());
        // Raw password must never be persisted.
        assertThat(captor.getValue().getPasswordHash()).isEqualTo("bcrypted");
        assertThat(response.accessToken()).isEqualTo("signed-token");
        assertThat(response.tokenType()).isEqualTo("Bearer");
        assertThat(response.user().username()).isEqualTo("alice");
    }

    @Test
    void registerRejectsDuplicateUsername() {
        when(userRepository.existsByUsername("alice")).thenReturn(true);

        assertThatThrownBy(() -> service.register(
                new RegisterRequest("alice", "alice@example.com", "secret123")))
                .isInstanceOf(DuplicateResourceException.class);
        verify(userRepository, never()).save(any());
    }

    @Test
    void registerRejectsDuplicateEmail() {
        when(userRepository.existsByEmail("alice@example.com")).thenReturn(true);

        assertThatThrownBy(() -> service.register(
                new RegisterRequest("alice", "alice@example.com", "secret123")))
                .isInstanceOf(DuplicateResourceException.class);
        verify(userRepository, never()).save(any());
    }

    @Test
    void loginReturnsTokenForValidCredentials() {
        var user = new User("alice", "alice@example.com", "bcrypted");
        when(userRepository.findByUsername("alice")).thenReturn(Optional.of(user));
        when(passwordEncoder.matches("secret123", "bcrypted")).thenReturn(true);

        var response = service.login(new LoginRequest("alice", "secret123"));

        assertThat(response.accessToken()).isEqualTo("signed-token");
        assertThat(response.user().email()).isEqualTo("alice@example.com");
    }

    @Test
    void loginRejectsUnknownUserWithGenericError() {
        when(userRepository.findByUsername("ghost")).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.login(new LoginRequest("ghost", "secret123")))
                .isInstanceOf(InvalidCredentialsException.class)
                .hasMessage("Invalid username or password");
    }

    @Test
    void loginRejectsWrongPasswordWithGenericError() {
        var user = new User("alice", "alice@example.com", "bcrypted");
        when(userRepository.findByUsername("alice")).thenReturn(Optional.of(user));
        when(passwordEncoder.matches("wrong-password", "bcrypted")).thenReturn(false);

        assertThatThrownBy(() -> service.login(new LoginRequest("alice", "wrong-password")))
                .isInstanceOf(InvalidCredentialsException.class)
                .hasMessage("Invalid username or password");
    }
}

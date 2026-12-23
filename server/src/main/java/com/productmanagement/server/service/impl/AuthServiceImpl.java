package com.productmanagement.server.service.impl;

import com.productmanagement.server.exception.DuplicateResourceException;
import com.productmanagement.server.exception.InvalidCredentialsException;
import com.productmanagement.server.mapper.UserMapper;
import com.productmanagement.server.model.dto.AuthResponse;
import com.productmanagement.server.model.dto.LoginRequest;
import com.productmanagement.server.model.dto.RegisterRequest;
import com.productmanagement.server.model.entity.User;
import com.productmanagement.server.repository.UserRepository;
import com.productmanagement.server.security.JwtUtil;
import com.productmanagement.server.service.AuthService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Registration/login. Passwords are only ever stored BCrypt-hashed.
 * Login failures always raise the same generic exception (no user-enumeration).
 */
@Service
public class AuthServiceImpl implements AuthService {

    private static final Logger log = LoggerFactory.getLogger(AuthServiceImpl.class);

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtUtil jwtUtil;

    public AuthServiceImpl(UserRepository userRepository, PasswordEncoder passwordEncoder, JwtUtil jwtUtil) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtUtil = jwtUtil;
    }

    @Override
    @Transactional
    public AuthResponse register(RegisterRequest request) {
        String username = request.username().trim();
        String email = request.email().trim();
        if (userRepository.existsByUsername(username)) {
            throw new DuplicateResourceException("Username is already taken");
        }
        if (userRepository.existsByEmail(email)) {
            throw new DuplicateResourceException("Email is already registered");
        }
        User saved = userRepository.save(
                new User(username, email, passwordEncoder.encode(request.password())));
        log.info("Registered user '{}'", username);
        return authResponse(saved);
    }

    @Override
    @Transactional(readOnly = true)
    public AuthResponse login(LoginRequest request) {
        User user = userRepository.findByUsername(request.username().trim())
                .orElseThrow(InvalidCredentialsException::new);
        if (!passwordEncoder.matches(request.password(), user.getPasswordHash())) {
            throw new InvalidCredentialsException();
        }
        log.info("User '{}' logged in", user.getUsername());
        return authResponse(user);
    }

    private AuthResponse authResponse(User user) {
        return new AuthResponse(
                jwtUtil.generateToken(user.getUsername()),
                "Bearer",
                jwtUtil.getExpirationMs(),
                UserMapper.toResponse(user));
    }
}

package com.productmanagement.server.security;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import org.junit.jupiter.api.Test;

class JwtUtilTest {

    private static final String SECRET = "test-secret-for-jwt-unit-tests-1234567890";

    private final JwtUtil jwtUtil = new JwtUtil(new JwtProperties(SECRET, 60_000L));

    @Test
    void generatedTokenRoundTripsUsername() {
        String token = jwtUtil.generateToken("alice");

        assertThat(jwtUtil.getUsernameIfValid(token)).contains("alice");
    }

    @Test
    void tamperedTokenIsRejected() {
        String token = jwtUtil.generateToken("alice");

        assertThat(jwtUtil.getUsernameIfValid(token + "tampered")).isEmpty();
        assertThat(jwtUtil.getUsernameIfValid("not-a-jwt")).isEmpty();
    }

    @Test
    void tokenSignedWithAnotherSecretIsRejected() {
        JwtUtil other = new JwtUtil(new JwtProperties("another-secret-for-jwt-unit-tests-1234567890", 60_000L));

        assertThat(jwtUtil.getUsernameIfValid(other.generateToken("alice"))).isEmpty();
    }

    @Test
    void shortSecretFailsFast() {
        assertThatThrownBy(() -> new JwtUtil(new JwtProperties("too-short", 60_000L)))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("at least 32 characters");
    }
}

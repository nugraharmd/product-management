package com.productmanagement.server.security;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import java.nio.charset.StandardCharsets;
import java.util.Date;
import java.util.Optional;
import javax.crypto.SecretKey;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

/**
 * Issues and verifies HS256 JWTs. Verification failures (expired, tampered,
 * malformed) return {@link Optional#empty()} instead of throwing, so the
 * filter can simply continue unauthenticated and let the authorisation
 * rules / entry point produce the proper 401 response.
 */
@Component
public class JwtUtil {

    private static final Logger log = LoggerFactory.getLogger(JwtUtil.class);

    private final SecretKey key;
    private final long expirationMs;

    public JwtUtil(JwtProperties properties) {
        // HS256 requires a key of at least 256 bits (32 bytes); fail fast at
        // startup with a clear message rather than on the first login.
        if (properties.secret() == null || properties.secret().length() < 32) {
            throw new IllegalArgumentException(
                    "JWT secret must be at least 32 characters (set JWT_SECRET env var)");
        }
        this.key = Keys.hmacShaKeyFor(properties.secret().getBytes(StandardCharsets.UTF_8));
        this.expirationMs = properties.expirationMs();
    }

    public String generateToken(String username) {
        Date now = new Date();
        return Jwts.builder()
                .subject(username)
                .issuedAt(now)
                .expiration(new Date(now.getTime() + expirationMs))
                .signWith(key)
                .compact();
    }

    /** Returns the token subject if (and only if) signature + expiry are valid. */
    public Optional<String> getUsernameIfValid(String token) {
        try {
            Claims claims = Jwts.parser()
                    .verifyWith(key)
                    .build()
                    .parseSignedClaims(token)
                    .getPayload();
            return Optional.ofNullable(claims.getSubject());
        } catch (JwtException | IllegalArgumentException ex) {
            // Debug only: expected for missing/expired/tampered tokens.
            log.debug("Rejected JWT: {}", ex.getMessage());
            return Optional.empty();
        }
    }

    public long getExpirationMs() {
        return expirationMs;
    }
}

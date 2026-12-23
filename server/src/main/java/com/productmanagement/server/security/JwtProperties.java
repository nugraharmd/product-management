package com.productmanagement.server.security;

import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * {@code app.jwt.*} settings (see application.yml / {@code JWT_SECRET} env).
 * The secret is a plain string here; {@link JwtUtil} validates its length.
 */
@ConfigurationProperties(prefix = "app.jwt")
public record JwtProperties(String secret, long expirationMs) {
}

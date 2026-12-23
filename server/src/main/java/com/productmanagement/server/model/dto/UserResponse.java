package com.productmanagement.server.model.dto;

import java.io.Serializable;

/** Public view of a user — intentionally has no password field. */
public record UserResponse(Long id, String username, String email) implements Serializable {
}

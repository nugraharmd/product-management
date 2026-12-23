package com.productmanagement.server.model.dto;

import jakarta.validation.constraints.NotBlank;
import java.io.Serializable;

/** Login is by username (see {@code AuthServiceImpl}). */
public record LoginRequest(

        @NotBlank(message = "username is required")
        String username,

        @NotBlank(message = "password is required")
        String password) implements Serializable {
}

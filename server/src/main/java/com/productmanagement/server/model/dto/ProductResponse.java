package com.productmanagement.server.model.dto;

import java.io.Serializable;
import java.math.BigDecimal;
import java.time.Instant;

/** Wire view of a product; also the value stored in the Redis cache. */
public record ProductResponse(
        int id,
        String name,
        String description,
        BigDecimal price,
        Instant createdAt,
        Instant updatedAt) implements Serializable {
}

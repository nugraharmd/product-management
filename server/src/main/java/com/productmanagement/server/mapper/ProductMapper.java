package com.productmanagement.server.mapper;

import com.productmanagement.server.model.dto.ProductRequest;
import com.productmanagement.server.model.dto.ProductResponse;
import com.productmanagement.server.model.entity.Product;

/**
 * Hand-written entity &lt;-&gt; DTO mapping (no codegen): explicit, easy to audit,
 * and the single place where wire format and persistence model diverge.
 * Normalisation (trimming) lives here so every caller gets it.
 */
public final class ProductMapper {

    private ProductMapper() {
    }

    public static ProductResponse toResponse(Product product) {
        return new ProductResponse(
                product.getId(),
                product.getName(),
                product.getDescription(),
                product.getPrice(),
                product.getCreatedAt(),
                product.getUpdatedAt());
    }

    public static Product toEntity(ProductRequest request) {
        return new Product(normalise(request.name()), normalise(request.description()), request.price());
    }

    /** Applies a PUT (full replacement) onto an existing entity. */
    public static void apply(ProductRequest request, Product product) {
        product.setName(normalise(request.name()));
        product.setDescription(normalise(request.description()));
        product.setPrice(request.price());
    }

    private static String normalise(String value) {
        return value == null ? null : value.trim();
    }
}

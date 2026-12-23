package com.productmanagement.server.controller;

import com.productmanagement.server.common.ApiResponse;
import com.productmanagement.server.common.PagedResponse;
import com.productmanagement.server.exception.BadRequestException;
import com.productmanagement.server.exception.ResourceNotFoundException;
import com.productmanagement.server.model.dto.ProductRequest;
import com.productmanagement.server.model.dto.ProductResponse;
import com.productmanagement.server.service.ProductService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import java.math.BigDecimal;
import java.net.URI;
import java.util.Locale;
import java.util.Set;
import java.util.concurrent.CompletionException;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.ExecutionException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * {@code /api/products} — reads are public, writes require authentication
 * (enforced in SecurityConfig). Reads delegate to the async/cached service;
 * because the service runs on another thread, its exceptions arrive wrapped
 * in the returned future, so {@link #respond} translates them back into the
 * standard envelope instead of letting them bypass the exception handler.
 * Cheap parameter checks (price range, sort field) run synchronously here so
 * they go through {@code GlobalExceptionHandler} like any other bad request.
 */
@RestController
@RequestMapping("/api/products")
@Validated
public class ProductController {

    private static final Logger log = LoggerFactory.getLogger(ProductController.class);

    /** Allow-list for the {@code sort} query param — never pass raw input to JPA. */
    private static final Set<String> SORTABLE_FIELDS = Set.of("id", "name", "price", "createdAt", "updatedAt");

    private final ProductService productService;

    public ProductController(ProductService productService) {
        this.productService = productService;
    }

    /**
     * Search by (partial, case-insensitive) name and/or inclusive price range,
     * paginated. Example:
     * {@code GET /api/products?name=pen&minPrice=1&maxPrice=50&page=0&size=20&sort=price,desc}
     */
    @GetMapping
    public CompletableFuture<ResponseEntity<ApiResponse<PagedResponse<ProductResponse>>>> search(
            @RequestParam(required = false) String name,
            @RequestParam(required = false) BigDecimal minPrice,
            @RequestParam(required = false) BigDecimal maxPrice,
            @RequestParam(defaultValue = "0") @Min(0) int page,
            @RequestParam(defaultValue = "20") @Min(1) @Max(100) int size,
            @RequestParam(required = false) String sort) {
        if (minPrice != null && maxPrice != null && minPrice.compareTo(maxPrice) > 0) {
            throw new BadRequestException("minPrice must not be greater than maxPrice");
        }
        var pageable = PageRequest.of(page, size, parseSort(sort));
        return respond(productService.search(name, minPrice, maxPrice, pageable), HttpStatus.OK,
                "Products retrieved successfully");
    }

    @GetMapping("/{id}")
    public CompletableFuture<ResponseEntity<ApiResponse<ProductResponse>>> getById(@PathVariable Integer id) {
        return respond(productService.getById(id), HttpStatus.OK, "Product retrieved successfully");
    }

    @PostMapping
    public ResponseEntity<ApiResponse<ProductResponse>> create(@Valid @RequestBody ProductRequest request) {
        ProductResponse created = productService.create(request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .location(URI.create("/api/products/" + created.id()))
                .body(ApiResponse.success(created, "Product created successfully"));
    }

    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse<ProductResponse>> update(@PathVariable Integer id,
                                                               @Valid @RequestBody ProductRequest request) {
        return ResponseEntity.ok(
                ApiResponse.success(productService.update(id, request), "Product updated successfully"));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<Void>> delete(@PathVariable Integer id) {
        productService.delete(id);
        // 200 + envelope (not 204) so clients always see the same response shape.
        return ResponseEntity.ok(ApiResponse.success(null, "Product deleted successfully"));
    }

    /** Accepts {@code field}, {@code field,asc} or {@code field,desc}; defaults to newest first. */
    private Sort parseSort(String sort) {
        if (sort == null || sort.isBlank()) {
            return Sort.by(Sort.Direction.DESC, "createdAt");
        }
        String[] parts = sort.split(",", 2);
        String field = parts[0].trim();
        if (!SORTABLE_FIELDS.contains(field)) {
            throw new BadRequestException(
                    "Invalid sort field '" + field + "'. Allowed: " + SORTABLE_FIELDS);
        }
        Sort.Direction direction = Sort.Direction.ASC;
        if (parts.length == 2) {
            String value = parts[1].trim().toLowerCase(Locale.ROOT);
            if (value.equals("desc")) {
                direction = Sort.Direction.DESC;
            } else if (!value.equals("asc")) {
                throw new BadRequestException("Invalid sort direction '" + parts[1] + "'. Use asc or desc");
            }
        }
        return Sort.by(direction, field);
    }

    /**
     * Wraps an async service result: success -> given status + envelope;
     * failure -> same HTTP mapping as GlobalExceptionHandler (404/400/...),
     * unwrapping Completion/ExecutionException layers added by the async proxy.
     */
    private <T> CompletableFuture<ResponseEntity<ApiResponse<T>>> respond(
            CompletableFuture<T> future, HttpStatus status, String message) {
        return future.handle((data, ex) -> {
            if (ex == null) {
                return ResponseEntity.status(status).body(ApiResponse.success(data, message));
            }
            Throwable cause = ex;
            while ((cause instanceof CompletionException || cause instanceof ExecutionException)
                    && cause.getCause() != null) {
                cause = cause.getCause();
            }
            if (cause instanceof ResourceNotFoundException) {
                return ResponseEntity.status(HttpStatus.NOT_FOUND)
                        .body(ApiResponse.failure(cause.getMessage()));
            }
            if (cause instanceof BadRequestException) {
                return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                        .body(ApiResponse.failure(cause.getMessage()));
            }
            log.error("Async product operation failed", cause);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(ApiResponse.failure("An unexpected error occurred"));
        });
    }
}

package com.productmanagement.server.service;

import com.productmanagement.server.common.PagedResponse;
import com.productmanagement.server.model.dto.ProductRequest;
import com.productmanagement.server.model.dto.ProductResponse;
import java.math.BigDecimal;
import java.util.concurrent.CompletableFuture;
import org.springframework.data.domain.Pageable;

/**
 * Product use-cases. Reads/search run asynchronously ({@code @Async} in the
 * impl) and are Redis-cached; writes are synchronous and transactional so a
 * mutation either commits (and evicts cache) or fails visibly to the caller.
 */
public interface ProductService {

    CompletableFuture<PagedResponse<ProductResponse>> search(
            String name, BigDecimal minPrice, BigDecimal maxPrice, Pageable pageable);

    CompletableFuture<ProductResponse> getById(Integer id);

    ProductResponse create(ProductRequest request);

    ProductResponse update(Integer id, ProductRequest request);

    void delete(Integer id);
}

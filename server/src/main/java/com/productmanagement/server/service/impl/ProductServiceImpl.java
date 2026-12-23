package com.productmanagement.server.service.impl;

import com.productmanagement.server.common.PagedResponse;
import com.productmanagement.server.exception.BadRequestException;
import com.productmanagement.server.exception.ResourceNotFoundException;
import com.productmanagement.server.mapper.ProductMapper;
import com.productmanagement.server.model.dto.ProductRequest;
import com.productmanagement.server.model.dto.ProductResponse;
import com.productmanagement.server.model.entity.Product;
import com.productmanagement.server.repository.ProductRepository;
import com.productmanagement.server.service.ProductService;
import java.math.BigDecimal;
import java.util.concurrent.CompletableFuture;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.cache.annotation.Caching;
import org.springframework.data.domain.Pageable;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Read/search are {@code @Async} + cached (the hot path); create/update/delete
 * are synchronous {@code @Transactional} writes that evict the affected cache
 * entries on commit. Validation here is defence-in-depth — the controller /
 * DTO annotations are the first line, these guards protect any other caller.
 * Persistence access goes through the {@link ProductRepository} port only
 * (Repository Pattern): no JPA/Spring Data types appear beyond Pageable.
 */
@Service
public class ProductServiceImpl implements ProductService {

    private static final Logger log = LoggerFactory.getLogger(ProductServiceImpl.class);

    /** Hard cap mirrored by the controller's {@code @Max(100)}; keeps one request from scanning the table. */
    static final int MAX_PAGE_SIZE = 100;

    private final ProductRepository productRepository;

    public ProductServiceImpl(ProductRepository productRepository) {
        this.productRepository = productRepository;
    }

    // No @Transactional here: the repository methods run in their own read-only
    // transactions, and reads must not depend on async/tx advisor ordering.
    @Override
    @Async("applicationTaskExecutor")
    @Cacheable(value = "products",
            key = "#name + '|' + #minPrice + '|' + #maxPrice + '|' + #pageable.pageNumber "
                    + "+ '|' + #pageable.pageSize + '|' + #pageable.sort")
    public CompletableFuture<PagedResponse<ProductResponse>> search(
            String name, BigDecimal minPrice, BigDecimal maxPrice, Pageable pageable) {
        validateSearch(minPrice, maxPrice, pageable);
        var page = productRepository.search(name, minPrice, maxPrice, pageable)
                .map(ProductMapper::toResponse);
        return CompletableFuture.completedFuture(PagedResponse.of(page));
    }

    @Override
    @Async("applicationTaskExecutor")
    @Cacheable(value = "product", key = "#id")
    public CompletableFuture<ProductResponse> getById(Integer id) {
        Product product = productRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Product", id));
        return CompletableFuture.completedFuture(ProductMapper.toResponse(product));
    }

    @Override
    @Transactional
    @CacheEvict(value = "products", allEntries = true)
    public ProductResponse create(ProductRequest request) {
        validateRequest(request);
        Product saved = productRepository.save(ProductMapper.toEntity(request));
        log.info("Created product id={}", saved.getId());
        return ProductMapper.toResponse(saved);
    }

    @Override
    @Transactional
    @Caching(evict = {
            @CacheEvict(value = "products", allEntries = true),
            @CacheEvict(value = "product", key = "#id")
    })
    public ProductResponse update(Integer id, ProductRequest request) {
        validateRequest(request);
        Product product = productRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Product", id));
        ProductMapper.apply(request, product);
        // Managed entity: flush happens at transaction commit; no save() needed.
        log.info("Updated product id={}", id);
        return ProductMapper.toResponse(product);
    }

    @Override
    @Transactional
    @Caching(evict = {
            @CacheEvict(value = "products", allEntries = true),
            @CacheEvict(value = "product", key = "#id")
    })
    public void delete(Integer id) {
        Product product = productRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Product", id));
        productRepository.delete(product);
        log.info("Deleted product id={}", id);
    }

    private void validateSearch(BigDecimal minPrice, BigDecimal maxPrice, Pageable pageable) {
        if (minPrice != null && maxPrice != null && minPrice.compareTo(maxPrice) > 0) {
            throw new BadRequestException("minPrice must not be greater than maxPrice");
        }
        if (pageable.getPageNumber() < 0 || pageable.getPageSize() < 1 || pageable.getPageSize() > MAX_PAGE_SIZE) {
            throw new BadRequestException("page must be >= 0 and size must be between 1 and " + MAX_PAGE_SIZE);
        }
    }

    private void validateRequest(ProductRequest request) {
        if (request.name() == null || request.name().isBlank()) {
            throw new BadRequestException("name is required");
        }
        if (request.price() == null || request.price().signum() <= 0) {
            throw new BadRequestException("price must be greater than 0");
        }
    }
}

package com.productmanagement.server.repository;

import com.productmanagement.server.model.entity.Product;
import java.math.BigDecimal;
import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

/**
 * Repository Pattern port for products: the persistence-facing contract the
 * service layer depends on. It is deliberately free of Spring Data/JPA types
 * (queries are expressed as use-case-named methods, not finder machinery),
 * so the storage technology can change without touching business logic.
 * The JPA implementation lives in
 * {@code infrastructure.persistence.ProductRepositoryImpl}.
 */
public interface ProductRepository {

    Optional<Product> findById(Integer id);

    Product save(Product product);

    void delete(Product product);

    /**
     * Search by optional case-insensitive name substring and inclusive price
     * range, paginated/sorted by the given {@link Pageable}.
     */
    Page<Product> search(String name, BigDecimal minPrice, BigDecimal maxPrice, Pageable pageable);
}

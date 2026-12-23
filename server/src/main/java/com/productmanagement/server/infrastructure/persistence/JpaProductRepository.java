package com.productmanagement.server.infrastructure.persistence;

import com.productmanagement.server.model.entity.Product;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

/**
 * Internal Spring Data adapter used only by {@link ProductRepositoryImpl}.
 * Not part of the application-facing repository contract — services must
 * depend on {@code repository.ProductRepository}, never on this type.
 * ({@link JpaSpecificationExecutor} enables composing search filters
 * dynamically instead of one query method per combination.)
 */
public interface JpaProductRepository extends JpaRepository<Product, Integer>, JpaSpecificationExecutor<Product> {
}

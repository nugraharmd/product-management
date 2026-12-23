package com.productmanagement.server.infrastructure.persistence;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.productmanagement.server.model.entity.Product;
import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.jpa.domain.Specification;

/** The JPA adapter must delegate faithfully; query semantics live in the Specification. */
@ExtendWith(MockitoExtension.class)
class ProductRepositoryImplTest {

    @Mock
    private JpaProductRepository jpa;

    @Test
    void findSaveDeleteDelegateToJpa() {
        var repository = new ProductRepositoryImpl(jpa);
        var product = new Product("Pen", "blue", BigDecimal.TEN);
        when(jpa.findById(1)).thenReturn(Optional.of(product));
        when(jpa.save(product)).thenReturn(product);

        assertThat(repository.findById(1)).contains(product);
        assertThat(repository.save(product)).isSameAs(product);

        repository.delete(product);
        verify(jpa).delete(product);
    }

    @Test
    void searchDelegatesWithSpecificationAndPageable() {
        var repository = new ProductRepositoryImpl(jpa);
        var pageable = PageRequest.of(0, 20);
        var product = new Product("Pen", "blue", BigDecimal.TEN);
        when(jpa.findAll(any(Specification.class), eq(pageable)))
                .thenReturn(new PageImpl<>(List.of(product), pageable, 1));

        var result = repository.search("pen", BigDecimal.ONE, BigDecimal.TEN, pageable);

        assertThat(result.getContent()).containsExactly(product);
        assertThat(result.getTotalElements()).isEqualTo(1);
    }
}

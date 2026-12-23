package com.productmanagement.server.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.productmanagement.server.exception.BadRequestException;
import com.productmanagement.server.exception.ResourceNotFoundException;
import com.productmanagement.server.model.dto.ProductRequest;
import com.productmanagement.server.model.entity.Product;
import com.productmanagement.server.repository.ProductRepository;
import com.productmanagement.server.service.impl.ProductServiceImpl;
import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;

@ExtendWith(MockitoExtension.class)
class ProductServiceImplTest {

    @Mock
    private ProductRepository productRepository;

    private ProductServiceImpl service;

    @BeforeEach
    void setUp() {
        service = new ProductServiceImpl(productRepository);
    }


    /** The DB generates ids on save; unit-test entities are transient, so assign one directly. */
    private static Product withId(Product product, int id) throws Exception {
        var field = Product.class.getDeclaredField("id");
        field.setAccessible(true);
        field.set(product, id);
        return product;
    }

    @Test
    void createTrimsNameAndSaves() throws Exception {
        when(productRepository.save(any(Product.class))).thenAnswer(invocation -> withId(invocation.getArgument(0), 1));

        var response = service.create(new ProductRequest("  Pen  ", " Blue pen ", new BigDecimal("9.99")));

        ArgumentCaptor<Product> captor = ArgumentCaptor.forClass(Product.class);
        verify(productRepository).save(captor.capture());
        assertThat(captor.getValue().getName()).isEqualTo("Pen");
        assertThat(captor.getValue().getDescription()).isEqualTo("Blue pen");
        assertThat(response.name()).isEqualTo("Pen");
        assertThat(response.price()).isEqualTo(new BigDecimal("9.99"));
    }

    @Test
    void createRejectsBlankNameAndNonPositivePrice() {
        assertThatThrownBy(() -> service.create(new ProductRequest(" ", null, BigDecimal.ONE)))
                .isInstanceOf(BadRequestException.class);
        assertThatThrownBy(() -> service.create(new ProductRequest("Pen", null, BigDecimal.ZERO)))
                .isInstanceOf(BadRequestException.class);
        verify(productRepository, never()).save(any());
    }

    @Test
    void getByIdReturnsMappedProduct() throws Exception {
        Product product = withId(new Product("Pen", "d", BigDecimal.TEN), 7);
        when(productRepository.findById(7)).thenReturn(Optional.of(product));

        var response = service.getById(7).join();

        assertThat(response.id()).isEqualTo(7);
        assertThat(response.name()).isEqualTo("Pen");
    }

    @Test
    void getByIdThrowsNotFound() {
        when(productRepository.findById(99)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.getById(99).join())
                .isInstanceOf(ResourceNotFoundException.class);
    }

    @Test
    void updateAppliesChangesToExistingProduct() throws Exception {
        Product existing = withId(new Product("Old", "old", BigDecimal.ONE), 3);
        when(productRepository.findById(3)).thenReturn(Optional.of(existing));

        var response = service.update(3, new ProductRequest("New", "new", new BigDecimal("2.50")));

        assertThat(existing.getName()).isEqualTo("New");
        assertThat(response.price()).isEqualTo(new BigDecimal("2.50"));
    }

    @Test
    void updateThrowsNotFoundForMissingProduct() {
        when(productRepository.findById(3)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.update(3, new ProductRequest("New", null, BigDecimal.ONE)))
                .isInstanceOf(ResourceNotFoundException.class);
    }

    @Test
    void deleteRemovesExistingProduct() {
        Product existing = new Product("Pen", null, BigDecimal.ONE);
        when(productRepository.findById(4)).thenReturn(Optional.of(existing));

        service.delete(4);

        verify(productRepository).delete(existing);
    }

    @Test
    void deleteThrowsNotFoundForMissingProduct() {
        when(productRepository.findById(4)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.delete(4))
                .isInstanceOf(ResourceNotFoundException.class);
        verify(productRepository, never()).delete(any(Product.class));
    }

    @Test
    void searchReturnsPagedContent() throws Exception {
        var pageable = PageRequest.of(0, 20);
        var product = withId(new Product("Pen", "blue", new BigDecimal("5.00")), 1);
        when(productRepository.search("pen", new BigDecimal("1"), new BigDecimal("10"), pageable))
                .thenReturn(new PageImpl<>(List.of(product), pageable, 1));

        var result = service.search("pen", new BigDecimal("1"), new BigDecimal("10"), pageable).join();

        assertThat(result.content()).hasSize(1);
        assertThat(result.content().get(0).name()).isEqualTo("Pen");
        assertThat(result.totalElements()).isEqualTo(1);
        assertThat(result.page()).isEqualTo(0);
        assertThat(result.last()).isTrue();
    }

    @Test
    void searchRejectsMinPriceAboveMaxPrice() {
        assertThatThrownBy(() -> service.search(null, new BigDecimal("10"), new BigDecimal("1"),
                PageRequest.of(0, 20)).join())
                // No async proxy in a direct unit call: the exception is thrown before a future exists.
                .isInstanceOf(BadRequestException.class);
    }

    @Test
    void searchRejectsOversizedPage() {
        assertThatThrownBy(() -> service.search(null, null, null, PageRequest.of(0, 101)).join())
                // No async proxy in a direct unit call: the exception is thrown before a future exists.
                .isInstanceOf(BadRequestException.class);
    }
}

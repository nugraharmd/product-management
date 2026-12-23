package com.productmanagement.server.mapper;

import static org.assertj.core.api.Assertions.assertThat;

import com.productmanagement.server.model.dto.ProductRequest;
import com.productmanagement.server.model.entity.Product;
import com.productmanagement.server.model.entity.User;
import java.math.BigDecimal;
import org.junit.jupiter.api.Test;

class MapperTest {

    @Test
    void productRequestMapsToEntityAndBack() throws Exception {
        var idField = Product.class.getDeclaredField("id");
        idField.setAccessible(true);
        Product product = ProductMapper.toEntity(new ProductRequest(" Pen ", null, new BigDecimal("3.50")));
        idField.set(product, 1); // DB would generate this on save

        assertThat(product.getName()).isEqualTo("Pen");
        assertThat(product.getDescription()).isNull();

        var response = ProductMapper.toResponse(product);
        assertThat(response.name()).isEqualTo("Pen");
        assertThat(response.price()).isEqualTo(new BigDecimal("3.50"));
    }

    @Test
    void applyUpdatesAllFields() {
        Product product = new Product("Old", "old", BigDecimal.ONE);

        ProductMapper.apply(new ProductRequest("New", "new", new BigDecimal("2.00")), product);

        assertThat(product.getName()).isEqualTo("New");
        assertThat(product.getDescription()).isEqualTo("new");
        assertThat(product.getPrice()).isEqualTo(new BigDecimal("2.00"));
    }

    @Test
    void userMapsToPublicResponse() {
        var response = UserMapper.toResponse(new User("alice", "alice@example.com", "hash"));

        assertThat(response.username()).isEqualTo("alice");
        assertThat(response.email()).isEqualTo("alice@example.com");
    }
}

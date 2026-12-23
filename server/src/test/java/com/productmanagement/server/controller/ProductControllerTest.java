package com.productmanagement.server.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.asyncDispatch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.request;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.productmanagement.server.common.PagedResponse;
import com.productmanagement.server.config.CorsConfig;
import com.productmanagement.server.config.SecurityConfig;
import com.productmanagement.server.exception.ResourceNotFoundException;
import com.productmanagement.server.model.dto.ProductRequest;
import com.productmanagement.server.model.dto.ProductResponse;
import com.productmanagement.server.security.JwtUtil;
import com.productmanagement.server.security.RestAccessDeniedHandler;
import com.productmanagement.server.security.RestAuthenticationEntryPoint;
import com.productmanagement.server.service.ProductService;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.concurrent.CompletableFuture;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.data.domain.Pageable;
import org.springframework.http.MediaType;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

/**
 * Web-slice tests: real HTTP binding/validation/security, service mocked.
 * Async endpoints are completed via {@code asyncDispatch} (MockMvc pattern
 * for CompletableFuture-returning handlers).
 */
@WebMvcTest(ProductController.class)
@Import({SecurityConfig.class, CorsConfig.class,
        RestAuthenticationEntryPoint.class, RestAccessDeniedHandler.class})
class ProductControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private ProductService productService;

    @MockitoBean
    private JwtUtil jwtUtil;

    private static ProductResponse sampleProduct(int id) {
        Instant now = Instant.parse("2026-01-01T00:00:00Z");
        return new ProductResponse(id, "Pen", "Blue pen", new BigDecimal("9.99"), now, now);
    }

    /** Performs a request whose handler returned a future, then returns actions on the dispatched result. */
    private org.springframework.test.web.servlet.ResultActions performAsync(
            org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder request) throws Exception {
        MvcResult interim = mockMvc.perform(request)
                .andExpect(request().asyncStarted())
                .andReturn();
        return mockMvc.perform(asyncDispatch(interim));
    }

    @Test
    void searchIsPublicAndReturnsPagedEnvelope() throws Exception {
        var paged = new PagedResponse<>(List.of(sampleProduct(1)), 0, 20, 1L, 1, true);
        when(productService.search(any(), any(), any(), any(Pageable.class)))
                .thenReturn(CompletableFuture.completedFuture(paged));

        var result = performAsync(get("/api/products")
                .param("name", "pen").param("minPrice", "1").param("maxPrice", "50")
                .param("size", "20").param("sort", "price,desc"));

        result
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.content[0].name").value("Pen"))
                .andExpect(jsonPath("$.data.totalElements").value(1));

        ArgumentCaptor<Pageable> captor = ArgumentCaptor.forClass(Pageable.class);
        verify(productService).search(any(), any(), any(), captor.capture());
        assertThat(captor.getValue().getSort().getOrderFor("price").isDescending()).isTrue();
    }

    @Test
    void searchRejectsMinPriceAboveMaxPrice() throws Exception {
        mockMvc.perform(get("/api/products").param("minPrice", "50").param("maxPrice", "1"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.errors").isEmpty());
        verify(productService, never()).search(any(), any(), any(), any());
    }

    @Test
    void searchRejectsInvalidSortFieldAndOversizedPage() throws Exception {
        mockMvc.perform(get("/api/products").param("sort", "passwordHash,asc"))
                .andExpect(status().isBadRequest());
        mockMvc.perform(get("/api/products").param("size", "101"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.data").doesNotExist());
        verify(productService, never()).search(any(), any(), any(), any());
    }

    @Test
    void getByIdReturnsProductEnvelope() throws Exception {
        when(productService.getById(1)).thenReturn(CompletableFuture.completedFuture(sampleProduct(1)));

        var result = performAsync(get("/api/products/1"));

        result
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.id").value(1))
                .andExpect(jsonPath("$.data.price").value(9.99));
    }

    @Test
    void getByIdTranslatesAsyncNotFoundTo404Envelope() throws Exception {
        when(productService.getById(99)).thenReturn(
                CompletableFuture.failedFuture(new ResourceNotFoundException("Product", 99)));

        var result = performAsync(get("/api/products/99"));

        result
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.message").value("Product not found with id: 99"));
    }

    @Test
    void validBearerTokenAuthenticatesRequest() throws Exception {
        when(jwtUtil.getUsernameIfValid("good-token")).thenReturn(Optional.of("alice"));
        when(productService.getById(1)).thenReturn(CompletableFuture.completedFuture(sampleProduct(1)));

        var result = performAsync(get("/api/products/1")
                .header("Authorization", "Bearer good-token"));

        result.andExpect(status().isOk());
        verify(jwtUtil).getUsernameIfValid("good-token");
    }

    @Test
    @WithMockUser
    void createReturns201WithLocation() throws Exception {
        when(productService.create(any(ProductRequest.class))).thenReturn(sampleProduct(5));

        mockMvc.perform(post("/api/products")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"Pen\",\"description\":\"Blue pen\",\"price\":9.99}"))
                .andExpect(status().isCreated())
                .andExpect(header().string("Location", "/api/products/5"))
                .andExpect(jsonPath("$.data.id").value(5));
    }

    @Test
    @WithMockUser
    void createRejectsInvalidBodyWithFieldErrors() throws Exception {
        mockMvc.perform(post("/api/products")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\" \",\"price\":-1}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.errors").isArray());
        verify(productService, never()).create(any());
    }

    @Test
    void createWithoutTokenIs401Envelope() throws Exception {
        mockMvc.perform(post("/api/products")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"Pen\",\"price\":9.99}"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.message").value("Authentication required"));
        verify(productService, never()).create(any());
    }

    @Test
    @WithMockUser
    void updateReturns200Envelope() throws Exception {
        when(productService.update(any(), any(ProductRequest.class))).thenReturn(sampleProduct(5));

        mockMvc.perform(put("/api/products/5")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"Pen\",\"price\":12.50}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.name").value("Pen"));
    }

    @Test
    @WithMockUser
    void deleteReturns200Envelope() throws Exception {
        mockMvc.perform(delete("/api/products/5"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.message").value("Product deleted successfully"));
        verify(productService).delete(5);
    }
}

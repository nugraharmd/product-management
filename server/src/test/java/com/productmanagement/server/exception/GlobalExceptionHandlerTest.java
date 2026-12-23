package com.productmanagement.server.exception;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;

/** Direct unit tests for handler branches that MockMvc tests do not reach. */
class GlobalExceptionHandlerTest {

    private final GlobalExceptionHandler handler = new GlobalExceptionHandler();

    @Test
    void unexpectedExceptionReturnsGeneric500WithoutLeakingDetails() {
        var response = handler.handleUnexpected(new RuntimeException("database password is hunter2"));

        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.INTERNAL_SERVER_ERROR);
        assertThat(response.getBody()).isNotNull();
        assertThat(response.getBody().message()).isEqualTo("An unexpected error occurred");
        assertThat(response.getBody().success()).isFalse();
    }

    @Test
    void dataIntegrityViolationReturns409() {
        var response = handler.handleDataIntegrity(new DataIntegrityViolationException("duplicate key"));

        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.CONFLICT);
        assertThat(response.getBody().message()).contains("existing data");
    }

    @Test
    void notFoundReturns404WithMessage() {
        var response = handler.handleNotFound(new ResourceNotFoundException("Product", 42));

        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.NOT_FOUND);
        assertThat(response.getBody().message()).isEqualTo("Product not found with id: 42");
    }
}

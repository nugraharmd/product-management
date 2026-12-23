package com.productmanagement.server.exception;

/** Semantically invalid request that Bean Validation cannot express. Mapped to HTTP 400. */
public class BadRequestException extends RuntimeException {

    public BadRequestException(String message) {
        super(message);
    }
}

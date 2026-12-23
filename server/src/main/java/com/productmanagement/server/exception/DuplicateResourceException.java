package com.productmanagement.server.exception;

/** Thrown when a uniqueness rule would be violated. Mapped to HTTP 409. */
public class DuplicateResourceException extends RuntimeException {

    public DuplicateResourceException(String message) {
        super(message);
    }
}

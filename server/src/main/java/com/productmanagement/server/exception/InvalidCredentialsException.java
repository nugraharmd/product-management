package com.productmanagement.server.exception;

/**
 * Login failure. The message is intentionally generic ("Invalid username or
 * password") for both unknown users and wrong passwords, so responses do not
 * reveal which usernames exist. Mapped to HTTP 401.
 */
public class InvalidCredentialsException extends RuntimeException {

    public InvalidCredentialsException() {
        super("Invalid username or password");
    }
}

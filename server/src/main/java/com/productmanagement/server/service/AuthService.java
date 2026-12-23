package com.productmanagement.server.service;

import com.productmanagement.server.model.dto.AuthResponse;
import com.productmanagement.server.model.dto.LoginRequest;
import com.productmanagement.server.model.dto.RegisterRequest;

/** Registration and login use-cases (sync: hashing + DB writes are fast and must be atomic). */
public interface AuthService {

    AuthResponse register(RegisterRequest request);

    AuthResponse login(LoginRequest request);
}

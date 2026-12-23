package com.productmanagement.server.mapper;

import com.productmanagement.server.model.dto.UserResponse;
import com.productmanagement.server.model.entity.User;

/** Maps users to their public view (password hash never leaves the server). */
public final class UserMapper {

    private UserMapper() {
    }

    public static UserResponse toResponse(User user) {
        return new UserResponse(user.getId(), user.getUsername(), user.getEmail());
    }
}

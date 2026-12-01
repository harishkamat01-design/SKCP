
package com.skcp.dto.response.user;

import com.skcp.enums.RecordStatus;
import com.skcp.enums.Role;
import java.time.LocalDateTime;

public class UserResponse {

    private Integer userId;
    private String username;
    private Role role;
    private RecordStatus status;
    private LocalDateTime createdAt;

    public UserResponse() {
    }

    public UserResponse(
            Integer userId,
            String username,
            Role role,
            RecordStatus status,
            LocalDateTime createdAt) {
        this.userId = userId;
        this.username = username;
        this.role = role;
        this.status = status;
        this.createdAt = createdAt;
    }

    public Integer getUserId() {
        return userId;
    }

    public void setUserId(Integer userId) {
        this.userId = userId;
    }

    public String getUsername() {
        return username;
    }

    public void setUsername(String username) {
        this.username = username;
    }

    public Role getRole() {
        return role;
    }

    public void setRole(Role role) {
        this.role = role;
    }

    public RecordStatus getStatus() {
        return status;
    }

    public void setStatus(RecordStatus status) {
        this.status = status;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(LocalDateTime createdAt) {
        this.createdAt = createdAt;
    }
}

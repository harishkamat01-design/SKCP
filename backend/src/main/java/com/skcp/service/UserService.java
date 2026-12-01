
package com.skcp.service;

import com.skcp.dto.request.user.UserCreateRequest;
import com.skcp.dto.response.user.UserResponse;
import com.skcp.entity.User;
import com.skcp.enums.RecordStatus;
import com.skcp.enums.Role;
import com.skcp.exception.DuplicateResourceException;
import com.skcp.exception.ResourceNotFoundException;
import com.skcp.repository.UserRepository;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@Transactional
public class UserService {

    private static final long MAX_USERS = 10;

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    public UserService(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    public UserResponse createUser(UserCreateRequest request) {

        if (userRepository.existsByUsername(request.getUsername())) {
            throw new DuplicateResourceException(
                    "Username already exists");
        }

        if (userRepository.count() >= MAX_USERS) {
            throw new DuplicateResourceException(
                    "Maximum limit of 10 registered accounts reached");
        }

        User user = new User();
        user.setUsername(request.getUsername().trim());
        user.setPasswordHash(
                passwordEncoder.encode(request.getPassword()));
        user.setRole(request.getRole());
        user.setStatus(RecordStatus.ACTIVE);

        User savedUser = userRepository.save(user);

        return toUserResponse(savedUser);
    }

    @Transactional(readOnly = true)
    public List<UserResponse> getAllUsers() {

        return userRepository.findAll()
                .stream()
                .map(this::toUserResponse)
                .toList();
    }

    public UserResponse activateUser(Integer userId) {

        User user = getUserById(userId);
        user.setStatus(RecordStatus.ACTIVE);

        return toUserResponse(userRepository.save(user));
    }

    public UserResponse deactivateUser(Integer userId) {

        User user = getUserById(userId);

        if (user.getStatus() == RecordStatus.INACTIVE) {
            return toUserResponse(user);
        }

        if (user.getRole() == Role.ADMIN) {

            long activeAdminCount = userRepository.findAll()
                    .stream()
                    .filter(existingUser ->
                            existingUser.getRole() == Role.ADMIN
                                    && existingUser.getStatus()
                                    == RecordStatus.ACTIVE)
                    .count();

            if (activeAdminCount <= 1) {
                throw new IllegalArgumentException(
                        "The last active ADMIN account cannot be deactivated");
            }
        }

        user.setStatus(RecordStatus.INACTIVE);

        return toUserResponse(userRepository.save(user));
    }

    private User getUserById(Integer userId) {

        return userRepository.findById(userId)
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "User not found with ID: " + userId));
    }

    private UserResponse toUserResponse(User user) {

        return new UserResponse(
                user.getUserId(),
                user.getUsername(),
                user.getRole(),
                user.getStatus(),
                user.getCreatedAt());
    }
}

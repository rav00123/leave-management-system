package com.ravi.leavemanager;

import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

@Service
public class UserService {

    private final UserRepository userRepository;

    public UserService(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    public List<UserResponse> findAll() {
        return userRepository.findAll().stream().map(this::toResponse).toList();
    }

    public UserResponse changeRole(Long id, Role role) {
        AppUser user = find(id);
        user.setRole(role);
        return toResponse(userRepository.save(user));
    }

    public UserResponse assignManager(Long id, Long managerId) {
        if (id.equals(managerId)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "A user cannot manage themselves");
        }
        AppUser user = find(id);
        AppUser manager = find(managerId);
        if (manager.getRole() == Role.EMPLOYEE) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Manager must have the MANAGER or ADMIN role");
        }
        user.setManager(manager);
        return toResponse(userRepository.save(user));
    }

    private AppUser find(Long id) {
        return userRepository.findById(id).orElseThrow(() ->
                new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));
    }

    private UserResponse toResponse(AppUser u) {
        String managerName = u.getManager() == null ? null : u.getManager().getName();
        return new UserResponse(u.getId(), u.getName(), u.getEmail(), u.getRole(), managerName);
    }
}
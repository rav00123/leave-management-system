package com.ravi.leavemanager;

import jakarta.validation.Valid;
import java.util.List;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/users")
public class UserController {

    private final UserService userService;

    public UserController(UserService userService) {
        this.userService = userService;
    }

    @GetMapping
    public List<UserResponse> findAll() {
        return userService.findAll();
    }

    @PutMapping("/{id}/role")
    public UserResponse changeRole(@PathVariable Long id, @Valid @RequestBody RoleUpdateRequest request) {
        return userService.changeRole(id, request.role());
    }

    @PutMapping("/{id}/manager")
    public UserResponse assignManager(@PathVariable Long id,
                                      @Valid @RequestBody ManagerAssignRequest request) {
        return userService.assignManager(id, request.managerId());
    }
}

package com.ravi.leavemanager;

import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/leaves")
public class LeaveRequestController {

    private final LeaveRequestService service;

    public LeaveRequestController(LeaveRequestService service) {
        this.service = service;
    }

    // auth.getName() is the email from the verified token
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public LeaveRequestResponse create(@Valid @RequestBody LeaveRequestDto dto, Authentication auth) {
        return service.create(dto, auth.getName());
    }

    @GetMapping
    public List<LeaveRequestResponse> findAll(Authentication auth) {
        return service.findAll(auth.getName());
    }

    @GetMapping("/{id}")
    public LeaveRequestResponse findById(@PathVariable Long id, Authentication auth) {
        return service.findById(id, auth.getName());
    }

    @PutMapping("/{id}")
    public LeaveRequestResponse update(@PathVariable Long id,
                                       @Valid @RequestBody LeaveRequestDto dto, Authentication auth) {
        return service.update(id, dto, auth.getName());
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id, Authentication auth) {
        service.delete(id, auth.getName());
    }

    @PutMapping("/{id}/approve")
    @PreAuthorize("hasAnyRole('MANAGER','ADMIN')")
    public LeaveRequestResponse approve(@PathVariable Long id, Authentication auth) {
        return service.decide(id, LeaveStatus.APPROVED, auth.getName());
    }

    @PutMapping("/{id}/reject")
    @PreAuthorize("hasAnyRole('MANAGER','ADMIN')")
    public LeaveRequestResponse reject(@PathVariable Long id, Authentication auth) {
        return service.decide(id, LeaveStatus.REJECTED, auth.getName());
    }

    @GetMapping("/summary")
    @PreAuthorize("hasRole('ADMIN')")
    public LeaveSummaryResponse summary() {
        return service.summary();
    }
}
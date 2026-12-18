package com.ravi.leavemanager;

import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.Executor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Qualifier;

@Slf4j
@Service
public class LeaveRequestService {

    private final LeaveRequestRepository repository;
    private final UserRepository userRepository;
    private final NotificationService notificationService;
    private final Executor executor;

    public LeaveRequestService(LeaveRequestRepository repository,
                               UserRepository userRepository,
                               NotificationService notificationService,
                               @Qualifier("taskExecutor") Executor executor) {
        this.repository = repository;
        this.userRepository = userRepository;
        this.notificationService = notificationService;
        this.executor = executor;
    }

    public LeaveRequestResponse create(LeaveRequestDto dto, String email) {
        LeaveRequest leave = new LeaveRequest();
        leave.setEmployee(currentUser(email));
        return toResponse(save(leave, dto));
    }

    public List<LeaveRequestResponse> findAll(String email) {
        AppUser user = currentUser(email);
        List<LeaveRequest> leaves = switch (user.getRole()) {
            case ADMIN -> repository.findAll();
            case MANAGER -> repository.findOwnAndTeam(user);
            case EMPLOYEE -> repository.findByEmployee(user);
        };
        return leaves.stream().map(this::toResponse).toList();
    }

    public LeaveRequestResponse findById(Long id, String email) {
        AppUser user = currentUser(email);
        LeaveRequest leave = find(id);
        if (!canView(user, leave)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You cannot view this request");
        }
        return toResponse(leave);
    }

    public LeaveRequestResponse update(Long id, LeaveRequestDto dto, String email) {
        return toResponse(save(findOwnPending(id, email), dto));
    }

    public void delete(Long id, String email) {
        repository.delete(findOwnPending(id, email));
    }

    // Used for approve and reject
    public LeaveRequestResponse decide(Long id, LeaveStatus decision, String email) {
        AppUser reviewer = currentUser(email);
        LeaveRequest leave = find(id);
        AppUser employee = leave.getEmployee();

        if (employee.getId().equals(reviewer.getId())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You cannot review your own request");
        }
        if (reviewer.getRole() != Role.ADMIN && !isManagerOf(reviewer, employee)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "This employee is not in your team");
        }
        if (leave.getStatus() != LeaveStatus.PENDING) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Request is already " + leave.getStatus());
        }
        leave.setStatus(decision);
        LeaveRequest saved = repository.save(leave);

        // Returns immediately; the email is sent on a background thread
        notificationService.sendDecisionEmail(employee.getEmail(), employee.getName(), decision);
        log.info("Leave {} {} on request thread {}", id, decision, Thread.currentThread().getName());
        return toResponse(saved);
    }

    // ---------- helpers ----------

    private AppUser currentUser(String email) {
        return userRepository.findByEmail(email).orElseThrow(() ->
                new ResponseStatusException(HttpStatus.UNAUTHORIZED, "User not found"));
    }

    private LeaveRequest find(Long id) {
        return repository.findById(id).orElseThrow(() ->
                new ResponseStatusException(HttpStatus.NOT_FOUND, "Leave request not found"));
    }

    private boolean isManagerOf(AppUser manager, AppUser employee) {
        return employee.getManager() != null
                && employee.getManager().getId().equals(manager.getId());
    }

    private boolean canView(AppUser user, LeaveRequest leave) {
        return user.getRole() == Role.ADMIN
                || leave.getEmployee().getId().equals(user.getId())
                || isManagerOf(user, leave.getEmployee());
    }

    private LeaveRequest findOwnPending(Long id, String email) {
        AppUser user = currentUser(email);
        LeaveRequest leave = find(id);
        if (!leave.getEmployee().getId().equals(user.getId())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "This is not your request");
        }
        if (leave.getStatus() != LeaveStatus.PENDING) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Only pending requests can change");
        }
        return leave;
    }

    private LeaveRequest save(LeaveRequest leave, LeaveRequestDto dto) {
        if (dto.toDate().isBefore(dto.fromDate())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "End date is before start date");
        }
        leave.setFromDate(dto.fromDate());
        leave.setToDate(dto.toDate());
        leave.setReason(dto.reason());
        return repository.save(leave);
    }

    private LeaveRequestResponse toResponse(LeaveRequest l) {
        return new LeaveRequestResponse(l.getId(), l.getEmployee().getName(),
                l.getEmployee().getEmail(), l.getFromDate(), l.getToDate(),
                l.getReason(), l.getStatus());
    }
    // Three counts run in parallel instead of one after another
    public LeaveSummaryResponse summary() {
        CompletableFuture<Long> pending = CompletableFuture.supplyAsync(
                () -> repository.countByStatus(LeaveStatus.PENDING), executor);
        CompletableFuture<Long> approved = CompletableFuture.supplyAsync(
                () -> repository.countByStatus(LeaveStatus.APPROVED), executor);
        CompletableFuture<Long> rejected = CompletableFuture.supplyAsync(
                () -> repository.countByStatus(LeaveStatus.REJECTED), executor);

        // join() waits until each result is ready
        return new LeaveSummaryResponse(pending.join(), approved.join(), rejected.join());
    }
}
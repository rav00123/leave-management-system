package com.ravi.leavemanager;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface LeaveRequestRepository extends JpaRepository<LeaveRequest, Long> {

    List<LeaveRequest> findByEmployee(AppUser employee);

    // The manager's own leaves plus their team's. LEFT JOIN keeps own leaves
    // even when the manager has no manager of their own.
    @Query("select l from LeaveRequest l left join l.employee e "
            + "where e = :user or e.manager = :user")
    List<LeaveRequest> findOwnAndTeam(@Param("user") AppUser user);
    long countByStatus(LeaveStatus status);
}
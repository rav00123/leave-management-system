package com.ravi.leavemanager;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

@Entity
@Table(name = "users")
@Getter
@Setter
public class AppUser {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String name;

    @Column(unique = true, nullable = false)
    private String email;

    private String password; // stores the BCrypt hash, never plain text

    @Enumerated(EnumType.STRING)
    private Role role;

    // The manager this employee reports to (null if none)
    @ManyToOne
    @JoinColumn(name = "manager_id")
    private AppUser manager;
}
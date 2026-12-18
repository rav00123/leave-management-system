# Leave Management System

A full-stack leave management app. Employees apply for leave, managers approve or reject
their team's requests, and admins manage users and roles.

## Features

- CRUD for leave requests
- Registration and login with JWT access tokens and rotating refresh tokens
- Role-based access control (ADMIN, MANAGER, EMPLOYEE) plus ownership rules
- Multithreading: background email notifications (`@Async`), parallel summary counts
  (`CompletableFuture`), and optimistic locking (`@Version`) against double approvals

## Tech stack

| Part | Technology |
|---|---|
| Backend | Java, Spring Boot, Spring Security, Spring Data JPA, JWT (jjwt) |
| Database | MySQL |
| Frontend | Next.js, TypeScript, Tailwind CSS |

## Project structure

```
leavemanager/       Spring Boot backend (port 8080)
leavemanager-ui/    Next.js frontend (port 3000)
```

## Prerequisites

- JDK 21 or newer
- MySQL 8
- Node.js 20 or newer

## Run the backend

1. Create the database: `CREATE DATABASE leavemanager;`
2. In `leavemanager/src/main/resources/`, copy `application.example.properties`
   to `application.properties` and fill in your database password, a JWT secret
   of at least 32 characters, and an admin password.
3. From the `leavemanager` folder: `mvnw spring-boot:run`

The first admin account (`app.admin.email` and `app.admin.password`) is created on first start.

## Run the frontend

1. In `leavemanager-ui`, copy `.env.example` to `.env.local`.
2. `npm install`
3. `npm run dev`
4. Open http://localhost:3000

## Roles

| Role | Can do |
|---|---|
| EMPLOYEE | Apply for leave, view and edit their own pending requests |
| MANAGER | Everything an employee can, plus view and approve or reject their team's requests |
| ADMIN | View all requests, approve or reject any (not their own), manage user roles and managers |

New registrations are always EMPLOYEE. Only an admin can promote a user.

## Main endpoints

| Method | Path | Access |
|---|---|---|
| POST | /auth/register, /auth/login, /auth/refresh, /auth/logout | Public |
| GET, POST | /leaves | Logged in |
| GET, PUT, DELETE | /leaves/{id} | Owner (or a viewer, for GET) |
| PUT | /leaves/{id}/approve, /leaves/{id}/reject | Manager, Admin |
| GET | /leaves/summary | Admin |
| GET | /users | Admin |
| PUT | /users/{id}/role, /users/{id}/manager | Admin |
# TeamHub API Documentation

Base URL: `http://localhost:5000/api`

All protected routes require an `Authorization` header:

```text
Authorization: Bearer <jwt_token>
```

## Standard Response Format

### Success Response
```json
{
  "success": true,
  "message": "Human-readable success message",
  "data": {}
}
```

### Error Response
```json
{
  "success": false,
  "message": "Human-readable error message",
  "errors": [
    {
      "field": "email",
      "message": "Email already exists."
    }
  ]
}
```

---

## 1. Authentication

### `POST /auth/login` (Public)
Authenticate with email and password to obtain a JWT.

**Request Body**
```json
{
  "email": "admin@teamhub.com",
  "password": "Password@123"
}
```

**Success (`200 OK`)**
```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": {
      "_id": "674f...",
      "name": "Alice Johnson",
      "email": "admin@teamhub.com",
      "department": "HR",
      "phone": "+1 555-0101",
      "isActive": true,
      "role": {
        "_id": "674f...",
        "name": "Admin",
        "isDefault": true,
        "permissions": [
          { "module": "dashboard", "view": true, "create": false, "edit": false, "delete": false },
          { "module": "users", "view": true, "create": true, "edit": true, "delete": true }
        ]
      }
    }
  }
}
```

**Error (`401 Unauthorized` / `403 Forbidden`)**
- Wrong credentials (`401`): `"Invalid email or password"`
- Deactivated account (`403`): `"Your account is deactivated."`

---

### `GET /auth/me` (Authenticated)
Returns the fresh user profile and role permissions from MongoDB.

**Success (`200 OK`)**
```json
{
  "success": true,
  "message": "Current user retrieved successfully",
  "data": {
    "user": { "...": "..." }
  }
}
```

---

## 2. Dashboard

### `GET /dashboard` (`dashboard: view`)
Returns user/role summary counts and a users-by-role breakdown.

**Success (`200 OK`)**
```json
{
  "success": true,
  "message": "Dashboard statistics retrieved successfully",
  "data": {
    "totalUsers": 15,
    "totalRoles": 3,
    "activeUsers": 13,
    "inactiveUsers": 2,
    "usersByRole": [
      { "roleId": "...", "roleName": "Admin", "count": 1 },
      { "roleId": "...", "roleName": "Manager", "count": 4 },
      { "roleId": "...", "roleName": "Employee", "count": 10 }
    ]
  }
}
```

---

## 3. User Management

### `GET /users` (`users: view`)
Returns paginated users filtered by optional `search` and `role`.

**Query Parameters**
- `page` (number, default `1`)
- `limit` (number, default `10`)
- `search` (string, matches `name` or `email` case-insensitively)
- `role` (Role ObjectId)

**Example**: `GET /api/users?page=1&limit=10&search=john&role=674f...`

**Success (`200 OK`)**
```json
{
  "success": true,
  "message": "Users retrieved successfully",
  "data": {
    "users": [],
    "pagination": {
      "currentPage": 1,
      "totalPages": 2,
      "totalRecords": 15,
      "pageSize": 10
    }
  }
}
```

### `GET /users/roles-options` (`users: view`)
Returns minimal role list (`_id`, `name`) for populating the role filter dropdown.

### `POST /users` (`users: create`)
Creates a new staff user.

**Request Body**
```json
{
  "name": "Zoe Tester",
  "email": "zoe.tester@teamhub.com",
  "password": "Password@123",
  "role": "674f...",
  "department": "Engineering",
  "phone": "+1 555-0199",
  "isActive": true
}
```

**Success (`201 Created`)** — returns `{ user }`.  
**Duplicate Email (`409 Conflict`)** — `"Email already exists."`

### `PUT /users/:id` (`users: edit`)
Updates an existing user's details, role, status, or password (optional).

### `DELETE /users/:id` (`users: delete`)
Deletes a user by ID. Returns `400` if an Admin attempts to delete their own account.

---

## 4. Role Management

### `GET /roles` (`roles: view`)
Returns all roles with their `permissions` matrix and assigned `userCount`.

### `POST /roles` (`roles: create`)
Creates a new role.

**Request Body**
```json
{
  "name": "Auditor",
  "description": "Read-only report reviewer",
  "permissions": [
    { "module": "dashboard", "view": true, "create": false, "edit": false, "delete": false },
    { "module": "reports", "view": true, "create": false, "edit": false, "delete": false }
  ]
}
```

### `PUT /roles/:id` (`roles: edit`)
Updates role name, description, and module permissions. Changes apply immediately to all users assigned to this role.

### `DELETE /roles/:id` (`roles: delete`)
Deletes a role. Rejected (`400`) for the default `Admin` role or any role that still has users assigned.

---

## 5. Reports

### `GET /reports` (`reports: view`)
Optional query parameter: `?role=<roleId>`.

**Success (`200 OK`)**
```json
{
  "success": true,
  "message": "Reports retrieved successfully",
  "data": {
    "summary": { "totalUsers": 15, "activeUsers": 13, "inactiveUsers": 2 },
    "usersByRole": [{ "roleId": "...", "roleName": "Manager", "total": 4, "active": 4, "inactive": 0 }],
    "usersByDepartment": [{ "department": "Engineering", "total": 4, "active": 4, "inactive": 0 }],
    "roles": []
  }
}
```

---

## 6. Settings

### `GET /settings` (`settings: view`)
Returns `{ settings: { appName, defaultTheme } }`.

### `PUT /settings` (`settings: edit`)
Updates `{ appName, defaultTheme }` (`"light"` or `"dark"`).

---

## 7. My Profile

### `GET /profile` (`profile: view`)
Returns the logged-in user's profile.

### `PUT /profile` (`profile: edit`)
Updates `name`, `department`, `phone`, and optionally password (`currentPassword` + `newPassword`). Attempting to pass a different `role` returns `403 Forbidden`.

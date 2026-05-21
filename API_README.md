# Customer CRUD API Contract

## Base URL

```text
http://localhost:8080
```

Customer API base path:

```text
/api/customers
```

Angular environment example:

```ts
export const environment = {
  production: false,
  apiBaseUrl: 'http://localhost:8080'
};
```

## Endpoints

| Action | Method | URL | Body |
| --- | --- | --- | --- |
| Create customer | `POST` | `/api/customers` | Yes |
| Get all customers | `GET` | `/api/customers` | No |
| Get customer by ID | `GET` | `/api/customers/{id}` | No |
| Update customer | `PUT` | `/api/customers` | Yes |
| Delete customer | `DELETE` | `/api/customers/{id}` | No |

## CORS

Allowed frontend origins:

```text
http://localhost:4200
http://127.0.0.1:4200
```

Redis is backend-only. Angular should call only the HTTP APIs.

## TypeScript Models

```ts
export interface Customer {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  phoneNumber: string | null;
  address: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateCustomerRequest {
  firstName: string;
  lastName: string;
  email: string;
  phoneNumber?: string;
  address?: string;
}

export interface UpdateCustomerRequest {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  phoneNumber?: string;
  address?: string;
}

export interface ApiError {
  status: number;
  message: string;
  timestamp: string;
  errors: Record<string, string>;
}
```

## Request Examples

### Create Customer

```http
POST /api/customers
Content-Type: application/json
```

```json
{
  "firstName": "Manas",
  "lastName": "Jain",
  "email": "manas@example.com",
  "phoneNumber": "9876543210",
  "address": "Pune"
}
```

Success:

```text
201 Created
```

### Get All Customers

```http
GET /api/customers
```

Success:

```text
200 OK
```

Response:

```json
[
  {
    "id": 1,
    "firstName": "Manas",
    "lastName": "Jain",
    "email": "manas@example.com",
    "phoneNumber": "9876543210",
    "address": "Pune",
    "createdAt": "2026-05-21T01:10:00.123",
    "updatedAt": "2026-05-21T01:10:00.123"
  }
]
```

### Get Customer By ID

```http
GET /api/customers/1
```

Success:

```text
200 OK
```

### Update Customer

```http
PUT /api/customers
Content-Type: application/json
```

```json
{
  "id": 1,
  "firstName": "Manas",
  "lastName": "Jain",
  "email": "manas.jain@example.com",
  "phoneNumber": "9999999999",
  "address": "Mumbai"
}
```

Success:

```text
200 OK
```

### Delete Customer

```http
DELETE /api/customers/1
```

Success:

```text
204 No Content
```

## Error Response

```json
{
  "status": 400,
  "message": "Validation failed",
  "timestamp": "2026-05-21T01:10:00.123",
  "errors": {
    "email": "Email must be valid"
  }
}
```

Common status codes:

```text
400 Bad Request
404 Not Found
409 Conflict
```

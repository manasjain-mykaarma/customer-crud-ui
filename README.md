# Customer CRUD UI

Simple Angular frontend for managing customers.

## Features

- View all customers
- Find a customer by ID
- Create a customer
- Edit customer details
- Delete a customer

## Backend

The UI expects the backend to run at:

```text
http://localhost:8080
```

Customer APIs are called under:

```text
http://localhost:8080/api/customers
```

To change the backend URL, update:

```text
src/environments/environment.ts
```

## Run Locally

Install dependencies:

```bash
npm install
```

Start the Angular app:

```bash
npm start
```

Open:

```text
http://localhost:4200
```

## Build

```bash
npm run build
```

The build output is created in `dist/customer-crud-ui`.

## API Contract

See [API_README.md](API_README.md) for the backend API details.

Current endpoint shape:

| Action | Method | Path |
| --- | --- | --- |
| List customers | `GET` | `/api/customers` |
| Find customer | `GET` | `/api/customers/{id}` |
| Create customer | `POST` | `/api/customers` |
| Update customer | `PUT` | `/api/customers` |
| Delete customer | `DELETE` | `/api/customers/{id}` |

## Troubleshooting

If the UI stays on loading, check that the backend and Redis are running and that `GET http://localhost:8080/api/customers` returns a response.

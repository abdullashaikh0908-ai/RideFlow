# RideFlow API reference

Base URL: `http://localhost:5000/api`

Authenticated endpoints require `Authorization: Bearer <JWT>`.

## Authentication
- `POST /auth/register` — `{ "name", "email", "password", "phone?" }`; creates customer account.
- `POST /auth/login` — `{ "email", "password" }`.
- `GET /auth/me` — current authenticated user.

## Customer
- `GET /rides/estimate?distanceKm=8`
- `POST /rides` — `{ "pickup":{"address":"..."}, "destination":{"address":"..."}, "distanceKm":8, "vehicleType":"sedan", "notes":"" }`
- `GET /rides/my`
- `PATCH /rides/:id/cancel`

## Driver
- `GET /driver/rides`
- `PATCH /driver/availability` — `{ "isAvailable": true }`
- `PATCH /driver/rides/:id/status` — `{ "status":"accepted" | "in_progress" | "completed" }`

## Admin
- `GET /admin/dashboard`
- `GET /admin/rides`
- `GET /admin/users`
- `PATCH /admin/rides/:id/assign` — `{ "driverId":"<user id>" }`
- `PATCH /admin/users/:id/active` — `{ "active": false }`

## Ride status lifecycle
`requested → assigned → accepted → in_progress → completed`

A customer can cancel while the ride is `requested` or `assigned`.

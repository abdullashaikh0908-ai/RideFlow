# RideFlow — Advanced Taxi Management System

A full-stack MERN taxi booking and fleet-management application built as a portfolio project.

## Included
- JWT authentication with role-based access (`customer`, `driver`, `admin`)
- Customer ride booking, fare estimate, booking history and cancellation
- Driver availability, assigned rides and ride status workflow
- Admin dashboard, user/driver/ride management and driver assignment
- Fare calculation, validation, centralized error handling and API security basics
- MongoDB seed script with demo accounts and sample drivers
- Responsive React interface with protected routes
- API documentation and environment templates

## Requirements
- Node.js 20+
- npm 10+
- MongoDB Community Server or MongoDB Atlas

## Run locally

### 1. Configure server
```bash
cd server
cp .env.example .env
npm install
npm run seed
npm run dev
```
Server runs at `http://localhost:5000`.

### 2. Configure client (new terminal)
```bash
cd client
cp .env.example .env
npm install
npm run dev
```
Client runs at `http://localhost:5173`.

If using Windows PowerShell, use `Copy-Item .env.example .env` instead of `cp`.

## Demo accounts
After running `npm run seed`:
- Admin: `admin@rideflow.dev` / `Admin123!`
- Driver: `driver@rideflow.dev` / `Driver123!`
- Customer: `customer@rideflow.dev` / `Customer123!`

Change demo passwords and JWT secrets before any public deployment.

## Project structure
```text
taxi-management-system/
├── client/                 # React + Vite frontend
├── server/                 # Express + MongoDB API
├── docs/                   # API and deployment notes
├── .gitignore
└── README.md
```

## Main API routes
- `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`
- `GET /api/rides/estimate`, `POST /api/rides`, `GET /api/rides/my`
- `PATCH /api/rides/:id/cancel`
- `GET /api/driver/rides`, `PATCH /api/driver/rides/:id/status`, `PATCH /api/driver/availability`
- `GET /api/admin/dashboard`, `GET /api/admin/rides`, `PATCH /api/admin/rides/:id/assign`
- `GET /api/admin/users`

See `docs/API.md` for request examples.

## Notes
- This is a learning/portfolio application. The distance estimator uses a straight-line approximation between entered coordinates when coordinates are supplied; otherwise it uses a configurable minimum-distance estimate. It is not connected to a live maps or payment provider.
- Real-time GPS tracking, SMS/email notifications, payment processing and production-grade dispatch are natural future enhancements, not claimed as implemented.

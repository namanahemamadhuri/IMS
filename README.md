# Flight Reservation System Backend

## Use this project
Keep your existing local `.env` file. Copy the files from this package into your existing backend folder, or extract this package as a separate clean copy and recreate `.env` locally from `.env.example`. Never upload `.env`.

## Setup
1. `npm install`
2. Configure `MONGO_URI`, `JWT_SECRET`, `PORT` in `.env`
3. `npm run dev`

## API
- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/auth/profile` (Bearer token)
- `GET /api/flights`
- `GET /api/flights/:id`
- `POST /api/flights` (admin)
- `PATCH /api/flights/:id` (admin)
- `DELETE /api/flights/:id` (admin)
- `POST /api/bookings` (Bearer token; body: flightId, passengers[])
- `GET /api/bookings/my` (Bearer token)
- `GET /api/bookings/:id` (Bearer token)
- `PATCH /api/bookings/:id/cancel` (Bearer token)
- `POST /api/payments` (Bearer token; creates a pending payment record only)
- `GET /api/payments/my` (Bearer token)
- `POST /api/reviews` (Bearer token)
- `GET /api/reviews/flight/:flightId`

## Important limitations
- Payment endpoint only creates a pending record. It does not charge a card or confirm payment; a real payment provider and verified webhook are required.
- Booking uses MongoDB transactions. Atlas clusters support transactions; a standalone local MongoDB server may not.
- Admin account provisioning must be done securely by an operator; public registration always creates a customer.
- Validate fields and test with your actual frontend requirements before production deployment.
- The code has passed Node.js syntax checks, but live integration tests against your Atlas database have not yet been run.

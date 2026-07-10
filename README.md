# MedBook Backend

Node.js + Express REST API for the MedBook doctor appointment booking system. Uses PostgreSQL for data storage and JWT for hospital authentication.

Designed to deploy on **Render** (backend + database) with a separate frontend on **Netlify**.

## Tech stack

- Node.js 18+
- Express 4
- PostgreSQL (`pg`)
- bcryptjs (password hashing)
- jsonwebtoken (hospital auth tokens)
- express-validator (input validation)
- cors (Netlify frontend access)

## Project structure

```
backend/
├── db/
│   └── schema.sql          # PostgreSQL table definitions
├── src/
│   ├── config/db.js        # Database connection pool
│   ├── controllers/        # Route handlers
│   ├── middleware/         # Auth, validation, errors
│   ├── routes/             # Express routers
│   ├── scripts/setupDb.js  # Apply schema to database
│   └── index.js            # App entry point
├── .env.example
└── package.json
```

## Local setup

### 1. Prerequisites

- [Node.js](https://nodejs.org/) 18 or later
- [PostgreSQL](https://www.postgresql.org/) running locally (or a remote instance)

### 2. Create the database

```bash
createdb medbook
```

Or in `psql`:

```sql
CREATE DATABASE medbook;
```

### 3. Install dependencies

```bash
cd backend
npm install
```

### 4. Configure environment variables

```bash
cp .env.example .env
```

Edit `.env`:

| Variable       | Description                                      |
|----------------|--------------------------------------------------|
| `PORT`         | Server port (default `5000`)                     |
| `DATABASE_URL` | PostgreSQL connection string                     |
| `JWT_SECRET`   | Secret key for signing JWT tokens                |
| `CLIENT_URL`   | Frontend origin for CORS (your Netlify URL)      |
| `NODE_ENV`     | `development` locally, `production` on Render    |

Example local `.env`:

```
PORT=5000
NODE_ENV=development
DATABASE_URL=postgresql://postgres:password@localhost:5432/medbook
JWT_SECRET=my-local-dev-secret-change-in-production
CLIENT_URL=http://localhost:3000
```

### 5. Apply the database schema

```bash
npm run db:setup
```

### 6. Start the server

```bash
# Production mode
npm start

# Development with auto-reload (Node 18+)
npm run dev
```

The API runs at `http://localhost:5000`.

Verify with:

```bash
curl http://localhost:5000/health
```

## API endpoints

### Auth

| Method | Endpoint               | Auth     | Description              |
|--------|------------------------|----------|--------------------------|
| POST   | `/api/hospital/signup` | None     | Register a hospital      |
| POST   | `/api/hospital/login`  | None     | Hospital login → JWT     |
| POST   | `/api/patient/signup`  | None     | Register a patient       |
| POST   | `/api/patient/login`   | None     | Patient login by phone   |

### Doctors

| Method | Endpoint                          | Auth              | Description                    |
|--------|-----------------------------------|-------------------|--------------------------------|
| POST   | `/api/doctors`                    | Hospital JWT      | Add a doctor                   |
| GET    | `/api/doctors?location=X&specialty=Y` | None          | Search doctors (public)        |
| GET    | `/api/doctors/:hospitalId`        | None              | All doctors for a hospital     |

### Appointments

| Method | Endpoint                              | Auth         | Description                |
|--------|---------------------------------------|--------------|----------------------------|
| POST   | `/api/appointments`                   | None         | Book an appointment        |
| GET    | `/api/appointments/patient/:patientId`| None         | Patient's bookings         |
| GET    | `/api/appointments/hospital/:hospitalId`| None       | Hospital's bookings        |
| PATCH  | `/api/appointments/:id/status`        | Hospital JWT | Update status              |

### Hospital auth header

Protected routes require:

```
Authorization: Bearer <token>
```

## Example requests

### Register a hospital

```bash
curl -X POST http://localhost:5000/api/hospital/signup \
  -H "Content-Type: application/json" \
  -d '{
    "hospital_name": "City Care Hospital",
    "email": "admin@citycare.com",
    "password": "secure123",
    "phone_number": "+91 9876543210",
    "location": "Mumbai"
  }'
```

### Add a doctor (with hospital token)

```bash
curl -X POST http://localhost:5000/api/doctors \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -d '{
    "doctor_name": "Dr. Ananya Sharma",
    "specialty": "Cardiologist",
    "consultation_fee": 800,
    "available_days": ["Monday", "Wednesday", "Friday"],
    "available_time_slots": ["10:00 AM", "11:00 AM", "02:00 PM"]
  }'
```

### Search doctors

```bash
curl "http://localhost:5000/api/doctors?location=Mumbai&specialty=Cardiologist"
```

### Register and book as a patient

```bash
# Sign up
curl -X POST http://localhost:5000/api/patient/signup \
  -H "Content-Type: application/json" \
  -d '{"name": "Rahul Verma", "phone_number": "9123456789"}'

# Book appointment
curl -X POST http://localhost:5000/api/appointments \
  -H "Content-Type: application/json" \
  -d '{
    "patient_id": 1,
    "doctor_id": 1,
    "appointment_date": "2026-07-14",
    "appointment_time": "10:00 AM"
  }'
```

## Deploying on Render

### 1. PostgreSQL database

1. In Render, create a new **PostgreSQL** instance.
2. Copy the **Internal Database URL** (or External if connecting from outside Render).

### 2. Web service

1. Create a new **Web Service** connected to your Git repo.
2. Set **Root Directory** to `backend`.
3. Configure:

| Setting          | Value              |
|------------------|--------------------|
| Build Command    | `npm install`      |
| Start Command    | `npm start`        |
| Environment      | Node               |

4. Add environment variables:

| Key            | Value                                      |
|----------------|--------------------------------------------|
| `DATABASE_URL` | Render PostgreSQL connection string        |
| `JWT_SECRET`   | Long random string (generate securely)     |
| `CLIENT_URL`   | Your Netlify frontend URL                  |
| `NODE_ENV`     | `production`                               |

5. After the first deploy, run the schema setup once via Render Shell:

```bash
npm run db:setup
```

Or connect to the database with `psql` and run `db/schema.sql` manually.

### 3. Connect Netlify frontend

Set your frontend's API base URL to the Render service URL, e.g.:

```
https://medbook-api.onrender.com
```

Ensure `CLIENT_URL` in Render matches your exact Netlify domain (including `https://`).

## Error responses

All errors return JSON:

```json
{
  "success": false,
  "message": "Human-readable error description"
}
```

Validation errors include a details array:

```json
{
  "success": false,
  "message": "Validation failed",
  "errors": [
    { "field": "email", "message": "A valid email is required." }
  ]
}
```

## Database relationships

```
hospitals (1) ──< doctors (many)
hospitals (1) ──< appointments (many)
doctors   (1) ──< appointments (many)
patients  (1) ──< appointments (many)
```

Appointment `fee` is copied from the doctor's `consultation_fee` at booking time. Each doctor/time/date combination can only have one active (non-cancelled) booking.

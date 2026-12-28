<p align="center">
  <img src="my-project/src/assets/AMTS%20LOGO.png" alt="AMTS Logo" width="140" />
</p>

<h1 align="center">AMTS — Ahmedabad Municipal Transport Service</h1>

<p align="center">
  Full-stack smart city bus transit portal, operations admin dashboard, and secured Spring Boot + MongoDB API.
</p>

---

## Project Gallery

| AMTS Bus Depot Fleet | City Bus Route 151 | Modern Service |
| :---: | :---: | :---: |
| <img src="my-project/src/assets/AHMEDABADAMTSBUS%201.jpg" alt="AMTS Buses at Ahmedabad Depot" width="280" /> | <img src="my-project/src/assets/amtsbus.jpg.png" alt="AMTS City Bus Route 151" width="280" /> | <img src="my-project/src/assets/amts%206.png" alt="AMTS Fleet Bus" width="280" /> |

| Sabarmati Riverfront | Sabarmati Ashram | Adalaj Stepwell |
| :---: | :---: | :---: |
| <img src="my-project/src/assets/AhmedabadRiverfront.jpg" alt="Sabarmati Riverfront Ahmedabad" width="280" /> | <img src="my-project/src/assets/SabarmatiAshramAhmedabad.webp" alt="Sabarmati Ashram Ahmedabad" width="280" /> | <img src="my-project/src/assets/AdalajStepwell1536x864.jpg" alt="Adalaj Stepwell near Ahmedabad" width="280" /> |

| Kankaria Lake | Law Garden | Bhadra Fort |
| :---: | :---: | :---: |
| <img src="my-project/src/assets/kankaria%20lake.jpg" alt="Kankaria Lake Ahmedabad" width="280" /> | <img src="my-project/src/assets/LawGarden.png" alt="Law Garden Ahmedabad" width="280" /> | <img src="my-project/src/assets/bhadrafort.jpg" alt="Bhadra Fort Ahmedabad" width="280" /> |

| Our Crew | City Road Service |
| :---: | :---: |
| <img src="my-project/src/assets/AhmedabadAMTSBus.JPG" alt="AMTS Crew" width="280" /> | <img src="my-project/src/assets/amts%20photo.jpg" alt="AMTS Bus on Ahmedabad City Road" width="280" /> |

---

## Architecture

```mermaid
flowchart LR
  Web["Public Portal\nReact 19 + Vite (:5173)"] --> API["REST API\nSpring Boot 3.2.3 (:8080)"]
  Admin["Admin Panel\nNext.js 16 (:3000)"] --> API
  API --> Cache["RouteCacheService\n(60s TTL + version guard)"]
  API --> DB["MongoDB 8.2\n(amts_db :27017)"]
```

---

## Modules & Features

### 1. Public Portal (`my-project/`)
- **Home:** Hero video showcase, live route search across intermediate stops, services, gallery, testimonials, and help bot.
- **Bus Timetable (`/time-table`):** 25 real AMTS routes from MongoDB with search (`useDeferredValue`), type filter (`Regular`, `Electric`, `Express`), pagination, **full-day Morning / Afternoon / Evening / Night departures**, and stage-wise fare calculator (`₹5–₹30`).
- **Live Tracking (`/live-tracking`):** Interactive Leaflet map with station progression & simulated bus movement (pauses in background tabs). Falls back to demo telemetry only if the backend is offline.
- **Ticket Booking (`/ticket-booking`):** 3-step booking flow synced with server-side AMTS slab fares (`Window +₹5`, Child `≤12` 50% off, Senior `60+` 30% off), atomic seat decrement, and printable pass.
- **Digital Bus Passes (`/apply-pass`, `/pass-status`, `/pass-verification`):** Upload verification proof (JPG/PNG/WebP/PDF ≤ 2 MB), track owner-scoped pass approval status, and verify QR pass validity.
- **Embedded Operations Console (`/admin`):** Quick admin dashboard for routes, document approvals, and direct pass issuance.

### 2. Admin Panel (`amts-admin-panel/`)
- **Protected Login (`/login`):** Real JWT-backed admin authentication (`ADMIN` role verified from MongoDB).
- **Dashboard (`/`):** Live KPIs (Ticket Revenue, Pending Approvals, Active Passes, Routes, Active Buses, Registered Users, Tickets Sold, Newsletter Subscribers) + charts & recent activity.
- **Full CRUD Modules:**
  - `/routes` — Routes, stops, fare, seats, and timetable (`firstBus`, `lastBus`, `headwayMinutes`).
  - `/buses` — Fleet CRUD (`AC`, `Non-AC`, `Electric`), status (`Active`, `Maintenance`, `Inactive`), depot & route assignment.
  - `/passes` — Review uploaded proofs, approve/reject with reason, issue direct passes, revoke/delete.
  - `/users` — List accounts and promote/revoke `ADMIN` role (with self-demotion guard).
  - `/tickets` — View confirmed ticket bookings & passenger manifests.
  - `/newsletter` — View newsletter subscribers.

### 3. Backend API (`amts-backend/`)
- **Security:**
  - Salted `PBKDF2WithHmacSHA256` password hashing (120,000 iterations, constant-time compare).
  - HS256 JWT tokens with mandatory `jti` claim and MongoDB TTL revocation (`revoked_tokens`).
  - Atomic MongoDB TTL login/registration/newsletter rate limiting (`rate_limit_buckets`).
  - Strict role-based authorization (`AuthInterceptor`), owner-scoped pass/ticket reads, server-computed fares/expiry/balance, and zero hardcoded credentials.
- **Performance:**
  - Version-guarded 60s in-memory route cache (`RouteCacheService`), invalidated on route edits and ticket bookings.
  - Gzip response compression (reduced `/api/routes` payload from `53.5 KB` → `7.6 KB`, **~85.8% smaller**).
  - `Cache-Control: max-age=15, public` on public routes and MongoDB `@Indexed` fields across collections.

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| Public Frontend | React 19, Vite 7, Tailwind CSS v3, React Router v7, Framer Motion, React Icons |
| Admin Panel | Next.js 16 (Turbopack), React 19, TypeScript, Tailwind CSS v4, Base UI / shadcn, Recharts, Zod |
| Backend API | Spring Boot 3.2.3, Java 17, Spring Data MongoDB, Custom PBKDF2 + HS256 JWT Auth |
| Database | MongoDB 8.2 (`amts_db`) |

---

## Folder Structure

```text
.
├── amts-backend/
│   ├── scripts/
│   │   ├── seed-amts-data.js           # Idempotent seed: 25 real AMTS routes + 27 buses
│   │   └── reset-admin-password.ps1    # Interactive local PBKDF2 password reset helper
│   ├── src/main/java/com/amts/backend/
│   │   ├── controller/                 # Auth, Routes, Buses, Passes, Tickets, Users, Newsletter, GlobalExceptionHandler
│   │   ├── model/                      # MongoDB documents + indexes
│   │   ├── repository/                 # Spring Data repositories
│   │   ├── security/                   # AuthInterceptor, TokenService, PasswordService, RateLimiter, Revocation, Bootstrap
│   │   └── service/                    # RouteCacheService
│   ├── src/main/resources/
│   │   ├── application.properties
│   │   └── META-INF/additional-spring-configuration-metadata.json
│   └── .env.example
├── amts-admin-panel/                   # Next.js 16 admin dashboard (:3000)
│   └── src/
│       ├── app/                        # /, /login, /routes, /buses, /passes, /users, /tickets, /newsletter
│       ├── components/                 # auth, buses, dashboard, layout, ui
│       └── lib/api.ts
├── my-project/                         # React 19 + Vite public portal (:5173)
│   ├── public/favicon.svg
│   └── src/
│       ├── api/apiService.js
│       ├── assets/                     # Used AMTS fleet & Ahmedabad landmark media
│       ├── components/pages/           # Home, TimeTable, LiveTracking, TicketBooking, ApplyPage, PassStatus, PassVerification, Information, AdminPanel, NotFound
│       ├── components/ui/              # Layout, Header, Navbar, Footer, LoginModal, ErrorBoundary
│       ├── context/                    # AuthContext, AppDataContext, ThemeContext
│       └── utils/dateUtils.js
└── package.json                        # Convenience scripts (dev/build -> my-project)
```

---

## Getting Started

### Prerequisites
- **Node.js** 18+ & npm
- **Java** 17+ & Maven 3.9+
- **MongoDB** running on `mongodb://localhost:27017`

### 1. Configure Backend Environment Variables
Copy values from [`amts-backend/.env.example`](amts-backend/.env.example) into your shell before starting the backend:

```powershell


### 2. Seed Real AMTS Routes & Buses (Idempotent)

**25 AMTS routes** (with stop sequences, coordinates, `firstBus`, `lastBus`, `headwayMinutes`, and `₹5–₹30` slab fares) and **27 buses** across real Ahmedabad depots.

### 3. Run All Three Services

```powershell
# Terminal 1 — Backend API (http://localhost:8080)
mvn -f amts-backend/pom.xml spring-boot:run

# Terminal 2 — Public Website (http://localhost:5173)
npm --prefix my-project install
npm --prefix my-project run dev

# Terminal 3 — Admin Panel (http://localhost:3000)
npm --prefix amts-admin-panel install
npm --prefix amts-admin-panel run dev
```

### Resetting an Admin Password Locally
If you forget an existing user's password (stored strictly as a one-way PBKDF2 hash):


```

---

## Key API Endpoints

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Public | Register citizen (`USER` role enforced server-side) |
| `POST` | `/api/auth/login` | Public | Sign in and receive HS256 JWT |
| `POST` | `/api/auth/logout` | Auth | Revoke current token (`jti` in MongoDB TTL) |
| `GET` | `/api/auth/me` | Auth | Current authenticated user profile |
| `GET` | `/api/routes` | Public | List routes (supports `?q=` & `?type=`, cached + gzipped) |
| `POST/PUT/DELETE` | `/api/routes` | Admin | Manage routes |
| `GET/POST/PUT/DELETE` | `/api/buses` | Admin | Manage fleet buses |
| `GET` | `/api/passes` | Auth | Owner-scoped passes (all for `ADMIN`) |
| `POST` | `/api/passes/apply` | Auth | Submit pass application + proof upload |
| `POST/PUT/DELETE` | `/api/passes/**` | Admin | Issue, approve, reject, or delete passes |
| `GET/POST` | `/api/tickets` | Auth | List user tickets / book ticket atomically |
| `GET/PUT` | `/api/users` | Admin | List accounts and update roles |
| `POST` | `/api/newsletter` | Public | Subscribe for route updates |
| `GET` | `/api/newsletter` | Admin | List subscribers |

---

## Data Transparency Note
- Route numbers, terminals, stop sequences, depots, landmark coordinates, and `₹5–₹30` fare slabs reflect public AMTS Ahmedabad transit data.
- Because AMTS does not provide a public real-time GPS or fleet roster API, exact minute-by-minute offsets, `GJ-01` registration suffixes, driver names, and live bus map simulation (`LiveTracking`) use representative values.

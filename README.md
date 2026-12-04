# Hospital Supply Requests

Supply requests between hospital departments and the central store, with a follow-up dashboard for management. Arabic and English, RTL and LTR.

> **Status: early trial version (v0).** Not production-ready. All data shown here is demo data.

**باختصار:** نظام لطلبات المستلزمات بين الأقسام والمخزن الرئيسي في المستشفيات: طلب ← موافقة ← تنفيذ ← لوحة المدير.

<p>
  <img src="docs/screenshots/login.png" width="19%" alt="Sign in">
  <img src="docs/screenshots/new-request.png" width="19%" alt="New request">
  <img src="docs/screenshots/approvals.png" width="19%" alt="Department approvals">
  <img src="docs/screenshots/store.png" width="19%" alt="Store queue">
  <img src="docs/screenshots/dashboard-en.png" width="19%" alt="Manager dashboard">
</p>

## What it does

| Role | Can |
|---|---|
| Requester (nurse) | Create a request in three taps, mark it urgent, follow it, cancel it while pending |
| Approver (department head) | Approve or reject their department's requests; rejection requires a reason |
| Storekeeper | Fulfil fully or partially (shortages are recorded), receive stock, see low and out-of-stock items |
| Admin | Add and edit users (role, department), deactivate, reset passwords; every change is logged |
| Manager | Read-only dashboard for the last 14 days: approval and fulfilment times, shortages, daily requests, top departments, low and expiring stock |

Request lifecycle: `pending_approval → approved → fulfilled | partially_fulfilled`, or `rejected` / `cancelled`.

## Tech stack

- **Backend:** Node.js (ESM), Express, PostgreSQL with plain SQL, zod, JWT
- **App:** Expo (React Native) for iOS, Android and web, expo-router, i18next
- **Design principles:** every row is scoped by hospital, permissions are checked on the server, stock changes run in a locked transaction, and every status change is logged

## Getting started

Requirements: Node.js 20.6 or later, and PostgreSQL 18 (local, or `docker compose up -d`, which listens on port 5433).

The commands below are for PowerShell on Windows.

**1. Create the database** (skip when using Docker):

```powershell
& "C:\Program Files\PostgreSQL\18\bin\psql.exe" -U postgres -c "CREATE ROLE hospital LOGIN PASSWORD 'hospital'" -c "CREATE DATABASE hospital_supply OWNER hospital"
```

**2. Start the API:**

```powershell
cd backend
Copy-Item .env.example .env   # then set DATABASE_URL and JWT_SECRET
npm install
npm run migrate
npm run seed                  # demo data, empty database only
npm start
```

On a database that already has data, create the first administrator with:

```powershell
$env:ADMIN_PASSWORD='choose-one'; npm run create-admin -- admin
```

**3. Start the app** (second terminal):

```powershell
cd mobile
npm install
npm run web      # browser
npm start        # phone: scan the QR code with Expo Go
```

A phone must be on the same Wi-Fi network as the computer. Allow Node.js on private networks if Windows Firewall asks. To use another API address, set `EXPO_PUBLIC_API_URL` in `mobile/.env`.

### Demo accounts

Password for all: `demo1234` (local demo only).

| Role | Users |
|---|---|
| Requester | `nurse.er`, `nurse.icu`, `nurse.surgery`, `nurse.inward` |
| Approver | `head.er`, `head.icu`, `head.surgery`, `head.inward` |
| Storekeeper | `store` |
| Manager | `manager` |
| Admin | `admin` |

A second hospital, used to test tenant isolation, has the same names prefixed with `b.`

## API

| Endpoint | Roles |
|---|---|
| `GET /items` | requester, approver, storekeeper |
| `POST /items/:id/receive` | storekeeper |
| `GET /requests`, `GET /requests/:id` | requester (own), approver (own department), storekeeper (approved and fulfilled) |
| `POST /requests`, `POST /requests/:id/cancel` | requester |
| `POST /requests/:id/approve`, `POST /requests/:id/reject` | approver |
| `POST /requests/:id/fulfill` | storekeeper |
| `GET /dashboard` | manager |
| `GET /users`, `POST /users`, `PATCH /users/:id`, `POST /users/:id/password` | admin |

## Tests

```powershell
cd backend
npm test
```

Tests run in a temporary schema that is dropped afterwards, so demo data is not changed.

## Project layout

```
backend/   API, migrations, demo seed, tests
mobile/    Expo app
docs/      Schema notes, screenshots
```

More detail: [schema](docs/SCHEMA.md) · [product](PRODUCT.md) · [design](DESIGN.md) · [backlog](BACKLOG.md)

## Known limitations

- No HTTPS: it is required before any real use.
- No screens for managing departments or items.
- No notifications, purchasing or batch tracking.
- Issuing an expired item shows a warning only.
- Tested in a browser at phone size, not yet on a physical device.

Before any pilot: add HTTPS, use a fresh database without demo users, and set `CORS_ORIGIN`.

## License

Proprietary. All rights reserved. See [LICENSE](LICENSE).

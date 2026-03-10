# 🚇 Metro Route and Pass Management System
**DBMS Mini Project — Pimpri Chinchwad College of Engineering**

---

## What's Inside

| File / Folder | Purpose |
|---|---|
| `schema.sql` | All 15 MySQL tables, constraints, views, sample data |
| `server.js` | Express.js backend with ~40 API routes |
| `package.json` | Node.js dependencies |
| `public/style.css` | Premium metro-themed design system |
| `public/nav.js` | Sidebar, dark mode, toast notifications |
| `public/index.html` | Dashboard with stats & charts |
| `public/buy-pass.html` | Buy passes, get QR code |
| `public/my-passes.html` | View/renew/suspend passes |
| `public/trip-planner.html` | Fare calculator + seat booking |
| `public/journey-history.html` | Trip history with date filter |
| `public/manage-stations.html` | Admin: CRUD stations |
| `public/manage-routes.html` | Admin: CRUD routes |
| `public/manage-pass-types.html` | Admin: CRUD pass types |
| `public/manage-fares.html` | Admin: CRUD fares |
| `public/manage-users.html` | Admin: CRUD users |
| `public/admin-analytics.html` | Admin: Revenue & ridership charts |
| `public/validation-logs.html` | Admin: QR scan audit logs |

---

## Setup Guide (Step by Step)

### Step 1 — Install Node.js
Download from [nodejs.org](https://nodejs.org) → Install the LTS version.

### Step 2 — Run the Database Schema
1. Open **MySQL Workbench**
2. Click **File → Open SQL Script** → select `schema.sql`
3. Click the ⚡ lightning bolt button to run it
4. You should see all green ✅ rows — this creates `metro_db` with 15 tables and sample data

### Step 3 — Set Your MySQL Password
1. Open `server.js` in VS Code
2. Press `Ctrl+G`, type `20`, press Enter
3. Find this line:
   ```js
   password: '',
   ```
4. Change it to your MySQL password:
   ```js
   password: 'your_password_here',
   ```
5. Press `Ctrl+S` to save

### Step 4 — Install Dependencies
Open the VS Code terminal (Terminal → New Terminal) and run:
```bash
npm install
```
Wait ~30 seconds until you see: `added X packages`

### Step 5 — Start the Server
```bash
node server.js
```
You should see:
```
✅  Connected to MySQL database: metro_db
🚇  Metro Pass Management System running at http://localhost:3000
```

### Step 6 — Open in Browser
Go to → **http://localhost:3000**

> ⚠️ Keep the VS Code terminal open while using the app. Closing it stops the server.

---

## Features
- 📊 **Dashboard** with 8 live stat cards and 4 Chart.js charts
- 🎫 **Buy passes** with instant QR code generation
- 💳 **View passes** with days-remaining countdown and renew/suspend actions
- 🗺️ **Trip planner** with fare calculator and interactive seat grid
- 📜 **Journey history** with date range filter and CSV export
- 🚉 **Manage stations, routes, pass types, fares, users** (full CRUD)
- 📈 **Admin analytics** with revenue comparison, ridership charts
- 🔍 **Validation logs** for QR scan audit trail
- 🌙 **Dark mode** with persistence
- ⚙️ **Role switcher** (Commuter / Admin) in the sidebar
- 📥 **CSV export** on every data page

---

## Database: 15 Tables
`users` · `stations` · `routes` · `route_stations` · `pass_types` · `passes` · `transactions` · `fares` · `trains` · `schedules` · `seats` · `trip_logs` · `bookings` · `validation_logs` · `notifications`

All tables are in **3NF** with full constraint enforcement (PK, FK, UNIQUE, CHECK, DEFAULT).

# FleetCollect — Vehicle Collection, Material Management & Trip Expenses

A full-stack, responsive web application built with **React.js, Tailwind CSS, Node.js, Express.js, MongoDB (Mongoose), JWT + bcrypt Authentication, and ExcelJS**, styled in a clean **Blue & White** UI/UX palette.

## Architecture & Workflow

Every page is directly clickable and accessible at any time from the top navigation bar and step progress indicator:

1. **Authentication (`/login`)**: Clean, distraction-free Blue & White portal for email/password login and operator registration with bcrypt password hashing and JWT sessions.
2. **Page 1 — Vehicle Registration (`/vehicle-registration`)**: 13-field vehicle, driver, and loading crew registration form. Generates a unique `Record ID` (`VEH-YYYYMMDD-XXXXXX`), saves to MongoDB, and automatically updates the monthly Excel sheet.
3. **Page 2 — Collection Details (`/collection-details/:recordId`)**: Auto-loads Page 1 vehicle registration number and type (locked & pre-filled), supports multiple shop entries per vehicle, allows device GPS capture or manual decimal entry, and saves to MongoDB.
4. **Page 3 — Material Collection & Quantity Calculation (`/material-collection/:recordId/:collectionId`)**: Auto-loads Vehicle & Shop information from MongoDB, calculates exact KG conversions in real time side by side:
   - `IMFS × 0.38`
   - `BEER × 0.250`
   - `IFL × 0.450`
   - `WINE × 0.38`
   - `SCRAP × 1`
   Displays **Total Actual Collection** and **Total Calculated Collection (KG)** separately, saves to MongoDB, and synchronizes to Excel.
5. **Step 4 — Trip Expenses & KM Calculation (`/trip-expenses/:recordId`)**:
   - Auto-defaults **Vehicle Type**, **Registration Number**, and **Owner Name** from previous pages.
   - Inputs:
     - Rent for vehicle
     - Driver salary
     - Loader 1 salary
     - Loader 2 salary
     - Starting KM (defaulted from Page 1 starting kilometer, editable)
     - Ending KM
     - Per KM value / rate
   - Real-time Formulas:
     - `Total Labor & Rent Expense = Rent for Vehicle + Driver Salary + Loader 1 Salary + Loader 2 Salary`
     - `Total KM Traveled = Ending KM - Starting KM`
     - `KM Expense = Total KM × Per KM Rate`
     - `Grand Total Expense = Total Labor & Rent Expense + KM Expense`
   - Saves to MongoDB and updates monthly Excel sheet automatically.
6. **Monthly Excel Workbook (`backend/exports/Vehicle_Collections.xlsx`)**:
   - Maintains **one sheet per month** (e.g., `Nov 2026`, `Dec 2026`).
   - Includes Vehicle details, Shop collections, Material conversions & totals, and Trip Expenses & KM calculations with monthly grand totals.
7. **Records & Trip Dashboard (`/dashboard`)**: View all registered vehicles, linked shop collections, cumulative material totals, trip expenses & distance totals, Excel sync status, and one-click `.xlsx` download.

## Quick Start

### Prerequisites
- Node.js 18+
- MongoDB running locally on `mongodb://127.0.0.1:27017` (or set `MONGODB_URI` in `backend/.env`)

### Run Locally
```bash
# 1. Start the backend API (http://localhost:5000)
npm --prefix backend start

# 2. Start the frontend dev server (http://localhost:5173)
npm --prefix frontend run dev
```

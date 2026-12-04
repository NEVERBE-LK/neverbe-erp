# NEVERBE ERP System

Enterprise Resource Planning (ERP) application built with **React 19**, **TypeScript**, **Vite**, **Tailwind CSS v4**, and **Ant Design**, backed by the **NEVERBE Go + Gin API** (`../server`).

## Key Features

- **Product & Inventory Management:** Complete product lifecycle management with advanced filtering, stock levels, POs, GRNs, and inventory adjustments.
- **Order Processing System:** End-to-end order management, tracking, inventory restocking, and notifications.
- **Document Generation:** PDF generation for Sales Orders and Purchase Orders (`@react-pdf/renderer`, `jspdf`).
- **Dashboard & Analytics:** Financial reports, visualizations (Recharts, ApexCharts), Excel exports (`xlsx`), and barcode/QR support (`bwip-js`).

## Tech Stack

- **Frontend Framework:** React 19, Vite, TypeScript
- **State & Routing:** Redux Toolkit, React Router v7
- **Styling & UI:** Tailwind CSS v4, Ant Design
- **Backend & Auth:** Go API server (`../server`) with JWT bearer authentication

## API Configuration

ERP uses `https://api.neverbe.lk` in production and `http://localhost:8080`
in local development. No ERP env file is required.

## Scripts

- `npm install` — Install dependencies
- `npm run dev` — Start development server on port 3000
- `npm run build` — Type-check (`tsc -b`) and build production bundle to `dist/`
- `npm run lint` — Run ESLint
- `npm run preview` — Preview production build locally

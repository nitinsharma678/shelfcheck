# 🏪 ShelfCheck — Hyperlocal Store Inventory & Instant Order SaaS
🌐 **Live Demo:** [https://shelfcheck-in.vercel.app](https://shelfcheck-in.vercel.app)

> **Note:** The backend is hosted on Render's free tier, so the very first request after inactivity typically takes ~20–30 seconds to wake up the server.



**ShelfCheck** is a full-stack hyperlocal retail and neighborhood inventory platform that connects local store owners (Vendors) with nearby shoppers (Customers) in real time. Vendors can digitize stock via OCR bill scanning, toggle store availability live, and fulfill direct neighborhood orders, while customers discover open stores sorted by GPS distance.

---

## ✨ Key Features

### 🛒 Customer Portal
* **Live GPS & Haversine Distance Sorting:** Automatically detects customer coordinates and ranks nearby open stores by exact distance.
* **Interactive Neighborhood Map:** Visual map markers for active local stores with direct store selection and QR-code deep linking.
* **Real-Time Open/Closed Store Sync:** Automatically hides offline/closed stores and blocks checkout if a store closes while items are in the basket.
* **Live Order Tracking & PDF Bills:** Real-time order status updates (`PENDING` → `CONFIRMED` → `DELIVERED`) with instant downloadable order receipts.

### 🧑‍💼 Vendor Portal
* **One-Click Store Online / Offline Control:** Instantly open or close a storefront to control customer visibility and incoming orders.
* **AI OCR Bulk Bill Scanner:** Scan printed supplier bills/invoices using Tesseract.js to extract multiple items, quantities, and prices automatically.
* **Voice-Assisted Inventory Entry & Audio Alerts:** Add items hands-free via voice input and receive automated low-stock audio alerts.
* **Store QR Code Generator:** Generate printable store QR codes so walk-in or neighborhood customers can open the storefront directly.
* **Multi-Store & Order Dashboard:** Manage multiple shop locations, update stock counts, and process customer orders in real time.

---

## 🛠️ Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React, TypeScript, Vite, Tailwind CSS, Lucide Icons, Leaflet Maps, Tesseract.js |
| **Backend** | Java 21, Spring Boot, Spring Security (JWT), Spring Data JPA / Hibernate |
| **Database** | PostgreSQL (Local / Neon Cloud PostgreSQL) |
| **DevOps & Hosting** | Docker, GitHub, Render (Backend API), Vercel (Frontend SPA) |

---

## 📂 Project Structure

```text
shelfcheck/
├── backend/                  # Spring Boot REST API
│   ├── src/main/java/        # Controllers, Services, Models, Security (JWT)
│   ├── src/main/resources/   # application.properties & schema.sql
│   ├── Dockerfile            # Multi-stage Maven + Temurin 21 container build
│   └── pom.xml               # Maven dependencies
├── src/                      # React + TypeScript Frontend
│   ├── api/                  # REST API client & environment resolver
│   ├── components/           # VendorDashboard, CustomerStorefront, CartDrawer, Maps, OCR
│   ├── context/              # Shopping Cart state management
│   ├── pages/                # LandingPage, VendorDashboardPage, CustomerMapPage
│   └── utils/                # Haversine distance, PDF receipt generator, audio alerts
├── vercel.json               # SPA routing configuration for Vercel
└── package.json              # Frontend dependencies & scripts


```

---

## 👨‍💻 Author
**Nitin Sharma**  
GitHub: [@nitinsharma678](https://github.com/nitinsharma678)



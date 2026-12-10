# ShelfCheck - Hyperlocal Store & Inventory SaaS Backend

Enterprise-grade Spring Boot 3 REST API powered by Spring Security, JWT authentication, and Spring Data JPA with PostgreSQL.

## Tech Stack
- **Framework**: Java 17+, Spring Boot 3.3.4
- **Security**: Spring Security 6 with stateless JWT Bearer token authentication
- **ORM / Persistence**: Spring Data JPA / Hibernate
- **Database**: PostgreSQL
- **Zero Mock Rule**: Clean initial startup without mock data loaders (`CommandLineRunner`). Starts 100% empty.

## Quickstart Guide

### 1. Start PostgreSQL (Docker)
```bash
docker run --name shelfcheck-postgres \
  -e POSTGRES_DB=shelfcheck_db \
  -e POSTGRES_USER=postgres \
  -e POSTGRES_PASSWORD=postgres \
  -p 5432:5432 -d postgres:16-alpine
```

### 2. Run Spring Boot Backend (Port 8080)
From the `/backend` directory:
```bash
./mvnw clean spring-boot:run
# Or with standard maven:
mvn spring-boot:run
```

The server starts at `http://localhost:8080`.

### 3. API Endpoints
- `POST /api/auth/register` - Register Vendor or Customer
- `POST /api/auth/login` - Authenticate & obtain JWT
- `GET  /api/shops/all` - List live shops for React-Leaflet map
- `POST /api/shops/create` - Create shop with coordinates (Punjab base: 31.0667, 75.3833)
- `POST /api/inventory/add` - Add inventory item with low-stock threshold
- `GET  /api/inventory/shop/{shopId}` - Get shop inventory
- `GET  /api/inventory/low-stock` - Get items below threshold (<= 5)
- `PUT  /api/inventory/update-stock` - Adjust live inventory level
- `GET  /api/health` - Health check status

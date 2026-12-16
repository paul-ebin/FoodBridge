# FoodBridge — Java Full-Stack Web Application

Centralized food donation and surplus coordination platform built with **Java 17, Spring Boot 3, Spring Security (JWT + BCrypt), Spring Data JPA, Hibernate, MySQL, Bootstrap 5, HTML, CSS, and JavaScript**.

## Prerequisites
- **JDK 17+**
- **Maven 3.9+**
- **MySQL 8.0+** running on `localhost:3306`

## Quick Start

1. Configure MySQL credentials (defaults to `root` / `root` in `src/main/resources/application.properties`):
   ```bash
   export DB_USERNAME=root
   export DB_PASSWORD=your_mysql_password
   ```
   *(Hibernate automatically creates `foodbridge_db` and tables on startup, or you can run `database/schema.sql` manually.)*

2. Run the application with Maven:
   ```bash
   cd foodbridge-java
   mvn spring-boot:run
   ```

3. Open in your browser:
   ```
   http://localhost:8080
   ```

## Seeded Accounts (Password: `password123`)
- **Donor (Restaurant, Salem):** `donor@foodbridge.org`
- **Donor (Marriage Hall, Salem):** `hall@foodbridge.org`
- **Approved NGO (Salem):** `ngo@foodbridge.org`
- **Pending NGO (Erode — requires Admin approval):** `pending@foodbridge.org`
- **Platform Admin:** `admin@foodbridge.org`

## REST API Modules
- `POST /api/auth/register` & `POST /api/auth/login` — Registration & JWT issuance
- `GET /api/public/surplus` & `GET /api/public/stats` — Public surplus & KPI overview
- `GET/POST /api/donor/donations`, `GET /api/donor/requests`, `POST /api/donor/requests/{id}/approve`, `POST /api/donor/requests/{id}/reject`, `POST /api/donor/pickups/{requestId}/status`
- `GET /api/ngo/donations`, `POST /api/ngo/requests`, `GET /api/ngo/requests`, `POST /api/ngo/pickups/{requestId}/status`
- `GET /api/admin/stats`, `GET /api/admin/ngos`, `POST /api/admin/ngos/{id}/verify`, `GET /api/admin/donations`, `POST /api/admin/donations/{id}/moderate`, `POST /api/admin/users/{id}/toggle-suspension`
- `GET /api/notifications`, `POST /api/notifications/{id}/read`

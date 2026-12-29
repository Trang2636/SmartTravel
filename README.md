# Smart Travel Planner

Nền tảng lập kế hoạch du lịch thông minh bằng AI, quản lý lịch trình trên bản đồ, mời bạn bè qua email và quyết toán chi tiêu nhóm.

## Công nghệ sử dụng
- **Frontend:** React, TypeScript, Vite, Tailwind CSS, MapLibre GL JS + OpenFreeMap
- **Backend:** Java 17, Spring Boot 4.2, Spring Data JPA, Gradle
- **Database:** MySQL 8

## Cấu hình biến môi trường
1. Tạo file `.env` ở thư mục gốc từ mẫu `.env.example` (không commit `.env` lên Git):
   - `DB_URL`, `DB_USERNAME`, `DB_PASSWORD` (MySQL 8)
   - `CORS_ALLOWED_ORIGINS=http://localhost:5173`
2. Với frontend, có thể dùng mặc định qua Vite proxy `/api` -> `http://localhost:8080` (hoặc tạo `frontend/.env` từ `frontend/.env.example`).

## Hướng dẫn chạy dự án

### 1. Chạy Backend (Spring Boot)
```powershell
.\gradlew.bat bootRun
```
Kiểm tra endpoint health check: `GET http://localhost:8080/api/health`

### 2. Chạy Frontend (React + Vite)
```powershell
cd frontend
npm install
npm run dev
```
Truy cập ứng dụng tại: `http://localhost:5173`

### 3. Chạy toàn bộ hệ thống bằng Docker Compose
Yêu cầu: Đã bật **Docker Desktop**.
```powershell
docker compose up -d --build
```
- Frontend (Nginx + React): `http://localhost:5173`
- Backend API + Health check: `http://localhost:8080/api/health`
- MySQL 8 trong Docker: `localhost:3307` (database `smart_travel`)

Dừng hệ thống:
```powershell
docker compose down
```

### 4. Chạy kiểm thử & build
```powershell
# Backend tests
.\gradlew.bat test

# Frontend tests & build
cd frontend
npm test
npm run build
```

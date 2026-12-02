# KHY-Quant Trading System

## Quick Start

```bash
docker compose up --build
```

- **Frontend:** http://localhost:8080
- **Backend API:** http://localhost:3000
- **Login:** admin / admin123

## Environment Variables

| Variable | Default | Description |
|---|---|---|
| `POSTGRES_PASSWORD` | `KOHAYU0203` | PostgreSQL password |
| `JWT_SECRET` | `khy_quant_jwt_secret_change_in_prod` | JWT signing secret |
| `BACKEND_PORT` | `3000` | Backend exposed port |
| `FRONTEND_PORT` | `8080` | Frontend exposed port |

Override defaults for production:

```bash
POSTGRES_PASSWORD=my_secure_pw JWT_SECRET=my_jwt_secret docker compose up --build
```

## Architecture

- **Frontend:** Vue 3 + Vite, served via Nginx (port 8080)
- **Backend:** Node.js + Express (port 3000)
- **Database:** PostgreSQL 14
- **Cache:** Redis 7
- **Data Source:** AKShare (Python)

## Stopping

```bash
docker compose down          # stop containers
docker compose down -v       # stop and remove volumes (deletes DB data)
```

# KHY-Quant Trading System

## Quick Start

```bash
docker compose up --build
```

- **Frontend:** http://localhost:18080
- **Backend API:** http://localhost:3000
- **Login:** admin / admin123

## Environment Variables

| Variable | Default | Description |
|---|---|---|
| `POSTGRES_PASSWORD` | `KOHAYU0203` | PostgreSQL password |
| `JWT_SECRET` | `khy_quant_jwt_secret_change_in_prod` | JWT signing secret |
| `BACKEND_PORT` | `3000` | Backend exposed port |
| `FRONTEND_PORT` | `18080` | Frontend exposed port |

Override defaults for production:

```bash
POSTGRES_PASSWORD=my_secure_pw JWT_SECRET=my_jwt_secret docker compose up --build
```

## Architecture

- **Frontend:** Vue 3 + Vite, served via Nginx (port 18080)
- **Backend:** Node.js + Express (port 3000)
- **Database:** PostgreSQL 14
- **Cache:** Redis 7
- **Data Source:** AKShare (Python)

## ML Inference Prerequisites

Local ML inference (used by `backend/src/services/mlAgentService.js`) requires:

- Python **3.8+**
- Packages: `joblib`, `numpy`, `pandas`, `scikit-learn`, `xgboost`, `lightgbm`

Install with:

```bash
pip install -r backend/ml/requirements.txt -i https://mirrors.aliyun.com/pypi/simple/
```

The backend performs a startup dependency probe and logs a warning if ML Python dependencies are missing.

## Stopping

```bash
docker compose down          # stop containers
docker compose down -v       # stop and remove volumes (deletes DB data)
```

## Release Upload (Anytime)

After building artifacts into `dist/`, publish/update GitLab release assets with one command:

```bash
GITLAB_TOKEN=<your_token> ./scripts/publish-release.sh
```

Custom package version tag:

```bash
GITLAB_TOKEN=<your_token> ./scripts/publish-release.sh 8.0.0-hotfix-20260413-r4
```

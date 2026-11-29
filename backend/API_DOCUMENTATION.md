# MachinePulse AI — REST API Documentation & Postman Guide

- **Base URL**: `http://127.0.0.1:8000` (or `http://localhost:8000`)
- **API Prefix**: `/api`
- **Database**: Supabase PostgreSQL (`Machine`, `SensorReading`, `Prediction`, `Alert`)
- **ML Model**: `ml_handoff/best_model.joblib` (Random Forest pipeline, alert threshold `0.30`)
- **Auth**: Open (`AllowAny` in development; no `Authorization` header required)
- **Postman Collection**: Import `backend/MachinePulse_API.postman_collection.json` into Postman (`{{baseUrl}}` defaults to `http://127.0.0.1:8000`).

---

## Quick Start in Postman

1. Start Django backend:
   ```bash
   python backend/manage.py runserver
   ```
2. Open Postman -> **Import** -> select `backend/MachinePulse_API.postman_collection.json`.
3. Verify `{{baseUrl}}` is `http://127.0.0.1:8000`.
4. Send **`GET /api/predict/model-status/`** to confirm `model_loaded: true`.

---

## Endpoint Summary

| Group | Method | Endpoint | Purpose | Persists to Postgres? |
| :--- | :--- | :--- | :--- | :--- |
| Root | `GET` | `/` | Service health & endpoint index | Read-only |
| Machines | `GET` | `/api/machines/` | List all CNC machines | Read |
| Machines | `GET` | `/api/machines/<pk>/` | Get single machine by DB ID | Read |
| Dashboard | `GET` | `/api/dashboard/summary/` | Fleet KPIs & risk distribution | Read |
| Sensors | `GET` | `/api/sensors/` | List readings (`?machine_id=`, `?limit=`) | Read |
| Sensors | `POST` | `/api/sensors/` | Ingest reading + run `best_model.joblib` | **Yes** (`SensorReading`, `Prediction`, `Machine.status`, `Alert`) |
| Sensors | `GET` | `/api/sensors/latest/` | Latest reading per machine | Read |
| Sensors | `GET` | `/api/sensors/history/` | Chronological history (`?machine_id=` required) | Read |
| Predictions | `GET` | `/api/predictions/latest/` | Latest ML prediction per machine | Read |
| Predictions | `GET` | `/api/predictions/history/` | Prediction history (`?machine_id=` optional) | Read |
| What-If ML | `GET` | `/api/predict/model-status/` | Check `best_model.joblib` status | No |
| What-If ML | `POST` | `/api/predict/what-if/` | Stateless manual operating condition inference | No |
| Alerts | `GET` | `/api/alerts/` | List alerts (`?acknowledged=false` optional) | Read |
| Alerts | `POST` | `/api/alerts/<pk>/acknowledge/` | Acknowledge an alert by DB ID | **Yes** (`Alert.acknowledged=True`) |
| Simulation | `POST` | `/api/simulation/step/` | Generate & score 1 new reading per machine | **Yes** |
| Simulation | `POST` | `/api/simulation/fast-forward/` | Generate 24h readings per machine | **Yes** |
| Simulation | `POST` | `/api/simulation/reset/` | Clear readings/predictions/alerts & reset status | **Yes** |
| Simulation | `POST` | `/api/simulation/start/` | Returns CLI simulator command info | No |
| Simulation | `POST` | `/api/simulation/stop/` | Returns CLI stop instruction | No |

---

## 0. Health Check

### `GET /`
**Response (`200 OK`)**
```json
{
  "project": "AI-Powered Predictive Maintenance",
  "description": "Real-Time CNC Machine Health Monitoring System",
  "status": "Backend is running",
  "endpoints": {
    "machines": "/api/machines/",
    "dashboard": "/api/dashboard/summary/",
    "sensors": "/api/sensors/latest/",
    "predictions": "/api/predictions/latest/",
    "alerts": "/api/alerts/",
    "admin": "/admin/"
  }
}
```

---

## 1. Machines

### `GET /api/machines/`
Lists all CNC machines ordered by `machine_code`.

**Response (`200 OK`)**
```json
[
  {
    "id": 1,
    "machine_code": "CNC-001",
    "machine_name": "CNC Milling Machine 01",
    "location": "Bay A · Line 01",
    "status": "HEALTHY",
    "created_at": "2026-11-29T11:27:07.101035+05:30"
  }
]
```

### `GET /api/machines/<pk>/`
Returns a single machine by integer primary key `pk` (or `404 Not Found`).

---

## 2. Dashboard Summary

### `GET /api/dashboard/summary/`
Aggregates fleet counts, active critical alerts, average health score, and risk distribution from PostgreSQL.

**Response (`200 OK`)**
```json
{
  "total_machines": 6,
  "healthy_machines": 3,
  "machines_at_risk": 3,
  "critical_alerts": 1,
  "average_health_score": 71.5,
  "risk_distribution": {
    "LOW": 3,
    "MEDIUM": 2,
    "HIGH": 1,
    "CRITICAL": 0
  }
}
```

---

## 3. Sensors (Ingestion & History)

> **Important Unit Rule**: Database & ingestion `air_temperature` / `process_temperature` are stored in **Kelvin (`K`)**. Output serializers also return `air_temperature_celsius` and `process_temperature_celsius`.

### `POST /api/sensors/`
Ingests a sensor reading, runs `best_model.joblib` inference, updates `Machine.status`, and creates an `Alert` if risk is `MEDIUM`, `HIGH`, or `CRITICAL`.

**Headers**: `Content-Type: application/json`

**Request Body**
```json
{
  "machine_id": 5,
  "air_temperature": 304.15,
  "process_temperature": 312.15,
  "rotational_speed": 1310,
  "torque": 62.5,
  "tool_wear": 225.0
}
```
- `timestamp` (ISO-8601 string) is optional; defaults to current server time.
- `machine_id` must be a valid integer `Machine.id` in PostgreSQL.

**Response (`201 Created`)**
```json
{
  "message": "Sensor reading processed successfully.",
  "sensor_reading": {
    "id": 229,
    "machine": 5,
    "machine_code": "CNC-005",
    "timestamp": "2026-11-29T11:40:00.000000+05:30",
    "air_temperature": 304.15,
    "process_temperature": 312.15,
    "air_temperature_k": 304.15,
    "process_temperature_k": 312.15,
    "air_temperature_celsius": 31.0,
    "process_temperature_celsius": 39.0,
    "rotational_speed": 1310,
    "torque": 62.5,
    "tool_wear": 225.0
  },
  "prediction": {
    "id": 229,
    "machine_code": "CNC-005",
    "timestamp": "2026-11-29T11:40:00.000000+05:30",
    "failure_probability": 0.7643,
    "risk_level": "CRITICAL",
    "predicted_failure": true,
    "failure_type": "HDF",
    "health_score": 24,
    "created_at": "2026-11-29T11:40:00.120000+05:30"
  }
}
```

### `GET /api/sensors/`
Query parameters (optional):
- `machine_id`: integer DB ID (`1`) or machine code (`CNC-001`)
- `limit`: integer `1..2000` (default `500`)

### `GET /api/sensors/latest/`
Returns the most recent `SensorReading` per machine. Optional `?machine_id=<int>`.

### `GET /api/sensors/history/?machine_id=<int>`
Returns up to `1000` chronological readings for the required integer `machine_id`. Returns `400 Bad Request` if `machine_id` is omitted.

---

## 4. Predictions

### `GET /api/predictions/latest/`
Returns the latest `Prediction` row per machine (`failure_probability` is a `0.0–1.0` float).

### `GET /api/predictions/history/`
Returns up to `1000` recent predictions. Optional `?machine_id=<int>`.

---

## 5. What-If ML Inference (`best_model.joblib`)

### `GET /api/predict/model-status/`
Checks whether `best_model.joblib` is loaded cleanly.

**Response (`200 OK`)**
```json
{
  "model_loaded": true,
  "threshold": 0.3,
  "model_path": "ml_handoff\\best_model.joblib",
  "error": null
}
```

### `POST /api/predict/what-if/`
Runs stateless inference directly against `best_model.joblib` without writing to PostgreSQL. Supports both `celsius` and `kelvin`.

**Headers**: `Content-Type: application/json`

**Request Body**
```json
{
  "product_type": "L",
  "unit": "celsius",
  "air_temperature": 31.0,
  "process_temperature": 39.0,
  "rotational_speed": 1310,
  "torque": 64.0,
  "tool_wear": 225
}
```
Field rules:
- `product_type`: `"L" | "M" | "H"` (default `"M"`)
- `unit`: `"celsius" | "kelvin"` (default `"celsius"`)
- `rotational_speed`, `torque`, `tool_wear`: numeric `>= 0`

**Response (`200 OK`)**
```json
{
  "failure_probability": 76.4,
  "raw_score": 0.7643,
  "threshold": 0.3,
  "threshold_pct": 30.0,
  "prediction": 1,
  "status": "FAILURE ALERT",
  "risk_level": "CRITICAL",
  "health_score": 24,
  "failure_mode": "HDF",
  "inference_source": "joblib_model",
  "model_loaded": true,
  "model_path": "ml_handoff\\best_model.joblib",
  "model_note": "Inference executed via best_model.joblib.",
  "input_kelvin": {
    "Type": "L",
    "Air temperature [K]": 304.15,
    "Process temperature [K]": 312.15,
    "Rotational speed [rpm]": 1310,
    "Torque [Nm]": 64.0,
    "Tool wear [min]": 225.0
  },
  "diagnostics": {
    "temperature_delta_k": 8.0,
    "power_watts": 8779.7,
    "overstrain_index": 14400.0
  }
}
```

---

## 6. Alerts

### `GET /api/alerts/`
Lists up to `500` alerts ordered newest-first. Optional `?acknowledged=false` filters active alerts only.

**Response (`200 OK`)**
```json
[
  {
    "id": 6,
    "machine": 2,
    "machine_code": "CNC-002",
    "prediction": 218,
    "severity": "WARNING",
    "message": "CNC-002 has entered medium failure risk.",
    "acknowledged": false,
    "created_at": "2026-11-29T11:37:35.063230+05:30"
  }
]
```

### `POST /api/alerts/<pk>/acknowledge/`
Marks alert `<pk>` as `acknowledged=true` in PostgreSQL.

**Response (`200 OK`)**
```json
{
  "message": "Alert acknowledged.",
  "alert": {
    "id": 6,
    "machine": 2,
    "machine_code": "CNC-002",
    "prediction": 218,
    "severity": "WARNING",
    "message": "CNC-002 has entered medium failure risk.",
    "acknowledged": true,
    "created_at": "2026-11-29T11:37:35.063230+05:30"
  }
}
```

---

## 7. Simulation Controls

### `POST /api/simulation/step/`
Generates 1 new sensor reading per machine, runs `best_model.joblib` inference, updates machine status, creates alerts if thresholds are crossed, and saves everything to PostgreSQL.

**Response (`201 Created`)**
```json
{
  "message": "Live simulation step stored in PostgreSQL.",
  "records_created": 6,
  "results": [
    {
      "machine_code": "CNC-001",
      "risk_level": "MEDIUM",
      "failure_probability": 0.3282,
      "health_score": 67
    }
  ]
}
```

### `POST /api/simulation/fast-forward/`
Generates 24 hourly historical readings per machine through `process_sensor_reading()` into PostgreSQL.

### `POST /api/simulation/reset/`
Deletes all `SensorReading`, `Prediction`, and `Alert` rows and resets all `Machine.status` values to `HEALTHY`.

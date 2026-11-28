# Frontend Overview & Backend Integration Guide

This document summarizes what is inside the `frontend/` application, the environment variables / API keys it uses, and the exact API contracts and alignment notes needed by the backend team.

---

## 1. What Is Inside `frontend/`

**Tech Stack** (`frontend/package.json`):
- **Framework**: React `18.3.1` + TypeScript `5.6.3`
- **Build Tool**: Vite `6.0.3` (dev server default: `http://localhost:5173`)
- **Styling & UI**: Tailwind CSS `3.4.17`, PostCSS, `lucide-react`, `clsx`, `tailwind-merge`
- **Charts**: `recharts` `2.15.0`

### Directory Structure

```text
frontend/
├── .env                          # Local env config (gitignored)
├── .env.example                  # Sample env config (tracked)
├── index.html                    # HTML entry point
├── package.json                  # Dependencies & scripts (dev, build, preview)
├── vite.config.ts                # Vite config with `@ -> /src` path alias
├── tailwind.config.js            # Tailwind config
├── postcss.config.js             # PostCSS config
├── tsconfig*.json                # TypeScript project configs
├── public/images/
│   ├── cnc-conveyor.jpg
│   └── cnc-spindle.jpg
└── src/
    ├── main.tsx                  # React root mount
    ├── App.tsx                   # Auth gate, page navigation, top-level state wiring
    ├── index.css                 # Theme variables (light/dark/slate) & base styles
    ├── types/index.ts            # All TypeScript interfaces & union types
    ├── services/api.ts           # HTTP client (`machinePulseApi`) + mock/live switch
    ├── hooks/useSimulation.ts    # State store, local simulation loop, alert actions, theme
    ├── data/mockData.ts          # Initial 6 CNC machines, alerts, batches, hourly generator
    ├── lib/utils.ts              # Formatting & badge color helpers
    ├── pages/
    │   ├── Login.tsx             # Operator sign-in & quick demo accounts (active)
    │   ├── Overview.tsx          # Fleet status, 7-day risk trend, active alerts (active)
    │   ├── LiveMachineView.tsx   # Single-machine interactive visual status (active)
    │   ├── LiveTelemetry.tsx     # Real-time sensor charts & metric cards (active)
    │   ├── ProductionQuality.tsx # Quality outlook, priority & batch traceability (active)
    │   ├── EquipmentDetails.tsx  # Machine profile, maintenance timeline, parts wear (active)
    │   ├── Alerts.tsx            # Alert table, severity filters, detail/action panel (active)
    │   ├── SensorData.tsx        # Paginated historical telemetry table & CSV export (active)
    │   ├── Settings.tsx          # Simulation speed, polling interval, thresholds, API info (active)
    │   ├── Analytics.tsx         # Extra page file (not currently wired in App.tsx)
    │   ├── Machines.tsx          # Extra page file (not currently wired in App.tsx)
    │   └── MachineDetails.tsx    # Extra page file (not currently wired in App.tsx)
    └── components/
        ├── layout/DashboardLayout.tsx
        ├── header/Header.tsx
        ├── header/SimulationControlBar.tsx
        ├── sidebar/Sidebar.tsx
        ├── cards/KpiCards.tsx
        ├── machines/MachineCard.tsx
        ├── alerts/AlertsPanel.tsx
        ├── charts/
        │   ├── chartHelpers.ts
        │   ├── FailureRiskChart.tsx
        │   ├── SensorOverviewChart.tsx
        │   └── TemperatureTrendsChart.tsx
        └── ui/
            ├── HoverTooltip.tsx
            └── ToastContainer.tsx
```

---

## 2. API Keys & Environment Variables

### Are there any secret API keys in `frontend/`?
**No.** There are no third-party API keys, bearer tokens, or secret credentials in `frontend/`.

### Environment Variables (`frontend/.env` & `frontend/.env.example`)
Only two Vite public variables are used (read in `frontend/src/services/api.ts`):

| Variable | Current Value (`.env`) | Default Fallback in `api.ts` | Purpose |
| :--- | :--- | :--- | :--- |
| `VITE_API_BASE_URL` | `http://localhost:8000/api` | `http://localhost:8000/api` | Base URL for all Django REST API requests |
| `VITE_USE_MOCK_DATA` | `true` | `true` (anything `!== 'false'`) | Must be set to `false` to send real HTTP requests to the backend |

> **Important**: In `frontend/src/services/api.ts`, `USE_MOCK_DATA` is `import.meta.env.VITE_USE_MOCK_DATA !== 'false'`. To connect to Django, set `VITE_USE_MOCK_DATA=false` in `frontend/.env` and restart the Vite dev server.

### Client-Side `localStorage` Keys
- `machinepulse_user_session` — stores the signed-in `UserSession` JSON
- `machinepulse_theme_v2` — stores `'light' | 'dark' | 'slate'`

---

## 3. API Contract Expected by `frontend/src/services/api.ts`

All requests are sent with `Content-Type: application/json` to `${VITE_API_BASE_URL}${endpoint}` (no `Authorization` header currently).

| Method | Endpoint | Query / Body | Expected Response |
| :--- | :--- | :--- | :--- |
| `GET` | `/machines/` | — | `Machine[]` |
| `GET` | `/sensor-readings/` | Optional `?machine_id=<id>` | `SensorReading[]` |
| `GET` | `/alerts/` | — | `Alert[]` |
| `POST` | `/alerts/{alertId}/acknowledge/` | Empty body | `{ status: string; id: string }` |
| `GET` | `/predictions/` | — | `PredictionRecord[]` |

---

## 4. Exact JSON Schemas (`frontend/src/types/index.ts`)

### `Machine` (`GET /machines/`)
```json
{
  "id": "CNC-001",
  "name": "CNC Machine 01",
  "modelType": "High-precision CNC machining center (Haas VF-4SS)",
  "location": "Bay A · Line 01",
  "status": "Healthy",
  "operationalStatus": "PASS",
  "partsToday": 2450,
  "healthScore": 96,
  "failureProbability": 12,
  "temperature": 56.4,
  "airTemperature": 24.6,
  "rpm": 2450,
  "torque": 18.6,
  "toolWear": 77,
  "toolWearPct": 32,
  "feedRate": 86,
  "vibration": 1.28,
  "cycleTime": 24.7,
  "lastUpdated": "2026-11-28T21:00:00.000Z",
  "mlModelVersion": "XGBoost-AI4I-v2.4",
  "ai4iProductType": "L",
  "inServiceDate": "2024-03-14",
  "powerStatus": "Normal",
  "coolantStatus": "Normal",
  "airPressureStatus": "Normal"
}
```
Allowed enum values:
- `status`: `"Healthy" | "At Risk" | "Critical"`
- `operationalStatus`: `"PASS" | "INSPECT" | "HOLD"`
- `ai4iProductType`: `"L" | "M" | "H"`

### `SensorReading` (`GET /sensor-readings/`)
```json
{
  "id": "CNC-001-2026-11-28T21:00:00.000Z",
  "machineId": "CNC-001",
  "timestamp": "2026-11-28T21:00:00.000Z",
  "temperature": 56.4,
  "airTemperature": 24.6,
  "rpm": 2450,
  "torque": 18.6,
  "toolWear": 77,
  "failureProbability": 12,
  "healthScore": 96,
  "predictedFailureType": "None"
}
```
Allowed `predictedFailureType` values: `"None" | "HDF" | "TWF" | "PWF" | "OSF"` (AI4I 2020 failure modes).

> **Unit Note**: Frontend expects temperatures (`temperature` = process temp, `airTemperature` = air temp) in **Celsius (`°C`)** and `failureProbability` as a **0–100 percentage**.

### `Alert` (`GET /alerts/`)
```json
{
  "id": "ALT-1001",
  "severity": "CRITICAL",
  "machineId": "CNC-005",
  "machineName": "CNC Machine 05",
  "description": "High vibration detected",
  "detailedDescription": "Vibration levels on the spindle have exceeded normal operating range (4.12 mm/s vs 2.50 mm/s limit).",
  "recommendedAction": "Stop machine at earliest safe opportunity. Inspect spindle assembly and balance.",
  "riskLevel": "High",
  "metricLabel": "Vibration",
  "metricValue": "4.12 mm/s",
  "timestamp": "2026-11-28T20:58:00.000Z",
  "firstDetected": "2026-11-28T20:42:00.000Z",
  "lastUpdated": "2026-11-28T20:58:00.000Z",
  "relativeTime": "2 minutes ago",
  "status": "Active",
  "acknowledgedAt": "2026-11-28T21:05:00.000Z",
  "acknowledgedBy": "Operator Lead (OP)"
}
```
Allowed enum values:
- `severity`: `"CRITICAL" | "WARNING" | "INFO"`
- `riskLevel`: `"High" | "Medium" | "Low"`
- `status`: `"Active" | "Inspected" | "Acknowledged"`

### `PredictionRecord` (`GET /predictions/`)
```json
{
  "id": "PRED-2400",
  "machineId": "CNC-005",
  "timestamp": "2026-11-28T21:00:00.000Z",
  "modelVersion": "XGBoost-AI4I-v2.4",
  "failureProbability": 78,
  "predictedClass": "Imminent Failure",
  "failureMode": "HDF",
  "confidence": 0.94,
  "topContributingFactor": "Spindle Thermal Drift (+ΔT)"
}
```
Allowed `predictedClass`: `"Normal" | "Failure Risk" | "Imminent Failure"`.

---

## 5. Gaps Between `frontend/` and Existing `ML-Monitoring-Platform/backend/`

Comparing `frontend/src/services/api.ts` against `ML-Monitoring-Platform/backend/monitoring/urls.py` & `serializers.py`:

1. **URL Path Mismatches**:
   - Frontend calls `/sensor-readings/`, while Django exposes `/sensors/`, `/sensors/latest/`, and `/sensors/history/`.
   - Frontend calls `/predictions/`, while Django exposes `/predictions/latest/` and `/predictions/history/`.
2. **Field Naming & Shape Mismatches**:
   - Frontend expects **camelCase** DTOs (`machineId`, `airTemperature`, `healthScore`, `failureProbability`, `modelType`, `operationalStatus`, etc.) and merges live sensor + prediction metrics onto `Machine` and `SensorReading`.
   - Django serializers currently return **snake_case** (`machine_code`, `machine_name`, `rotational_speed`, `process_temperature_celsius`, `failure_probability`, etc.) and split them across separate models.
3. **ID Type Mismatch**:
   - Frontend uses string codes like `"CNC-001"` and `"ALT-1001"`.
   - Django routes `/machines/<int:pk>/` and `/alerts/<int:pk>/acknowledge/` currently expect integer primary keys (`pk`), and `acknowledge_alert` returns `{ message, alert }` instead of `{ status, id }`.
4. **Temperature Units**:
   - Django stores `air_temperature` and `process_temperature` in **Kelvin** (with `*_celsius` fields added in `SensorReadingSerializer`), while the frontend expects **Celsius** (`temperature`, `airTemperature`).
5. **Frontend Integration Wiring Still Pending in `useSimulation.ts`**:
   - Currently `frontend/src/hooks/useSimulation.ts` only invokes `machinePulseApi.acknowledgeAlert(alertId)`.
   - `getMachines`, `getSensorReadings`, `getAlerts`, and `getPredictions` exist in `machinePulseApi` (`api.ts`) but are not yet wired into `useSimulation.ts` to hydrate/poll data when `VITE_USE_MOCK_DATA=false`.
6. **Features Currently Mock-Only in Frontend (no backend endpoints yet)**:
   - Operator Login (`Login.tsx` uses client-side `DEMO_ACCOUNTS` + `localStorage`)
   - Mark Alert as `"Inspected"` (currently calls the same `acknowledgeAlert` endpoint)
   - Production Quality batches & checkpoints (`INITIAL_BATCHES`, `QUALITY_CHECKPOINTS`)
   - Equipment maintenance timeline & parts wear (`MAINTENANCE_TIMELINE`, `PARTS_WEAR_ITEMS`)
   - Alert threshold settings persistence (`Settings.tsx`)
   - Simulation control bar (`useSimulation.ts` runs locally in browser; Django has `/simulation/start/`, `/stop/`, `/reset/`, `/fast-forward/`, which are not yet wired in `api.ts`).

---

## 6. Recommended Next Steps for Backend Team

1. **CORS**: Keep `http://localhost:5173` and `http://127.0.0.1:5173` in `CORS_ALLOWED_ORIGINS` (already configured in `ML-Monitoring-Platform/backend/config/settings.py`).
2. **Decide Alignment Strategy** (pick one):
   - **Option A (Backend adapts)**: Add/update DRF endpoints (`/machines/`, `/sensor-readings/`, `/alerts/`, `/alerts/<id>/acknowledge/`, `/predictions/`) to return the exact camelCase JSON shapes above (with Celsius temperatures and `0–100` probability).
   - **Option B (Frontend adapter)**: Keep existing Django `/api/sensors/`, `/api/predictions/latest/`, `/api/machines/`, `/api/alerts/` endpoints and add a mapper layer in `frontend/src/services/api.ts` + wire `useSimulation.ts` to poll backend when `VITE_USE_MOCK_DATA=false`.
3. **Optional Enhancements**:
   - Add an `inspected` state or `status` field to `Alert` (currently boolean `acknowledged` only).
   - Wire `/api/auth/login/` if real authentication is required instead of demo sign-in.

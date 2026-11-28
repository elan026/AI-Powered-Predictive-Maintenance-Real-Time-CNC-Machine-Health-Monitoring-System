"""Inference helper for the AI4I predictive-maintenance Random Forest."""
from pathlib import Path
import joblib
import pandas as pd

MODEL_PATH = Path(__file__).resolve().parent / "best_model.joblib"
FEATURES = [
    "Type",
    "Air temperature [K]",
    "Process temperature [K]",
    "Rotational speed [rpm]",
    "Torque [Nm]",
    "Tool wear [min]",
]

_bundle = joblib.load(MODEL_PATH)
_model = _bundle["model"]
_THRESHOLD = float(_bundle["threshold"])


def predict_failure(sensor_data: dict) -> dict:
    """Return failure probability, binary prediction, threshold and status.



    Temperature fields must be Kelvin. Probability is a model score, not a
    calibrated real-world failure probability.
    """
    missing = [key for key in FEATURES if key not in sensor_data]
    if missing:
        raise ValueError(f"Missing required features: {missing}")

    payload = {key: sensor_data[key] for key in FEATURES}
    if payload["Type"] not in ("L", "M", "H"):
        raise ValueError("Type must be one of: L, M, H")

    for key in FEATURES[1:]:
        try:
            payload[key] = float(payload[key])
        except (TypeError, ValueError):
            raise ValueError(f"{key} must be numeric") from None


    row = pd.DataFrame([payload], columns=FEATURES)
    score = float(_model.predict_proba(row)[0][1])
    prediction = int(score >= _THRESHOLD)
    return {
        "failure_probability": round(score, 4),
        "threshold": _THRESHOLD,
        "prediction": prediction,
        "status": "FAILURE ALERT" if prediction else "NORMAL",
    }

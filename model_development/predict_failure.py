import joblib
import pandas as pd
from pathlib import Path

MODEL_PATH = Path(__file__).parent / "best_model.joblib"

FEATURES = [
    "Type",
    "Air temperature [K]",
    "Process temperature [K]",
    "Rotational speed [rpm]",
    "Torque [Nm]",
    "Tool wear [min]"
]

_bundle = joblib.load(MODEL_PATH)
_model = _bundle["model"]
_THRESHOLD = float(_bundle["threshold"])


def predict_failure(sensor_data: dict) -> dict:
    """Predict failure risk from one machine sensor snapshot."""

    missing = [f for f in FEATURES if f not in sensor_data]
    if missing:
        raise ValueError(f"Missing required features: {missing}")

    data = {f: sensor_data[f] for f in FEATURES}

    if data["Type"] not in ["L", "M", "H"]:
        raise ValueError("Type must be one of: L, M, H")

    numeric_features = FEATURES[1:]
    for feature in numeric_features:
        try:
            data[feature] = float(data[feature])
        except (ValueError, TypeError):
            raise ValueError(f"{feature} must be numeric")

    input_df = pd.DataFrame([data], columns=FEATURES)

    probability = float(_model.predict_proba(input_df)[0][1])
    predicted = int(probability >= _THRESHOLD)

    return {
        "failure_probability": round(probability, 4),
        "threshold": _THRESHOLD,
        "prediction": predicted,
        "status": "FAILURE ALERT" if predicted else "NORMAL"
    }
import os
from pathlib import Path

_BASE_DIR = Path(__file__).resolve().parent.parent
_REPO_ROOT = _BASE_DIR.parent

_ENV_MODEL = os.getenv("ML_MODEL_PATH", "").strip()
_MODEL_CANDIDATES = [
    *(
        [
            Path(_ENV_MODEL),
            _BASE_DIR / _ENV_MODEL,
            _REPO_ROOT / _ENV_MODEL,
        ]
        if _ENV_MODEL
        else []
    ),
    _BASE_DIR / "best_model.joblib",
    _REPO_ROOT / "ml_handoff" / "best_model.joblib",
    _REPO_ROOT / "model_development" / "best_model.joblib",
]

FEATURES = [
    "Type",
    "Air temperature [K]",
    "Process temperature [K]",
    "Rotational speed [rpm]",
    "Torque [Nm]",
    "Tool wear [min]",
]

_MODEL_CACHE = {
    "checked": False,
    "model": None,
    "threshold": 0.30,
    "path": None,
    "error": None,
}


def _find_model_path():
    for candidate in _MODEL_CANDIDATES:
        if candidate and candidate.is_file():
            return candidate
    return None


def get_model_bundle(force_reload: bool = False):
    """Load best_model.joblib if available, caching the result."""
    if _MODEL_CACHE["checked"] and not force_reload:
        return _MODEL_CACHE

    _MODEL_CACHE["checked"] = True
    model_path = _find_model_path()
    if model_path is None:
        _MODEL_CACHE.update(
            {
                "model": None,
                "threshold": 0.30,
                "path": str(_REPO_ROOT / "ml_handoff" / "best_model.joblib"),
                "error": "best_model.joblib not found in ml_handoff/ or backend/.",
            }
        )
        return _MODEL_CACHE

    try:
        import joblib  # noqa: PLC0415

        bundle = joblib.load(model_path)
        _MODEL_CACHE.update(
            {
                "model": bundle["model"],
                "threshold": float(bundle.get("threshold", 0.30)),
                "path": str(model_path),
                "error": None,
            }
        )
    except Exception as exc:  # pragma: no cover - defensive runtime guard
        _MODEL_CACHE.update(
            {
                "model": None,
                "threshold": 0.30,
                "path": str(model_path),
                "error": f"Failed to load model artifact: {exc}",
            }
        )

    return _MODEL_CACHE


def _classify_ai4i_failure_mode(
    product_type: str,
    air_temp_k: float,
    process_temp_k: float,
    rpm: float,
    torque: float,
    tool_wear: float,
    predicted_failure: bool,
) -> str:
    if not predicted_failure:
        return "None"

    temp_diff = process_temp_k - air_temp_k
    power_w = torque * rpm * (2 * 3.141592653589793 / 60.0)
    overstrain_limit = {"L": 11000, "M": 12000, "H": 13000}.get(product_type, 12000)

    if temp_diff < 8.6 and rpm < 1380:
        return "HDF"
    if tool_wear >= 200:
        return "TWF"
    if power_w < 3500 or power_w > 9000:
        return "PWF"
    if torque * tool_wear > overstrain_limit:
        return "OSF"
    if (process_temp_k - 273.15) >= 78 and torque >= 42:
        return "HDF"
    return "OSF"


def _heuristic_probability(sensor_data: dict) -> dict:
    """Development fallback scoring when best_model.joblib is unavailable."""
    air_temp = float(sensor_data["air_temperature"])
    process_temp = float(sensor_data["process_temperature"])
    rpm = float(sensor_data["rotational_speed"])
    torque = float(sensor_data["torque"])
    tool_wear = float(sensor_data["tool_wear"])

    temperature_difference = process_temp - air_temp
    # AI4I heat stress also tracks absolute process heat (> 338K / 65C)
    abs_temp_risk = min(max((process_temp - 337.15) / 24.0, 0), 1)
    diff_risk = min(max((temperature_difference - 8) / 30.0, 0), 1)
    temperature_risk = max(abs_temp_risk, diff_risk)

    torque_risk = min(max((torque - 30) / 40.0, 0), 1)
    wear_risk = min(max(tool_wear / 250.0, 0), 1)

    rpm_risk = 0.0
    if rpm < 1000:
        rpm_risk = min((1000 - rpm) / 1000.0, 1)
    elif rpm > 2300:
        rpm_risk = min((rpm - 2300) / 1000.0, 1)

    probability = (
        temperature_risk * 0.30
        + torque_risk * 0.30
        + wear_risk * 0.25
        + rpm_risk * 0.15
    )
    probability = max(0.0, min(probability, 1.0))

    if probability < 0.25:
        risk_level = "LOW"
    elif probability < 0.50:
        risk_level = "MEDIUM"
    elif probability < 0.75:
        risk_level = "HIGH"
    else:
        risk_level = "CRITICAL"

    predicted_failure = probability >= 0.30

    failure_type = "NONE"
    if predicted_failure:
        if wear_risk >= max(temperature_risk, torque_risk):
            failure_type = "TOOL_WEAR"
        elif temperature_risk >= torque_risk:
            failure_type = "HEAT_DISSIPATION"
        else:
            failure_type = "OVERSTRAIN"

    health_score = round(100 * (1 - probability))

    return {
        "failure_probability": round(probability, 4),
        "risk_level": risk_level,
        "predicted_failure": predicted_failure,
        "failure_type": failure_type,
        "health_score": health_score,
    }


def predict_machine_failure(sensor_data):
    """Predict failure risk using best_model.joblib when present, else heuristic."""
    bundle = get_model_bundle()
    if bundle["model"] is not None:
        try:
            import pandas as pd  # noqa: PLC0415

            product_type = sensor_data.get("product_type", "M")
            row = pd.DataFrame(
                [
                    {
                        "Type": product_type,
                        "Air temperature [K]": float(sensor_data["air_temperature"]),
                        "Process temperature [K]": float(sensor_data["process_temperature"]),
                        "Rotational speed [rpm]": float(sensor_data["rotational_speed"]),
                        "Torque [Nm]": float(sensor_data["torque"]),
                        "Tool wear [min]": float(sensor_data["tool_wear"]),
                    }
                ],
                columns=FEATURES,
            )
            score = float(bundle["model"].predict_proba(row)[0][1])
            threshold = float(bundle["threshold"])
            predicted_failure = score >= threshold
            if score < 0.25:
                risk_level = "LOW"
            elif score < 0.50:
                risk_level = "MEDIUM"
            elif score < 0.75:
                risk_level = "HIGH"
            else:
                risk_level = "CRITICAL"

            mode = _classify_ai4i_failure_mode(
                product_type,
                float(sensor_data["air_temperature"]),
                float(sensor_data["process_temperature"]),
                float(sensor_data["rotational_speed"]),
                float(sensor_data["torque"]),
                float(sensor_data["tool_wear"]),
                predicted_failure,
            )
            return {
                "failure_probability": round(score, 4),
                "risk_level": risk_level,
                "predicted_failure": predicted_failure,
                "failure_type": mode,
                "health_score": round(100 * (1 - score)),
            }
        except Exception:
            pass

    return _heuristic_probability(sensor_data)


def run_what_if_inference(
    *,
    product_type: str,
    air_temperature_k: float,
    process_temperature_k: float,
    rotational_speed: float,
    torque: float,
    tool_wear: float,
) -> dict:
    """Stateless What-If inference connecting directly to best_model.joblib when present."""
    bundle = get_model_bundle()
    threshold = float(bundle["threshold"])
    model_loaded = False
    inference_source = "heuristic_fallback"
    model_note = bundle["error"]

    if bundle["model"] is not None:
        try:
            import pandas as pd  # noqa: PLC0415

            row = pd.DataFrame(
                [
                    {
                        "Type": product_type,
                        "Air temperature [K]": float(air_temperature_k),
                        "Process temperature [K]": float(process_temperature_k),
                        "Rotational speed [rpm]": float(rotational_speed),
                        "Torque [Nm]": float(torque),
                        "Tool wear [min]": float(tool_wear),
                    }
                ],
                columns=FEATURES,
            )
            raw_score = float(bundle["model"].predict_proba(row)[0][1])
            model_loaded = True
            inference_source = "joblib_model"
            model_note = "Inference executed via best_model.joblib."
        except Exception as exc:
            model_note = f"Model inference error, used fallback: {exc}"
            fallback = _heuristic_probability(
                {
                    "air_temperature": air_temperature_k,
                    "process_temperature": process_temperature_k,
                    "rotational_speed": rotational_speed,
                    "torque": torque,
                    "tool_wear": tool_wear,
                }
            )
            raw_score = fallback["failure_probability"]
    else:
        fallback = _heuristic_probability(
            {
                "air_temperature": air_temperature_k,
                "process_temperature": process_temperature_k,
                "rotational_speed": rotational_speed,
                "torque": torque,
                "tool_wear": tool_wear,
            }
        )
        raw_score = fallback["failure_probability"]

    prediction = int(raw_score >= threshold)
    if raw_score < 0.25:
        risk_level = "LOW"
    elif raw_score < 0.50:
        risk_level = "MEDIUM"
    elif raw_score < 0.75:
        risk_level = "HIGH"
    else:
        risk_level = "CRITICAL"

    failure_mode = _classify_ai4i_failure_mode(
        product_type,
        air_temperature_k,
        process_temperature_k,
        rotational_speed,
        torque,
        tool_wear,
        bool(prediction),
    )

    power_watts = round(torque * rotational_speed * (2 * 3.141592653589793 / 60.0), 1)
    temp_delta_k = round(process_temperature_k - air_temperature_k, 2)
    overstrain_index = round(torque * tool_wear, 1)

    return {
        "failure_probability": round(raw_score * 100, 1),
        "raw_score": round(raw_score, 4),
        "threshold": threshold,
        "threshold_pct": round(threshold * 100, 1),
        "prediction": prediction,
        "status": "FAILURE ALERT" if prediction else "NORMAL",
        "risk_level": risk_level,
        "health_score": max(0, min(100, round(100 * (1 - raw_score)))),
        "failure_mode": failure_mode,
        "inference_source": inference_source,
        "model_loaded": model_loaded,
        "model_path": bundle["path"],
        "model_note": model_note,
        "input_kelvin": {
            "Type": product_type,
            "Air temperature [K]": round(air_temperature_k, 2),
            "Process temperature [K]": round(process_temperature_k, 2),
            "Rotational speed [rpm]": int(round(rotational_speed)),
            "Torque [Nm]": round(torque, 2),
            "Tool wear [min]": round(tool_wear, 1),
        },
        "diagnostics": {
            "temperature_delta_k": temp_delta_k,
            "power_watts": power_watts,
            "overstrain_index": overstrain_index,
        },
    }

def predict_machine_failure(sensor_data):
    """
    Development prediction function.

    Replace this implementation with Elango's trained
    ML model when the model artifact is available.
    """

    air_temp = sensor_data["air_temperature"]
    process_temp = sensor_data["process_temperature"]
    rpm = sensor_data["rotational_speed"]
    torque = sensor_data["torque"]
    tool_wear = sensor_data["tool_wear"]

    temperature_difference = (
        process_temp - air_temp
    )

    # Development-only risk indicators.
    temperature_risk = min(
        max((temperature_difference - 8) / 30, 0),
        1,
    )

    torque_risk = min(
        max((torque - 30) / 70, 0),
        1,
    )

    wear_risk = min(
        max(tool_wear / 250, 0),
        1,
    )

    rpm_risk = 0

    if rpm < 1000:
        rpm_risk = min(
            (1000 - rpm) / 1000,
            1,
        )

    elif rpm > 3000:
        rpm_risk = min(
            (rpm - 3000) / 3000,
            1,
        )

    probability = (
        temperature_risk * 0.30
        + torque_risk * 0.30
        + wear_risk * 0.25
        + rpm_risk * 0.15
    )

    probability = max(
        0,
        min(probability, 1),
    )

    if probability < 0.25:
        risk_level = "LOW"

    elif probability < 0.50:
        risk_level = "MEDIUM"

    elif probability < 0.75:
        risk_level = "HIGH"

    else:
        risk_level = "CRITICAL"

    predicted_failure = probability >= 0.50

    failure_type = "NONE"

    if predicted_failure:

        if wear_risk >= max(
            temperature_risk,
            torque_risk,
        ):
            failure_type = "TOOL_WEAR"

        elif temperature_risk >= torque_risk:
            failure_type = "HEAT_DISSIPATION"

        else:
            failure_type = "OVERSTRAIN"

    health_score = round(
        100 * (1 - probability)
    )

    return {
        "failure_probability": round(
            probability,
            4,
        ),
        "risk_level": risk_level,
        "predicted_failure": predicted_failure,
        "failure_type": failure_type,
        "health_score": health_score,
    }
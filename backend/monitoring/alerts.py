from .models import Alert, Prediction


def create_alert_if_required(
    machine,
    prediction,
):

    risk_level = prediction.risk_level

    if risk_level == "LOW":
        return None

    if risk_level == "MEDIUM":

        severity = Alert.Severity.WARNING

        message = (
            f"{machine.machine_code} has entered "
            "medium failure risk."
        )

    elif risk_level == "HIGH":

        severity = Alert.Severity.HIGH

        message = (
            f"{machine.machine_code} has entered "
            "high failure risk."
        )

    elif risk_level == "CRITICAL":

        severity = Alert.Severity.CRITICAL

        message = (
            f"{machine.machine_code} has entered "
            "critical failure risk."
        )

    else:
        return None

    previous_prediction = (
        Prediction.objects
        .filter(
            sensor_reading__machine=machine,
        )
        .exclude(id=prediction.id)
        .order_by("-created_at")
        .first()
    )

    # Do not generate duplicate alerts while
    # the machine remains at the same risk level.

    if previous_prediction:

        if previous_prediction.risk_level == risk_level:
            return None

    return Alert.objects.create(
        machine=machine,
        prediction=prediction,
        severity=severity,
        message=message,
    )
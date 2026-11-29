from django.db import transaction

from .models import (
    Machine,
    SensorReading,
    Prediction,
)

from .prediction import predict_machine_failure

from .alerts import create_alert_if_required


@transaction.atomic
def process_sensor_reading(sensor_data):

    machine = Machine.objects.get(
        id=sensor_data["machine_id"]
    )

    reading_fields = {
        "air_temperature": sensor_data[
            "air_temperature"
        ],
        "process_temperature": sensor_data[
            "process_temperature"
        ],
        "rotational_speed": sensor_data[
            "rotational_speed"
        ],
        "torque": sensor_data["torque"],
        "tool_wear": sensor_data["tool_wear"],
    }

    if "timestamp" in sensor_data:
        reading_fields["timestamp"] = (
            sensor_data["timestamp"]
        )

    reading = SensorReading.objects.create(
        machine=machine,
        **reading_fields,
    )

    prediction_result = predict_machine_failure(
        reading_fields
    )

    prediction = Prediction.objects.create(
        sensor_reading=reading,
        **prediction_result,
    )

    status_mapping = {
        "LOW": Machine.Status.HEALTHY,
        "MEDIUM": Machine.Status.WARNING,
        "HIGH": Machine.Status.CRITICAL,
        "CRITICAL": Machine.Status.CRITICAL,
    }

    machine.status = status_mapping[
        prediction.risk_level
    ]

    machine.save(
        update_fields=["status"]
    )

    create_alert_if_required(
        machine,
        prediction,
    )

    return {
        "machine": machine,
        "sensor_reading": reading,
        "prediction": prediction,
    }
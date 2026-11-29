import random

from datetime import timedelta

from django.utils import timezone

from .models import Machine, SensorReading
from .services import process_sensor_reading


def generate_sensor_data(machine, previous=None):
    """
    Generate sensor readings for a CNC machine.

    If a previous reading exists, sensor values evolve
    gradually instead of being completely random.
    """

    if previous:
        air_temperature = (
            previous.air_temperature
            + random.uniform(-0.5, 0.8)
        )

        process_temperature = (
            previous.process_temperature
            + random.uniform(-0.3, 1.2)
        )

        rotational_speed = (
            previous.rotational_speed
            + random.randint(-50, 50)
        )

        torque = (
            previous.torque
            + random.uniform(-2, 3)
        )

        tool_wear = (
            previous.tool_wear
            + random.uniform(0.1, 1.0)
        )

    else:
        if machine.machine_code == "CNC-005":
            air_temperature = random.uniform(303.5, 305.0)
            process_temperature = random.uniform(311.5, 313.0)
            rotational_speed = random.randint(1290, 1365)
            torque = random.uniform(54.0, 62.0)
            tool_wear = random.uniform(205, 228)
        elif machine.machine_code == "CNC-002":
            air_temperature = random.uniform(298.5, 300.5)
            process_temperature = random.uniform(308.5, 310.5)
            rotational_speed = random.randint(1420, 1560)
            torque = random.uniform(44.0, 51.0)
            tool_wear = random.uniform(175, 205)
        elif machine.machine_code == "CNC-004":
            air_temperature = random.uniform(301.5, 303.5)
            process_temperature = random.uniform(309.5, 311.0)
            rotational_speed = random.randint(1330, 1410)
            torque = random.uniform(48.0, 56.0)
            tool_wear = random.uniform(150, 180)
        else:
            air_temperature = random.uniform(295, 300)
            process_temperature = random.uniform(305, 310)
            rotational_speed = random.randint(1400, 2200)
            torque = random.uniform(20, 40)
            tool_wear = random.uniform(0, 50)

    # Keep values within the development ranges.

    air_temperature = max(
        290,
        min(air_temperature, 330),
    )

    process_temperature = max(
        295,
        min(process_temperature, 350),
    )

    rotational_speed = max(
        500,
        min(rotational_speed, 4000),
    )

    torque = max(
        5,
        min(torque, 100),
    )

    tool_wear = max(
        0,
        min(tool_wear, 250),
    )

    return {
        "machine_id": machine.id,
        "air_temperature": round(
            air_temperature,
            2,
        ),
        "process_temperature": round(
            process_temperature,
            2,
        ),
        "rotational_speed": rotational_speed,
        "torque": round(torque, 2),
        "tool_wear": round(tool_wear, 2),
    }


def generate_historical_data():
    """
    Generate 24 historical readings per machine.

    Four machines produce 96 readings.

    Each reading is processed through the same service
    used by the live simulator, so predictions and
    alerts are also generated.
    """

    machines = Machine.objects.all()

    if not machines.exists():
        return {
            "message": "Create machines first.",
            "records_generated": 0,
        }

    now = timezone.now()

    records_generated = 0

    for machine in machines:

        previous = None

        for hour in range(24):

            timestamp = now - timedelta(
                hours=23 - hour
            )

            sensor_data = generate_sensor_data(
                machine,
                previous,
            )

            sensor_data["timestamp"] = timestamp

            result = process_sensor_reading(
                sensor_data
            )

            previous = result["sensor_reading"]

            records_generated += 1

    return {
        "message": "Historical simulation completed.",
        "records_generated": records_generated,
    }
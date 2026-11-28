from django.contrib import admin

from .models import (
    Machine,
    SensorReading,
    Prediction,
    Alert,
)


@admin.register(Machine)
class MachineAdmin(admin.ModelAdmin):

    list_display = (
        "machine_code",
        "machine_name",
        "location",
        "status",
        "created_at",
    )

    list_filter = ("status",)

    search_fields = (
        "machine_code",
        "machine_name",
    )


@admin.register(SensorReading)
class SensorReadingAdmin(admin.ModelAdmin):

    list_display = (
        "machine",
        "timestamp",
        "air_temperature",
        "process_temperature",
        "rotational_speed",
        "torque",
        "tool_wear",
    )

    list_filter = ("machine",)


@admin.register(Prediction)
class PredictionAdmin(admin.ModelAdmin):

    list_display = (
        "sensor_reading",
        "failure_probability",
        "risk_level",
        "predicted_failure",
        "health_score",
        "created_at",
    )

    list_filter = ("risk_level",)


@admin.register(Alert)
class AlertAdmin(admin.ModelAdmin):

    list_display = (
        "machine",
        "severity",
        "acknowledged",
        "created_at",
    )

    list_filter = (
        "severity",
        "acknowledged",
    )

    search_fields = (
        "machine__machine_code",
        "message",
    )
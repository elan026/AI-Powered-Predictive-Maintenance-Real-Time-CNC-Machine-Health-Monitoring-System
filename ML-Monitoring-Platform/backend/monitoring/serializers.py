from rest_framework import serializers

from .models import Machine, SensorReading, Prediction, Alert


class MachineSerializer(serializers.ModelSerializer):
    class Meta:
        model = Machine
        fields = [
            "id",
            "machine_code",
            "machine_name",
            "location",
            "status",
            "created_at",
        ]


class SensorReadingSerializer(serializers.ModelSerializer):
    machine_code = serializers.CharField(
        source="machine.machine_code",
        read_only=True,
    )

    # Explicit Kelvin aliases. The original stored values are unchanged.
    air_temperature_k = serializers.FloatField(
        source="air_temperature",
        read_only=True,
    )
    process_temperature_k = serializers.FloatField(
        source="process_temperature",
        read_only=True,
    )

    # Calculated Celsius values.
    air_temperature_celsius = serializers.SerializerMethodField()
    process_temperature_celsius = serializers.SerializerMethodField()

    def get_air_temperature_celsius(self, obj):
        return round(obj.air_temperature - 273.15, 2)

    def get_process_temperature_celsius(self, obj):
        return round(obj.process_temperature - 273.15, 2)

    class Meta:
        model = SensorReading
        fields = [
            "id",
            "machine",
            "machine_code",
            "timestamp",
            "air_temperature",
            "process_temperature",
            "air_temperature_k",
            "process_temperature_k",
            "air_temperature_celsius",
            "process_temperature_celsius",
            "rotational_speed",
            "torque",
            "tool_wear",
        ]
        read_only_fields = [
            "id",
            "machine_code",
            "air_temperature_k",
            "process_temperature_k",
            "air_temperature_celsius",
            "process_temperature_celsius",
        ]


class SensorIngestionSerializer(serializers.Serializer):
    machine_id = serializers.IntegerField()
    timestamp = serializers.DateTimeField(required=False)

    # Sensor input remains in Kelvin. Do not convert these values here.
    air_temperature = serializers.FloatField()
    process_temperature = serializers.FloatField()
    rotational_speed = serializers.IntegerField(min_value=0)
    torque = serializers.FloatField(min_value=0)
    tool_wear = serializers.FloatField(min_value=0)

    def validate_machine_id(self, value):
        if not Machine.objects.filter(id=value).exists():
            raise serializers.ValidationError("Machine not found.")
        return value


class PredictionSerializer(serializers.ModelSerializer):
    machine_code = serializers.CharField(
        source="sensor_reading.machine.machine_code",
        read_only=True,
    )
    timestamp = serializers.DateTimeField(
        source="sensor_reading.timestamp",
        read_only=True,
    )

    class Meta:
        model = Prediction
        fields = [
            "id",
            "machine_code",
            "timestamp",
            "failure_probability",
            "risk_level",
            "predicted_failure",
            "failure_type",
            "health_score",
            "created_at",
        ]


class AlertSerializer(serializers.ModelSerializer):
    machine_code = serializers.CharField(
        source="machine.machine_code",
        read_only=True,
    )

    class Meta:
        model = Alert
        fields = [
            "id",
            "machine",
            "machine_code",
            "prediction",
            "severity",
            "message",
            "acknowledged",
            "created_at",
        ]


class WhatIfInferenceSerializer(serializers.Serializer):
    product_type = serializers.ChoiceField(
        choices=["L", "M", "H"],
        default="M",
    )
    unit = serializers.ChoiceField(
        choices=["celsius", "kelvin"],
        default="celsius",
    )
    air_temperature = serializers.FloatField()
    process_temperature = serializers.FloatField()
    rotational_speed = serializers.FloatField(min_value=0)
    torque = serializers.FloatField(min_value=0)
    tool_wear = serializers.FloatField(min_value=0)
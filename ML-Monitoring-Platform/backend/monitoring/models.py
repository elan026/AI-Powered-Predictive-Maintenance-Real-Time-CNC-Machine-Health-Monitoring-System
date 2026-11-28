from django.db import models
from django.utils import timezone


class Machine(models.Model):

    class Status(models.TextChoices):
        HEALTHY = "HEALTHY", "Healthy"
        WARNING = "WARNING", "Warning"
        CRITICAL = "CRITICAL", "Critical"
        OFFLINE = "OFFLINE", "Offline"

    machine_code = models.CharField(
        max_length=50,
        unique=True,
    )

    machine_name = models.CharField(
        max_length=150,
    )

    location = models.CharField(
        max_length=150,
        blank=True,
    )

    status = models.CharField(
        max_length=20,
        choices=Status.choices,
        default=Status.HEALTHY,
    )

    created_at = models.DateTimeField(
        auto_now_add=True,
    )

    def __str__(self):
        return self.machine_code


class SensorReading(models.Model):

    machine = models.ForeignKey(
        Machine,
        on_delete=models.CASCADE,
        related_name="sensor_readings",
    )

    timestamp = models.DateTimeField(
        default=timezone.now,
        db_index=True,
    )

    air_temperature = models.FloatField()

    process_temperature = models.FloatField()

    rotational_speed = models.IntegerField()

    torque = models.FloatField()

    tool_wear = models.FloatField()

    class Meta:
        ordering = ["-timestamp"]

        indexes = [
            models.Index(
                fields=["machine", "-timestamp"],
                name="sensor_machine_time_idx",
            ),
        ]

    def __str__(self):
        return (
            f"{self.machine.machine_code} "
            f"- {self.timestamp}"
        )


class Prediction(models.Model):

    class RiskLevel(models.TextChoices):
        LOW = "LOW", "Low"
        MEDIUM = "MEDIUM", "Medium"
        HIGH = "HIGH", "High"
        CRITICAL = "CRITICAL", "Critical"

    sensor_reading = models.OneToOneField(
        SensorReading,
        on_delete=models.CASCADE,
        related_name="prediction",
    )

    failure_probability = models.FloatField()

    risk_level = models.CharField(
        max_length=20,
        choices=RiskLevel.choices,
    )

    predicted_failure = models.BooleanField(
        default=False,
    )

    failure_type = models.CharField(
        max_length=100,
        blank=True,
        default="UNKNOWN",
    )

    health_score = models.IntegerField()

    created_at = models.DateTimeField(
        auto_now_add=True,
    )

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return (
            f"{self.sensor_reading.machine.machine_code} "
            f"- {self.risk_level}"
        )


class Alert(models.Model):

    class Severity(models.TextChoices):
        WARNING = "WARNING", "Warning"
        HIGH = "HIGH", "High"
        CRITICAL = "CRITICAL", "Critical"

    machine = models.ForeignKey(
        Machine,
        on_delete=models.CASCADE,
        related_name="alerts",
    )

    prediction = models.ForeignKey(
        Prediction,
        on_delete=models.CASCADE,
        related_name="alerts",
        null=True,
        blank=True,
    )

    severity = models.CharField(
        max_length=20,
        choices=Severity.choices,
    )

    message = models.TextField()

    acknowledged = models.BooleanField(
        default=False,
    )

    created_at = models.DateTimeField(
        auto_now_add=True,
    )

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return (
            f"{self.machine.machine_code} "
            f"- {self.severity}"
        )
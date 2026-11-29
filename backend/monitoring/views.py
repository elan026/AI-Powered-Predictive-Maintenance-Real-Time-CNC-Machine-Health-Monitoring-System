from django.db.models import Avg, Count, Max, Q
from django.shortcuts import get_object_or_404
from django.utils import timezone

from rest_framework import status
from rest_framework.decorators import (
    api_view,
    permission_classes,
)
from rest_framework.permissions import AllowAny
from rest_framework.response import Response

from .models import (
    Machine,
    SensorReading,
    Prediction,
    Alert,
)

from .serializers import (
    MachineSerializer,
    SensorReadingSerializer,
    SensorIngestionSerializer,
    PredictionSerializer,
    AlertSerializer,
    WhatIfInferenceSerializer,
)

from .prediction import get_model_bundle, run_what_if_inference
from .services import process_sensor_reading
from .simulation import generate_sensor_data


@api_view(["GET"])
@permission_classes([AllowAny])
def machine_list(request):

    machines = Machine.objects.all().order_by(
        "machine_code"
    )

    serializer = MachineSerializer(
        machines,
        many=True,
    )

    return Response(serializer.data)


@api_view(["GET"])
@permission_classes([AllowAny])
def machine_detail(request, pk):

    machine = get_object_or_404(
        Machine,
        pk=pk,
    )

    serializer = MachineSerializer(machine)

    return Response(serializer.data)


@api_view(["GET"])
@permission_classes([AllowAny])
def dashboard_summary(request):

    machines = Machine.objects.all()

    total_machines = machines.count()

    healthy_machines = machines.filter(
        status=Machine.Status.HEALTHY
    ).count()

    machines_at_risk = machines.filter(
        status__in=[
            Machine.Status.WARNING,
            Machine.Status.CRITICAL,
        ]
    ).count()

    critical_alerts = Alert.objects.filter(
        severity=Alert.Severity.CRITICAL,
        acknowledged=False,
    ).count()

    latest_prediction_ids = (
        Prediction.objects
        .values("sensor_reading__machine_id")
        .annotate(
            latest_id=Max("id")
        )
        .values_list("latest_id", flat=True)
    )

    latest_predictions = Prediction.objects.filter(
        id__in=latest_prediction_ids
    )

    average_health = (
        latest_predictions.aggregate(
            average=Avg("health_score")
        )["average"]
    )

    risk_distribution = {
        "LOW": latest_predictions.filter(
            risk_level="LOW"
        ).count(),

        "MEDIUM": latest_predictions.filter(
            risk_level="MEDIUM"
        ).count(),

        "HIGH": latest_predictions.filter(
            risk_level="HIGH"
        ).count(),

        "CRITICAL": latest_predictions.filter(
            risk_level="CRITICAL"
        ).count(),
    }

    return Response({
        "total_machines": total_machines,
        "healthy_machines": healthy_machines,
        "machines_at_risk": machines_at_risk,
        "critical_alerts": critical_alerts,
        "average_health_score": round(
            average_health or 0,
            2,
        ),
        "risk_distribution": risk_distribution,
    })


@api_view(["GET", "POST"])
@permission_classes([AllowAny])
def sensor_readings(request):

    if request.method == "POST":

        serializer = SensorIngestionSerializer(
            data=request.data
        )

        serializer.is_valid(raise_exception=True)

        try:

            result = process_sensor_reading(
                serializer.validated_data
            )

            return Response(
                {
                    "message": (
                        "Sensor reading processed successfully."
                    ),
                    "sensor_reading": (
                        SensorReadingSerializer(
                            result["sensor_reading"]
                        ).data
                    ),
                    "prediction": (
                        PredictionSerializer(
                            result["prediction"]
                        ).data
                    ),
                },
                status=status.HTTP_201_CREATED,
            )

        except Machine.DoesNotExist:

            return Response(
                {
                    "error": "Machine not found."
                },
                status=status.HTTP_404_NOT_FOUND,
            )

    machine_id = request.query_params.get("machine_id")
    limit_param = request.query_params.get("limit")
    try:
        limit = min(max(int(limit_param), 1), 2000) if limit_param else 500
    except ValueError:
        limit = 500

    readings = SensorReading.objects.select_related("machine").all()
    if machine_id:
        if str(machine_id).isdigit():
            readings = readings.filter(machine_id=int(machine_id))
        else:
            readings = readings.filter(machine__machine_code=machine_id)

    readings = readings[:limit]

    serializer = SensorReadingSerializer(
        readings,
        many=True,
    )

    return Response(serializer.data)


@api_view(["GET"])
@permission_classes([AllowAny])
def latest_sensor_readings(request):

    machine_id = request.query_params.get(
        "machine_id"
    )

    readings = SensorReading.objects.select_related(
        "machine"
    )

    if machine_id:
        readings = readings.filter(
            machine_id=machine_id
        )

    latest_ids = (
        readings.values("machine_id")
        .annotate(
            latest_id=Max("id")
        )
        .values_list("latest_id", flat=True)
    )

    latest = readings.filter(
        id__in=latest_ids
    ).order_by("machine__machine_code")

    serializer = SensorReadingSerializer(
        latest,
        many=True,
    )

    return Response(serializer.data)


@api_view(["GET"])
@permission_classes([AllowAny])
def sensor_history(request):

    machine_id = request.query_params.get(
        "machine_id"
    )

    if not machine_id:
        return Response(
            {
                "error": "machine_id is required."
            },
            status=status.HTTP_400_BAD_REQUEST,
        )

    readings = SensorReading.objects.filter(
        machine_id=machine_id
    ).order_by("timestamp")

    serializer = SensorReadingSerializer(
        readings[:1000],
        many=True,
    )

    return Response(serializer.data)


@api_view(["GET"])
@permission_classes([AllowAny])
def latest_predictions(request):

    latest_ids = (
        Prediction.objects
        .values("sensor_reading__machine_id")
        .annotate(
            latest_id=Max("id")
        )
        .values_list("latest_id", flat=True)
    )

    predictions = Prediction.objects.filter(
        id__in=latest_ids
    ).select_related(
        "sensor_reading__machine"
    )

    serializer = PredictionSerializer(
        predictions,
        many=True,
    )

    return Response(serializer.data)


@api_view(["GET"])
@permission_classes([AllowAny])
def prediction_history(request):

    machine_id = request.query_params.get(
        "machine_id"
    )

    predictions = Prediction.objects.select_related(
        "sensor_reading__machine"
    ).all()

    if machine_id:
        predictions = predictions.filter(
            sensor_reading__machine_id=machine_id
        )

    serializer = PredictionSerializer(
        predictions[:1000],
        many=True,
    )

    return Response(serializer.data)


@api_view(["GET"])
@permission_classes([AllowAny])
def alert_list(request):

    alerts = Alert.objects.select_related(
        "machine"
    ).all()

    acknowledged = request.query_params.get(
        "acknowledged"
    )

    if acknowledged == "false":
        alerts = alerts.filter(
            acknowledged=False
        )

    serializer = AlertSerializer(
        alerts[:500],
        many=True,
    )

    return Response(serializer.data)


@api_view(["POST"])
@permission_classes([AllowAny])
def acknowledge_alert(request, pk):

    alert = get_object_or_404(
        Alert,
        pk=pk,
    )

    alert.acknowledged = True

    alert.save(
        update_fields=["acknowledged"]
    )

    return Response({
        "message": "Alert acknowledged.",
        "alert": AlertSerializer(alert).data,
    })


@api_view(["POST"])
@permission_classes([AllowAny])
def simulation_start(request):

    return Response({
        "message": (
            "Simulation start endpoint is ready. "
            "The simulator management command "
            "must be running separately."
        ),
        "command": (
            "python manage.py simulate_machines --interval 30"
        ),
    })


@api_view(["POST"])
@permission_classes([AllowAny])
def simulation_stop(request):

    return Response({
        "message": (
            "Stop the simulator using CTRL+C "
            "in its terminal."
        ),
    })


@api_view(["POST"])
@permission_classes([AllowAny])
def simulation_reset(request):

    SensorReading.objects.all().delete()

    Prediction.objects.all().delete()

    Alert.objects.all().delete()

    Machine.objects.update(
        status=Machine.Status.HEALTHY
    )

    return Response({
        "message": "Simulation data reset successfully."
    })


@api_view(["POST"])
@permission_classes([AllowAny])
def simulation_fast_forward(request):

    from .simulation import generate_historical_data

    result = generate_historical_data()

    return Response(result)


@api_view(["POST"])
@permission_classes([AllowAny])
def simulation_step(request):
    """Generate and persist one new sensor reading + best_model.joblib prediction per machine."""
    machines = Machine.objects.all().order_by("machine_code")
    if not machines.exists():
        return Response(
            {"error": "No machines found in database. Run seed_machines first."},
            status=status.HTTP_400_BAD_REQUEST,
        )

    created = []
    for machine in machines:
        previous = (
            SensorReading.objects.filter(machine=machine)
            .order_by("-timestamp")
            .first()
        )
        sensor_data = generate_sensor_data(machine, previous)
        result = process_sensor_reading(sensor_data)
        created.append({
            "machine_code": machine.machine_code,
            "risk_level": result["prediction"].risk_level,
            "failure_probability": result["prediction"].failure_probability,
            "health_score": result["prediction"].health_score,
        })

    return Response(
        {
            "message": "Live simulation step stored in PostgreSQL.",
            "records_created": len(created),
            "results": created,
        },
        status=status.HTTP_201_CREATED,
    )


@api_view(["GET"])
@permission_classes([AllowAny])
def what_if_model_status(request):
    bundle = get_model_bundle()
    return Response({
        "model_loaded": bundle["model"] is not None,
        "threshold": bundle["threshold"],
        "model_path": bundle["path"],
        "error": bundle["error"],
    })


@api_view(["POST"])
@permission_classes([AllowAny])
def what_if_predict(request):
    serializer = WhatIfInferenceSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    data = serializer.validated_data

    air_temp_k = (
        data["air_temperature"] + 273.15
        if data["unit"] == "celsius"
        else data["air_temperature"]
    )
    process_temp_k = (
        data["process_temperature"] + 273.15
        if data["unit"] == "celsius"
        else data["process_temperature"]
    )

    result = run_what_if_inference(
        product_type=data["product_type"],
        air_temperature_k=air_temp_k,
        process_temperature_k=process_temp_k,
        rotational_speed=data["rotational_speed"],
        torque=data["torque"],
        tool_wear=data["tool_wear"],
    )
    return Response(result, status=status.HTTP_200_OK)
from django.urls import path

from . import views


urlpatterns = [
    # Machines
    path(
        "machines/",
        views.machine_list,
        name="machine-list",
    ),

    path(
        "machines/<int:pk>/",
        views.machine_detail,
        name="machine-detail",
    ),

    # Dashboard
    path(
        "dashboard/summary/",
        views.dashboard_summary,
        name="dashboard-summary",
    ),

    # Sensors
    path(
        "sensors/",
        views.sensor_readings,
        name="sensor-readings",
    ),

    path(
        "sensors/latest/",
        views.latest_sensor_readings,
        name="latest-sensors",
    ),

    path(
        "sensors/history/",
        views.sensor_history,
        name="sensor-history",
    ),

    # Predictions
    path(
        "predictions/latest/",
        views.latest_predictions,
        name="latest-predictions",
    ),

    path(
        "predictions/history/",
        views.prediction_history,
        name="prediction-history",
    ),

    # Alerts
    path(
        "alerts/",
        views.alert_list,
        name="alert-list",
    ),

    path(
        "alerts/<int:pk>/acknowledge/",
        views.acknowledge_alert,
        name="acknowledge-alert",
    ),

    # What-If Model Inference
    path(
        "predict/what-if/",
        views.what_if_predict,
        name="what-if-predict",
    ),

    path(
        "predict/model-status/",
        views.what_if_model_status,
        name="what-if-model-status",
    ),

    # Simulation
    path(
        "simulation/start/",
        views.simulation_start,
        name="simulation-start",
    ),

    path(
        "simulation/stop/",
        views.simulation_stop,
        name="simulation-stop",
    ),

    path(
        "simulation/reset/",
        views.simulation_reset,
        name="simulation-reset",
    ),

    path(
        "simulation/fast-forward/",
        views.simulation_fast_forward,
        name="simulation-fast-forward",
    ),

    path(
        "simulation/step/",
        views.simulation_step,
        name="simulation-step",
    ),
]
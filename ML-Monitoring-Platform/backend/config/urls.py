from django.contrib import admin
from django.http import JsonResponse
from django.urls import include, path


def home(request):
    return JsonResponse({
        "project": "AI-Powered Predictive Maintenance",
        "description": "Real-Time CNC Machine Health Monitoring System",
        "status": "Backend is running",
        "endpoints": {
            "machines": "/api/machines/",
            "dashboard": "/api/dashboard/summary/",
            "sensors": "/api/sensors/latest/",
            "predictions": "/api/predictions/latest/",
            "alerts": "/api/alerts/",
            "admin": "/admin/",
        },
    })


urlpatterns = [
    path("", home, name="home"),
    path("admin/", admin.site.urls),
    path("api/", include("monitoring.urls")),
]
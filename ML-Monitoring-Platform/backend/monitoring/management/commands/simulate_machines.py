import time

from django.core.management.base import BaseCommand
from django.db import close_old_connections

from monitoring.models import Machine, SensorReading

from monitoring.simulation import generate_sensor_data

from monitoring.services import process_sensor_reading


class Command(BaseCommand):

    help = "Run the CNC machine sensor simulator"

    def add_arguments(self, parser):

        parser.add_argument(
            "--interval",
            type=int,
            default=30,
            help="Seconds between sensor readings",
        )

    def handle(self, *args, **options):

        interval = options["interval"]

        if interval < 1:

            self.stderr.write(
                self.style.ERROR(
                    "Interval must be at least 1 second."
                )
            )

            return

        if not Machine.objects.exists():

            self.stderr.write(
                self.style.ERROR(
                    "No machines found. Run "
                    "python manage.py seed_machines first."
                )
            )

            return

        self.stdout.write(
            self.style.SUCCESS(
                "CNC simulator started. "
                "Press CTRL+C to stop."
            )
        )

        try:

            while True:

                close_old_connections()

                machines = Machine.objects.all()

                for machine in machines:

                    previous = (
                        SensorReading.objects
                        .filter(machine=machine)
                        .order_by("-timestamp")
                        .first()
                    )

                    sensor_data = generate_sensor_data(
                        machine,
                        previous,
                    )

                    result = process_sensor_reading(
                        sensor_data
                    )

                    prediction = result["prediction"]

                    self.stdout.write(
                        f"{machine.machine_code} | "
                        f"Risk: {prediction.risk_level} | "
                        f"Health: {prediction.health_score} | "
                        f"Failure probability: "
                        f"{prediction.failure_probability:.2%}"
                    )

                self.stdout.write(
                    f"Waiting {interval} seconds..."
                )

                time.sleep(interval)

        except KeyboardInterrupt:

            self.stdout.write(
                self.style.WARNING(
                    "CNC simulator stopped."
                )
            )
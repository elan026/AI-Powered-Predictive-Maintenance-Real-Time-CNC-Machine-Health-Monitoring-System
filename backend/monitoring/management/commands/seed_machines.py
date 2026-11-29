from django.core.management.base import BaseCommand

from monitoring.models import Machine


class Command(BaseCommand):

    help = "Create the four virtual CNC machines"

    def handle(self, *args, **options):

        machines = [
            {
                "machine_code": "CNC-001",
                "machine_name": "CNC Milling Machine 01",
                "location": "Bay A · Line 01",
            },
            {
                "machine_code": "CNC-002",
                "machine_name": "CNC Milling Machine 02",
                "location": "Bay A · Line 02",
            },
            {
                "machine_code": "CNC-003",
                "machine_name": "CNC Milling Machine 03",
                "location": "Bay B · Line 01",
            },
            {
                "machine_code": "CNC-004",
                "machine_name": "CNC Milling Machine 04",
                "location": "Bay B · Line 02",
            },
            {
                "machine_code": "CNC-005",
                "machine_name": "CNC Milling Machine 05",
                "location": "Bay C · Line 01",
            },
            {
                "machine_code": "CNC-006",
                "machine_name": "CNC Milling Machine 06",
                "location": "Bay C · Line 02",
            },
        ]

        for machine_data in machines:

            machine, created = Machine.objects.get_or_create(
                machine_code=machine_data["machine_code"],
                defaults=machine_data,
            )

            if created:
                self.stdout.write(
                    self.style.SUCCESS(
                        f"Created {machine.machine_code}"
                    )
                )

            else:
                self.stdout.write(
                    f"{machine.machine_code} already exists."
                )

        self.stdout.write(
            self.style.SUCCESS(
                "Machine setup completed."
            )
        )
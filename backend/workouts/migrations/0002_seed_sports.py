from django.db import migrations


def seed_sports(apps, schema_editor):
    sport_type = apps.get_model("workouts", "SportType")
    sports = (
        ("weight_lifting", "Weight lifting"),
        ("running", "Running"),
        ("swimming", "Swimming"),
        ("biking", "Biking"),
    )
    for code, label in sports:
        sport_type.objects.using(schema_editor.connection.alias).get_or_create(
            type=code, defaults={"label": label}
        )


class Migration(migrations.Migration):
    dependencies = [("workouts", "0001_initial")]
    operations = [migrations.RunPython(seed_sports, migrations.RunPython.noop)]

from django.conf import settings
from django.core.management.base import BaseCommand, CommandError
from django.db import transaction

from events.models import Venue

VENUE_KEY_SETTINGS = {
    'Smalls': (
        'STRIPE_PUBLISHABLE_KEY',
        'STRIPE_SECRET_KEY',
        'PAYPAL_MEZZROW_CLIENT_ID',
        'PAYPAL_MEZZROW_CLIENT_SECRET',
    ),
    'Mezzrow': (
        'STRIPE_PUBLISHABLE_KEY',
        'STRIPE_SECRET_KEY',
        'PAYPAL_MEZZROW_CLIENT_ID',
        'PAYPAL_MEZZROW_CLIENT_SECRET',
    ),
    'Jazzcultural': (
        'STRIPE_PUBLISHABLE_KEY_JAZZ',
        'STRIPE_SECRET_KEY_JAZZ',
        'PAYPAL_FOR_PROFIT_CLIENT_ID_JAZZ',
        'PAYPAL_FOR_PROFIT_CLIENT_SECRET_JAZZ',
    ),
}
KEY_FIELDS = ('stripe_publishable_key', 'stripe_secret_key', 'paypal_client_id', 'paypal_client_secret')
LIVE_PREFIXES = ('pk_live_', 'sk_live_')


class Command(BaseCommand):
    help = "Replace venue Stripe and PayPal keys with this environment's test keys"

    def handle(self, *args, **options):
        if settings.PAYPAL_MODE != 'sandbox':
            raise CommandError("Refusing: PAYPAL_MODE is not 'sandbox'")

        keys_by_venue = {}
        for venue_name, setting_names in VENUE_KEY_SETTINGS.items():
            values = []
            for setting_name in setting_names:
                value = getattr(settings, setting_name, None)
                if not value:
                    raise CommandError(f"Refusing: {setting_name} is empty")
                if value.startswith(LIVE_PREFIXES):
                    raise CommandError(f"Refusing: {setting_name} looks live")
                values.append(value)
            keys_by_venue[venue_name] = dict(zip(KEY_FIELDS, values))

        venues = list(Venue.objects.filter(name__in=keys_by_venue))
        missing = set(keys_by_venue) - {venue.name for venue in venues}
        if missing:
            raise CommandError(f"Refusing: venues not found: {', '.join(sorted(missing))}")

        with transaction.atomic():
            for venue in venues:
                for field, value in keys_by_venue[venue.name].items():
                    setattr(venue, field, value)
                venue.save(update_fields=KEY_FIELDS)
                prefixes = ' '.join(getattr(venue, f'get_{field}')[:8] for field in KEY_FIELDS)
                self.stdout.write(self.style.SUCCESS(f"{venue.name}: {prefixes}"))

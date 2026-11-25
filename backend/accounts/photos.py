from io import BytesIO
from urllib.parse import urlsplit

import requests
from django.core.exceptions import ValidationError
from PIL import Image, ImageOps


MAX_PHOTO_BYTES = 5 * 1024 * 1024
MAX_PHOTO_PIXELS = 20_000_000


def normalize_photo(source):
    try:
        with Image.open(source, formats=["JPEG", "PNG", "WEBP"]) as image:
            if image.width * image.height > MAX_PHOTO_PIXELS:
                raise ValidationError("Use a photo with at most 20 megapixels.")
            photo = ImageOps.exif_transpose(image).convert("RGBA")
            photo.thumbnail((512, 512))
            photo.info.clear()
            output = BytesIO()
            photo.save(output, format="PNG")
            return output.getvalue()
    except (OSError, ValueError, Image.DecompressionBombError) as error:
        raise ValidationError("Choose a valid JPEG, PNG, or WebP photo.") from error


def load_provider_photo(account):
    if account.provider == "google":
        url = account.extra_data.get("picture")
        domains = ("googleusercontent.com",)
    elif account.provider == "facebook":
        picture = account.extra_data.get("picture") or {}
        picture_data = picture.get("data", {}) if isinstance(picture, dict) else {}
        if not isinstance(picture_data, dict) or picture_data.get("is_silhouette"):
            return None
        url = picture_data.get("url")
        domains = ("fbcdn.net", "fbsbx.com", "lookaside.facebook.com")
    else:
        return None

    if not isinstance(url, str) or "\\" in url or any(char.isspace() for char in url):
        return None

    try:
        parsed = urlsplit(url)
        host = parsed.hostname or ""
        if (
            parsed.scheme != "https"
            or parsed.username is not None
            or parsed.port not in (None, 443)
            or not any(host == domain or host.endswith(f".{domain}") for domain in domains)
        ):
            return None

        with requests.get(url, stream=True, timeout=(2, 3), allow_redirects=False) as response:
            if response.status_code != 200:
                return None
            image = BytesIO()
            for chunk in response.iter_content(64 * 1024):
                image.write(chunk)
                if image.tell() > MAX_PHOTO_BYTES:
                    return None
            image.seek(0)
            return normalize_photo(image)
    except (ValueError, requests.RequestException, ValidationError):
        return None

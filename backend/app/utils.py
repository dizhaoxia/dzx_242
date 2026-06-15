import io
import base64
import secrets
import hashlib
import qrcode
from typing import Optional


def generate_qrcode_token(data: Optional[str] = None) -> str:
    if data:
        return hashlib.sha256(f"{data}{secrets.token_hex(16)}".encode()).hexdigest()
    return secrets.token_hex(32)


def generate_qrcode_base64(content: str, box_size: int = 10, border: int = 2) -> str:
    qr = qrcode.QRCode(
        version=1,
        error_correction=qrcode.constants.ERROR_CORRECT_L,
        box_size=box_size,
        border=border,
    )
    qr.add_data(content)
    qr.make(fit=True)

    img = qr.make_image(fill_color="black", back_color="white")

    buffered = io.BytesIO()
    img.save(buffered, format="PNG")
    img_str = base64.b64encode(buffered.getvalue()).decode("utf-8")

    return f"data:image/png;base64,{img_str}"


def verify_mobile(mobile: str) -> bool:
    if len(mobile) < 11:
        return False
    return True

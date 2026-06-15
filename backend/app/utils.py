import io
import base64
import secrets
import hashlib
import hmac
import json
import time
import qrcode
from typing import Optional
from dotenv import load_dotenv
import os

load_dotenv()

QR_CODE_SECRET = os.getenv("QR_CODE_SECRET", "default_qr_secret_key_change_in_production")
QR_CODE_EXPIRY_SECONDS = int(os.getenv("QR_CODE_EXPIRY_SECONDS", "86400"))


def generate_qrcode_token(data: Optional[str] = None) -> str:
    if data:
        return hashlib.sha256(f"{data}{secrets.token_hex(16)}".encode()).hexdigest()
    return secrets.token_hex(32)


def generate_signed_qrcode_payload(qrcode_token: str) -> str:
    payload = {
        "token": qrcode_token,
        "ts": int(time.time()),
    }
    payload_json = base64.urlsafe_b64encode(json.dumps(payload, separators=(",", ":")).encode()).decode()
    signature = hmac.new(QR_CODE_SECRET.encode(), payload_json.encode(), hashlib.sha256).hexdigest()
    return f"{payload_json}.{signature}"


def verify_signed_qrcode_payload(signed_payload: str) -> dict:
    try:
        parts = signed_payload.split(".")
        if len(parts) != 2:
            return {"valid": False, "error": "invalid_format"}

        payload_json, signature = parts
        expected_sig = hmac.new(QR_CODE_SECRET.encode(), payload_json.encode(), hashlib.sha256).hexdigest()
        if not hmac.compare_digest(signature, expected_sig):
            return {"valid": False, "error": "invalid_signature"}

        payload = json.loads(base64.urlsafe_b64decode(payload_json))
        now = int(time.time())
        if now - payload.get("ts", 0) > QR_CODE_EXPIRY_SECONDS:
            return {"valid": False, "error": "expired"}

        return {"valid": True, "token": payload["token"]}
    except Exception as e:
        return {"valid": False, "error": str(e)}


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

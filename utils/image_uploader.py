"""
utils/image_uploader.py
═══════════════════════════════════════════════════════════════
Casha AI CMO – Image Uploader

Upload gambar lokal ke Cloudinary (primary) atau imgbb (fallback).
Digunakan oleh Instagram Graph API yang membutuhkan URL publik.

Env:
    CLOUDINARY_URL=cloudinary://api_key:api_secret@cloud_name
    IMGBB_API_KEY=...   (fallback, dari https://api.imgbb.com)
═══════════════════════════════════════════════════════════════
"""

from __future__ import annotations

import base64
import io
import os
import tempfile
from pathlib import Path
from typing import List
from urllib.parse import urlparse

import requests

from utils.logger import setup_logger

logger = setup_logger()

IMGBB_UPLOAD_URL = "https://api.imgbb.com/1/upload"
_IG_MAX_WIDTH = 1080  # Instagram recommended width


def _prepare_jpeg(local_path: Path) -> bytes:
    """
    Convert gambar ke JPEG dan resize ke max _IG_MAX_WIDTH.
    Returns JPEG bytes siap upload.
    """
    try:
        from PIL import Image
        img = Image.open(local_path).convert("RGB")
        w, h = img.size
        if w > _IG_MAX_WIDTH:
            new_h = int(h * _IG_MAX_WIDTH / w)
            img = img.resize((_IG_MAX_WIDTH, new_h), Image.LANCZOS)
            logger.info(f"Resized {w}x{h} → {_IG_MAX_WIDTH}x{new_h}")
        buf = io.BytesIO()
        img.save(buf, format="JPEG", quality=92, optimize=True)
        return buf.getvalue()
    except ImportError:
        # Pillow tidak terinstall — upload file asli
        logger.warning("Pillow tidak terinstall, upload file asli tanpa resize")
        return local_path.read_bytes()


def _parse_cloudinary_url() -> tuple[str, str, str] | None:
    """Parse CLOUDINARY_URL env var. Returns (api_key, api_secret, cloud_name) or None."""
    raw = os.getenv("CLOUDINARY_URL", "")
    if not raw.startswith("cloudinary://"):
        return None
    try:
        parsed = urlparse(raw)
        return parsed.username, parsed.password, parsed.hostname
    except Exception:
        return None


def _upload_via_cloudinary(local_path: Path) -> str:
    """Upload to Cloudinary and return secure URL (as JPEG, resized for Instagram)."""
    creds = _parse_cloudinary_url()
    if not creds:
        raise EnvironmentError("CLOUDINARY_URL tidak valid")
    api_key, api_secret, cloud_name = creds
    upload_url = f"https://api.cloudinary.com/v1_1/{cloud_name}/image/upload"
    jpeg_bytes = _prepare_jpeg(local_path)
    fname = local_path.stem + ".jpg"
    import hashlib, time
    ts = int(time.time())
    params = f"timestamp={ts}{api_secret}"
    sig = hashlib.sha1(params.encode()).hexdigest()
    resp = requests.post(
        upload_url,
        files={"file": (fname, jpeg_bytes, "image/jpeg")},
        data={"api_key": api_key, "timestamp": ts, "signature": sig},
        timeout=60,
    )
    if resp.status_code == 400:
        # Fallback: unsigned upload with ml_default preset
        resp = requests.post(
            upload_url,
            files={"file": (fname, jpeg_bytes, "image/jpeg")},
            data={"upload_preset": "ml_default"},
            timeout=60,
        )
    resp.raise_for_status()
    result = resp.json()
    url = result.get("secure_url") or result.get("url")
    if not url:
        raise RuntimeError(f"Cloudinary upload gagal: {result}")
    # Transform URL agar Instagram Graph API bisa crawl:
    # Insert f_jpg,q_95 (convert ke JPEG, kualitas 95%) setelah /upload/
    url = url.replace("/upload/", "/upload/f_jpg,q_95/", 1)
    logger.info(f"Uploaded {local_path.name} → Cloudinary: {url}")
    return url


def _upload_via_imgbb(local_path: Path, expiration: int = 0) -> str:
    """Upload to imgbb and return public URL (as JPEG, resized for Instagram)."""
    api_key = os.getenv("IMGBB_API_KEY")
    if not api_key:
        raise EnvironmentError("IMGBB_API_KEY belum diset di .env")
    jpeg_bytes = _prepare_jpeg(local_path)
    image_data = base64.b64encode(jpeg_bytes).decode("utf-8")
    data: dict = {"key": api_key, "image": image_data}
    if expiration:
        data["expiration"] = expiration
    resp = requests.post(IMGBB_UPLOAD_URL, data=data, timeout=60)
    resp.raise_for_status()
    result = resp.json()
    if not result.get("success"):
        raise RuntimeError(f"imgbb upload gagal: {result}")
    url = result["data"]["url"]
    logger.info(f"Uploaded {local_path.name} → imgbb: {url}")
    return url


def upload_image(local_path: str | Path, expiration: int = 600) -> str:
    """
    Upload satu gambar — coba Cloudinary dulu, fallback ke imgbb.

    Args:
        local_path: Path file gambar lokal (.jpg / .png / .webp)
        expiration: Detik simpan di imgbb jika dipakai (default 600).

    Returns:
        Public URL gambar.

    Raises:
        RuntimeError: Jika kedua provider gagal.
    """
    local_path = Path(local_path)
    if not local_path.exists():
        raise FileNotFoundError(f"File tidak ditemukan: {local_path}")

    # Try imgbb first (Instagram-compatible public URLs)
    if os.getenv("IMGBB_API_KEY"):
        try:
            return _upload_via_imgbb(local_path, expiration=expiration)
        except Exception as e:
            logger.warning(f"imgbb gagal ({e}), fallback ke Cloudinary…")

    # Fallback: Cloudinary
    if _parse_cloudinary_url():
        try:
            return _upload_via_cloudinary(local_path)
        except Exception as e:
            logger.warning(f"Cloudinary gagal ({e})")

    raise RuntimeError("Semua image uploader gagal. Cek IMGBB_API_KEY atau CLOUDINARY_URL di .env")


def upload_images(local_paths: List[str | Path], expiration: int = 600) -> List[str]:
    """
    Upload beberapa gambar secara berurutan.

    Returns:
        List public URLs sesuai urutan input.
    """
    urls = []
    for i, path in enumerate(local_paths, 1):
        logger.info(f"Uploading image {i}/{len(local_paths)}: {Path(path).name}")
        url = upload_image(path, expiration=expiration)
        urls.append(url)
    return urls


"""
SenseNova-U1 inference wrapper.

Two modes:
  - real:  loads SenseNova-U1 from HuggingFace via transformers (requires GPU).
  - mock:  generates a deterministic placeholder PNG from the prompt.

The mock mode lets the whole shorts pipeline run end-to-end on machines
without GPU access, so the slideshow assembly and frontend can be exercised
even when the model itself can't be loaded.
"""

from __future__ import annotations

import hashlib
import io
import os
from dataclasses import dataclass
from typing import Optional

from PIL import Image, ImageDraw, ImageFont


SENSENOVA_MODEL_ID = os.environ.get(
    "SENSENOVA_MODEL_ID", "sensenova/SenseNova-U1-8B-MoT"
)
SENSENOVA_DEVICE = os.environ.get("SENSENOVA_DEVICE", "cuda")
SENSENOVA_FORCE_MOCK = os.environ.get("SENSENOVA_FORCE_MOCK", "0") == "1"


@dataclass
class GenerationResult:
    image_bytes: bytes
    mode: str  # "real" or "mock"
    width: int
    height: int


class SenseNovaRunner:
    """Lazy-loads the SenseNova model on first call.

    If torch/transformers aren't installed, or the load fails, falls back to
    the deterministic mock generator. The /healthz endpoint reports which
    mode is currently active so the orchestrator can show a clear status.
    """

    def __init__(self) -> None:
        self._pipeline = None
        self._mode: str = "mock" if SENSENOVA_FORCE_MOCK else "uninitialized"
        self._load_error: Optional[str] = None

    @property
    def mode(self) -> str:
        return self._mode

    @property
    def load_error(self) -> Optional[str]:
        return self._load_error

    def _try_load_real(self) -> bool:
        if SENSENOVA_FORCE_MOCK:
            return False
        try:
            import torch  # type: ignore
            from transformers import AutoModelForCausalLM, AutoProcessor  # type: ignore
        except Exception as exc:  # noqa: BLE001
            self._load_error = f"torch/transformers unavailable: {exc}"
            return False

        try:
            processor = AutoProcessor.from_pretrained(
                SENSENOVA_MODEL_ID, trust_remote_code=True
            )
            model = AutoModelForCausalLM.from_pretrained(
                SENSENOVA_MODEL_ID,
                trust_remote_code=True,
                torch_dtype=torch.float16,
                device_map=SENSENOVA_DEVICE,
            )
            self._pipeline = (processor, model)
            self._mode = "real"
            return True
        except Exception as exc:  # noqa: BLE001
            self._load_error = f"model load failed: {exc}"
            return False

    def ensure_loaded(self) -> None:
        if self._mode in ("real", "mock"):
            return
        if not self._try_load_real():
            self._mode = "mock"

    def generate(
        self,
        prompt: str,
        width: int = 1080,
        height: int = 1920,
        seed: Optional[int] = None,
    ) -> GenerationResult:
        self.ensure_loaded()

        if self._mode == "real" and self._pipeline is not None:
            return self._generate_real(prompt, width, height, seed)
        return GenerationResult(
            image_bytes=_render_mock(prompt, width, height, seed),
            mode="mock",
            width=width,
            height=height,
        )

    def _generate_real(
        self,
        prompt: str,
        width: int,
        height: int,
        seed: Optional[int],
    ) -> GenerationResult:
        assert self._pipeline is not None
        processor, model = self._pipeline

        # NOTE: The exact call signature for SenseNova-U1 text-to-image is
        # documented in the upstream repo's examples/t2i/inference.py. The
        # snippet below mirrors that flow; adjust if the upstream API shifts.
        inputs = processor(
            text=prompt,
            return_tensors="pt",
            task="text-to-image",
            image_size=(height, width),
        ).to(model.device)

        import torch  # type: ignore

        gen_kwargs = {"max_new_tokens": 1024}
        if seed is not None:
            torch.manual_seed(seed)

        with torch.inference_mode():
            outputs = model.generate(**inputs, **gen_kwargs)

        image: Image.Image = processor.decode_image(outputs)[0]
        image = image.resize((width, height), Image.LANCZOS)

        buf = io.BytesIO()
        image.save(buf, format="PNG")
        return GenerationResult(
            image_bytes=buf.getvalue(), mode="real", width=width, height=height
        )


def _render_mock(prompt: str, width: int, height: int, seed: Optional[int]) -> bytes:
    digest = hashlib.sha256(
        f"{prompt}|{seed if seed is not None else ''}".encode("utf-8")
    ).digest()
    c1 = (digest[0], digest[1], digest[2])
    c2 = (digest[3], digest[4], digest[5])

    img = Image.new("RGB", (width, height), c1)
    draw = ImageDraw.Draw(img)

    for y in range(height):
        t = y / max(1, height - 1)
        r = int(c1[0] * (1 - t) + c2[0] * t)
        g = int(c1[1] * (1 - t) + c2[1] * t)
        b = int(c1[2] * (1 - t) + c2[2] * t)
        draw.line([(0, y), (width, y)], fill=(r, g, b))

    overlay_w = width - 80
    overlay_h = 360
    overlay_x = 40
    overlay_y = height // 2 - overlay_h // 2
    draw.rectangle(
        [(overlay_x, overlay_y), (overlay_x + overlay_w, overlay_y + overlay_h)],
        fill=(8, 12, 24),
        outline=(255, 255, 255),
        width=3,
    )

    font = _load_font(48)
    small = _load_font(28)
    draw.text(
        (overlay_x + 32, overlay_y + 32),
        "[ SENSENOVA-U1 MOCK ]",
        fill=(255, 255, 255),
        font=small,
    )
    _wrap_text(
        draw,
        prompt[:240],
        (overlay_x + 32, overlay_y + 88),
        overlay_w - 64,
        font,
        fill=(220, 230, 255),
    )

    buf = io.BytesIO()
    img.save(buf, format="PNG")
    return buf.getvalue()


def _load_font(size: int) -> ImageFont.ImageFont:
    candidates = [
        "/usr/share/fonts/truetype/noto/NotoSansCJK-Regular.ttc",
        "/usr/share/fonts/truetype/noto/NotoSansKR-Regular.otf",
        "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
    ]
    for path in candidates:
        if os.path.exists(path):
            try:
                return ImageFont.truetype(path, size)
            except Exception:  # noqa: BLE001
                continue
    return ImageFont.load_default()


def _wrap_text(
    draw: ImageDraw.ImageDraw,
    text: str,
    xy: tuple[int, int],
    max_width: int,
    font: ImageFont.ImageFont,
    fill: tuple[int, int, int],
) -> None:
    words = text.split()
    if not words:
        return
    line = words[0]
    x, y = xy
    line_height = font.size + 8 if hasattr(font, "size") else 32
    for word in words[1:]:
        candidate = f"{line} {word}"
        bbox = draw.textbbox((0, 0), candidate, font=font)
        if bbox[2] - bbox[0] > max_width:
            draw.text((x, y), line, fill=fill, font=font)
            y += line_height
            line = word
        else:
            line = candidate
    draw.text((x, y), line, fill=fill, font=font)

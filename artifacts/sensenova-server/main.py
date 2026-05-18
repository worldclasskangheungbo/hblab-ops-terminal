"""FastAPI front-end for the SenseNova-U1 image generator."""

from __future__ import annotations

import base64
import os
from typing import Optional

from fastapi import FastAPI, HTTPException
from fastapi.responses import Response
from pydantic import BaseModel, Field

from inference import SenseNovaRunner


app = FastAPI(title="SenseNova-U1 Inference Server", version="0.1.0")
runner = SenseNovaRunner()


class GenerateRequest(BaseModel):
    prompt: str = Field(..., min_length=1, max_length=4000)
    width: int = Field(default=1080, ge=256, le=2048)
    height: int = Field(default=1920, ge=256, le=2560)
    seed: Optional[int] = Field(default=None, ge=0)
    return_format: str = Field(default="base64", pattern="^(base64|png)$")


class GenerateResponse(BaseModel):
    mode: str
    width: int
    height: int
    image_base64: Optional[str] = None


@app.get("/healthz")
def healthz() -> dict:
    runner.ensure_loaded()
    return {
        "ok": True,
        "mode": runner.mode,
        "model_id": os.environ.get("SENSENOVA_MODEL_ID", "sensenova/SenseNova-U1-8B-MoT"),
        "load_error": runner.load_error,
    }


@app.post("/v1/images/generate", response_model=None)
def generate(req: GenerateRequest):
    try:
        result = runner.generate(
            prompt=req.prompt,
            width=req.width,
            height=req.height,
            seed=req.seed,
        )
    except Exception as exc:  # noqa: BLE001
        raise HTTPException(status_code=500, detail=str(exc)[:300]) from exc

    if req.return_format == "png":
        return Response(content=result.image_bytes, media_type="image/png")

    return GenerateResponse(
        mode=result.mode,
        width=result.width,
        height=result.height,
        image_base64=base64.b64encode(result.image_bytes).decode("ascii"),
    )


if __name__ == "__main__":
    import uvicorn

    port = int(os.environ.get("PORT", "8090"))
    uvicorn.run("main:app", host="0.0.0.0", port=port, reload=False)

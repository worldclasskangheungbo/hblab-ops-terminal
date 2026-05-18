# sensenova-server

FastAPI wrapper around [SenseNova-U1](https://github.com/OpenSenseNova/SenseNova-U1)
for text-to-image generation. Used by `artifacts/shorts-studio` to produce
scene images for short-form videos.

## Modes

- **real** — loads `sensenova/SenseNova-U1-8B-MoT` via `transformers`. Requires
  CUDA GPU with ~16GB+ VRAM. Triggered automatically when torch + transformers
  are importable and the model load succeeds.
- **mock** — deterministic gradient + prompt overlay PNG. Used automatically
  when no GPU stack is available, or forced via `SENSENOVA_FORCE_MOCK=1`. The
  shorts pipeline runs end-to-end in this mode for development.

## Run

```bash
cd artifacts/sensenova-server
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
# Optional, only on a GPU box:
# pip install torch==2.4.0 transformers==4.45.0 accelerate==0.34.0
PORT=8090 python main.py
```

## Endpoints

- `GET /healthz` — reports the active `mode` and any load error.
- `POST /v1/images/generate` — body `{ prompt, width, height, seed?,
  return_format }`. `return_format=base64` (default) returns JSON with
  `image_base64`; `return_format=png` streams the raw PNG.

## Environment

| Variable | Default | Description |
|---|---|---|
| `PORT` | `8090` | HTTP port |
| `SENSENOVA_MODEL_ID` | `sensenova/SenseNova-U1-8B-MoT` | HF repo id |
| `SENSENOVA_DEVICE` | `cuda` | `device_map` passed to `from_pretrained` |
| `SENSENOVA_FORCE_MOCK` | `0` | Set to `1` to skip the GPU load attempt |

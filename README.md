# SD Fine-Tune Desktop App

A desktop application for fine-tuning Stable Diffusion models using `.safetensors` base models and image-prompt pairs.

---

## Prerequisites

| Tool | Version | Notes |
|------|---------|-------|
| **Node.js** | ≥ 18 | https://nodejs.org |
| **Python** | ≥ 3.10 | https://python.org |
| **npm** | ≥ 9 | Bundled with Node.js |

For GPU-accelerated training:
- NVIDIA GPU with CUDA 11.8+ or CUDA 12.x
- AMD GPU with ROCm (Linux only)

---

## Quick Start

### macOS / Linux
```bash
chmod +x run.sh
./run.sh setup    # First time only
./run.sh          # Launch app
```

### Windows
```bat
run.bat setup     REM First time only
run.bat           REM Launch app
```

---

## Installing ML Training Libraries

By default, the app runs in **simulation mode** (safe to test UI without a GPU).  
To enable real training, activate the virtual environment and install the ML stack:

```bash
# macOS / Linux
source venv/bin/activate

# Windows
venv\Scripts\activate

# Then install — choose the right torch for your hardware:
# CUDA 12.1 (most NVIDIA GPUs):
pip install torch torchvision --index-url https://download.pytorch.org/whl/cu121
pip install diffusers transformers accelerate safetensors Pillow
```

See https://pytorch.org/get-started for platform-specific torch install commands.

---

## Dataset Format

Organize your training data as a flat directory with matching `.png` / `.jpg` and `.txt` pairs:

```
dataset/
├── image_001.png
├── image_001.txt      ← prompt for image_001.png
├── image_002.jpg
├── image_002.txt
└── ...
```

The `.txt` file should contain a single descriptive prompt, e.g.:
```
a photo of a tabby cat sitting on a windowsill, soft afternoon light, shallow depth of field
```

---

## Safety Validation

Every `.safetensors` file is scanned before training begins:

1. **File signature** — must be a valid safetensors header
2. **Header JSON** — validated for structure; no executable content allowed
3. **Pickle scan** — data region is scanned for pickle/PyTorch magic bytes (the primary malware vector for ML models)
4. **Dtype enforcement** — only numeric dtypes allowed (F32, F16, BF16, etc.)
5. **Shape/offset consistency** — offsets must not exceed file boundaries
6. **SHA-256 checksum** — computed for integrity logging

Models failing any check are **blocked** from training.

---

## Network Monitor

Click **Monitor → Open Monitor** to start a lightweight HTTP server.  
Any device on your local network can visit the URL (e.g., `http://192.168.1.x:8765`) to watch:

- Live epoch / step progress bar
- Real-time loss values
- Scrollable training log
- Abort button

The monitor server runs independently of the main UI.

---

## Architecture

```
sd_finetune/
├── main.js              Electron main process (window + Python lifecycle)
├── preload.js           Electron context bridge (secure IPC)
├── frontend/
│   ├── index.html       App UI
│   ├── style.css        Styling
│   └── app.js           UI logic + API calls
├── backend/
│   ├── server.py        Flask REST API (localhost:7860)
│   └── trainer.py       Safetensor validation + training logic
├── requirements.txt     Python dependencies
├── package.json         Node / Electron config
├── run.sh               Unix launcher
└── run.bat              Windows launcher
```

---

## Hyperparameters

| Parameter | Default | Notes |
|-----------|---------|-------|
| Epochs | 10 | Full passes over dataset |
| Batch size | 1 | Increase for multi-GPU or high-VRAM setups |
| Learning rate | 1e-5 | AdamW; cosine schedule with 100 warmup steps |
| Save every N epochs | 1 | UNet checkpoint cadence |
| Mixed precision | FP16 | Use FP32 for CPU-only training |

---

## License

MIT

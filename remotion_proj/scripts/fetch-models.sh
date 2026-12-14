#!/bin/bash
# fetch-models.sh — Download the Kokoro TTS model files (not committed to git).
# Usage: bash scripts/fetch-models.sh [fp16|fp32|int8]
# Default: fp16 (156 MB) — 164 MB fp16 model, near-lossless (0.999 correlation).
set -e

MODE="${1:-fp16}"
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
MODELS_DIR="$ROOT/models"
mkdir -p "$MODELS_DIR"

VOICES_URL="https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.1/voices-v1.0.bin"
BASE_URL="https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.1"

case "$MODE" in
  fp16)
    MODEL_URL="$BASE_URL/kokoro-v1.0.fp16.onnx"
    MODEL_FILE="kokoro-v1.0.fp16.onnx"
    ;;
  fp32)
    MODEL_URL="$BASE_URL/kokoro-v1.0.onnx"
    MODEL_FILE="kokoro-v1.0.onnx"
    ;;
  int8)
    MODEL_URL="$BASE_URL/kokoro-v1.0.int8.onnx"
    MODEL_FILE="kokoro-v1.0.int8.onnx"
    ;;
  *)
    echo "Unknown precision: $MODE (use fp16|fp32|int8)" >&2
    exit 1
    ;;
esac

echo "Downloading voices-v1.0.bin (27 MB)..."
if [ -s "$MODELS_DIR/voices-v1.0.bin" ]; then
  echo "  already present, skipping"
else
  curl -L --fail --retry 3 -o "$MODELS_DIR/voices-v1.0.bin" "$VOICES_URL"
fi

echo "Downloading $MODEL_FILE ..."
if [ -s "$MODELS_DIR/$MODEL_FILE" ]; then
  echo "  already present, skipping"
else
  curl -L --fail --retry 3 -o "$MODELS_DIR/$MODEL_FILE" "$MODEL_URL"
fi

echo "Model files ready in $MODELS_DIR:"
ls -lh "$MODELS_DIR"

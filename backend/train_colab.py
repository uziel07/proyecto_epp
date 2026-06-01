"""
=== INSTRUCCIONES PARA ENTRENAR EN GOOGLE COLAB ===

1. Sube la carpeta 'dataset/' (completa) a tu Google Drive
2. Crea un nuevo notebook en https://colab.research.google.com
3. Copia y pega este código en una celda y ejecútala
4. Al terminar, descarga 'best.pt' y reemplaza el de tu proyecto

Alternativa rápida - abre este enlace directamente:
https://colab.research.google.com/#create=true
"""

# ============================================================
# CÓDIGO PARA COLAB - Cópialo en una celda
# ============================================================

"""
# 1. Montar Google Drive y preparar entorno
from google.colab import drive
drive.mount('/content/drive')

import zipfile, os

# Sube dataset.zip a tu Drive o directamente a Colab
# Si lo subiste a Drive:
!cp /content/drive/MyDrive/dataset.zip /content/
with zipfile.ZipFile('/content/dataset.zip', 'r') as zip_ref:
    zip_ref.extractall('/content/dataset')

# 2. Instalar ultralytics
!pip install ultralytics -q

# 3. Entrenar con GPU
from ultralytics import YOLO

model = YOLO('yolov8n.pt')  # ~6M params, ideal para Colab gratis

results = model.train(
    data='/content/dataset/data.yaml',
    epochs=100,
    imgsz=800,
    batch=16,           # GPU permite batch más grande
    patience=30,
    device='cuda',       # GPU de Colab
    project='/content/training',
    name='cascos_colab',
    exist_ok=True,
    seed=42,
    cos_lr=True,
    lr0=0.01,
    lrf=0.001,
    warmup_epochs=5,
    augment=True,
    hsv_h=0.015,
    hsv_s=0.7,
    hsv_v=0.4,
    degrees=10.0,
    translate=0.1,
    scale=0.5,
    shear=2.0,
    flipud=0.5,
    fliplr=0.5,
    mosaic=1.0,
    mixup=0.2,
    copy_paste=0.1,
    workers=4,
)

# 4. Descargar el modelo entrenado
from google.colab import files
files.download('/content/training/cascos_colab/weights/best.pt')

print("Listo! Coloca el best.pt descargado en backend/best.pt")
"""

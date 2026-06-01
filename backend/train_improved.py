from pathlib import Path
from ultralytics import YOLO

BASE_DIR = Path(__file__).resolve().parent
DATA_YAML = BASE_DIR / "dataset" / "data.yaml"
LAST_PT = BASE_DIR / "training" / "cascos_run1" / "weights" / "last.pt"

if LAST_PT.exists():
    print(f"Reanudando entrenamiento desde: {LAST_PT}")
    model = YOLO(str(LAST_PT))
    model.train(
        resume=True,
        epochs=100,
    )
else:
    print("No se encontró last.pt, empezando desde yolov8n.pt")
    model = YOLO("yolov8n.pt")
    results = model.train(
        data=str(DATA_YAML),
        epochs=100,
        imgsz=800,
        batch=8,
        patience=30,
        device="cpu",
        project=str(BASE_DIR / "training"),
        name="cascos_run1",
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
        perspective=0.0,
        flipud=0.5,
        fliplr=0.5,
        mosaic=1.0,
        mixup=0.2,
        copy_paste=0.1,
    )

print("Entrenamiento completado!")

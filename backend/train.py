from ultralytics import YOLO

model = YOLO("yolov8n.pt")

results = model.train(
    data=r"C:\Users\nomad\OneDrive\Escritorio\proyecto_epp\backend\dataset\data.yaml",
    epochs=100,
    imgsz=640,
    batch=8,
    patience=20,
    device="cpu",
    project=r"C:\Users\nomad\OneDrive\Escritorio\proyecto_epp\backend\training",
    name="cascos_run1",
    exist_ok=True,
    seed=42,
)

print("Training complete! Best model saved at:", results.save_dir / "weights" / "best.pt")

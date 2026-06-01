from pathlib import Path

import cv2
import numpy as np
from ultralytics import YOLO


class YOLOService:
    def __init__(self, model_path: str | None = None):
        backend_dir = Path(__file__).resolve().parents[1]
        custom_model = backend_dir / "best.pt"
        default_model = "yolov8n.pt"

        if model_path:
            self.model_path = Path(model_path)
        elif custom_model.exists():
            self.model_path = custom_model
        else:
            self.model_path = default_model

        print(f"Cargando modelo YOLO desde: {self.model_path}")
        try:
            self.model = YOLO(str(self.model_path))
        except Exception as e:
            print(f"Error cargando el modelo: {e}")
            self.model = None

    def detect(self, image_bytes: bytes):
        if self.model is None:
            return []

        try:
            np_arr = np.frombuffer(image_bytes, np.uint8)
            image = cv2.imdecode(np_arr, cv2.IMREAD_COLOR)
            if image is None:
                return []

            results = self.model.predict(image, verbose=False, conf=0.5)
            detections = []

            for result in results:
                names = result.names
                for box in result.boxes:
                    cls_id = int(box.cls[0])
                    conf = float(box.conf[0])
                    coords = box.xyxy[0].tolist()
                    detections.append({
                        "class_id": cls_id,
                        "class_name": names.get(cls_id, str(cls_id)),
                        "confidence": conf,
                        "x1": coords[0],
                        "y1": coords[1],
                        "x2": coords[2],
                        "y2": coords[3],
                    })

            return detections
        except Exception as e:
            print(f"Error durante la detección: {e}")
            return []

    def detect_people(self, image_bytes: bytes):
        raw = self.detect(image_bytes)

        people = []
        for d in raw:
            cls = d["class_name"].lower()
            if cls == "helmet":
                people.append({
                    "box": [d["x1"], d["y1"], d["x2"], d["y2"]],
                    "status": "Con Casco",
                    "confidence": d["confidence"],
                })
            elif cls == "head":
                people.append({
                    "box": [d["x1"], d["y1"], d["x2"], d["y2"]],
                    "status": "Sin Casco",
                    "confidence": d["confidence"],
                })

        return raw, people


yolo_service = YOLOService()

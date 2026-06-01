from fastapi import APIRouter, File, UploadFile

from models.detection import DetectionResponse
from services.yolo_service import yolo_service

router = APIRouter(tags=["detection"])


@router.post("/detect", response_model=DetectionResponse)
async def detect(file: UploadFile = File(...)):
    image_bytes = await file.read()
    raw_detections, people = yolo_service.detect_people(image_bytes)
    with_helmet = sum(1 for p in people if p["status"] == "Con Casco")
    without_helmet = sum(1 for p in people if p["status"] == "Sin Casco")
    return {
        "success": True,
        "detections": raw_detections,
        "people": people,
        "count": len(raw_detections),
        "count_with_helmet": with_helmet,
        "count_without_helmet": without_helmet,
    }

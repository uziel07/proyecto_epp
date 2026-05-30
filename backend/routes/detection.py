from fastapi import APIRouter, File, UploadFile

from models.detection import DetectionResponse
from services.yolo_service import yolo_service

router = APIRouter(tags=["detection"])


@router.post("/detect", response_model=DetectionResponse)
async def detect(file: UploadFile = File(...)):
    image_bytes = await file.read()
    detections = yolo_service.detect(image_bytes)
    return {"success": True, "detections": detections, "count": len(detections)}

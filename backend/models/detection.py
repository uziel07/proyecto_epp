from pydantic import BaseModel


class Detection(BaseModel):
    class_id: int
    class_name: str
    confidence: float
    x1: float
    y1: float
    x2: float
    y2: float


class PersonDetection(BaseModel):
    box: list[float]
    status: str
    confidence: float


class DetectionResponse(BaseModel):
    success: bool
    detections: list[Detection]
    people: list[PersonDetection]
    count: int
    count_with_helmet: int
    count_without_helmet: int

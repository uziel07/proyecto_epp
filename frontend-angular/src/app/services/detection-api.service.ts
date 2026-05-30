import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface Detection {
  class_id: number;
  class_name: string;
  confidence: number;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

export interface DetectionResponse {
  success: boolean;
  detections: Detection[];
  count: number;
}

@Injectable({ providedIn: 'root' })
export class DetectionApiService {
  private readonly baseUrl = 'http://localhost:8000/api';

  constructor(private http: HttpClient) {}

  detect(frame: Blob): Observable<DetectionResponse> {
    const formData = new FormData();
    formData.append('file', frame, 'frame.jpg');
    return this.http.post<DetectionResponse>(`${this.baseUrl}/detect`, formData);
  }
}

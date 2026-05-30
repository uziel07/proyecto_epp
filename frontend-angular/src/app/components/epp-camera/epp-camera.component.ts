import { Component, ElementRef, OnDestroy, ViewChild, AfterViewInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DetectionApiService, Detection } from '../../services/detection-api.service';

@Component({
  selector: 'app-epp-camera',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="camera-container">
      <div class="video-wrapper">
        <video #video autoplay playsinline muted></video>
        <canvas #canvasOverlay></canvas>
        
        <div class="status-overlay" [class.active]="hasHelmetAlert">
          <span *ngIf="hasHelmetAlert">⚠️ ALERTA: PERSONA SIN CASCO</span>
          <span *ngIf="!hasHelmetAlert && stream" class="safe">✅ ÁREA SEGURA</span>
        </div>
      </div>

      <div class="controls">
        <button (click)="startCamera()" *ngIf="!stream" class="btn-start">
          Iniciar Cámara
        </button>
        <button (click)="stopCamera()" *ngIf="stream" class="btn-stop">
          Detener Cámara
        </button>
      </div>

      <div class="detections-list" *ngIf="detections.length > 0">
        <h3>Detecciones:</h3>
        <ul>
          <li *ngFor="let d of detections">
            <span class="class-name">{{ d.class_name }}</span>: 
            <span class="confidence">{{ (d.confidence * 100).toFixed(1) }}%</span>
          </li>
        </ul>
      </div>
    </div>
    <canvas #hiddenCanvas hidden></canvas>
  `,
  styles: [`
    .camera-container {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 20px;
      font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
      padding: 20px;
    }
    .video-wrapper {
      position: relative;
      border-radius: 12px;
      overflow: hidden;
      box-shadow: 0 10px 25px rgba(0,0,0,0.2);
      background: #000;
      width: 640px;
      height: 480px;
    }
    video {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
    canvas#canvasOverlay {
      position: absolute;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      pointer-events: none;
    }
    .status-overlay {
      position: absolute;
      top: 20px;
      left: 50%;
      transform: translateX(-50%);
      padding: 10px 20px;
      border-radius: 50px;
      font-weight: bold;
      font-size: 1.2rem;
      background: rgba(0,0,0,0.6);
      color: white;
      transition: all 0.3s ease;
      opacity: 0;
    }
    .status-overlay.active {
      opacity: 1;
      background: rgba(220, 38, 38, 0.9);
      animation: pulse 1.5s infinite;
    }
    .status-overlay .safe {
      color: #4ade80;
      opacity: 1;
    }
    .controls {
      display: flex;
      gap: 15px;
    }
    button {
      padding: 12px 24px;
      border-radius: 8px;
      border: none;
      font-weight: 600;
      cursor: pointer;
      transition: all 0.2s;
    }
    .btn-start { background: #2563eb; color: white; }
    .btn-start:hover { background: #1d4ed8; }
    .btn-stop { background: #dc2626; color: white; }
    .btn-stop:hover { background: #b91c1c; }
    
    .detections-list {
      width: 100%;
      max-width: 640px;
      background: #f8fafc;
      padding: 15px;
      border-radius: 8px;
      border: 1px solid #e2e8f0;
    }
    .class-name { font-weight: bold; color: #1e293b; }
    .confidence { color: #64748b; }

    @keyframes pulse {
      0% { transform: translateX(-50%) scale(1); }
      50% { transform: translateX(-50%) scale(1.05); }
      100% { transform: translateX(-50%) scale(1); }
    }
  `]
})
export class EppCameraComponent implements OnDestroy, AfterViewInit {
  @ViewChild('video') videoRef!: ElementRef<HTMLVideoElement>;
  @ViewChild('canvasOverlay') overlayRef!: ElementRef<HTMLCanvasElement>;
  @ViewChild('hiddenCanvas') hiddenCanvasRef!: ElementRef<HTMLCanvasElement>;

  detections: Detection[] = [];
  hasHelmetAlert = false;
  stream?: MediaStream;
  private timerId?: any;
  private isProcessing = false;

  constructor(private api: DetectionApiService) {}

  ngAfterViewInit() {
    this.initOverlay();
  }

  private initOverlay() {
    const canvas = this.overlayRef.nativeElement;
    canvas.width = 640;
    canvas.height = 480;
  }

  async startCamera() {
    try {
      this.stream = await navigator.mediaDevices.getUserMedia({ 
        video: { width: 640, height: 480 } 
      });
      this.videoRef.nativeElement.srcObject = this.stream;
      
      // Procesar cada 500ms para tiempo real fluido
      this.timerId = setInterval(() => this.captureAndSend(), 500);
    } catch (err) {
      console.error("Error al acceder a la cámara:", err);
      alert("No se pudo acceder a la cámara");
    }
  }

  stopCamera() {
    if (this.timerId) {
      clearInterval(this.timerId);
      this.timerId = null;
    }
    if (this.stream) {
      this.stream.getTracks().forEach(track => track.stop());
      this.stream = undefined;
    }
    this.detections = [];
    this.hasHelmetAlert = false;
    this.clearOverlay();
  }

  private captureAndSend() {
    if (this.isProcessing || !this.stream) return;

    const video = this.videoRef.nativeElement;
    const canvas = this.hiddenCanvasRef.nativeElement;
    
    if (video.readyState !== video.HAVE_ENOUGH_DATA) return;

    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.drawImage(video, 0, 0);
    
    this.isProcessing = true;
    canvas.toBlob((blob) => {
      if (blob) {
        this.api.detect(blob).subscribe({
          next: (res) => {
            this.detections = res.detections;
            this.drawDetections();
            this.checkAlerts();
            this.isProcessing = false;
          },
          error: (err) => {
            console.error("Error en detección:", err);
            this.isProcessing = false;
          }
        });
      } else {
        this.isProcessing = false;
      }
    }, 'image/jpeg', 0.7);
  }

  private drawDetections() {
    const canvas = this.overlayRef.nativeElement;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    this.detections.forEach(det => {
      const color = this.getColorForClass(det.class_name);
      
      // Dibujar caja
      ctx.strokeStyle = color;
      ctx.lineWidth = 3;
      ctx.strokeRect(det.x1, det.y1, det.x2 - det.x1, det.y2 - det.y1);

      // Dibujar etiqueta
      ctx.fillStyle = color;
      const label = `${det.class_name} ${Math.round(det.confidence * 100)}%`;
      const labelWidth = ctx.measureText(label).width;
      ctx.fillRect(det.x1, det.y1 - 25, labelWidth + 10, 25);
      
      ctx.fillStyle = 'white';
      ctx.font = '16px Arial';
      ctx.fillText(label, det.x1 + 5, det.y1 - 7);
    });
  }

  private getColorForClass(className: string): string {
    const name = className.toLowerCase();
    if (name.includes('helmet') || name.includes('casco')) return '#4ade80'; // Verde
    if (name.includes('vest') || name.includes('chaleco')) return '#fbbf24'; // Amarillo
    if (name.includes('person') || name.includes('persona')) return '#ef4444'; // Rojo
    return '#3b82f6'; // Azul por defecto
  }

  private checkAlerts() {
    const hasPerson = this.detections.some(d => d.class_name.toLowerCase().includes('person'));
    const hasHelmet = this.detections.some(d => d.class_name.toLowerCase().includes('helmet') || d.class_name.toLowerCase().includes('casco'));
    
    // Alerta si hay una persona pero no hay casco
    this.hasHelmetAlert = hasPerson && !hasHelmet;
  }

  private clearOverlay() {
    const canvas = this.overlayRef.nativeElement;
    const ctx = canvas.getContext('2d');
    if (ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
  }

  ngOnDestroy() {
    this.stopCamera();
  }
}

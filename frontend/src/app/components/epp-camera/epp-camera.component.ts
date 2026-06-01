import { Component, ElementRef, OnDestroy, ViewChild, AfterViewInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DetectionApiService, PersonDetection } from '../../services/detection-api.service';

type Mode = 'camera' | 'video';

@Component({
  selector: 'app-epp-camera',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="camera-container">
      <div class="tabs">
        <button [class.active]="mode==='camera'" (click)="switchMode('camera')" class="tab">
          📷 Cámara en Vivo
        </button>
        <button [class.active]="mode==='video'" (click)="switchMode('video')" class="tab">
          🎬 Subir Video
        </button>
      </div>

      <div class="video-wrapper">
        <video #video playsinline muted></video>
        <canvas #canvasOverlay class="overlay-canvas"></canvas>

        <div class="status-overlay" [class.active]="hasHelmetAlert">
          <span *ngIf="hasHelmetAlert">⚠️ ALERTA: PERSONA SIN CASCO</span>
          <span *ngIf="!hasHelmetAlert && isActive" class="safe">✅ ÁREA SEGURA</span>
        </div>

        <div class="placeholder" *ngIf="mode==='video' && !videoFile">
          <span>📁 Selecciona un archivo de video</span>
        </div>
      </div>

      <div class="controls" *ngIf="mode==='camera'">
        <button (click)="startCamera()" *ngIf="!stream" class="btn btn-start">Iniciar Cámara</button>
        <button (click)="stopCamera()" *ngIf="stream" class="btn btn-stop">Detener Cámara</button>
      </div>

      <div class="controls" *ngIf="mode==='video'">
        <ng-container *ngIf="!videoFile">
          <label for="videoInput" class="btn btn-start">📁 Seleccionar Video</label>
          <input id="videoInput" type="file" accept="video/*" (change)="onVideoSelected($event)" hidden>
        </ng-container>
        <div *ngIf="videoFile" class="video-controls">
          <span class="file-name">{{ videoFile.name }}</span>
          <div class="video-buttons">
            <button (click)="playVideo()" *ngIf="!isVideoPlaying" class="btn btn-start">▶ Reproducir</button>
            <button (click)="pauseVideo()" *ngIf="isVideoPlaying" class="btn btn-pause">⏸ Pausar</button>
            <button (click)="stopVideo()" class="btn btn-stop">⏹ Detener</button>
            <button (click)="resetVideo()" class="btn btn-reset">✕ Cerrar</button>
          </div>
        </div>
      </div>

      <div class="counters" *ngIf="countWithHelmet + countWithoutHelmet > 0">
        <div class="counter counter-safe">
          <span>🟢 Con Casco</span>
          <span class="count">{{ countWithHelmet }}</span>
        </div>
        <div class="counter counter-danger">
          <span>🔴 Sin Casco</span>
          <span class="count">{{ countWithoutHelmet }}</span>
        </div>
        <div class="counter counter-total">
          <span>👤 Total</span>
          <span class="count">{{ countWithHelmet + countWithoutHelmet }}</span>
        </div>
      </div>
    </div>
    <canvas #hiddenCanvas hidden></canvas>
  `,
  styles: [`
    .camera-container {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 16px;
      padding: 20px;
      font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
    }
    .tabs { display: flex; gap: 8px; }
    .tab {
      padding: 10px 28px;
      border: 2px solid #e2e8f0;
      border-radius: 8px;
      background: #f8fafc;
      cursor: pointer;
      font-size: 1rem;
      font-weight: 600;
      transition: all .2s;
    }
    .tab.active { background: #2563eb; color: #fff; border-color: #2563eb; }
    .video-wrapper {
      position: relative;
      border-radius: 12px;
      overflow: hidden;
      box-shadow: 0 10px 25px rgba(0,0,0,.2);
      background: #000;
      width: 640px;
      height: 480px;
    }
    video { width: 100%; height: 100%; object-fit: contain; background: #000; }
    .overlay-canvas {
      position: absolute; top: 0; left: 0; width: 100%; height: 100%; pointer-events: none;
    }
    .status-overlay {
      position: absolute; top: 16px; left: 50%; transform: translateX(-50%);
      padding: 8px 20px; border-radius: 50px; font-weight: bold; font-size: 1.1rem;
      background: rgba(0,0,0,.6); color: #fff; transition: all .3s ease;
      opacity: 0; white-space: nowrap; z-index: 10;
    }
    .status-overlay.active { opacity: 1; background: rgba(220,38,38,.9); animation: pulse 1.5s infinite; }
    .status-overlay .safe { color: #4ade80; opacity: 1; }
    .placeholder {
      position: absolute; inset: 0; display: flex; align-items: center; justify-content: center;
      color: #94a3b8; font-size: 1.1rem; background: rgba(0,0,0,.5);
    }
    .controls { display: flex; gap: 10px; align-items: center; flex-wrap: wrap; justify-content: center; }
    .video-controls { display: flex; gap: 10px; align-items: center; flex-wrap: wrap; justify-content: center; }
    .file-name { color: #64748b; font-size: .85rem; max-width: 180px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .video-buttons { display: flex; gap: 6px; }
    .btn {
      padding: 10px 22px; border-radius: 8px; border: none; font-weight: 600;
      cursor: pointer; transition: all .2s; font-size: .95rem;
    }
    .btn-start { background: #2563eb; color: #fff; }
    .btn-start:hover { background: #1d4ed8; }
    .btn-stop { background: #dc2626; color: #fff; }
    .btn-stop:hover { background: #b91c1c; }
    .btn-pause { background: #f59e0b; color: #fff; }
    .btn-pause:hover { background: #d97706; }
    .btn-reset { background: #64748b; color: #fff; }
    .btn-reset:hover { background: #475569; }
    label.btn { display: inline-block; }
    input[type="file"] { display: none; }
    .counters { display: flex; gap: 12px; width: 100%; max-width: 640px; }
    .counter {
      flex: 1; padding: 12px 16px; border-radius: 8px; font-weight: bold; font-size: 1rem;
      display: flex; flex-direction: column; align-items: center; gap: 4px;
    }
    .counter-safe { background: #f0fdf4; border: 2px solid #4ade80; color: #166534; }
    .counter-danger { background: #fef2f2; border: 2px solid #ef4444; color: #991b1b; }
    .counter-total { background: #f8fafc; border: 2px solid #94a3b8; color: #1e293b; }
    .count { font-size: 1.8rem; }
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

  mode: Mode = 'camera';

  stream?: MediaStream;

  videoFile: File | null = null;
  private videoUrl: string | null = null;
  isVideoPlaying = false;

  people: PersonDetection[] = [];
  hasHelmetAlert = false;
  isActive = false;
  countWithHelmet = 0;
  countWithoutHelmet = 0;

  private timerId?: any;
  private isProcessing = false;

  constructor(private api: DetectionApiService) {}

  ngAfterViewInit() {
    const c = this.overlayRef.nativeElement;
    c.width = 640;
    c.height = 480;
  }

  switchMode(mode: Mode) {
    if (mode === this.mode) return;
    this.stopAll();
    this.mode = mode;
  }

  private stopAll() {
    this.stopProcessing();
    if (this.stream) {
      this.stream.getTracks().forEach(t => t.stop());
      this.stream = undefined;
    }
    this.cleanupVideo();
    this.isActive = false;
    this.people = [];
    this.hasHelmetAlert = false;
    this.countWithHelmet = 0;
    this.countWithoutHelmet = 0;
    this.clearOverlay();
    const v = this.videoRef.nativeElement;
    v.srcObject = null;
    v.src = '';
  }

  // ── Camera ──

  async startCamera() {
    try {
      this.stream = await navigator.mediaDevices.getUserMedia({
        video: { width: 640, height: 480 }
      });
      const v = this.videoRef.nativeElement;
      v.srcObject = this.stream;
      await v.play();
      this.isActive = true;
      this.startProcessing();
    } catch (err) {
      console.error('Error cámara:', err);
      alert('No se pudo acceder a la cámara');
    }
  }

  stopCamera() {
    if (this.stream) {
      this.stream.getTracks().forEach(t => t.stop());
      this.stream = undefined;
    }
    this.isActive = false;
    this.stopProcessing();
    this.people = [];
    this.hasHelmetAlert = false;
    this.countWithHelmet = 0;
    this.countWithoutHelmet = 0;
    this.clearOverlay();
    this.videoRef.nativeElement.srcObject = null;
  }

  // ── Video ──

  onVideoSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    if (!input.files?.length) return;

    this.videoFile = input.files[0];
    if (this.videoUrl) URL.revokeObjectURL(this.videoUrl);
    this.videoUrl = URL.createObjectURL(this.videoFile);

    const v = this.videoRef.nativeElement;
    v.src = this.videoUrl;
    v.load();

    this.people = [];
    this.hasHelmetAlert = false;
    this.countWithHelmet = 0;
    this.countWithoutHelmet = 0;
    this.clearOverlay();
  }

  playVideo() {
    this.videoRef.nativeElement.play().then(() => {
      this.isVideoPlaying = true;
      this.isActive = true;
      this.startProcessing();
    }).catch(err => console.error('Error al reproducir:', err));
  }

  pauseVideo() {
    this.videoRef.nativeElement.pause();
    this.isVideoPlaying = false;
    this.isActive = false;
    this.stopProcessing();
  }

  stopVideo() {
    this.stopProcessing();
    const v = this.videoRef.nativeElement;
    v.pause();
    v.currentTime = 0;
    this.isVideoPlaying = false;
    this.isActive = false;
    this.people = [];
    this.hasHelmetAlert = false;
    this.countWithHelmet = 0;
    this.countWithoutHelmet = 0;
    this.clearOverlay();
  }

  resetVideo() {
    this.stopVideo();
    this.cleanupVideo();
  }

  private cleanupVideo() {
    if (this.videoUrl) {
      URL.revokeObjectURL(this.videoUrl);
      this.videoUrl = null;
    }
    this.videoFile = null;
    this.videoRef.nativeElement.src = '';
  }

  // ── Processing ──

  private startProcessing() {
    this.stopProcessing();
    this.timerId = setInterval(() => this.captureAndSend(), 400);
  }

  private stopProcessing() {
    if (this.timerId) {
      clearInterval(this.timerId);
      this.timerId = null;
    }
    this.isProcessing = false;
  }

  private captureAndSend() {
    if (this.isProcessing || !this.isActive) return;

    const video = this.videoRef.nativeElement;
    if (video.readyState < 2) return;

    const hidden = this.hiddenCanvasRef.nativeElement;
    hidden.width = 640;
    hidden.height = 480;

    const ctx = hidden.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, 640, 480);

    this.isProcessing = true;
    hidden.toBlob(blob => {
      if (!blob) { this.isProcessing = false; return; }
      this.api.detect(blob).subscribe({
        next: res => {
          this.people = res.people;
          this.countWithHelmet = res.count_with_helmet;
          this.countWithoutHelmet = res.count_without_helmet;
          this.hasHelmetAlert = res.count_without_helmet > 0;
          this.drawPeople();
          this.isProcessing = false;
        },
        error: () => { this.isProcessing = false; }
      });
    }, 'image/jpeg', 0.7);
  }

  private drawPeople() {
    const canvas = this.overlayRef.nativeElement;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    for (const p of this.people) {
      const [x1, y1, x2, y2] = p.box;
      const isSafe = p.status === 'Con Casco';
      const color = isSafe ? '#22c55e' : '#ef4444';
      const label = isSafe ? `👷 Con Casco ${Math.round(p.confidence * 100)}%` : `🚨 SIN CASCO ${Math.round(p.confidence * 100)}%`;

      ctx.strokeStyle = color;
      ctx.lineWidth = 4;
      ctx.strokeRect(x1, y1, x2 - x1, y2 - y1);

      ctx.font = 'bold 15px Arial';
      const tw = ctx.measureText(label).width;
      const ly = y1 > 28 ? y1 - 28 : y1;

      ctx.fillStyle = color;
      ctx.fillRect(x1, ly, tw + 12, 26);

      ctx.fillStyle = '#fff';
      ctx.fillText(label, x1 + 6, ly + 18);
    }
  }

  private clearOverlay() {
    const ctx = this.overlayRef.nativeElement.getContext('2d');
    if (ctx) ctx.clearRect(0, 0, 640, 480);
  }

  ngOnDestroy() {
    this.stopAll();
  }
}

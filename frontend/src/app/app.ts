import { Component, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { EppCameraComponent } from './components/epp-camera/epp-camera.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, EppCameraComponent],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App {
  protected readonly title = signal('Detección de EPP - Seguridad Industrial');
}

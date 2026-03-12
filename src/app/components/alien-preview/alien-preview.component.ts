import { Component, Input } from '@angular/core';
import { Alien } from '../../../types/alien';

@Component({
  selector: 'app-alien-preview',
  standalone: true,
  templateUrl: './alien-preview.component.html',
  styleUrl: './alien-preview.component.scss',
})
export class AlienPreviewComponent {
  @Input({ required: true }) alien!: Alien;
  @Input({ required: true }) color!: string;
}

import { Component, ElementRef, Input, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Alien } from '../../../types/alien';
import { AlienService } from '../../services/alien.service';
import { AlienPreviewComponent } from '../alien-preview/alien-preview.component';

@Component({
  selector: 'app-alien-card',
  standalone: true,
  imports: [AlienPreviewComponent],
  templateUrl: './alien-card.component.html',
  styleUrl: './alien-card.component.scss'
})
export class AlienCardComponent {
  @Input({ required: true }) alien!: Alien;

  showPreview = signal(false);
  previewBelow = signal(false);

  constructor(
    private router: Router,
    private alienService: AlienService,
    private elementRef: ElementRef
  ) {}

  get cardColor(): string {
    return this.alienService.getColor(this.alien.color);
  }

  navigateToAlien(): void {
    this.router.navigate(['/', this.alien.name]);
  }

  onMouseEnter(): void {
    const rect = this.elementRef.nativeElement.getBoundingClientRect();
    // Need ~260px above the card for the preview + gap
    this.previewBelow.set(rect.top < 300);
    this.showPreview.set(true);
  }

  onMouseLeave(): void {
    this.showPreview.set(false);
  }
}

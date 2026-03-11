import { Component, Input } from '@angular/core';
import { Router } from '@angular/router';
import { Alien } from '../../../types/alien';
import { AlienService } from '../../services/alien.service';

@Component({
  selector: 'app-alien-card',
  standalone: true,
  templateUrl: './alien-card.component.html',
  styleUrl: './alien-card.component.scss'
})
export class AlienCardComponent {
  @Input({ required: true }) alien!: Alien;

  constructor(
    private router: Router,
    private alienService: AlienService
  ) {}

  get cardColor(): string {
    return this.alienService.getColor(this.alien.color);
  }

  navigateToAlien(): void {
    this.router.navigate(['/', this.alien.name]);
  }
}

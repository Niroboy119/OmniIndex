import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-info-item',
  standalone: true,
  templateUrl: './info-item.component.html',
  styleUrl: './info-item.component.scss'
})
export class InfoItemComponent {
  @Input({ required: true }) label!: string;
}

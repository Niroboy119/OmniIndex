import { Component, EventEmitter, Input, Output } from '@angular/core';

interface Category {
  key: string;
  label: string;
  icon: string;
}

@Component({
  selector: 'app-categories',
  standalone: true,
  templateUrl: './categories.component.html',
  styleUrl: './categories.component.scss'
})
export class CategoriesComponent {
  @Input() activeCategory: string | null = null;
  @Output() categoryChange = new EventEmitter<string | null>();

  categories: Category[] = [
    { key: 'OS', label: 'OS', icon: 'assets/images/icons/OSicon.png' },
    { key: 'AF', label: 'AF', icon: 'assets/images/icons/AFicon.png' },
    { key: 'UA', label: 'UA', icon: 'assets/images/icons/UAicon.png' },
    { key: 'OV', label: 'OV', icon: 'assets/images/icons/OVicon.png' },
  ];

  selectCategory(key: string): void {
    if (this.activeCategory === key) {
      this.activeCategory = null;
      this.categoryChange.emit(null);
    } else {
      this.activeCategory = key;
      this.categoryChange.emit(key);
    }
  }
}

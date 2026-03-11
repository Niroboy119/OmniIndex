import { Component, OnInit, OnDestroy } from '@angular/core';
import { AsyncPipe } from '@angular/common';
import { BehaviorSubject, combineLatest, Observable, Subject } from 'rxjs';
import { map, takeUntil } from 'rxjs/operators';
import { AlienService } from '../../services/alien.service';
import { Alien } from '../../../types/alien';
import { SearchBarComponent } from '../search-bar/search-bar.component';
import { CategoriesComponent } from '../categories/categories.component';
import { AlienCardComponent } from '../alien-card/alien-card.component';

@Component({
  selector: 'app-alien-list',
  standalone: true,
  imports: [AsyncPipe, SearchBarComponent, CategoriesComponent, AlienCardComponent],
  templateUrl: './alien-list.component.html',
  styleUrl: './alien-list.component.scss'
})
export class AlienListComponent implements OnInit, OnDestroy {
  private destroy$ = new Subject<void>();
  private searchQuery$ = new BehaviorSubject<string>('');
  private activeCategory$ = new BehaviorSubject<string | null>(null);

  filteredAliens$!: Observable<Alien[]>;
  activeCategory: string | null = null;

  constructor(private alienService: AlienService) {}

  ngOnInit(): void {
    this.filteredAliens$ = combineLatest([
      this.alienService.getAliens(),
      this.searchQuery$,
      this.activeCategory$,
    ]).pipe(
      map(([aliens, query, series]) => {
        let filtered = aliens;
        if (series) {
          filtered = filtered.filter(a => a.series === series);
        }
        if (query) {
          const q = query.toLowerCase();
          filtered = filtered.filter(a => a.name.toLowerCase().includes(q));
        }
        return filtered;
      }),
      takeUntil(this.destroy$)
    );
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  onSearchChange(query: string): void {
    this.searchQuery$.next(query);
  }

  onCategoryChange(category: string | null): void {
    this.activeCategory = category;
    this.activeCategory$.next(category);
  }
}

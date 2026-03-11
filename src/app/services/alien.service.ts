import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable, map } from 'rxjs';
import { Alien } from '../../types/alien';

@Injectable({ providedIn: 'root' })
export class AlienService {
  private aliensSubject = new BehaviorSubject<Alien[]>([]);

  readonly alienColorMap: Record<string, string> = {
    amber:   '#f59e0b',
    cyan:    '#06b6d4',
    red:     '#ef4444',
    green:   '#22c55e',
    emerald: '#10b981',
    orange:  '#f97316',
    blue:    '#3b82f6',
    pink:    '#ec4899',
    purple:  '#a855f7',
    indigo:  '#6366f1',
    lime:    '#84cc16',
    yellow:  '#eab308',
    slate:   '#64748b',
    stone:   '#78716c',
  };

  constructor(private http: HttpClient) {
    this.http.get<Alien[]>('assets/data/aliens.json').subscribe(aliens => {
      this.aliensSubject.next(aliens);
    });
  }

  getAliens(): Observable<Alien[]> {
    return this.aliensSubject.asObservable();
  }

  getAlienByName(name: string): Observable<Alien | undefined> {
    return this.aliensSubject.pipe(
      map(aliens => aliens.find(a => a.name.toLowerCase() === name.toLowerCase()))
    );
  }

  getFilteredAliens(series: string | null, query: string): Observable<Alien[]> {
    return this.aliensSubject.pipe(
      map(aliens => {
        let filtered = aliens;
        if (series) {
          filtered = filtered.filter(a => a.series === series);
        }
        if (query) {
          const q = query.toLowerCase();
          filtered = filtered.filter(a => a.name.toLowerCase().includes(q));
        }
        return filtered;
      })
    );
  }

  getColor(colorKey: string): string {
    return this.alienColorMap[colorKey] ?? '#64748b';
  }
}

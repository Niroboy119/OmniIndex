import { Component, OnInit, OnDestroy } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';
import { Alien } from '../../../types/alien';
import { AlienService } from '../../services/alien.service';
import { InfoItemComponent } from '../info-item/info-item.component';

@Component({
  selector: 'app-alien-info',
  standalone: true,
  imports: [RouterLink, InfoItemComponent],
  templateUrl: './alien-info.component.html',
  styleUrl: './alien-info.component.scss'
})
export class AlienInfoComponent implements OnInit, OnDestroy {
  private destroy$ = new Subject<void>();
  alien: Alien | undefined;
  alienColor = '#64748b';

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private alienService: AlienService
  ) {}

  ngOnInit(): void {
    this.route.params.pipe(takeUntil(this.destroy$)).subscribe(params => {
      const name = params['name'];
      this.alienService.getAlienByName(name).pipe(
        takeUntil(this.destroy$)
      ).subscribe(alien => {
        if (alien) {
          this.alien = alien;
          this.alienColor = this.alienService.getColor(alien.color);
        } else {
          this.router.navigate(['/404']);
        }
      });
    });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
}

import { Routes } from '@angular/router';
import { AlienListComponent } from './components/alien-list/alien-list.component';
import { AlienInfoComponent } from './components/alien-info/alien-info.component';
import { InfoPageComponent } from './components/info-page/info-page.component';
import { ErrorPageComponent } from './components/error-page/error-page.component';

export const routes: Routes = [
  { path: '', component: AlienListComponent },
  { path: 'info', component: InfoPageComponent },
  {
    path: 'omnitrix',
    loadComponent: () =>
      import('./components/omnitrix/omnitrix.component').then(
        (m) => m.OmnitrixComponent
      ),
  },
  { path: ':name', component: AlienInfoComponent },
  { path: '**', component: ErrorPageComponent },
];

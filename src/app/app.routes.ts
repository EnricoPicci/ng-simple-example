import { Routes } from '@angular/router';
import { WikipediaSearchComponent } from './components/wikipedia-search/wikipedia-search.component';

export const routes: Routes = [
  { path: '', component: WikipediaSearchComponent },
  { path: '**', redirectTo: '' }
];

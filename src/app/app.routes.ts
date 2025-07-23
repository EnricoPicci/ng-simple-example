import { Routes } from '@angular/router';
import { SearchListArticlesComponent } from './components/search-list-articles/search-list-articles.component';

export const routes: Routes = [
  { path: '', component: SearchListArticlesComponent },
  { path: '**', redirectTo: '' }
];

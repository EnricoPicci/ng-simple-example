import { Routes } from '@angular/router';
import { SearchListArticlesComponent } from './components/search-list-articles/search-list-articles.component';
import { ArticleDetailComponent } from './components/article-detail/article-detail.component';

export const routes: Routes = [
  { path: '', component: SearchListArticlesComponent },
  { path: 'article', component: ArticleDetailComponent },
  { path: '**', redirectTo: '' }
];

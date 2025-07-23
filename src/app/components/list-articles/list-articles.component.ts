import { Component, OnInit, OnDestroy, ChangeDetectionStrategy, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatGridListModule } from '@angular/material/grid-list';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { Observable, Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';
import { BreakpointObserver, Breakpoints } from '@angular/cdk/layout';

import { WikipediaService } from '../../services/wikipedia.service';
import { WikipediaSearchState, WikipediaArticle } from '../../model/wikipedia-article.interface';
import { ArticleCardComponent } from '../article-card/article-card.component';

/**
 * ListArticlesComponent displays Wikipedia articles in a responsive grid layout.
 * It subscribes to the WikipediaService to get search results and displays them
 * using ArticleCard components.
 */
@Component({
  selector: 'app-list-articles',
  standalone: true,
  imports: [
    CommonModule,
    MatGridListModule,
    MatProgressSpinnerModule,
    MatIconModule,
    MatButtonModule,
    MatCardModule,
    ArticleCardComponent
  ],
  templateUrl: './list-articles.component.html',
  styleUrl: './list-articles.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ListArticlesComponent implements OnInit, OnDestroy {
  private readonly wikipediaService = inject(WikipediaService);
  private readonly breakpointObserver = inject(BreakpointObserver);
  private readonly destroy$ = new Subject<void>();

  /**
   * Observable for the complete search state from WikipediaService
   */
  public readonly searchState$: Observable<WikipediaSearchState> = this.wikipediaService.searchState$;

  /**
   * Number of columns for the grid layout based on screen size
   */
  public gridCols = 3;

  /**
   * Row height for the grid tiles
   */
  public readonly rowHeight = '400px';

  /**
   * Gutter size between grid tiles
   */
  public readonly gutterSize = '16px';

  ngOnInit(): void {
    this.setupResponsiveLayout();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  /**
   * Sets up responsive grid layout based on screen breakpoints
   */
  private setupResponsiveLayout(): void {
    this.breakpointObserver
      .observe([
        Breakpoints.XSmall,    // < 600px
        Breakpoints.Small,     // 600px - 959px
        Breakpoints.Medium,    // 960px - 1279px
        Breakpoints.Large,     // 1280px - 1919px
        Breakpoints.XLarge     // >= 1920px
      ])
      .pipe(takeUntil(this.destroy$))
      .subscribe(result => {
        if (result.breakpoints[Breakpoints.XSmall]) {
          this.gridCols = 1;
        } else if (result.breakpoints[Breakpoints.Small]) {
          this.gridCols = 2;
        } else if (result.breakpoints[Breakpoints.Medium]) {
          this.gridCols = 3;
        } else if (result.breakpoints[Breakpoints.Large]) {
          this.gridCols = 4;
        } else {
          this.gridCols = 5;
        }
      });
  }

  /**
   * Tracks articles for ngFor performance optimization
   * 
   * @param index The index of the article in the array
   * @param article The article object
   * @returns The unique identifier for tracking
   */
  trackByArticleId(index: number, article: WikipediaArticle): number {
    return article.pageid;
  }

  /**
   * Clears the current search results
   */
  onClearResults(): void {
    this.wikipediaService.clearSearchResults();
  }

  /**
   * Refreshes the search with the last search term
   */
  onRefreshSearch(): void {
    const lastSearchTerm = this.wikipediaService.getLastSearchTerm();
    if (lastSearchTerm) {
      this.wikipediaService.searchArticles(lastSearchTerm);
    }
  }

  /**
   * Gets the appropriate empty state message based on the current state
   * 
   * @param searchState The current search state
   * @returns The message to display
   */
  getEmptyStateMessage(searchState: WikipediaSearchState): string {
    if (searchState.error) {
      return 'An error occurred while searching. Please try again.';
    }
    
    if (searchState.lastSearchTerm) {
      return `No articles found for "${searchState.lastSearchTerm}". Try different search terms.`;
    }
    
    return 'Start searching to see Wikipedia articles here.';
  }

  /**
   * Gets the appropriate empty state icon based on the current state
   * 
   * @param searchState The current search state
   * @returns The icon name to display
   */
  getEmptyStateIcon(searchState: WikipediaSearchState): string {
    if (searchState.error) {
      return 'error_outline';
    }
    
    if (searchState.lastSearchTerm) {
      return 'search_off';
    }
    
    return 'search';
  }

  /**
   * Checks if actions should be shown in the empty state
   * 
   * @param searchState The current search state
   * @returns True if actions should be shown
   */
  shouldShowEmptyStateActions(searchState: WikipediaSearchState): boolean {
    return !!searchState.lastSearchTerm || !!searchState.error;
  }
}

// code generated by AI with specific instructions

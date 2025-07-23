import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MatGridListModule } from '@angular/material/grid-list';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';
import { BreakpointObserver } from '@angular/cdk/layout';
import { BehaviorSubject, of } from 'rxjs';

import { ListArticlesComponent } from './list-articles.component';
import { WikipediaService } from '../../services/wikipedia.service';
import { ArticleCardComponent } from '../article-card/article-card.component';
import { WikipediaSearchState, WikipediaArticle } from '../../model/wikipedia-article.interface';

describe('ListArticlesComponent', () => {
  let component: ListArticlesComponent;
  let fixture: ComponentFixture<ListArticlesComponent>;
  let mockWikipediaService: jasmine.SpyObj<WikipediaService>;
  let mockBreakpointObserver: jasmine.SpyObj<BreakpointObserver>;
  let searchStateSubject: BehaviorSubject<WikipediaSearchState>;

  const mockArticles: WikipediaArticle[] = [
    {
      ns: 0,
      title: 'Test Article 1',
      pageid: 12345,
      size: 5000,
      wordcount: 500,
      snippet: 'First test article snippet',
      timestamp: '2024-01-15T10:30:00Z'
    },
    {
      ns: 0,
      title: 'Test Article 2',
      pageid: 67890,
      size: 3000,
      wordcount: 300,
      snippet: 'Second test article snippet',
      timestamp: '2024-01-16T14:20:00Z'
    }
  ];

  const initialSearchState: WikipediaSearchState = {
    articles: [],
    totalHits: 0,
    loading: false,
    error: null,
    lastSearchTerm: null
  };

  beforeEach(async () => {
    searchStateSubject = new BehaviorSubject<WikipediaSearchState>(initialSearchState);

    mockWikipediaService = jasmine.createSpyObj('WikipediaService', [
      'clearSearchResults',
      'searchArticles',
      'getLastSearchTerm'
    ], {
      searchState$: searchStateSubject.asObservable()
    });

    mockBreakpointObserver = jasmine.createSpyObj('BreakpointObserver', ['observe']);
    mockBreakpointObserver.observe.and.returnValue(of({
      matches: false,
      breakpoints: {
        '(max-width: 599.98px)': false,
        '(min-width: 600px) and (max-width: 959.98px)': false,
        '(min-width: 960px) and (max-width: 1279.98px)': true,
        '(min-width: 1280px) and (max-width: 1919.98px)': false,
        '(min-width: 1920px)': false
      }
    }));

    await TestBed.configureTestingModule({
      imports: [
        ListArticlesComponent,
        ArticleCardComponent,
        MatGridListModule,
        MatProgressSpinnerModule,
        MatIconModule,
        MatButtonModule,
        MatCardModule,
        NoopAnimationsModule
      ],
      providers: [
        { provide: WikipediaService, useValue: mockWikipediaService },
        { provide: BreakpointObserver, useValue: mockBreakpointObserver }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(ListArticlesComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should initialize with correct default grid columns', () => {
    expect(component.gridCols).toBe(3);
  });

  it('should display loading spinner when loading is true', () => {
    searchStateSubject.next({
      ...initialSearchState,
      loading: true
    });
    fixture.detectChanges();

    const spinner = fixture.nativeElement.querySelector('mat-spinner');
    const loadingText = fixture.nativeElement.querySelector('.loading-text');
    
    expect(spinner).toBeTruthy();
    expect(loadingText.textContent).toContain('Searching Wikipedia articles...');
  });

  it('should display articles when search results are available', () => {
    const searchState: WikipediaSearchState = {
      articles: mockArticles,
      totalHits: 10,
      loading: false,
      error: null,
      lastSearchTerm: 'test'
    };

    searchStateSubject.next(searchState);
    fixture.detectChanges();

    const articleCards = fixture.nativeElement.querySelectorAll('app-article-card');
    const resultsTitle = fixture.nativeElement.querySelector('.results-title');
    
    expect(articleCards.length).toBe(2);
    expect(resultsTitle.textContent).toContain('Search Results');
    expect(resultsTitle.textContent).toContain('(2 of 10)');
  });

  it('should display empty state when no articles are found', () => {
    const searchState: WikipediaSearchState = {
      articles: [],
      totalHits: 0,
      loading: false,
      error: null,
      lastSearchTerm: 'nonexistent'
    };

    searchStateSubject.next(searchState);
    fixture.detectChanges();

    const emptyState = fixture.nativeElement.querySelector('.empty-state');
    const emptyStateTitle = fixture.nativeElement.querySelector('.empty-state-title');
    
    expect(emptyState).toBeTruthy();
    expect(emptyStateTitle.textContent).toContain('No articles found for "nonexistent"');
  });

  it('should display error state when search fails', () => {
    const searchState: WikipediaSearchState = {
      articles: [],
      totalHits: 0,
      loading: false,
      error: 'Network error',
      lastSearchTerm: 'test'
    };

    searchStateSubject.next(searchState);
    fixture.detectChanges();

    const emptyStateTitle = fixture.nativeElement.querySelector('.empty-state-title');
    expect(emptyStateTitle.textContent).toContain('An error occurred while searching');
  });

  it('should display initial empty state when no search has been performed', () => {
    fixture.detectChanges();

    const emptyStateTitle = fixture.nativeElement.querySelector('.empty-state-title');
    expect(emptyStateTitle.textContent).toContain('Start searching to see Wikipedia articles here');
  });

  it('should call clearSearchResults when clear button is clicked', () => {
    const searchState: WikipediaSearchState = {
      articles: mockArticles,
      totalHits: 2,
      loading: false,
      error: null,
      lastSearchTerm: 'test'
    };

    searchStateSubject.next(searchState);
    fixture.detectChanges();

    const clearButton = fixture.nativeElement.querySelector('button[title="Clear results"]');
    clearButton.click();

    expect(mockWikipediaService.clearSearchResults).toHaveBeenCalled();
  });

  it('should call searchArticles with last search term when refresh button is clicked', () => {
    const searchState: WikipediaSearchState = {
      articles: mockArticles,
      totalHits: 2,
      loading: false,
      error: null,
      lastSearchTerm: 'test'
    };

    mockWikipediaService.getLastSearchTerm.and.returnValue('test');
    searchStateSubject.next(searchState);
    fixture.detectChanges();

    const refreshButton = fixture.nativeElement.querySelector('button[title="Refresh search"]');
    refreshButton.click();

    expect(mockWikipediaService.getLastSearchTerm).toHaveBeenCalled();
    expect(mockWikipediaService.searchArticles).toHaveBeenCalledWith('test');
  });

  it('should track articles by pageid', () => {
    const article = mockArticles[0];
    const trackingId = component.trackByArticleId(0, article);
    expect(trackingId).toBe(article.pageid);
  });

  it('should return correct empty state message for different states', () => {
    const errorState: WikipediaSearchState = {
      ...initialSearchState,
      error: 'Some error'
    };
    expect(component.getEmptyStateMessage(errorState)).toContain('An error occurred while searching');

    const noResultsState: WikipediaSearchState = {
      ...initialSearchState,
      lastSearchTerm: 'test'
    };
    expect(component.getEmptyStateMessage(noResultsState)).toContain('No articles found for "test"');

    expect(component.getEmptyStateMessage(initialSearchState)).toContain('Start searching to see Wikipedia articles here');
  });

  it('should return correct empty state icon for different states', () => {
    const errorState: WikipediaSearchState = {
      ...initialSearchState,
      error: 'Some error'
    };
    expect(component.getEmptyStateIcon(errorState)).toBe('error_outline');

    const noResultsState: WikipediaSearchState = {
      ...initialSearchState,
      lastSearchTerm: 'test'
    };
    expect(component.getEmptyStateIcon(noResultsState)).toBe('search_off');

    expect(component.getEmptyStateIcon(initialSearchState)).toBe('search');
  });

  it('should show empty state actions when appropriate', () => {
    const stateWithSearchTerm: WikipediaSearchState = {
      ...initialSearchState,
      lastSearchTerm: 'test'
    };
    expect(component.shouldShowEmptyStateActions(stateWithSearchTerm)).toBeTruthy();

    const stateWithError: WikipediaSearchState = {
      ...initialSearchState,
      error: 'Some error'
    };
    expect(component.shouldShowEmptyStateActions(stateWithError)).toBeTruthy();

    expect(component.shouldShowEmptyStateActions(initialSearchState)).toBeFalsy();
  });

  it('should display pagination info when there are more results', () => {
    const searchState: WikipediaSearchState = {
      articles: mockArticles,
      totalHits: 100,
      loading: false,
      error: null,
      lastSearchTerm: 'test'
    };

    searchStateSubject.next(searchState);
    fixture.detectChanges();

    const paginationInfo = fixture.nativeElement.querySelector('.pagination-info');
    expect(paginationInfo).toBeTruthy();
    expect(paginationInfo.textContent).toContain('Showing 2 of 100 results');
  });

  it('should not display pagination info when all results are shown', () => {
    const searchState: WikipediaSearchState = {
      articles: mockArticles,
      totalHits: 2,
      loading: false,
      error: null,
      lastSearchTerm: 'test'
    };

    searchStateSubject.next(searchState);
    fixture.detectChanges();

    const paginationInfo = fixture.nativeElement.querySelector('.pagination-info');
    expect(paginationInfo).toBeFalsy();
  });

  it('should adjust grid columns based on breakpoint observer', () => {
    // Test XSmall breakpoint
    mockBreakpointObserver.observe.and.returnValue(of({
      matches: true,
      breakpoints: {
        '(max-width: 599.98px)': true,
        '(min-width: 600px) and (max-width: 959.98px)': false,
        '(min-width: 960px) and (max-width: 1279.98px)': false,
        '(min-width: 1280px) and (max-width: 1919.98px)': false,
        '(min-width: 1920px)': false
      }
    }));

    component.ngOnInit();
    expect(component.gridCols).toBe(1);
  });

  it('should have proper accessibility attributes', () => {
    const searchState: WikipediaSearchState = {
      articles: mockArticles,
      totalHits: 2,
      loading: false,
      error: null,
      lastSearchTerm: 'test'
    };

    searchStateSubject.next(searchState);
    fixture.detectChanges();

    const grid = fixture.nativeElement.querySelector('.articles-grid');
    expect(grid.getAttribute('role')).toBe('grid');
    expect(grid.getAttribute('aria-label')).toBe('Wikipedia articles grid');

    const gridCells = fixture.nativeElement.querySelectorAll('mat-grid-tile');
    gridCells.forEach((cell: Element) => {
      expect(cell.getAttribute('role')).toBe('gridcell');
    });
  });

  it('should clean up subscriptions on destroy', () => {
    spyOn(component['destroy$'], 'next');
    spyOn(component['destroy$'], 'complete');

    component.ngOnDestroy();

    expect(component['destroy$'].next).toHaveBeenCalled();
    expect(component['destroy$'].complete).toHaveBeenCalled();
  });
});

// test code generated by AI

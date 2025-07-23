import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormsModule } from '@angular/forms';
import { HttpClientTestingModule } from '@angular/common/http/testing';
import { By } from '@angular/platform-browser';
import { DebugElement } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

import { WikipediaSearchComponent } from './wikipedia-search.component';
import { WikipediaService } from '../../services/wikipedia.service';
import { WikipediaSearchState, WikipediaArticle } from '../../model/wikipedia-article.interface';

describe('WikipediaSearchComponent', () => {
  let component: WikipediaSearchComponent;
  let fixture: ComponentFixture<WikipediaSearchComponent>;
  let mockWikipediaService: jasmine.SpyObj<WikipediaService>;
  let mockSearchState$: BehaviorSubject<WikipediaSearchState>;

  const mockInitialState: WikipediaSearchState = {
    articles: [],
    totalHits: 0,
    loading: false,
    error: null,
    lastSearchTerm: null
  };

  const mockArticles: WikipediaArticle[] = [
    {
      ns: 0,
      title: 'Angular (web framework)',
      pageid: 12345,
      size: 50000,
      wordcount: 5000,
      snippet: 'Angular is a platform and framework for building single-page client applications using HTML and TypeScript.',
      timestamp: '2024-01-15T10:30:00Z'
    },
    {
      ns: 0,
      title: 'AngularJS',
      pageid: 67890,
      size: 30000,
      wordcount: 3000,
      snippet: 'AngularJS is a discontinued free and open-source JavaScript-based web framework.',
      timestamp: '2023-12-20T14:45:00Z'
    }
  ];

  beforeEach(async () => {
    mockSearchState$ = new BehaviorSubject<WikipediaSearchState>(mockInitialState);
    
    const spy = jasmine.createSpyObj('WikipediaService', [
      'searchArticles',
      'clearSearchResults',
      'destroy'
    ], {
      searchState$: mockSearchState$.asObservable()
    });

    await TestBed.configureTestingModule({
      imports: [WikipediaSearchComponent, FormsModule, HttpClientTestingModule],
      providers: [
        { provide: WikipediaService, useValue: spy }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(WikipediaSearchComponent);
    component = fixture.componentInstance;
    mockWikipediaService = TestBed.inject(WikipediaService) as jasmine.SpyObj<WikipediaService>;
    fixture.detectChanges();
  });

  afterEach(() => {
    mockSearchState$.complete();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should display the page title', () => {
    const titleElement = fixture.debugElement.query(By.css('h2'));
    expect(titleElement.nativeElement.textContent).toBe('Wikipedia Article Search');
  });

  it('should have initial form values', () => {
    expect(component.searchTerm).toBe('');
    expect(component.limit).toBe(10);
  });

  it('should bind search input to component property', async () => {
    const searchInput = fixture.debugElement.query(By.css('.search-input'));
    
    searchInput.nativeElement.value = 'test search';
    searchInput.nativeElement.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    await fixture.whenStable();

    expect(component.searchTerm).toBe('test search');
  });

  it('should bind limit input to component property', async () => {
    const limitInput = fixture.debugElement.query(By.css('.limit-input'));
    
    limitInput.nativeElement.value = '5';
    limitInput.nativeElement.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    await fixture.whenStable();

    expect(component.limit).toBe(5);
  });

  it('should disable search button when search term is empty', () => {
    component.searchTerm = '';
    fixture.detectChanges();

    const searchButton = fixture.debugElement.query(By.css('.search-button'));
    expect(searchButton.nativeElement.disabled).toBeTruthy();
  });

  it('should enable search button when search term is provided', () => {
    component.searchTerm = 'angular';
    fixture.detectChanges();

    const searchButton = fixture.debugElement.query(By.css('.search-button'));
    expect(searchButton.nativeElement.disabled).toBeFalsy();
  });

  it('should call searchArticles when search button is clicked', () => {
    component.searchTerm = 'angular';
    component.limit = 5;
    fixture.detectChanges();

    const searchButton = fixture.debugElement.query(By.css('.search-button'));
    searchButton.nativeElement.click();

    expect(mockWikipediaService.searchArticles).toHaveBeenCalledWith('angular', 5);
  });

  it('should call searchArticles when Enter is pressed in search input', () => {
    component.searchTerm = 'angular';
    component.limit = 10;
    fixture.detectChanges();

    const searchInput = fixture.debugElement.query(By.css('.search-input'));
    const enterEvent = new KeyboardEvent('keypress', { key: 'Enter' });
    
    searchInput.nativeElement.dispatchEvent(enterEvent);

    expect(mockWikipediaService.searchArticles).toHaveBeenCalledWith('angular', 10);
  });

  it('should not call searchArticles when other keys are pressed', () => {
    component.searchTerm = 'angular';
    fixture.detectChanges();

    const searchInput = fixture.debugElement.query(By.css('.search-input'));
    const spaceEvent = new KeyboardEvent('keypress', { key: ' ' });
    
    searchInput.nativeElement.dispatchEvent(spaceEvent);

    expect(mockWikipediaService.searchArticles).not.toHaveBeenCalled();
  });

  it('should call clearSearchResults when clear button is clicked', () => {
    const clearButton = fixture.debugElement.query(By.css('.clear-button'));
    clearButton.nativeElement.click();

    expect(mockWikipediaService.clearSearchResults).toHaveBeenCalled();
  });

  it('should reset search term when clear button is clicked', () => {
    component.searchTerm = 'test';
    component.onClear();

    expect(component.searchTerm).toBe('');
  });

  it('should display loading indicator when loading', () => {
    mockSearchState$.next({
      ...mockInitialState,
      loading: true,
      lastSearchTerm: 'angular'
    });
    fixture.detectChanges();

    const loadingElement = fixture.debugElement.query(By.css('.loading'));
    expect(loadingElement).toBeTruthy();
    expect(loadingElement.nativeElement.textContent).toContain('Searching Wikipedia...');
  });

  it('should display error message when error occurs', () => {
    const errorMessage = 'Network error occurred';
    mockSearchState$.next({
      ...mockInitialState,
      error: errorMessage
    });
    fixture.detectChanges();

    const errorElement = fixture.debugElement.query(By.css('.error'));
    expect(errorElement).toBeTruthy();
    expect(errorElement.nativeElement.textContent).toContain(errorMessage);
  });

  it('should display search results', () => {
    const searchState: WikipediaSearchState = {
      articles: mockArticles,
      totalHits: 100,
      loading: false,
      error: null,
      lastSearchTerm: 'angular'
    };
    
    mockSearchState$.next(searchState);
    fixture.detectChanges();

    const articleCards = fixture.debugElement.queryAll(By.css('.article-card'));
    expect(articleCards.length).toBe(2);

    const firstTitle = articleCards[0].query(By.css('.article-title'));
    expect(firstTitle.nativeElement.textContent).toBe('Angular (web framework)');
  });

  it('should display results info with correct counts', () => {
    const searchState: WikipediaSearchState = {
      articles: mockArticles,
      totalHits: 100,
      loading: false,
      error: null,
      lastSearchTerm: 'angular'
    };
    
    mockSearchState$.next(searchState);
    fixture.detectChanges();

    const resultsInfo = fixture.debugElement.query(By.css('.results-info'));
    expect(resultsInfo).toBeTruthy();
    expect(resultsInfo.nativeElement.textContent).toContain('Found 100 results');
    expect(resultsInfo.nativeElement.textContent).toContain('showing 2');
    expect(resultsInfo.nativeElement.textContent).toContain('angular');
  });

  it('should display no results message when no articles found', () => {
    const searchState: WikipediaSearchState = {
      articles: [],
      totalHits: 0,
      loading: false,
      error: null,
      lastSearchTerm: 'nonexistent'
    };
    
    mockSearchState$.next(searchState);
    fixture.detectChanges();

    const noResults = fixture.debugElement.query(By.css('.no-results'));
    expect(noResults).toBeTruthy();
    expect(noResults.nativeElement.textContent).toContain('No articles found');
    expect(noResults.nativeElement.textContent).toContain('nonexistent');
  });

  it('should disable inputs and buttons when loading', async () => {
    mockSearchState$.next({
      ...mockInitialState,
      loading: true
    });
    fixture.detectChanges();
    await fixture.whenStable();

    const searchInput = fixture.debugElement.query(By.css('.search-input'));
    const limitInput = fixture.debugElement.query(By.css('.limit-input'));
    const searchButton = fixture.debugElement.query(By.css('.search-button'));
    const clearButton = fixture.debugElement.query(By.css('.clear-button'));

    expect(searchInput.nativeElement.disabled).toBeTruthy();
    expect(limitInput.nativeElement.disabled).toBeTruthy();
    expect(searchButton.nativeElement.disabled).toBeTruthy();
    expect(clearButton.nativeElement.disabled).toBeTruthy();
  });

  it('should open article in new window when title is clicked', () => {
    spyOn(window, 'open');
    
    const searchState: WikipediaSearchState = {
      articles: mockArticles,
      totalHits: 100,
      loading: false,
      error: null,
      lastSearchTerm: 'angular'
    };
    
    mockSearchState$.next(searchState);
    fixture.detectChanges();

    const firstTitle = fixture.debugElement.query(By.css('.article-title'));
    firstTitle.nativeElement.click();

    expect(window.open).toHaveBeenCalledWith(
      'https://en.wikipedia.org/wiki/Angular%20(web%20framework)',
      '_blank'
    );
  });

  it('should open article when read more button is clicked', () => {
    spyOn(window, 'open');
    
    const searchState: WikipediaSearchState = {
      articles: mockArticles,
      totalHits: 100,
      loading: false,
      error: null,
      lastSearchTerm: 'angular'
    };
    
    mockSearchState$.next(searchState);
    fixture.detectChanges();

    const readMoreButton = fixture.debugElement.query(By.css('.read-more-button'));
    readMoreButton.nativeElement.click();

    expect(window.open).toHaveBeenCalledWith(
      'https://en.wikipedia.org/wiki/Angular%20(web%20framework)',
      '_blank'
    );
  });

  describe('formatDate', () => {
    it('should format valid date', () => {
      const result = component.formatDate('2024-01-15T10:30:00Z');
      expect(result).toMatch(/\d{1,2}\/\d{1,2}\/\d{4}/); // MM/DD/YYYY or similar
    });

    it('should return original string for invalid date', () => {
      const invalidDate = 'invalid-date';
      const result = component.formatDate(invalidDate);
      // When Date constructor gets invalid input, it returns "Invalid Date" 
      // So our catch block returns the original string
      expect(result).toBe(invalidDate);
    });
  });

  describe('truncateText', () => {
    it('should truncate long text', () => {
      const longText = 'a'.repeat(300);
      const result = component.truncateText(longText, 100);
      expect(result.length).toBe(103); // 100 + '...'
      expect(result.endsWith('...')).toBeTruthy();
    });

    it('should not truncate short text', () => {
      const shortText = 'Short text';
      const result = component.truncateText(shortText, 100);
      expect(result).toBe(shortText);
    });

    it('should use default max length of 200', () => {
      const longText = 'a'.repeat(300);
      const result = component.truncateText(longText);
      expect(result.length).toBe(203); // 200 + '...'
    });
  });

  describe('trackByPageId', () => {
    it('should return article page id', () => {
      const article = mockArticles[0];
      const result = component.trackByPageId(0, article);
      expect(result).toBe(article.pageid);
    });
  });

  describe('ngOnDestroy', () => {
    it('should call destroy on wikipedia service', () => {
      component.ngOnDestroy();
      expect(mockWikipediaService.destroy).toHaveBeenCalled();
    });
  });
});

// test code generated by AI

import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { Router } from '@angular/router';
import { Location } from '@angular/common';
import { BehaviorSubject } from 'rxjs';
import { DebugElement } from '@angular/core';
import { By } from '@angular/platform-browser';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';

import { ArticleDetailComponent } from './article-detail.component';
import { WikipediaService } from '../../services/wikipedia.service';
import { WikipediaArticleDetailState, WikipediaArticleDetail } from '../../model/wikipedia-article.interface';

describe('ArticleDetailComponent', () => {
  let component: ArticleDetailComponent;
  let fixture: ComponentFixture<ArticleDetailComponent>;
  let mockWikipediaService: jasmine.SpyObj<WikipediaService>;
  let mockRouter: jasmine.SpyObj<Router>;
  let mockLocation: jasmine.SpyObj<Location>;
  let articleDetailStateSubject: BehaviorSubject<WikipediaArticleDetailState>;

  const mockArticleDetail: WikipediaArticleDetail = {
    pageid: 12345,
    ns: 0,
    title: 'Test Article',
    extract: '<p>This is a test article content with <strong>HTML</strong> formatting.</p>',
    thumbnail: {
      source: 'https://example.com/thumb.jpg',
      width: 300,
      height: 200
    },
    touched: '2023-12-01T10:30:00Z',
    length: 5000
  };

  const initialState: WikipediaArticleDetailState = {
    articleDetail: null,
    loading: false,
    error: null,
    lastRequestedTitle: null
  };

  beforeEach(async () => {
    articleDetailStateSubject = new BehaviorSubject<WikipediaArticleDetailState>(initialState);

    const wikipediaServiceSpy = jasmine.createSpyObj('WikipediaService', [
      'getArticleDetail',
      'clearArticleDetail'
    ], {
      articleDetailState$: articleDetailStateSubject.asObservable()
    });

    const routerSpy = jasmine.createSpyObj('Router', ['navigate', 'getCurrentNavigation']);
    const locationSpy = jasmine.createSpyObj('Location', ['back']);

    await TestBed.configureTestingModule({
      imports: [
        ArticleDetailComponent,
        NoopAnimationsModule
      ],
      providers: [
        { provide: WikipediaService, useValue: wikipediaServiceSpy },
        { provide: Router, useValue: routerSpy },
        { provide: Location, useValue: locationSpy }
      ]
    }).compileComponents();

    mockWikipediaService = TestBed.inject(WikipediaService) as jasmine.SpyObj<WikipediaService>;
    mockRouter = TestBed.inject(Router) as jasmine.SpyObj<Router>;
    mockLocation = TestBed.inject(Location) as jasmine.SpyObj<Location>;

    fixture = TestBed.createComponent(ArticleDetailComponent);
    component = fixture.componentInstance;
  });

  describe('Component Initialization', () => {
    it('should create', () => {
      expect(component).toBeTruthy();
    });

    it('should initialize with article title from router state and call getArticleDetail', () => {
      const mockNavigation = {
        extras: {
          state: { articleTitle: 'Test Article' }
        }
      };
      mockRouter.getCurrentNavigation.and.returnValue(mockNavigation as any);

      fixture.detectChanges();

      expect(mockWikipediaService.getArticleDetail).toHaveBeenCalledWith('Test Article');
    });

    it('should navigate to home if no article title is provided', () => {
      mockRouter.getCurrentNavigation.and.returnValue(null);
      Object.defineProperty(window, 'history', {
        value: { state: {} },
        writable: true
      });

      fixture.detectChanges();

      expect(mockRouter.navigate).toHaveBeenCalledWith(['/']);
    });

    it('should get article title from history state if navigation state is not available', () => {
      mockRouter.getCurrentNavigation.and.returnValue(null);
      Object.defineProperty(window, 'history', {
        value: { state: { articleTitle: 'History Article' } },
        writable: true
      });

      fixture.detectChanges();

      expect(mockWikipediaService.getArticleDetail).toHaveBeenCalledWith('History Article');
    });
  });

  describe('Component Lifecycle', () => {
    it('should clear article detail on destroy', () => {
      fixture.detectChanges();
      component.ngOnDestroy();

      expect(mockWikipediaService.clearArticleDetail).toHaveBeenCalled();
    });
  });

  describe('Loading State', () => {
    it('should display loading spinner when loading is true', fakeAsync(() => {
      const loadingState: WikipediaArticleDetailState = {
        ...initialState,
        loading: true
      };
      
      mockRouter.getCurrentNavigation.and.returnValue({
        extras: { state: { articleTitle: 'Test' } }
      } as any);

      fixture.detectChanges();
      articleDetailStateSubject.next(loadingState);
      tick();
      fixture.detectChanges();

      const loadingSpinner = fixture.debugElement.query(By.css('mat-progress-spinner'));
      const loadingText = fixture.debugElement.query(By.css('.loading-text'));

      expect(loadingSpinner).toBeTruthy();
      expect(loadingText.nativeElement.textContent.trim()).toBe('Loading article details...');
    }));
  });

  describe('Error State', () => {
    it('should display error message when there is an error', fakeAsync(() => {
      const errorState: WikipediaArticleDetailState = {
        ...initialState,
        error: 'Article not found',
        lastRequestedTitle: 'Non-existent Article'
      };

      mockRouter.getCurrentNavigation.and.returnValue({
        extras: { state: { articleTitle: 'Test' } }
      } as any);

      fixture.detectChanges();
      articleDetailStateSubject.next(errorState);
      tick();
      fixture.detectChanges();

      const errorCard = fixture.debugElement.query(By.css('.error-card'));
      const errorMessage = fixture.debugElement.query(By.css('.error-message'));
      const errorDetails = fixture.debugElement.query(By.css('.error-details'));

      expect(errorCard).toBeTruthy();
      expect(errorMessage.nativeElement.textContent.trim()).toBe('Article not found');
      expect(errorDetails.nativeElement.textContent.trim()).toContain('Non-existent Article');
    }));

    it('should call retryLoad when retry button is clicked', fakeAsync(() => {
      const errorState: WikipediaArticleDetailState = {
        ...initialState,
        error: 'Network error'
      };

      mockRouter.getCurrentNavigation.and.returnValue({
        extras: { state: { articleTitle: 'Test Article' } }
      } as any);

      fixture.detectChanges();
      articleDetailStateSubject.next(errorState);
      tick();
      fixture.detectChanges();

      spyOn(component, 'retryLoad');
      const retryButton = fixture.debugElement.query(By.css('button[aria-label="Retry loading article"]'));
      retryButton.nativeElement.click();

      expect(component.retryLoad).toHaveBeenCalled();
    }));
  });

  describe('Article Display', () => {
    beforeEach(() => {
      mockRouter.getCurrentNavigation.and.returnValue({
        extras: { state: { articleTitle: 'Test Article' } }
      } as any);
    });

    it('should display article details when article is loaded', fakeAsync(() => {
      const articleState: WikipediaArticleDetailState = {
        ...initialState,
        articleDetail: mockArticleDetail
      };

      fixture.detectChanges();
      articleDetailStateSubject.next(articleState);
      tick();
      fixture.detectChanges();

      const articleTitle = fixture.debugElement.query(By.css('.article-title'));
      const articleContent = fixture.debugElement.query(By.css('.article-content-text'));
      const thumbnail = fixture.debugElement.query(By.css('.article-thumbnail img'));

      expect(articleTitle.nativeElement.textContent.trim()).toBe('Test Article');
      expect(articleContent).toBeTruthy();
      expect(thumbnail).toBeTruthy();
      expect(thumbnail.nativeElement.src).toBe('https://example.com/thumb.jpg');
    }));

    it('should display formatted metadata', fakeAsync(() => {
      const articleState: WikipediaArticleDetailState = {
        ...initialState,
        articleDetail: mockArticleDetail
      };

      fixture.detectChanges();
      articleDetailStateSubject.next(articleState);
      tick();
      fixture.detectChanges();

      const metaItems = fixture.debugElement.queryAll(By.css('.meta-item span'));
      
      expect(metaItems.length).toBeGreaterThan(0);
      expect(metaItems.some(item => 
        item.nativeElement.textContent.includes('5.0K characters')
      )).toBeTruthy();
      expect(metaItems.some(item => 
        item.nativeElement.textContent.includes('Page ID: 12345')
      )).toBeTruthy();
    }));

    it('should not display thumbnail if not available', fakeAsync(() => {
      const articleWithoutThumbnail = { ...mockArticleDetail };
      delete articleWithoutThumbnail.thumbnail;

      const articleState: WikipediaArticleDetailState = {
        ...initialState,
        articleDetail: articleWithoutThumbnail
      };

      fixture.detectChanges();
      articleDetailStateSubject.next(articleState);
      tick();
      fixture.detectChanges();

      const thumbnail = fixture.debugElement.query(By.css('.article-thumbnail'));
      expect(thumbnail).toBeFalsy();
    }));
  });

  describe('Navigation Methods', () => {
    beforeEach(() => {
      mockRouter.getCurrentNavigation.and.returnValue({
        extras: { state: { articleTitle: 'Test Article' } }
      } as any);
      fixture.detectChanges();
    });

    it('should call location.back() when goBack is called', () => {
      component.goBack();
      expect(mockLocation.back).toHaveBeenCalled();
    });

    it('should navigate to home when goHome is called', () => {
      component.goHome();
      expect(mockRouter.navigate).toHaveBeenCalledWith(['/']);
    });

    it('should open Wikipedia URL when openOriginalArticle is called', () => {
      spyOn(window, 'open');
      component.openOriginalArticle(mockArticleDetail);
      
      expect(window.open).toHaveBeenCalledWith(
        'https://en.wikipedia.org/wiki/Test%20Article',
        '_blank'
      );
    });
  });

  describe('Toolbar Navigation', () => {
    beforeEach(() => {
      mockRouter.getCurrentNavigation.and.returnValue({
        extras: { state: { articleTitle: 'Test Article' } }
      } as any);
      fixture.detectChanges();
    });

    it('should call goBack when back button is clicked', () => {
      spyOn(component, 'goBack');
      const backButton = fixture.debugElement.query(By.css('button[aria-label="Go back"]'));
      backButton.nativeElement.click();

      expect(component.goBack).toHaveBeenCalled();
    });

    it('should call goHome when home button is clicked', () => {
      spyOn(component, 'goHome');
      const homeButton = fixture.debugElement.query(By.css('button[aria-label="Go to home"]'));
      homeButton.nativeElement.click();

      expect(component.goHome).toHaveBeenCalled();
    });
  });

  describe('Utility Methods', () => {
    beforeEach(() => {
      mockRouter.getCurrentNavigation.and.returnValue({
        extras: { state: { articleTitle: 'Test Article' } }
      } as any);
      fixture.detectChanges();
    });

    it('should format content correctly', () => {
      const htmlContent = '<p></p><p>Test content</p><p>Another paragraph</p>';
      const formatted = component.getFormattedContent(htmlContent);
      
      expect(formatted).not.toContain('<p></p>');
      expect(formatted).toContain('class="article-paragraph"');
    });

    it('should return default message for empty content', () => {
      const formatted = component.getFormattedContent('');
      expect(formatted).toBe('No content available for this article.');
    });

    it('should format date correctly', () => {
      const formattedDate = component.getFormattedDate('2023-12-01T10:30:00Z');
      expect(formattedDate).toContain('December');
      expect(formattedDate).toContain('2023');
    });

    it('should handle invalid date', () => {
      const formattedDate = component.getFormattedDate('invalid-date');
      expect(formattedDate).toBe('Unknown');
    });

    it('should format article length correctly', () => {
      expect(component.getFormattedLength(500)).toBe('500 characters');
      expect(component.getFormattedLength(1500)).toBe('1.5K characters');
      expect(component.getFormattedLength(1500000)).toBe('1.5M characters');
    });

    it('should handle zero length', () => {
      expect(component.getFormattedLength(0)).toBe('0 characters');
    });
  });

  describe('Retry Functionality', () => {
    it('should call getArticleDetail when retryLoad is called', () => {
      mockRouter.getCurrentNavigation.and.returnValue({
        extras: { state: { articleTitle: 'Test Article' } }
      } as any);
      fixture.detectChanges();

      mockWikipediaService.getArticleDetail.calls.reset();
      component.retryLoad();

      expect(mockWikipediaService.getArticleDetail).toHaveBeenCalledWith('Test Article');
    });
  });
});

// test code generated by AI

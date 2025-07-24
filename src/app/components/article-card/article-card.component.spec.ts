import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { NoopAnimationsModule } from '@angular/platform-browser/animations';

import { ArticleCardComponent } from './article-card.component';
import { WikipediaArticle } from '../../model/wikipedia-article.interface';

describe('ArticleCardComponent', () => {
  let component: ArticleCardComponent;
  let fixture: ComponentFixture<ArticleCardComponent>;
  let mockRouter: jasmine.SpyObj<Router>;

  const mockArticle: WikipediaArticle = {
    ns: 0,
    title: 'Test Article',
    pageid: 12345,
    size: 5000,
    wordcount: 500,
    snippet: 'This is a <em>test</em> article snippet with <strong>HTML</strong> content.',
    timestamp: '2024-01-15T10:30:00Z'
  };

  beforeEach(async () => {
    const routerSpy = jasmine.createSpyObj('Router', ['navigate']);

    await TestBed.configureTestingModule({
      imports: [
        ArticleCardComponent,
        MatCardModule,
        MatButtonModule,
        MatIconModule,
        NoopAnimationsModule
      ],
      providers: [
        { provide: Router, useValue: routerSpy }
      ]
    }).compileComponents();

    mockRouter = TestBed.inject(Router) as jasmine.SpyObj<Router>;
    fixture = TestBed.createComponent(ArticleCardComponent);
    component = fixture.componentInstance;
    component.article = mockArticle;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should display article title', () => {
    const titleElement = fixture.nativeElement.querySelector('.article-title');
    expect(titleElement.textContent).toContain('Test Article');
  });

  it('should display article snippet without HTML tags', () => {
    const snippetElement = fixture.nativeElement.querySelector('.article-snippet');
    expect(snippetElement.textContent).toContain('This is a test article snippet with HTML content.');
  });

  it('should display formatted word count', () => {
    const wordCountElement = fixture.nativeElement.querySelector('.word-count');
    expect(wordCountElement.textContent).toContain('500 words');
  });

  it('should display formatted date', () => {
    const dateElement = fixture.nativeElement.querySelector('.last-edited');
    expect(dateElement.textContent).toContain('Jan 15, 2024');
  });

  it('should handle single word count correctly', () => {
    component.article = { ...mockArticle, wordcount: 1 };
    expect(component.getFormattedWordCount()).toBe('1 word');
  });

  it('should handle zero word count correctly', () => {
    component.article = { ...mockArticle, wordcount: 0 };
    expect(component.getFormattedWordCount()).toBe('0 words');
  });

  it('should handle missing snippet gracefully', () => {
    component.article = { ...mockArticle, snippet: '' };
    expect(component.getFormattedSnippet()).toBe('No description available.');
  });

  it('should handle missing timestamp gracefully', () => {
    component.article = { ...mockArticle, timestamp: '' };
    expect(component.getFormattedDate()).toBe('Unknown date');
  });

  it('should handle invalid timestamp gracefully', () => {
    component.article = { ...mockArticle, timestamp: 'invalid-date' };
    expect(component.getFormattedDate()).toBe('Invalid date');
  });

  it('should truncate long snippets', () => {
    const longSnippet = 'A'.repeat(200);
    component.article = { ...mockArticle, snippet: longSnippet };
    const result = component.getFormattedSnippet();
    expect(result.length).toBeLessThanOrEqual(153); // 150 + '...'
    expect(result.endsWith('...')).toBeTruthy();
  });

  it('should generate correct Wikipedia URL', () => {
    const url = component.getWikipediaUrl();
    expect(url).toBe('https://en.wikipedia.org/wiki/Test%20Article');
  });

  it('should handle special characters in title for URL generation', () => {
    component.article = { ...mockArticle, title: 'Test & Special Characters!' };
    const url = component.getWikipediaUrl();
    expect(url).toBe('https://en.wikipedia.org/wiki/Test%20%26%20Special%20Characters!');
  });

  it('should navigate to article detail when card is clicked', () => {
    component.onCardClick();
    expect(mockRouter.navigate).toHaveBeenCalledWith(['/article'], {
      state: { articleTitle: 'Test Article' }
    });
  });

  it('should open Wikipedia URL when action button is clicked', () => {
    const windowSpy = spyOn(window, 'open');
    const mockEvent = new Event('click');
    spyOn(mockEvent, 'stopPropagation');
    
    component.openWikipediaArticle(mockEvent);
    
    expect(mockEvent.stopPropagation).toHaveBeenCalled();
    expect(windowSpy).toHaveBeenCalledWith('https://en.wikipedia.org/wiki/Test%20Article', '_blank');
  });

  it('should have proper accessibility attributes', () => {
    const cardElement = fixture.nativeElement.querySelector('.article-card');
    expect(cardElement.getAttribute('role')).toBe('button');
    expect(cardElement.getAttribute('tabindex')).toBe('0');
  });

  it('should have proper icon button accessibility', () => {
    const iconButton = fixture.nativeElement.querySelector('button[mat-icon-button]');
    expect(iconButton.getAttribute('aria-label')).toBe('Open article in Wikipedia');
    expect(iconButton.getAttribute('title')).toBe('Open in Wikipedia');
  });

  it('should display word count with proper formatting for large numbers', () => {
    component.article = { ...mockArticle, wordcount: 1234567 };
    expect(component.getFormattedWordCount()).toBe('1,234,567 words');
  });

  it('should handle HTML entities in snippet correctly', () => {
    component.article = { ...mockArticle, snippet: 'Test &amp; content with &lt;tags&gt;' };
    const result = component.getFormattedSnippet();
    expect(result).toBe('Test & content with <tags>');
  });
});

// test code generated by AI

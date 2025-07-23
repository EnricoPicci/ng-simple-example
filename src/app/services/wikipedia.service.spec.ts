import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { skip, take, tap, timeout } from 'rxjs/operators';

import { WikipediaService } from './wikipedia.service';
import { WikipediaSearchState } from '../model/wikipedia-article.interface';

describe('WikipediaService', () => {
  let service: WikipediaService;

  beforeEach(() => {
    jasmine.DEFAULT_TIMEOUT_INTERVAL = 15000; // 15 seconds for real API calls
    
    TestBed.configureTestingModule({
      providers: [
        WikipediaService,
        provideHttpClient()
      ]
    });
    
    service = TestBed.inject(WikipediaService);
  });

  afterEach(() => {
    service.destroy();
    jasmine.DEFAULT_TIMEOUT_INTERVAL = 5000; // Reset to default
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  describe('initial state', () => {
    it('should have correct initial state', (done) => {
      service.searchState$.pipe(take(1)).subscribe({
        next: (state: WikipediaSearchState) => {
          expect(state.articles).toEqual([]);
          expect(state.totalHits).toBe(0);
          expect(state.loading).toBeFalse();
          expect(state.error).toBeNull();
          expect(state.lastSearchTerm).toBeNull();
          done();
        },
        error: (error) => done.fail(`Test failed with error: ${error}`)
      });
    });
  });

  describe('searchArticles', () => {
    it('should perform search and return results', (done) => {
      service.searchState$.pipe(
        skip(2), // Skip initial and loading states
        take(1),
        timeout(10000)
      ).subscribe({
        next: (state) => {
          expect(state.loading).toBeFalse();
          expect(state.articles.length).toBeGreaterThan(0);
          expect(state.totalHits).toBeGreaterThan(0);
          expect(state.error).toBeNull();
          expect(state.lastSearchTerm).toBe('Angular');
          
          // Verify article structure
          const firstArticle = state.articles[0];
          expect(firstArticle.title).toBeDefined();
          expect(firstArticle.snippet).toBeDefined();
          expect(firstArticle.size).toBeDefined();
          expect(firstArticle.wordcount).toBeDefined();
          expect(firstArticle.pageid).toBeDefined();
          
          done();
        },
        error: (error) => done.fail(`Test failed with error: ${error}`)
      });

      // The structure of this test foresees that the subscription is done before the search
      // is triggered given that it assumes to skip 2 values (initial and loading) before running
      // the test.
        // If we trigger the search before the subscription, it should skip only 1 value (loading)
        // given that the initial state notification is before the subscription and therefore the
        // subscription will not receive it.
      service.searchArticles('Angular');
    });

    it('should set loading state during search', (done) => {
      let loadingStateObserved = false;
      
      service.searchState$.pipe(
        timeout(15000)
      ).subscribe({
        next: (state) => {
          if (state.loading && !loadingStateObserved) {
            loadingStateObserved = true;
            expect(state.loading).toBeTrue();
            expect(state.lastSearchTerm).toBe('Vue');
            done();
          }
        },
        error: (error) => done.fail(`Test failed with error: ${error}`)
      });
      
      service.searchArticles('Vue');
    });

    it('should emit results through searchResults$ observable', (done) => {
      service.searchResults$.pipe(
        take(1),
        timeout(15000)
      ).subscribe({
        next: (articles) => {
          expect(articles.length).toBeGreaterThan(0);
          expect(articles[0].title).toBeDefined();
          done();
        },
        error: (error) => done.fail(`Test failed with error: ${error}`)
      });
      
      service.searchArticles('React');
    });

    it('should handle empty search response', (done) => {
        // the structure of this test foresees that the subscription is done before the search
        // is triggeret given that is assumes to skip 2 values (initial and loading) before running
        // the test.
        // If we trigger the search before the subscription, it should skip only 1 value (loading)
        // given that the initial state notification is before the subscription and therefore the 
        // subscription will not receive it.
      service.searchState$.pipe(
        tap(state => {
            console.log('Search state:', state);
        }),
        skip(2), // Skip initial and loading states
        take(1),
        timeout(10000)
      ).subscribe({
        next: (state) => {
          expect(state.loading).toBeFalse();
          expect(state.articles).toEqual([]);
          expect(state.totalHits).toBe(0);
          expect(state.error).toBeNull();
          done();
        },
        error: (error) => done.fail(`Test failed with error: ${error}`)
      });
      
      // Use an obscure term that likely won't have results
      service.searchArticles('xjqmvz12345randomterm');
    });

    it('should handle search term with special characters', (done) => {
      service.searchState$.pipe(
        skip(2), // Skip initial and loading states
        take(1),
        timeout(10000)
      ).subscribe({
        next: (state) => {
          expect(state.loading).toBeFalse();
          expect(state.lastSearchTerm).toBe('C# programming');
          // Should handle URL encoding properly
          expect(state.error).toBeNull();
          done();
        },
        error: (error) => done.fail(`Test failed with error: ${error}`)
      });
      
      // Test with special characters that should be encoded properly
      service.searchArticles('C# programming');
    });

    it('should handle empty search term', (done) => {
      service.searchState$.pipe(skip(1)).subscribe({
        next: (state) => {
          expect(state.error).toBe('Search term cannot be empty');
          expect(state.loading).toBeFalse();
          done();
        },
        error: (error) => done.fail(`Test failed with error: ${error}`)
      });

      service.searchArticles('');
    });

    it('should handle whitespace-only search term', (done) => {
      service.searchState$.pipe(skip(1)).subscribe({
        next: (state) => {
          expect(state.error).toBe('Search term cannot be empty');
          expect(state.loading).toBeFalse();
          done();
        },
        error: (error) => done.fail(`Test failed with error: ${error}`)
      });

      service.searchArticles('   ');
    });
  });

  describe('clearSearchResults', () => {
    it('should clear search results and reset state', (done) => {
      // First perform a search
      service.searchArticles('Vue');
      
      // Wait for search to complete, then clear
      service.searchState$.pipe(
        skip(1), // Skip loading state (initial state is already skipped since we triggered the search before the subscription)
        take(1),
        timeout(10000)
      ).subscribe({
        next: (state) => {
          // Verify search completed
          expect(state.articles.length).toBeGreaterThan(0);
          
          // Now clear and verify
          service.clearSearchResults();
          
          const clearedState = service.getCurrentSearchState();
          expect(clearedState.articles).toEqual([]);
          expect(clearedState.totalHits).toBe(0);
          expect(clearedState.loading).toBeFalse();
          expect(clearedState.error).toBeNull();
          expect(clearedState.lastSearchTerm).toBeNull();
          done();
        },
        error: (error) => done.fail(`Test failed with error: ${error}`)
      });
    });
  });

  describe('getCurrentSearchState', () => {
    it('should return initial state', () => {
      const state = service.getCurrentSearchState();
      
      expect(state.articles).toEqual([]);
      expect(state.totalHits).toBe(0);
      expect(state.loading).toBeFalse();
      expect(state.error).toBeNull();
      expect(state.lastSearchTerm).toBeNull();
    });

    it('should return current state after search', (done) => {
      service.searchState$.pipe(
        skip(1), // Skip initial and loading states
        take(1),
        timeout(10000)
      ).subscribe({
        next: (state) => {
          const currentState = service.getCurrentSearchState();
          expect(currentState.articles).toEqual(state.articles);
          expect(currentState.totalHits).toBe(state.totalHits);
          expect(currentState.lastSearchTerm).toBe('Angular');
          done();
        },
        error: (error) => done.fail(`Test failed with error: ${error}`)
      });

      service.searchArticles('Angular');
    });
  });

  describe('isLoading', () => {
    it('should return false initially', () => {
      expect(service.isLoading()).toBeFalse();
    });

    it('should return true during search', () => {
      service.searchArticles('Angular');
      expect(service.isLoading()).toBeTrue();
    });

    it('should return false after search completes', (done) => {
      service.searchState$.pipe(
        skip(2), // Skip initial and loading states
        take(1),
        timeout(10000)
      ).subscribe({
        next: () => {
          expect(service.isLoading()).toBeFalse();
          done();
        },
        error: (error) => done.fail(`Test failed with error: ${error}`)
      });
      
      service.searchArticles('Angular');
    });
  });

  describe('getLastSearchTerm', () => {
    it('should return null initially', () => {
      expect(service.getLastSearchTerm()).toBeNull();
    });

    it('should return the last search term after search', () => {
      const searchTerm = 'Angular';
      service.searchArticles(searchTerm);
      expect(service.getLastSearchTerm()).toBe(searchTerm);
    });

    it('should return null after clearing results', (done) => {
      service.searchState$.pipe(
        skip(2), // Skip initial and loading states
        take(1),
        timeout(10000)
      ).subscribe({
        next: () => {
          service.clearSearchResults();
          expect(service.getLastSearchTerm()).toBeNull();
          done();
        },
        error: (error) => done.fail(`Test failed with error: ${error}`)
      });

      service.searchArticles('Angular');
    });
  });

  describe('destroy', () => {
    it('should complete all subjects when destroy is called', () => {
      let searchStateCompleted = false;
      let searchResultsCompleted = false;

      service.searchState$.subscribe({
        complete: () => searchStateCompleted = true
      });

      service.searchResults$.subscribe({
        complete: () => searchResultsCompleted = true
      });

      service.destroy();

      expect(searchStateCompleted).toBeTrue();
      expect(searchResultsCompleted).toBeTrue();
    });
  });
});

// test code generated by AI

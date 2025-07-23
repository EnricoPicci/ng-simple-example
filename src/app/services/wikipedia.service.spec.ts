import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { skip, take, tap, timeout } from 'rxjs/operators';

import { WikipediaService } from './wikipedia.service';
import { WikipediaSearchState, WikipediaArticleDetailState } from '../model/wikipedia-article.interface';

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
      let articleDetailStateCompleted = false;
      let articleDetailCompleted = false;

      service.searchState$.subscribe({
        complete: () => searchStateCompleted = true
      });

      service.searchResults$.subscribe({
        complete: () => searchResultsCompleted = true
      });

      service.articleDetailState$.subscribe({
        complete: () => articleDetailStateCompleted = true
      });

      service.articleDetail$.subscribe({
        complete: () => articleDetailCompleted = true
      });

      service.destroy();

      expect(searchStateCompleted).toBeTrue();
      expect(searchResultsCompleted).toBeTrue();
      expect(articleDetailStateCompleted).toBeTrue();
      expect(articleDetailCompleted).toBeTrue();
    });
  });

  describe('article detail functionality', () => {
    describe('initial article detail state', () => {
      it('should have correct initial article detail state', (done) => {
        service.articleDetailState$.pipe(take(1)).subscribe({
          next: (state: WikipediaArticleDetailState) => {
            expect(state.articleDetail).toBeNull();
            expect(state.loading).toBeFalse();
            expect(state.error).toBeNull();
            expect(state.lastRequestedTitle).toBeNull();
            done();
          },
          error: (error) => done.fail(`Test failed with error: ${error}`)
        });
      });
    });

    describe('getArticleDetail', () => {
      it('should retrieve article detail and return content', (done) => {
        service.articleDetailState$.pipe(
          skip(2), // Skip initial and loading states
          take(1),
          timeout(15000)
        ).subscribe({
          next: (state) => {
            expect(state.loading).toBeFalse();
            expect(state.articleDetail).not.toBeNull();
            expect(state.error).toBeNull();
            expect(state.lastRequestedTitle).toBe('Angular (web framework)');
            
            // Verify article detail structure
            const articleDetail = state.articleDetail!;
            expect(articleDetail.title).toBeDefined();
            expect(articleDetail.extract).toBeDefined();
            expect(articleDetail.pageid).toBeDefined();
            expect(articleDetail.ns).toBeDefined();
            expect(articleDetail.length).toBeDefined();
            
            done();
          },
          error: (error) => done.fail(`Test failed with error: ${error}`)
        });

        service.getArticleDetail('Angular (web framework)');
      });

      it('should set loading state during article detail retrieval', (done) => {
        let loadingStateObserved = false;
        
        service.articleDetailState$.pipe(
          timeout(15000)
        ).subscribe({
          next: (state) => {
            if (state.loading && !loadingStateObserved) {
              loadingStateObserved = true;
              expect(state.loading).toBeTrue();
              expect(state.lastRequestedTitle).toBe('React');
              done();
            }
          },
          error: (error) => done.fail(`Test failed with error: ${error}`)
        });
        
        service.getArticleDetail('React');
      });

      it('should emit article detail through articleDetail$ observable', (done) => {
        service.articleDetail$.pipe(
          take(1),
          timeout(15000)
        ).subscribe({
          next: (articleDetail) => {
            expect(articleDetail.title).toBeDefined();
            expect(articleDetail.extract).toBeDefined();
            expect(articleDetail.pageid).toBeDefined();
            done();
          },
          error: (error) => done.fail(`Test failed with error: ${error}`)
        });
        
        service.getArticleDetail('Vue.js');
      });

      it('should handle article not found', (done) => {
        service.articleDetailState$.pipe(
          skip(2), // Skip initial and loading states
          take(1),
          timeout(10000)
        ).subscribe({
          next: (state) => {
            expect(state.loading).toBeFalse();
            expect(state.articleDetail).toBeNull();
            expect(state.error).toBe('Article not found');
            expect(state.lastRequestedTitle).toBe('ThisArticleDoesNotExist12345');
            done();
          },
          error: (error) => done.fail(`Test failed with error: ${error}`)
        });
        
        service.getArticleDetail('ThisArticleDoesNotExist12345');
      });

      it('should handle article title with special characters', (done) => {
        service.articleDetailState$.pipe(
          skip(2), // Skip initial and loading states
          take(1),
          timeout(10000)
        ).subscribe({
          next: (state) => {
            expect(state.loading).toBeFalse();
            expect(state.lastRequestedTitle).toBe('C# (programming language)');
            // Should handle URL encoding properly
            expect(state.error).toBeNull();
            done();
          },
          error: (error) => done.fail(`Test failed with error: ${error}`)
        });
        
        service.getArticleDetail('C# (programming language)');
      });

      it('should handle empty article title', (done) => {
        service.articleDetailState$.pipe(skip(1)).subscribe({
          next: (state) => {
            expect(state.error).toBe('Article title cannot be empty');
            expect(state.loading).toBeFalse();
            done();
          },
          error: (error) => done.fail(`Test failed with error: ${error}`)
        });

        service.getArticleDetail('');
      });

      it('should handle whitespace-only article title', (done) => {
        service.articleDetailState$.pipe(skip(1)).subscribe({
          next: (state) => {
            expect(state.error).toBe('Article title cannot be empty');
            expect(state.loading).toBeFalse();
            done();
          },
          error: (error) => done.fail(`Test failed with error: ${error}`)
        });

        service.getArticleDetail('   ');
      });
    });

    describe('clearArticleDetail', () => {
      it('should clear article detail and reset state', (done) => {
        // First retrieve an article detail
        service.getArticleDetail('React');
        
        // Wait for article detail to load, then clear
        service.articleDetailState$.pipe(
          skip(1), // Skip loading state
          take(1),
          timeout(10000)
        ).subscribe({
          next: (state) => {
            // Verify article detail loaded
            expect(state.articleDetail).not.toBeNull();
            
            // Now clear and verify
            service.clearArticleDetail();
            
            const clearedState = service.getCurrentArticleDetailState();
            expect(clearedState.articleDetail).toBeNull();
            expect(clearedState.loading).toBeFalse();
            expect(clearedState.error).toBeNull();
            expect(clearedState.lastRequestedTitle).toBeNull();
            done();
          },
          error: (error) => done.fail(`Test failed with error: ${error}`)
        });
      });
    });

    describe('getCurrentArticleDetailState', () => {
      it('should return initial article detail state', () => {
        const state = service.getCurrentArticleDetailState();
        
        expect(state.articleDetail).toBeNull();
        expect(state.loading).toBeFalse();
        expect(state.error).toBeNull();
        expect(state.lastRequestedTitle).toBeNull();
      });

      it('should return current state after article detail request', (done) => {
        service.articleDetailState$.pipe(
          skip(1), // Skip loading state
          take(1),
          timeout(10000)
        ).subscribe({
          next: (state) => {
            const currentState = service.getCurrentArticleDetailState();
            expect(currentState.articleDetail).toEqual(state.articleDetail);
            expect(currentState.lastRequestedTitle).toBe('Vue.js');
            done();
          },
          error: (error) => done.fail(`Test failed with error: ${error}`)
        });

        service.getArticleDetail('Vue.js');
      });
    });

    describe('isArticleDetailLoading', () => {
      it('should return false initially', () => {
        expect(service.isArticleDetailLoading()).toBeFalse();
      });

      it('should return true during article detail retrieval', () => {
        service.getArticleDetail('Angular');
        expect(service.isArticleDetailLoading()).toBeTrue();
      });

      it('should return false after article detail retrieval completes', (done) => {
        service.articleDetailState$.pipe(
          skip(2), // Skip initial and loading states
          take(1),
          timeout(10000)
        ).subscribe({
          next: () => {
            expect(service.isArticleDetailLoading()).toBeFalse();
            done();
          },
          error: (error) => done.fail(`Test failed with error: ${error}`)
        });
        
        service.getArticleDetail('Angular');
      });
    });

    describe('getLastRequestedTitle', () => {
      it('should return null initially', () => {
        expect(service.getLastRequestedTitle()).toBeNull();
      });

      it('should return the last requested title after article detail request', () => {
        const articleTitle = 'Vue.js';
        service.getArticleDetail(articleTitle);
        expect(service.getLastRequestedTitle()).toBe(articleTitle);
      });

      it('should return null after clearing article detail', (done) => {
        service.articleDetailState$.pipe(
          skip(2), // Skip initial and loading states
          take(1),
          timeout(10000)
        ).subscribe({
          next: () => {
            service.clearArticleDetail();
            expect(service.getLastRequestedTitle()).toBeNull();
            done();
          },
          error: (error) => done.fail(`Test failed with error: ${error}`)
        });

        service.getArticleDetail('Angular');
      });
    });

    describe('getCurrentArticleDetail', () => {
      it('should return null initially', () => {
        expect(service.getCurrentArticleDetail()).toBeNull();
      });

      it('should return the current article detail after successful request', (done) => {
        service.articleDetailState$.pipe(
          skip(2), // Skip initial and loading states
          take(1),
          timeout(10000)
        ).subscribe({
          next: () => {
            const articleDetail = service.getCurrentArticleDetail();
            expect(articleDetail).not.toBeNull();
            expect(articleDetail!.title).toBeDefined();
            done();
          },
          error: (error) => done.fail(`Test failed with error: ${error}`)
        });

        service.getArticleDetail('React');
      });

      it('should return null after clearing article detail', (done) => {
        service.articleDetailState$.pipe(
          skip(2), // Skip initial and loading states
          take(1),
          timeout(10000)
        ).subscribe({
          next: () => {
            service.clearArticleDetail();
            expect(service.getCurrentArticleDetail()).toBeNull();
            done();
          },
          error: (error) => done.fail(`Test failed with error: ${error}`)
        });

        service.getArticleDetail('Vue.js');
      });
    });
  });
});

// test code generated by AI

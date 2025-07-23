import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams, HttpErrorResponse } from '@angular/common/http';
import { BehaviorSubject, ReplaySubject, Observable, catchError, retry, delay, of } from 'rxjs';
import { WikipediaSearchResponse, WikipediaSearchState, WikipediaArticle } from '../model/wikipedia-article.interface';

/**
 * WikipediaService manages Wikipedia article search functionality.
 * This service provides methods to search Wikipedia articles and manages the state of search results.
 */
@Injectable({
  providedIn: 'root'
})
export class WikipediaService {
  private readonly httpClient = inject(HttpClient);

  // Wikipedia API endpoint
  private readonly WIKIPEDIA_API_URL = 'https://en.wikipedia.org/w/api.php';

  // Private state properties following the example service pattern
  private readonly _searchState = new BehaviorSubject<WikipediaSearchState>({
    articles: [],
    totalHits: 0,
    loading: false,
    error: null,
    lastSearchTerm: null
  });

  private readonly _searchResults = new ReplaySubject<WikipediaArticle[]>(1);

  /**
   * Observable stream for the complete search state.
   * This includes articles, loading status, error state, and metadata.
   */
  public readonly searchState$: Observable<WikipediaSearchState> = this._searchState.asObservable();

  /**
   * Observable stream for search results articles only.
   * This will replay the last emitted articles to new subscribers.
   */
  public readonly searchResults$: Observable<WikipediaArticle[]> = this._searchResults.asObservable();

  constructor() {}

  /**
   * Searches Wikipedia for articles matching the given search term.
   * Updates the service state with loading, results, or error information.
   * 
   * @param searchTerm The term to search for in Wikipedia articles
   * @param limit Optional limit for number of results (default: 10, max: 50)
   */
  public searchArticles(searchTerm: string, limit: number = 10): void {
    if (!searchTerm || searchTerm.trim().length === 0) {
      this.setError('Search term cannot be empty');
      return;
    }

    // Validate limit
    const validatedLimit = Math.min(Math.max(limit, 1), 50);

    // Set loading state
    this.setLoadingState(true, searchTerm);

    // Prepare API parameters
    const params = new HttpParams({
      fromObject: {
        action: 'query',
        list: 'search',
        srsearch: searchTerm.trim(),
        format: 'json',
        origin: '*', // Enable CORS
        srlimit: validatedLimit.toString(),
        srprop: 'size|wordcount|timestamp|snippet'
      }
    });

    // Make API request with error handling and retry logic
    this.httpClient.get<WikipediaSearchResponse>(this.WIKIPEDIA_API_URL, { params })
      .pipe(
        retry(2), // Retry failed requests up to 2 times
        catchError((error: HttpErrorResponse) => this.handleSearchError(error))
      )
      .subscribe({
        next: (response) => this.handleSearchSuccess(response, searchTerm),
        error: (error) => this.handleSearchError(error)
      });
  }

  /**
   * Clears the current search results and resets the search state.
   */
  public clearSearchResults(): void {
    const clearedState: WikipediaSearchState = {
      articles: [],
      totalHits: 0,
      loading: false,
      error: null,
      lastSearchTerm: null
    };

    this._searchState.next(clearedState);
    this._searchResults.next([]);
  }

  /**
   * Gets the current search state synchronously.
   * 
   * @returns The current WikipediaSearchState
   */
  public getCurrentSearchState(): WikipediaSearchState {
    return this._searchState.value;
  }

  /**
   * Checks if a search operation is currently in progress.
   * 
   * @returns True if loading, false otherwise
   */
  public isLoading(): boolean {
    return this._searchState.value.loading;
  }

  /**
   * Gets the last search term that was used.
   * 
   * @returns The last search term or null if no search has been performed
   */
  public getLastSearchTerm(): string | null {
    return this._searchState.value.lastSearchTerm;
  }

  /**
   * Handles successful search response from Wikipedia API.
   * 
   * @param response The Wikipedia API response
   * @param searchTerm The search term that was used
   */
  private handleSearchSuccess(response: WikipediaSearchResponse, searchTerm: string): void {
    try {
      const articles = response.query?.search || [];
      const totalHits = response.query?.searchinfo?.totalhits || 0;

      const newState: WikipediaSearchState = {
        articles,
        totalHits,
        loading: false,
        error: null,
        lastSearchTerm: searchTerm
      };

      this._searchState.next(newState);
      this._searchResults.next(articles);
    } catch (error) {
      this.setError('Failed to process search results');
    }
  }

  /**
   * Handles errors that occur during the search operation.
   * 
   * @param error The error that occurred
   * @returns Observable that emits an empty response
   */
  private handleSearchError(error: any): Observable<WikipediaSearchResponse> {
    let errorMessage = 'An error occurred while searching Wikipedia';

    if (error instanceof HttpErrorResponse) {
      switch (error.status) {
        case 0:
          errorMessage = 'Network error - please check your internet connection';
          break;
        case 429:
          errorMessage = 'Too many requests - please wait a moment before searching again';
          break;
        case 500:
        case 502:
        case 503:
        case 504:
          errorMessage = 'Wikipedia service is temporarily unavailable';
          break;
        default:
          errorMessage = `Wikipedia API error (${error.status}): ${error.message}`;
      }
    } else if (error?.message) {
      errorMessage = error.message;
    }

    this.setError(errorMessage);
    
    // Return empty response to complete the observable stream
    return of({
      batchcomplete: '',
      query: {
        searchinfo: { totalhits: 0 },
        search: []
      }
    } as WikipediaSearchResponse);
  }

  /**
   * Sets the loading state and optionally updates the search term.
   * 
   * @param loading Whether the search is loading
   * @param searchTerm Optional search term to update
   */
  private setLoadingState(loading: boolean, searchTerm?: string): void {
    const currentState = this._searchState.value;
    const newState: WikipediaSearchState = {
      ...currentState,
      loading,
      error: null, // Clear any previous error when starting a new search
      lastSearchTerm: searchTerm || currentState.lastSearchTerm
    };

    this._searchState.next(newState);
  }

  /**
   * Sets an error state with the provided error message.
   * 
   * @param errorMessage The error message to set
   */
  private setError(errorMessage: string): void {
    const currentState = this._searchState.value;
    const newState: WikipediaSearchState = {
      ...currentState,
      loading: false,
      error: errorMessage
    };

    this._searchState.next(newState);
  }

  /**
   * Cleanup method to complete all subjects when the service is destroyed.
   * This should be called when the service is no longer needed to prevent memory leaks.
   */
  public destroy(): void {
    this._searchState.complete();
    this._searchResults.complete();
  }
}

// code generated by AI with specific instructions

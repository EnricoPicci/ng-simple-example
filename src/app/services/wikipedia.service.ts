import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams, HttpErrorResponse } from '@angular/common/http';
import { BehaviorSubject, ReplaySubject, Observable, catchError, retry, delay, of } from 'rxjs';
import { 
  WikipediaSearchResponse, 
  WikipediaSearchState, 
  WikipediaArticle,
  WikipediaArticleDetailResponse,
  WikipediaArticleDetailState,
  WikipediaArticleDetail,
  Message,
  MessageType
} from '../model/wikipedia-article.interface';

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

  private readonly _articleDetailState = new BehaviorSubject<WikipediaArticleDetailState>({
    articleDetail: null,
    loading: false,
    error: null,
    lastRequestedTitle: null
  });

  private readonly _articleDetail = new ReplaySubject<WikipediaArticleDetail>(1);

  // Message system for success and error notifications
  private readonly _messages = new BehaviorSubject<Message[]>([]);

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

  /**
   * Observable stream for the complete article detail state.
   * This includes article detail, loading status, error state, and metadata.
   */
  public readonly articleDetailState$: Observable<WikipediaArticleDetailState> = this._articleDetailState.asObservable();

  /**
   * Observable stream for article detail only.
   * This will replay the last emitted article detail to new subscribers.
   */
  public readonly articleDetail$: Observable<WikipediaArticleDetail> = this._articleDetail.asObservable();

  /**
   * Observable stream for application messages (success, error, info, warning).
   * Components can subscribe to this to display notifications to the user.
   */
  public readonly messages$: Observable<Message[]> = this._messages.asObservable();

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
   * Retrieves the detailed content of a Wikipedia article by its title.
   * Updates the service state with loading, article detail, or error information.
   * 
   * @param articleTitle The title of the Wikipedia article to retrieve
   */
  public getArticleDetail(articleTitle: string): void {
    if (!articleTitle || articleTitle.trim().length === 0) {
      this.setArticleDetailError('Article title cannot be empty');
      return;
    }

    // Set loading state
    this.setArticleDetailLoadingState(true, articleTitle);

    // Prepare API parameters for article detail retrieval
    const params = new HttpParams({
      fromObject: {
        action: 'query',
        format: 'json',
        origin: '*', // Enable CORS
        prop: 'extracts|pageimages|info',
        titles: articleTitle.trim(),
        exintro: 'false', // Get full extract, not just intro
        explaintext: 'false', // Get HTML format
        exsectionformat: 'wiki',
        piprop: 'thumbnail',
        pithumbsize: '300',
        inprop: 'url'
      }
    });

    // Make API request with error handling and retry logic
    this.httpClient.get<WikipediaArticleDetailResponse>(this.WIKIPEDIA_API_URL, { params })
      .pipe(
        retry(2), // Retry failed requests up to 2 times
        catchError((error: HttpErrorResponse) => this.handleArticleDetailError(error))
      )
      .subscribe({
        next: (response) => this.handleArticleDetailSuccess(response, articleTitle),
        error: (error) => this.handleArticleDetailError(error)
      });
  }

  /**
   * Clears the current article detail and resets the article detail state.
   */
  public clearArticleDetail(): void {
    const clearedState: WikipediaArticleDetailState = {
      articleDetail: null,
      loading: false,
      error: null,
      lastRequestedTitle: null
    };

    this._articleDetailState.next(clearedState);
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
   * Gets the current article detail state synchronously.
   * 
   * @returns The current WikipediaArticleDetailState
   */
  public getCurrentArticleDetailState(): WikipediaArticleDetailState {
    return this._articleDetailState.value;
  }

  /**
   * Checks if an article detail operation is currently in progress.
   * 
   * @returns True if loading, false otherwise
   */
  public isArticleDetailLoading(): boolean {
    return this._articleDetailState.value.loading;
  }

  /**
   * Gets the last article title that was requested.
   * 
   * @returns The last requested article title or null if no request has been made
   */
  public getLastRequestedTitle(): string | null {
    return this._articleDetailState.value.lastRequestedTitle;
  }

  /**
   * Gets the current article detail if available.
   * 
   * @returns The current article detail or null if none is available
   */
  public getCurrentArticleDetail(): WikipediaArticleDetail | null {
    return this._articleDetailState.value.articleDetail;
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

      // Add success message
      if (articles.length > 0) {
        this.addMessage(
          'success',
          `Found ${articles.length} result${articles.length === 1 ? '' : 's'} for "${searchTerm}"`,
          true,
          4000
        );
      } else {
        this.addMessage(
          'info',
          `No results found for "${searchTerm}". Try different search terms.`,
          true,
          5000
        );
      }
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
    
    // Add error message to the message system
    this.addMessage('error', errorMessage, false);
  }

  /**
   * Handles successful article detail response from Wikipedia API.
   * 
   * @param response The Wikipedia API response
   * @param articleTitle The article title that was requested
   */
  private handleArticleDetailSuccess(response: WikipediaArticleDetailResponse, articleTitle: string): void {
    try {
      const pages = response.query?.pages || {};
      const pageIds = Object.keys(pages);
      
      if (pageIds.length === 0 || pageIds[0] === '-1') {
        this.setArticleDetailError('Article not found');
        return;
      }

      const articleDetail = pages[pageIds[0]];
      
      if (!articleDetail) {
        this.setArticleDetailError('Article content not available');
        return;
      }

      const newState: WikipediaArticleDetailState = {
        articleDetail,
        loading: false,
        error: null,
        lastRequestedTitle: articleTitle
      };

      this._articleDetailState.next(newState);
      this._articleDetail.next(articleDetail);

      // Add success message
      this.addMessage(
        'success',
        `Successfully loaded article: "${articleDetail.title}"`,
        true,
        4000
      );
    } catch (error) {
      this.setArticleDetailError('Failed to process article detail');
    }
  }

  /**
   * Handles errors that occur during the article detail operation.
   * 
   * @param error The error that occurred
   * @returns Observable that emits an empty response
   */
  private handleArticleDetailError(error: any): Observable<WikipediaArticleDetailResponse> {
    let errorMessage = 'An error occurred while retrieving article details';

    if (error instanceof HttpErrorResponse) {
      switch (error.status) {
        case 0:
          errorMessage = 'Network error - please check your internet connection';
          break;
        case 404:
          errorMessage = 'Article not found';
          break;
        case 429:
          errorMessage = 'Too many requests - please wait a moment before trying again';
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

    this.setArticleDetailError(errorMessage);
    
    // Return empty response to complete the observable stream
    return of({
      batchcomplete: '',
      query: {
        pages: {}
      }
    } as WikipediaArticleDetailResponse);
  }

  /**
   * Sets the loading state for article detail and optionally updates the requested title.
   * 
   * @param loading Whether the article detail is loading
   * @param articleTitle Optional article title to update
   */
  private setArticleDetailLoadingState(loading: boolean, articleTitle?: string): void {
    const currentState = this._articleDetailState.value;
    const newState: WikipediaArticleDetailState = {
      ...currentState,
      loading,
      error: null, // Clear any previous error when starting a new request
      lastRequestedTitle: articleTitle || currentState.lastRequestedTitle
    };

    this._articleDetailState.next(newState);
  }

  /**
   * Sets an error state for article detail with the provided error message.
   * 
   * @param errorMessage The error message to set
   */
  private setArticleDetailError(errorMessage: string): void {
    const currentState = this._articleDetailState.value;
    const newState: WikipediaArticleDetailState = {
      ...currentState,
      loading: false,
      error: errorMessage
    };

    this._articleDetailState.next(newState);
    
    // Add error message to the message system
    this.addMessage('error', errorMessage, false);
  }

  /**
   * Adds a message to the message queue.
   * 
   * @param type The type of message (success, error, info, warning)
   * @param text The message text
   * @param autoDismiss Whether the message should auto-dismiss (default: true for success/info, false for error/warning)
   * @param duration Duration in milliseconds before auto-dismiss (default: 5000ms)
   */
  public addMessage(type: MessageType, text: string, autoDismiss?: boolean, duration?: number): void {
    const message: Message = {
      id: this.generateMessageId(),
      type,
      text,
      timestamp: new Date(),
      autoDismiss: autoDismiss ?? (type === 'success' || type === 'info'),
      duration: duration ?? 5000
    };

    const currentMessages = this._messages.value;
    this._messages.next([...currentMessages, message]);

    // Auto-dismiss if configured
    if (message.autoDismiss) {
      setTimeout(() => {
        this.removeMessage(message.id);
      }, message.duration);
    }
  }

  /**
   * Removes a message from the message queue.
   * 
   * @param messageId The ID of the message to remove
   */
  public removeMessage(messageId: string): void {
    const currentMessages = this._messages.value;
    const filteredMessages = currentMessages.filter(msg => msg.id !== messageId);
    this._messages.next(filteredMessages);
  }

  /**
   * Clears all messages from the queue.
   */
  public clearAllMessages(): void {
    this._messages.next([]);
  }

  /**
   * Gets the current messages synchronously.
   * 
   * @returns The current array of messages
   */
  public getCurrentMessages(): Message[] {
    return this._messages.value;
  }

  /**
   * Generates a unique ID for a message.
   * 
   * @returns A unique message ID
   */
  private generateMessageId(): string {
    return `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Cleanup method to complete all subjects when the service is destroyed.
   * This should be called when the service is no longer needed to prevent memory leaks.
   */
  public destroy(): void {
    this._searchState.complete();
    this._searchResults.complete();
    this._articleDetailState.complete();
    this._articleDetail.complete();
    this._messages.complete();
  }
}

// code generated by AI with specific instructions

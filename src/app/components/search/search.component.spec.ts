import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ReactiveFormsModule, FormBuilder } from '@angular/forms';

import { SearchComponent } from './search.component';
import { WikipediaService } from '../../services/wikipedia.service';
import { WikipediaSearchState } from '../../model/wikipedia-article.interface';
import { BehaviorSubject } from 'rxjs';

describe('SearchComponent', () => {
  let component: SearchComponent;
  let fixture: ComponentFixture<SearchComponent>;
  let wikipediaService: WikipediaService;
  let searchStateMock: BehaviorSubject<WikipediaSearchState>;

  beforeEach(async () => {
    // Create a mock search state
    searchStateMock = new BehaviorSubject<WikipediaSearchState>({
      articles: [],
      totalHits: 0,
      loading: false,
      error: null,
      lastSearchTerm: null
    });

    // Create a spy object for WikipediaService
    const wikipediaServiceSpy = jasmine.createSpyObj('WikipediaService', [
      'searchArticles',
      'clearSearchResults'
    ], {
      searchState$: searchStateMock.asObservable()
    });

    await TestBed.configureTestingModule({
      imports: [
        SearchComponent,
        ReactiveFormsModule
      ],
      providers: [
        { provide: WikipediaService, useValue: wikipediaServiceSpy },
        FormBuilder
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(SearchComponent);
    component = fixture.componentInstance;
    wikipediaService = TestBed.inject(WikipediaService);
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should initialize with empty search form', () => {
    expect(component.searchForm).toBeDefined();
    expect(component.searchForm.get('searchTerm')?.value).toBe('');
  });

  it('should have required validator on search term', () => {
    const searchTermControl = component.searchForm.get('searchTerm');
    expect(searchTermControl?.hasError('required')).toBeTruthy();
  });

  it('should have minlength validator on search term', () => {
    const searchTermControl = component.searchForm.get('searchTerm');
    searchTermControl?.setValue('a');
    expect(searchTermControl?.hasError('minlength')).toBeTruthy();
  });

  it('should have maxlength validator on search term', () => {
    const searchTermControl = component.searchForm.get('searchTerm');
    const longText = 'a'.repeat(101);
    searchTermControl?.setValue(longText);
    expect(searchTermControl?.hasError('maxlength')).toBeTruthy();
  });

  it('should be valid with proper search term', () => {
    const searchTermControl = component.searchForm.get('searchTerm');
    searchTermControl?.setValue('angular');
    expect(component.searchForm.valid).toBeTruthy();
  });

  it('should call wikipediaService.searchArticles when onSearch is called with valid form', () => {
    const searchTerm = 'angular';
    component.searchForm.get('searchTerm')?.setValue(searchTerm);
    
    component.onSearch();
    
    expect(wikipediaService.searchArticles).toHaveBeenCalledWith(searchTerm);
  });

  it('should not call wikipediaService.searchArticles when form is invalid', () => {
    component.searchForm.get('searchTerm')?.setValue('');
    
    component.onSearch();
    
    expect(wikipediaService.searchArticles).not.toHaveBeenCalled();
  });

  it('should mark form as touched when submitting invalid form', () => {
    component.searchForm.get('searchTerm')?.setValue('');
    
    component.onSearch();
    
    expect(component.searchForm.touched).toBeTruthy();
  });

  it('should trim whitespace from search term', () => {
    const searchTerm = '  angular  ';
    component.searchForm.get('searchTerm')?.setValue(searchTerm);
    
    component.onSearch();
    
    expect(wikipediaService.searchArticles).toHaveBeenCalledWith('angular');
  });

  it('should call onSearch when Enter key is pressed', () => {
    spyOn(component, 'onSearch');
    const searchTerm = 'angular';
    component.searchForm.get('searchTerm')?.setValue(searchTerm);
    
    const event = new KeyboardEvent('keydown', { key: 'Enter' });
    spyOn(event, 'preventDefault');
    
    component.onEnterKeyPress(event);
    
    expect(event.preventDefault).toHaveBeenCalled();
    expect(component.onSearch).toHaveBeenCalled();
  });

  it('should not call onSearch when other keys are pressed', () => {
    spyOn(component, 'onSearch');
    
    const event = new KeyboardEvent('keydown', { key: 'a' });
    component.onEnterKeyPress(event);
    
    expect(component.onSearch).not.toHaveBeenCalled();
  });

  it('should clear search form and call clearSearchResults when onClearSearch is called', () => {
    component.searchForm.get('searchTerm')?.setValue('angular');
    
    component.onClearSearch();
    
    expect(component.searchForm.get('searchTerm')?.value).toBe('');
    expect(wikipediaService.clearSearchResults).toHaveBeenCalled();
  });

  it('should return correct error message for required validation', () => {
    const searchTermControl = component.searchForm.get('searchTerm');
    searchTermControl?.markAsTouched();
    
    const errorMessage = component.getSearchTermErrorMessage();
    
    expect(errorMessage).toBe('Search term is required');
  });

  it('should return correct error message for minlength validation', () => {
    const searchTermControl = component.searchForm.get('searchTerm');
    searchTermControl?.setValue('a');
    searchTermControl?.markAsTouched();
    
    const errorMessage = component.getSearchTermErrorMessage();
    
    expect(errorMessage).toBe('Search term must be at least 2 characters long');
  });

  it('should return correct error message for maxlength validation', () => {
    const searchTermControl = component.searchForm.get('searchTerm');
    const longText = 'a'.repeat(101);
    searchTermControl?.setValue(longText);
    searchTermControl?.markAsTouched();
    
    const errorMessage = component.getSearchTermErrorMessage();
    
    expect(errorMessage).toBe('Search term cannot exceed 100 characters');
  });

  it('should return null error message when form is pristine', () => {
    const errorMessage = component.getSearchTermErrorMessage();
    expect(errorMessage).toBeNull();
  });

  it('should detect search term errors correctly', () => {
    const searchTermControl = component.searchForm.get('searchTerm');
    searchTermControl?.markAsTouched();
    
    expect(component.hasSearchTermError('required')).toBeTruthy();
    
    searchTermControl?.setValue('valid search term');
    expect(component.hasSearchTermError('required')).toBeFalsy();
  });

  it('should update loading state from service', () => {
    searchStateMock.next({
      articles: [],
      totalHits: 0,
      loading: true,
      error: null,
      lastSearchTerm: 'test'
    });

    component.isLoading$.subscribe(state => {
      expect(state.loading).toBeTruthy();
    });
  });

  it('should expose searchTermControl getter', () => {
    expect(component.searchTermControl).toBe(component.searchForm.get('searchTerm'));
  });

  it('should handle component destruction', () => {
    expect(() => {
      component.ngOnDestroy();
    }).not.toThrow();
  });
});

// test code generated by AI

import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MatSnackBar } from '@angular/material/snack-bar';
import { BehaviorSubject } from 'rxjs';

import { MessagesComponent } from './messages.component';
import { WikipediaService } from '../../services/wikipedia.service';
import { Message } from '../../model/wikipedia-article.interface';

describe('MessagesComponent', () => {
  let component: MessagesComponent;
  let fixture: ComponentFixture<MessagesComponent>;
  let mockWikipediaService: jasmine.SpyObj<WikipediaService>;
  let mockSnackBar: jasmine.SpyObj<MatSnackBar>;
  let mockMessagesSubject: BehaviorSubject<Message[]>;

  beforeEach(async () => {
    // Create mock messages subject
    mockMessagesSubject = new BehaviorSubject<Message[]>([]);

    // Create spy objects
    mockWikipediaService = jasmine.createSpyObj('WikipediaService', [
      'removeMessage',
      'clearAllMessages'
    ], {
      messages$: mockMessagesSubject.asObservable()
    });

    mockSnackBar = jasmine.createSpyObj('MatSnackBar', ['open', 'dismiss']);

    await TestBed.configureTestingModule({
      imports: [MessagesComponent],
      providers: [
        { provide: WikipediaService, useValue: mockWikipediaService },
        { provide: MatSnackBar, useValue: mockSnackBar }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(MessagesComponent);
    component = fixture.componentInstance;
  });

  afterEach(() => {
    fixture.destroy();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should initialize with empty messages array', () => {
    expect(component.messages).toEqual([]);
  });

  it('should subscribe to Wikipedia service messages on init', () => {
    const testMessages: Message[] = [
      {
        id: 'test-1',
        type: 'success',
        text: 'Test success message',
        timestamp: new Date(),
        autoDismiss: true,
        duration: 5000
      }
    ];

    const mockSnackBarRef = jasmine.createSpyObj('MatSnackBarRef', ['onAction', 'afterDismissed']);
    mockSnackBarRef.onAction.and.returnValue(new BehaviorSubject(null).asObservable());
    mockSnackBarRef.afterDismissed.and.returnValue(new BehaviorSubject(null).asObservable());
    mockSnackBar.open.and.returnValue(mockSnackBarRef);

    component.ngOnInit();
    mockMessagesSubject.next(testMessages);

    expect(component.messages).toEqual(testMessages);
  });

  it('should display snackbar when new message is received', () => {
    const testMessage: Message = {
      id: 'test-1',
      type: 'success',
      text: 'Test success message',
      timestamp: new Date(),
      autoDismiss: true,
      duration: 5000
    };

    const mockSnackBarRef = jasmine.createSpyObj('MatSnackBarRef', ['onAction', 'afterDismissed']);
    mockSnackBarRef.onAction.and.returnValue(new BehaviorSubject(null).asObservable());
    mockSnackBarRef.afterDismissed.and.returnValue(new BehaviorSubject(null).asObservable());
    mockSnackBar.open.and.returnValue(mockSnackBarRef);

    component.ngOnInit();
    mockMessagesSubject.next([testMessage]);

    expect(mockSnackBar.open).toHaveBeenCalledWith(
      testMessage.text,
      undefined,
      jasmine.objectContaining({
        duration: testMessage.duration,
        horizontalPosition: 'end',
        verticalPosition: 'top',
        panelClass: ['message-snackbar', 'message-success']
      })
    );
  });

  it('should display snackbar with close action for non-auto-dismiss messages', () => {
    const testMessage: Message = {
      id: 'test-1',
      type: 'error',
      text: 'Test error message',
      timestamp: new Date(),
      autoDismiss: false
    };

    const mockSnackBarRef = jasmine.createSpyObj('MatSnackBarRef', ['onAction', 'afterDismissed']);
    mockSnackBarRef.onAction.and.returnValue(new BehaviorSubject(null).asObservable());
    mockSnackBarRef.afterDismissed.and.returnValue(new BehaviorSubject(null).asObservable());
    mockSnackBar.open.and.returnValue(mockSnackBarRef);

    component.ngOnInit();
    mockMessagesSubject.next([testMessage]);

    expect(mockSnackBar.open).toHaveBeenCalledWith(
      testMessage.text,
      'Close',
      jasmine.objectContaining({
        duration: 0,
        horizontalPosition: 'end',
        verticalPosition: 'top',
        panelClass: ['message-snackbar', 'message-error']
      })
    );
  });

  it('should call removeMessage when dismissMessage is called', () => {
    const messageId = 'test-message-id';
    
    component.dismissMessage(messageId);
    
    expect(mockWikipediaService.removeMessage).toHaveBeenCalledWith(messageId);
  });

  it('should call clearAllMessages and dismiss snackbar when dismissAllMessages is called', () => {
    component.dismissAllMessages();
    
    expect(mockWikipediaService.clearAllMessages).toHaveBeenCalled();
    expect(mockSnackBar.dismiss).toHaveBeenCalled();
  });

  it('should return correct icon for success message type', () => {
    const icon = component.getMessageIcon('success');
    expect(icon).toBe('check_circle');
  });

  it('should return correct icon for error message type', () => {
    const icon = component.getMessageIcon('error');
    expect(icon).toBe('error');
  });

  it('should return correct icon for warning message type', () => {
    const icon = component.getMessageIcon('warning');
    expect(icon).toBe('warning');
  });

  it('should return correct icon for info message type', () => {
    const icon = component.getMessageIcon('info');
    expect(icon).toBe('info');
  });

  it('should return default icon for unknown message type', () => {
    const icon = component.getMessageIcon('unknown' as any);
    expect(icon).toBe('info');
  });

  it('should complete destroy subject on component destroy', () => {
    spyOn(component['destroy$'], 'next');
    spyOn(component['destroy$'], 'complete');

    component.ngOnDestroy();

    expect(component['destroy$'].next).toHaveBeenCalled();
    expect(component['destroy$'].complete).toHaveBeenCalled();
  });

  it('should handle multiple messages and display the latest one', () => {
    const messages: Message[] = [
      {
        id: 'test-1',
        type: 'info',
        text: 'First message',
        timestamp: new Date(),
        autoDismiss: true,
        duration: 3000
      },
      {
        id: 'test-2',
        type: 'success',
        text: 'Second message',
        timestamp: new Date(),
        autoDismiss: true,
        duration: 4000
      }
    ];

    const mockSnackBarRef = jasmine.createSpyObj('MatSnackBarRef', ['onAction', 'afterDismissed']);
    mockSnackBarRef.onAction.and.returnValue(new BehaviorSubject(null).asObservable());
    mockSnackBarRef.afterDismissed.and.returnValue(new BehaviorSubject(null).asObservable());
    mockSnackBar.open.and.returnValue(mockSnackBarRef);

    component.ngOnInit();
    mockMessagesSubject.next(messages);

    expect(component.messages).toEqual(messages);
    expect(mockSnackBar.open).toHaveBeenCalledWith(
      'Second message', // Latest message
      undefined,
      jasmine.objectContaining({
        duration: 4000,
        panelClass: ['message-snackbar', 'message-success']
      })
    );
  });
});

// test code generated by AI

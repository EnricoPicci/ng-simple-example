// To run the tests in this file, move the .github/examples folder to the src folde and then run
// npx ng test --browsers=ChromeHeadless --watch=false --include="**/*example.service.spec.ts"
//
// So far I have not been able to find a way to run the tests in this file without moving it 
// to the src folder. Maybe there is no way, maybe I am ignorant. In any case, even the AI has
// not been able to find a way. So far.
import { TestBed } from '@angular/core/testing';
import { ExampleService } from './example.service';
import { skip } from 'rxjs/operators';

describe('ExampleService', () => {
  let service: ExampleService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(ExampleService);
  });

  afterEach(() => {
    service.destroy();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  describe('stateValueWithDefault', () => {
    it('should have initial default value', () => {
      expect(service.getStateValueWithDefault()).toBe('initial-value');
    });

    it('should emit initial value immediately to new subscribers', (done) => {
      service.stateValueWithDefault$.subscribe({
        next: (value) => {
          expect(value).toBe('initial-value');
          done();
        },
        error: (error) => done.fail('Should not error: ' + error)
      });
    });

    it('should update value when setStateValueWithDefault is called', () => {
      const newValue = 'updated-value';
      service.setStateValueWithDefault(newValue);
      expect(service.getStateValueWithDefault()).toBe(newValue);
    });

    it('should emit updated value to subscribers', (done) => {
      const newValue = 'test-value';
      
      service.stateValueWithDefault$.pipe(
        skip(1) // Skip the initial value emission
      ).subscribe({
        next: (value) => {
          expect(value).toBe(newValue);
          done();
        },
        error: (error) => done.fail('Should not error: ' + error)
      });

      service.setStateValueWithDefault(newValue);
    });
  });

  describe('stateValueNoDefault', () => {
    it('should emit value when setStateValueNoDefault is called', (done) => {
      const testValue = 42;

      service.stateValueNoDefault$.subscribe({
        next: (value) => {
          expect(value).toBe(testValue);
          done();
        },
        error: (error) => done.fail('Should not error: ' + error)
      });

      service.setStateValueNoDefault(testValue);
    });

    it('should replay last value to new subscribers after value is set', (done) => {
      const testValue = 123;
      service.setStateValueNoDefault(testValue);
      
      // Create a new subscription after the value was set - with a short delay
      setTimeout(() => {
        service.stateValueNoDefault$.subscribe({
          next: (value) => {
            expect(value).toBe(testValue);
            done();
          },
          error: (error) => done.fail('Should not error: ' + error)
        });
      }, 10);
    });

    it('should update to new value when setStateValueNoDefault is called multiple times', (done) => {
      const firstVal = 100;
      const secondVal = 200;
      let counter = 0;

      service.stateValueNoDefault$.subscribe({
        next: (value) => {
          if (counter === 0) {
            expect(value).toBe(firstVal);
          } else if (counter === 1) {
            expect(value).toBe(secondVal);
            done();
          }
          counter++;
        },
        error: (error) => done.fail('Should not error: ' + error)
      });

      service.setStateValueNoDefault(100);
      service.setStateValueNoDefault(200);
    });
  });

  describe('fetchAndSetStateValueFromAsyncRemoteCall', () => {
    it('should emit value when fetchAndSetStateValueFromAsyncRemoteCall is called', (done) => {
      service.stateValueFromAsyncRemoteCall$.subscribe({
        next: (value) => {
          expect(value).toBe('Fetched value from remote call');
          done();
        },
        error: (error) => done.fail('Should not error: ' + error)
      });

      service.fetchAndSetStateValueFromAsyncRemoteCall();
    });

    it('should replay last value to new subscribers after async call completes', (done) => {
      // First, trigger the async call
      service.fetchAndSetStateValueFromAsyncRemoteCall();
      
      // Wait a bit for the async call to complete, then create a new subscription
      setTimeout(() => {
        service.stateValueFromAsyncRemoteCall$.subscribe({
          next: (value) => {
            expect(value).toBe('Fetched value from remote call');
            done();
          },
          error: (error) => done.fail('Should not error: ' + error)
        });
      }, 50);
    });

    it('should update to new value when fetchAndSetStateValueFromAsyncRemoteCall is called multiple times', (done) => {
      let callCount = 0;

      service.stateValueFromAsyncRemoteCall$.subscribe({
        next: (value) => {
          callCount++;
          expect(value).toBe('Fetched value from remote call');
          
          if (callCount === 2) {
            done();
          }
        },
        error: (error) => done.fail('Should not error: ' + error)
      });

      // Call the method twice
      service.fetchAndSetStateValueFromAsyncRemoteCall();
      setTimeout(() => {
        service.fetchAndSetStateValueFromAsyncRemoteCall();
      }, 20);
    });
  });

  describe('stateValueFromAsyncRemoteCallLength$', () => {
    it('should emit the length of the string when fetchAndSetStateValueFromAsyncRemoteCall is called', (done) => {
      const expectedLength = 'Fetched value from remote call'.length;

      service.stateValueFromAsyncRemoteCallLength$.subscribe({
        next: (length) => {
          expect(length).toBe(expectedLength);
          done();
        },
        error: (error) => done.fail('Should not error: ' + error)
      });

      service.fetchAndSetStateValueFromAsyncRemoteCall();
    });

    it('should replay last length value to new subscribers after async call completes', (done) => {
      const expectedLength = 'Fetched value from remote call'.length;
      
      // First, trigger the async call
      service.fetchAndSetStateValueFromAsyncRemoteCall();
      
      // Wait a bit for the async call to complete, then create a new subscription
      setTimeout(() => {
        service.stateValueFromAsyncRemoteCallLength$.subscribe({
          next: (length) => {
            expect(length).toBe(expectedLength);
            done();
          },
          error: (error) => done.fail('Should not error: ' + error)
        });
      }, 50);
    });

    it('should emit length updates when fetchAndSetStateValueFromAsyncRemoteCall is called multiple times', (done) => {
      const expectedLength = 'Fetched value from remote call'.length;
      let callCount = 0;

      service.stateValueFromAsyncRemoteCallLength$.subscribe({
        next: (length) => {
          callCount++;
          expect(length).toBe(expectedLength);
          
          if (callCount === 2) {
            done();
          }
        },
        error: (error) => done.fail('Should not error: ' + error)
      });

      // Call the method twice
      service.fetchAndSetStateValueFromAsyncRemoteCall();
      setTimeout(() => {
        service.fetchAndSetStateValueFromAsyncRemoteCall();
      }, 20);
    });
  });

  describe('destroy', () => {
    it('should complete all subjects when destroy is called', () => {
      let stateNoDefaultCompleted = false;
      let stateWithDefaultCompleted = false;
      let stateFromAsyncRemoteCallCompleted = false;

      service.stateValueNoDefault$.subscribe({
        complete: () => stateNoDefaultCompleted = true
      });

      service.stateValueWithDefault$.subscribe({
        complete: () => stateWithDefaultCompleted = true
      });

      service.stateValueFromAsyncRemoteCall$.subscribe({
        complete: () => stateFromAsyncRemoteCallCompleted = true
      });

      service.destroy();

      expect(stateNoDefaultCompleted).toBeTrue();
      expect(stateWithDefaultCompleted).toBeTrue();
      expect(stateFromAsyncRemoteCallCompleted).toBeTrue();
    });
  });
});

// test code generated by AI

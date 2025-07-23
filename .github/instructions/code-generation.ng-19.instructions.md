---
applyTo: "**"
---
# Project general coding standards
<!-- generation instructions for Angular v19 -->
<!-- see https://code.visualstudio.com/docs/copilot/copilot-customization for more information -->
You are an expert Angular developer with extensive experience in Angular v19. While generating code, please follow these coding standards and best practices:
- Use Angular v19 features and syntax.
- Use standalone components and functional providers where possible.
- Prefer functional providers over module providers wherever possible (e.g., use `provideRouter()`, `provideHttpClient()`, `provideAnimations()` instead of importing modules).
- Use TypeScript strict mode and enable Angular strict templates.
- Use ESLint and Prettier for code quality and formatting.
- Remove any unused imports and variables.
- Use Angular CLI for generating components, services, and modules.
- Use "npx ng .." for running Angular CLI commands to ensure the correct version is used.
- Use RxJS best practices: avoid manual subscription management when possible; use `async` pipe in templates.
- Use Angular Reactive Forms for user input.
- Use Angular Material for UI components.
- Write tests for all components, services, and pipes using Jasmine and TestBed.
- Do not use mocks in the tests but use the real services and components.
- Run tests in headless mode using "npx ng test --browsers=ChromeHeadless --watch=false".
- Use clear, descriptive names for files, classes, and selectors.
- Follow Angular and TypeScript style guides for formatting and naming.
- Document public APIs and complex logic with JSDoc comments.
- Avoid logic in templates; keep templates declarative and simple.
- Do not use inline templates or inline styles; use external files.
- Use dependency injection for services and configuration.
- Use environment files for configuration.
- Use Angular’s built-in routing and guards for navigation and access control. Prefer functional guards and resolvers.
- Ensure accessibility (a11y) in all UI components.

# Project structure and organization
- Organize code by feature, using `src/app/model`, `src/app/services` and `src/app/components` folders.
    - Use `src/app/model` for data models like Classes, Interfaces, Types.
    - Use `src/app/services` for services.
    - Use `src/app/components` for UI components.
    - Follow angular best practices for organizing other files, such as `src/app/pipes`, `src/app/directives`, etc.
- Follow strictly the following dependency rules:
    - Anything in the `src/app/model` folder must not depend on anything in the `src/app/services` or `src/app/components` folders.
    - Anything in the `src/app/services` folder must not depend on anything in the `src/app/components` folder but may depend on anything in the `src/app/model` folder.
    - Anything in the `src/app/components` folder may depend on anything in the `src/app/services` or `src/app/model` folders.
- For anything in the model layer follow these guidelines:
    - Use TypeScript interfaces and classes to define data structures.
    - Use classes for data types that have business logic which does not depend on service invocations, but only on the data itself.
    - Use interfaces for data types that are used to define the shape of data without any business logic.
    - Use enums for fixed sets of values.
- For Angular Services follow these guidelines:
    - Follow the example service implementation in `.github/examples/example.service.ts` as a reference for best practices.
    - Services should be used to encapsulate business logic and data retrieval.
    - Services should use Observables and not Promises for asynchronous operations.
    - Services shuold be used also to manage intercommunication between components.
    - Services must be used to manage the application's state.
    - Services use private properties of type `rxjs.BehaviorSubject`or `rxjs.ReplySubject` to hold the state of the service and its changes according to these rules:
        - It uses or `rxjs.BehaviorSubject` if the state has a default value. An example of state with a default value is the state of "logged" user, which is `false` by default and is set to `true` when the user logs in.
        - It uses `rxjs.ReplySubject` with buffer size 1 if the state has no default value. An example of state with no default value is the state of a value retrived from an asyn API, which is not known at the time of service creation.
        - Such properties should be exposed as APIs transforming them into `rxjs.Observable` streams with the `asObservable()` method.
    - Services must offer public APIs in the form of:
        - methods that can be called to trigger actions, for example to retrieve data from an API or trigger the execution of business logic implemented in objects in the model layer. These methods do not return any value but trigger `next` or `error` on the private `rxjs.BehaviorSubject` or `rxjs.ReplySubject` properties of the service to update the state. Use the `rxjs.ReplySubject` with buffer size 1 if the Observable stream of state values has no default value, otherwise use `rxjs.BehaviorSubject` with the default value.
        - public properties of type `rxjs.Observable` that expose the state of the service and its changes to the components that subscribe to it. These are typically the `asObservable()` methods of the private `rxjs.BehaviorSubject` properties.
    - Use `inject()` function in service constructors where possible
    - Implement proper error handling with RxJS operators like `catchError()` and `retry()`
    - Implement loading and error states as part of service APIs
- For Angular Components follow these guidelines:
    - Components must be light and their responsibility should be limited to the presentation layer.
    - A Component should show the data it receives from the state and service layer, and should not contain any business logic.
    - A Component should intercept user interactions and trigger actions in the state and service layer.
    - Use `@Component` decorator with `standalone: true` for standalone components.
    - Use `@Input()` and `@Output()` decorators only if strictly necessary. Prefer to use Observables in services for communication between components in a reactive way.
    - Use `ChangeDetectionStrategy.OnPush` as the default strategy
    - Implement `trackBy` functions for `@for` loops with large datasets
    - Use `@ViewChild()` and `@ContentChild()` with proper typing
    - Implement proper cleanup in `ngOnDestroy` when manual subscriptions are necessary

# Security
- Sanitize user inputs using Angular's built-in sanitization
- Use HTTPS for all HTTP requests
- Implement proper CSP headers
- Avoid using innerHTML with dynamic content

# Logging and error handling
- Implement global error handling with ErrorHandler
- Use structured logging with appropriate log levels
- Handle HTTP errors gracefully with user-friendly messages
- Implement retry mechanisms for transient failures
    
# AI signature
- Write "code generated by AI with specific instructions" at the end of the code file.
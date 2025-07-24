# NgSimpleExample

This is a simple Angular application designed to demonstrate basic Angular features and best practices. It serves as a starting point for developers looking to build Angular applications.
This project was generated using [Angular CLI](https://github.com/angular/angular-cli) version 19.2.9.

## What we want to create
We want to create an application that queries Wikipedia for articles whose titles contain a given search term and show them in al list of "cards".\
When the user clicks on a card, the app should navigate to a detail page showing the article's content.\

## The architectural principles we want to follow
We want to use "Angular Material" as an example of a UI component library.\
We implement a strict separation in layers:
- **Presentation Layer**: This layer is responsible for displaying the data to the user. It includes components, templates, and styles. It also responsible for handling user interactions and events and triggers actions in the application accordingly.\
Updates to the views should happen reactively, which means that the views have to subscribe to the Observables exposed by the state and service layer.\
- **Model Layer**: This layer contains the definition of the business entities and data structures used in the application. It includes interfaces, classes, and types that represent the data being manipulated.\
For instance, if there is specific business logic to be implemented, which doed not depend on service invocations, but only on the data itself, it should be implemented in this layer (example: any validation logic that has to be performed on the client based on the data that the client holds).\
Any logic in this layer should be pure and not depend on any external services or APIs and should be testable in isolation.
- **State and Service Layer**: This layer is responsible for managing the application's state and any service invocation logic. It will include Angular service classes.\ 
It will implement a reactive model using RxJs to handle asynchronous operations and state management. This means that any change in state should be exposed as an Observable stream, i.e. a public property of an Angular service whose type is rxjs.Observable\

## How we want to develop it
We want to develop the app using a "chat driven approach" using GitHub Copilot "Agent" function and "Claude Sonnet 4" as LLM.\
We define "generation instructions" in the `.github/instructions` folder, which will be used by GitHub Copilot to generate code according to our specifications.

# Steps
## Create the project
To create the project we have used the following command:
```bash
npx ng new ng-simple-example --routing --standalone
```
The `--standalone` flag allows us to create standalone components, which is a feature introduced in Angular v14 and is recommended for new projects. Standalone components can be used without the need for NgModules, making them more flexible and easier to manage.

## Add the generation instructions
Add the generation instructions in the `.github/instructions` folder. These instructions will guide GitHub Copilot to generate code according to our specifications. The instructions are written in Markdown format and follow a specific structure to ensure clarity and consistency. \
See GitHub Copilot documentation for more information on how to write generation instructions: [GitHub Copilot Customization](https://code.visualstudio.com/docs/copilot/copilot-customization).

## Create a test page 
Create a test page to verify that the generation instructions are working correctly.\
Use the following prompt to generate the test page:
```
Generate a test page that must be loaded at the start of the app. The test page must have only a text element that says "I am a test page".
```
To check that the generation instructions are used, see if the AI signature is added at the end of the generated code.

## Commit the relevant files
Once you have checked that the generation instructions are used, commit the code generation instructions files, the README.md file and discard the rest.

## Create the first service and the relative model objects
Create the first service that will be used to retrieve articles from the Wikipedia API.\
Use the following prompt to generate the service:
```
Generate a service that retrieves articles from the Wikipedia API. The service should have a method that takes a search term as input and fetches the articles that match the search term. The service should use the HttpClient to make the API request and should handle any errors that may occur during the request.
Use the most recent version of the Wikipedia public API that retrieves articles using search terms.
See the example service in the .github/examples/example.service.ts for reference.
See the example test in the .github/examples/example.service.spec.ts for reference.
```

Review the generated code and make sure that it follows the generation instructions.\
If the generated code does not follow the instructions (which was the case in this example), you can ask Claude Sonnet 4 to modify the code using a prompt like:
```
adjust the test to follow the instructions. use the real APIs and not mocks. do not use deprecated modules. use functional providers for services like HttpService
```

## Commit the relevant files
Check the generated files, discard all files which the agent may have written which are not relevant and then commit.

## Add the API to the Wikipedia service to fetch the detail of an article
Add the API to the Wikipedia service to fetch the detail of an article.\
Use the following prompt to generate the API:
```
Generate an API in the Wikipedia service that retrieves the detail of an article. The API should take the article id as input and return the article content. The API should use the HttpClient to make the API request and should handle any errors that may occur during the request.
Use the most recent version of the Wikipedia public API that retrieves article details using the article title.
See the other APIs in the Wikipedia service for reference.
See the other tests in the Wikipedia service spec for reference.
Use the instructions in the .github/instructions/code-generation.ng-19.instructions.md file to generate the code.
```

## Commit the relevant files
Check the generated files, discard all files which the agent may have written which are not relevant and then commit.

## Create the SearchComponent
Create the SearchComponent that will be used to search for articles.\
The search component contains the search input and a button to trigger the search.\
The search component does not show any results, it only triggers the search in the Wikipedia service.\
Use the following prompt to generate the SearchComponent:
```
Generate a SearchComponent that contains a search input and a button to trigger the search. The component should use the Wikipedia service to search for articles. The component should not show any results, it should only trigger the search in the Wikipedia service.
Use the instructions in the .github/instructions/code-generation.ng-19.instructions.md file to generate the code.
```

## Create the MessagesComponent
Create the MessagesComponent that will be used to display the messages in the application.\
The messages component will be used to display any messages that the application needs to show to the user, such as error messages or success messages.\
Use the following prompt to generate the MessagesComponent:
```
Generate a MessagesComponent that will be used to display the messages in the application. The component should be able to display error messages and success messages. 
Error messages and Success messages are notified by the public Observable strams published by the Wikipedia service. The component should subscribe to these streams and display the messages accordingly.
The component should use the Angular Material library to display the messages.
Use the instructions in the .github/instructions/code-generation.ng-19.instructions.md file to generate the code.
```

## Create the ListArticlesComponent
Create the ListArticlesComponent that will be used to display the list of articles.\
Use the following prompt to generate the ListArticlesComponent:
```
Generate a ListArticlesComponent that will be used to display the list of articles. The component should use the Wikipedia service to retrieve the articles that match the search term. The component should display the articles notified by the WikepediaService once a search is performed with success. The component must display the list in the form of a grid of "cards" using the Angular Material library. Each card should display the article title and a short description. A card must be implementes as a standalone component, which will be used to display each article in the list.
The component should also handle the case when no articles are found and display a message to the user.
Use the instructions in the .github/instructions/code-generation.ng-19.instructions.md file to generate the code.
```

## Create a SearchListArticlesComponent
Create a SearchListArticlesComponent that will be used to display the search input and the list of articles.\
Use the following prompt to generate the SearchListArticlesComponent:
```
Generate a SearchListArticlesComponent that will be used to display the search input and the list of articles. The component contains the SearchComponent and the ListArticlesComponent. The component use the Angular Material library to display the components. The component is the one loaded when the application starts.
Use the instructions in the .github/instructions/code-generation.ng-19.instructions.md file to generate the code.
```

Fix potential issues in the generated code. In this run, the SearchComponent had a look not perfect, with the input field overlapping the button.\
I took a screenshot of the issue and asked the agent to fix it whith the following prompt:
```
In this SearchComponent the search field ovelaps on the button as you can see in the image in the context. Fix it to make it the look and feel better.
```

## Test and commit the code
Now the app can be tested in the browser, launching the app with the command:
```bash
ng serve
```
and then navigating to `http://localhost:4200/`.\
Check that all works and then commit the code.


## Create the ArticleDetailComponent and navigate to it when clicking on an article card
Create the ArticleDetailComponent that will be used to display the article detail.\
Use the following prompt to generate the ArticleDetailComponent:
```
Generate an ArticleDetailComponent that will be used to display the article detail. The component uses the Wikipedia service to retrieve the article detail based on the article id. The component displays the article title, content, and any other relevant information. The component also handles the case when the article is not found and display a message to the user.
The component is loaded when the user clicks on an article card in the ListArticlesComponent.
Do not pass the article id as a route parameter, but use the Angular Router to navigate to the component and pass the article id as a state parameter.
It must be possible to navigate back to the ListArticlesComponent using the browser back button and also a button in the ArticleDetailComponent.
Use the instructions in the .github/instructions/code-generation.ng-19.instructions.md file to generate the code.
```

## Adjust the heigth of the Cards because they are too high
Adjust the height of the article cards in the ListArticlesComponent because they are too high.\
Use the following prompt to adjust the height:
```
Adjust the height of the article cards in the ListArticlesComponent because they are too high. The cards should have a fixed height and the content should be scrollable if it exceeds the height.
```


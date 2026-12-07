// "Page" is the browser tab type, "Locator" is the type of a getByRole(...) result.
// "type" means I only import them as TypeScript types (for checking), not as code that runs.
import { type Page, type Locator } from '@playwright/test';

// A Page Object: everything my tests need to know about Nextcloud's login page lives here, in ONE place.
// "export" lets other files (my tests) import this class.
export class LoginPage {

  // The browser tab this page object works on. "readonly" means: set once in the constructor, never changed.
  readonly page: Page;

  // The parts of the login page my tests use. Each one is a Locator (a way to find an element).
  readonly usernameInput: Locator;
  readonly passwordInput: Locator;
  readonly loginButton: Locator;
  readonly heading: Locator;
  readonly errorMessage: Locator;

  // The constructor runs when a test writes "new LoginPage(page)".
  // It receives the test's page and prepares all the locators.
  // Creating a locator doesn't touch the page yet: Playwright only searches for it when I use it (click, fill, expect).
  constructor(page: Page) {
    this.page = page;

    // These are the exact same locators I used directly in my tests before.
    // If Nextcloud renames a label one day, this is the ONLY place I have to fix.
    this.usernameInput = page.getByRole('textbox', { name: 'Account name or email' });
    this.passwordInput = page.getByRole('textbox', { name: 'Password' });
    this.loginButton = page.getByRole('button', { name: 'Log in' });
    this.heading = page.getByRole('heading', { name: 'Log in to Nextcloud' });
    this.errorMessage = page.getByText('Wrong login or password.');
  }

  // Opens the login page. '/login' is added to baseURL from playwright.config.ts → http://localhost:8080/login
  async goto() {
    await this.page.goto('/login');
  }

  // The 3 login steps in one method, so every test can log in with one line.
  // It takes the username and password as parameters, so it works for correct, wrong and empty values.
  async login(username: string, password: string) {
    await this.usernameInput.fill(username);
    await this.passwordInput.fill(password);
    await this.loginButton.click();
  }
}
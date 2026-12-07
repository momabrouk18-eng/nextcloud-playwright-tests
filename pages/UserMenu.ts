// I import the Page and Locator types from Playwright, same as in LoginPage.
import { type Page, type Locator } from '@playwright/test';

// A Page Object for the user menu behind the avatar in the top-right corner (after login).
// It's not a whole page, but the Page Object idea works the same for any part of the UI.
export class UserMenu {

  // The browser tab, and the 2 parts of the menu my tests use.
  readonly page: Page;
  readonly menuButton: Locator;
  readonly logoutLink: Locator;

  // Runs when a test writes "new UserMenu(page)" and prepares my locators.
  constructor(page: Page) {
    this.page = page;

    // The avatar button that opens the menu. In the page snapshot it's a button called "Settings menu".
    this.menuButton = page.getByRole('button', { name: 'Settings menu' });

    // "Log out" inside the menu is a link, not a button.
    this.logoutLink = page.getByRole('link', { name: 'Log out' });
  }

  // Opens the menu and clicks "Log out", so a test can log out with one line.
  async logout() {
    await this.menuButton.click();
    await this.logoutLink.click();
  }
}
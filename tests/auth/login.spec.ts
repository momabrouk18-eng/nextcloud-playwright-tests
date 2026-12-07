// "test" defines a test, "expect" checks results. Both come from Playwright.
import { test, expect } from '@playwright/test';

// My Page Objects. "../../" goes up from tests/auth/ to the project root, then into pages/.
import { LoginPage } from '../../pages/LoginPage';
import { UserMenu } from '../../pages/UserMenu';

// A group of related tests. In the HTML report they appear together under "Authentication".
// All my login tests (AUTH-01 to AUTH-05 in TEST_PLAN.md) live inside this group.
test.describe('Authentication', () => {

  // I declare loginPage here, outside beforeEach, so every test in this describe block can use it.
  // "let" because beforeEach gives it a new value before each test.
  let loginPage: LoginPage;

  // beforeEach runs BEFORE EVERY test inside this describe block.
  // It creates a fresh LoginPage for this test's page and opens the login page.
  test.beforeEach(async ({ page }) => {
    loginPage = new LoginPage(page);
    await loginPage.goto();
  });

  // AUTH-01 in my TEST_PLAN.md: the happy path (positive test).
  test('AUTH-01: user can log in with valid credentials', async ({ page }) => {

    // ---------- Act ----------
    // Log in with the admin account from my .env (loaded by dotenv in playwright.config.ts).
    // The "!" tells TypeScript: "trust me, this value is not empty".
    await loginPage.login(process.env.NEXTCLOUD_ADMIN_USER!, process.env.NEXTCLOUD_ADMIN_PASSWORD!);

    // ---------- Assert ----------
    // A successful login opens a page under /apps/ (for example /apps/dashboard/).
    await expect(page).toHaveURL(/\/apps\//);
  });

  // AUTH-02 in my TEST_PLAN.md: the same flow with a wrong password (negative test).
  test('AUTH-02: user can\'t log in with a wrong password', async ({ page }) => {

    // ---------- Act ----------
    // A real username, so the ONLY thing wrong in this test is the password.
    // The wrong password is not a secret, so it's fine to write it in the code.
    await loginPage.login(process.env.NEXTCLOUD_ADMIN_USER!, 'definitely-wrong-password');

    // ---------- Assert ----------
    // 1. Nextcloud shows its error message, so it really rejected the password.
    await expect(loginPage.errorMessage).toBeVisible();

    // 2. The user is still on the login page and did NOT get into the app.
    await expect(page).toHaveURL(/\/login/);
  });

  // AUTH-03 in my TEST_PLAN.md: login with an empty field (negative test).
  // Both cases do the exact same steps, only the data changes (data-driven testing).
  const emptyFieldCases = [
    // Case 1: empty username. emptyField says which field the browser should complain about.
    { caseName: 'empty username', username: '', password: 'any-password', emptyField: 'username' },

    // Case 2: the real username from my .env and an empty password.
    { caseName: 'empty password', username: process.env.NEXTCLOUD_ADMIN_USER!, password: '', emptyField: 'password' },
  ];

  // The loop creates one test per case, each with its own title.
  for (const testCase of emptyFieldCases) {
    test(`AUTH-03: user can't log in with an ${testCase.caseName}`, async ({ page }) => {

      // ---------- Act ----------
      await loginPage.login(testCase.username, testCase.password);

      // ---------- Assert ----------
      // 1. Pick the locator of the field I left empty in this case.
      //    "condition ? a : b" means: if the condition is true use a, otherwise use b.
      const emptyField = testCase.emptyField === 'username' ? loginPage.usernameInput : loginPage.passwordInput;

      //    checkValidity() runs inside the browser and returns false when a "required" field is empty,
      //    so false means the browser itself blocked the form.
      const isValid = await emptyField.evaluate((input: HTMLInputElement) => input.checkValidity());
      expect(isValid).toBe(false);

      // 2. The user is still on the login page.
      await expect(page).toHaveURL(/\/login/);

      // 3. The form never reached the server, so Nextcloud's error message must NOT appear.
      await expect(loginPage.errorMessage).toBeHidden();
    });
  }

  // AUTH-04 in my TEST_PLAN.md: the user can log out (positive test).
  test('AUTH-04: user can log out and is redirected to the login page', async ({ page }) => {

    // ---------- Arrange ----------
    // To test logout, I first need to be logged in. Thanks to LoginPage this is now one line.
    await loginPage.login(process.env.NEXTCLOUD_ADMIN_USER!, process.env.NEXTCLOUD_ADMIN_PASSWORD!);

    // Guard assertion: I make sure the login worked before I test the logout.
    await expect(page).toHaveURL(/\/apps\//);

    // ---------- Act ----------
    // The user menu is a different part of the UI, so it has its own Page Object.
    const userMenu = new UserMenu(page);
    await userMenu.logout();

    // ---------- Assert ----------
    // 1. After logout Nextcloud sends me back to the login page.
    await expect(page).toHaveURL(/\/login/);

    // 2. The login form is shown again.
    await expect(loginPage.heading).toBeVisible();
  });

  // AUTH-05 in my TEST_PLAN.md: a security check (negative test).
  // Someone who is NOT logged in types the Files URL directly into the browser.
  test('AUTH-05: logged-out user can\'t open the Files app by URL', async ({ page }) => {

    // ---------- Arrange ----------
    // Nothing to do: every test starts with a fresh browser context (no cookies), so I'm logged out.

    // ---------- Act ----------
    // Try to open the Files app directly, without logging in.
    await page.goto('/apps/files');

    // ---------- Assert ----------
    // 1. Nextcloud redirected me to the login page and remembers I wanted to go to Files (redirect_url).
    await expect(page).toHaveURL(/\/login\?redirect_url=\/apps\/files/);

    // 2. The login form is what the user sees, not the file list.
    await expect(loginPage.heading).toBeVisible();
  });
});
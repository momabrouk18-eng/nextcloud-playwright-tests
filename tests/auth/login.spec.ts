// "test" defines a test, "expect" checks results. Both come from Playwright.
import { test, expect } from '@playwright/test';

// A group of related tests. In the HTML report they appear together under "Authentication".
// All my login tests (AUTH-01 to AUTH-05 in TEST_PLAN.md) live inside this group.
test.describe('Authentication', () => {

  // beforeEach runs BEFORE EVERY test inside this describe block.
  // All my login tests start on the login page, so I open it here once
  // instead of repeating page.goto('/login') in each test (DRY: Don't Repeat Yourself).
  // It gets its own fresh { page }, the same one the test will then use.
  test.beforeEach(async ({ page }) => {
    // '/login' is added to baseURL from playwright.config.ts → http://localhost:8080/login
    await page.goto('/login');
  });

  // AUTH-01 in my TEST_PLAN.md: the happy path (positive test).
  test('AUTH-01: user can log in with valid credentials', async ({ page }) => {

    // ---------- Arrange ----------
    // Nothing to do here: beforeEach already opened the login page.

    // ---------- Act ----------

    // Type the admin username. The value comes from my .env (loaded by dotenv in playwright.config.ts).
    // The "!" tells TypeScript: "trust me, this value is not empty".
    await page.getByRole('textbox', { name: 'Account name or email' }).fill(process.env.NEXTCLOUD_ADMIN_USER!);

    // Type the correct admin password, also from my .env. It never appears in my code.
    await page.getByRole('textbox', { name: 'Password' }).fill(process.env.NEXTCLOUD_ADMIN_PASSWORD!);

    // Submit the login form.
    await page.getByRole('button', { name: 'Log in' }).click();

    // ---------- Assert ----------

    // A successful login opens a page under /apps/ (for example /apps/dashboard/).
    await expect(page).toHaveURL(/\/apps\//);
  });

  // AUTH-02 in my TEST_PLAN.md: the same flow with a wrong password (negative test).
  test('AUTH-02: user can\'t log in with a wrong password', async ({ page }) => {

    // ---------- Arrange ----------
    // beforeEach already opened the login page.

    // ---------- Act ----------

    // A real username, so the ONLY thing wrong in this test is the password.
    // If I used a wrong username too, I wouldn't know which one caused the failure.
    await page.getByRole('textbox', { name: 'Account name or email' }).fill(process.env.NEXTCLOUD_ADMIN_USER!);

    // A password that is definitely wrong. It's not a secret, so it's fine to write it in the code.
    await page.getByRole('textbox', { name: 'Password' }).fill('definitely-wrong-password');

    // Try to log in.
    await page.getByRole('button', { name: 'Log in' }).click();

    // ---------- Assert ----------

    // 1. Nextcloud tells the user what went wrong. I took this exact text from the page after a failed login.
    //    This proves Nextcloud really rejected the password (not that the page just did nothing).
    await expect(page.getByText('Wrong login or password.')).toBeVisible();

    // 2. The user is still on the login page and did NOT get into the app.
    await expect(page).toHaveURL(/\/login/);
  });

  // AUTH-03 in my TEST_PLAN.md: login with an empty field (negative test).
  // Both cases do the exact same steps, only the data changes.
  // So I keep the data in one array and let a loop create one test per case (data-driven testing).
  const emptyFieldCases = [
    // Case 1: I leave the username empty and type any password.
    // emptyField = the label of the field I expect the browser to complain about.
    { caseName: 'empty username', username: '', password: 'any-password', emptyField: 'Account name or email' },

    // Case 2: I type the real username from my .env and leave the password empty.
    { caseName: 'empty password', username: process.env.NEXTCLOUD_ADMIN_USER!, password: '', emptyField: 'Password' },
  ];

  // The loop runs once per case, so Playwright sees 2 separate tests in the report.
  for (const testCase of emptyFieldCases) {

    // The backticks `...` make a template literal: ${testCase.caseName} is replaced by the case name,
    // so each test gets its own unique title (Playwright doesn't allow two tests with the same title).
    test(`AUTH-03: user can't log in with an ${testCase.caseName}`, async ({ page }) => {

      // ---------- Arrange ----------
      // Nothing to do here: beforeEach already opened the login page.

      // ---------- Act ----------

      // Type the username from this case. For case 1 it's '' so the field stays empty.
      await page.getByRole('textbox', { name: 'Account name or email' }).fill(testCase.username);

      // Type the password from this case. For case 2 it's '' so the field stays empty.
      await page.getByRole('textbox', { name: 'Password' }).fill(testCase.password);

      // Try to log in.
      await page.getByRole('button', { name: 'Log in' }).click();

      // ---------- Assert ----------

      // 1. Find the field that I left empty in this case (its label comes from emptyField).
      const emptyField = page.getByRole('textbox', { name: testCase.emptyField });

      //    evaluate() runs my small function INSIDE the browser on that input element.
      //    checkValidity() is a built-in browser function: it returns false when a "required" field is empty.
      //    So false here means: the browser itself blocked the form because of this empty field.
      const isValid = await emptyField.evaluate((input: HTMLInputElement) => input.checkValidity());
      expect(isValid).toBe(false);

      // 2. The user is still on the login page and did NOT get into the app.
      await expect(page).toHaveURL(/\/login/);

      // 3. The form never reached the server, so Nextcloud's "wrong password" message must NOT appear.
      //    This shows the difference from AUTH-02, where the server rejected the password.
      await expect(page.getByText('Wrong login or password.')).toBeHidden();
    });
  }

  // AUTH-04 in my TEST_PLAN.md: the user can log out (positive test).
  test('AUTH-04: user can log out and is redirected to the login page', async ({ page }) => {

    // ---------- Arrange ----------
    // To test logout, I first need to be logged in.
    // These are the same 3 login steps as AUTH-01. I repeat them on purpose for now:
    // later I'll move them into a Page Object (LoginPage) so every test can reuse them in one line.
    await page.getByRole('textbox', { name: 'Account name or email' }).fill(process.env.NEXTCLOUD_ADMIN_USER!);
    await page.getByRole('textbox', { name: 'Password' }).fill(process.env.NEXTCLOUD_ADMIN_PASSWORD!);
    await page.getByRole('button', { name: 'Log in' }).click();

    // I make sure the login really worked before I go on.
    // Without this check, if login failed, the test would fail later on the logout step
    // and the error message would point me to the wrong place.
    await expect(page).toHaveURL(/\/apps\//);

    // ---------- Act ----------

    // Open the user menu (the avatar in the top-right corner).
    // In the page snapshot it's a button called "Settings menu".
    await page.getByRole('button', { name: 'Settings menu' }).click();

    // Click "Log out" inside that menu. It's a link (role "link"), not a button.
    await page.getByRole('link', { name: 'Log out' }).click();

    // ---------- Assert ----------

    // 1. After logout Nextcloud sends me back to the login page.
    await expect(page).toHaveURL(/\/login/);

    // 2. The login form is shown again. I check the heading the user actually sees,
    //    not only the URL, so I know the page really loaded.
    await expect(page.getByRole('heading', { name: 'Log in to Nextcloud' })).toBeVisible();
  });

  // AUTH-05 in my TEST_PLAN.md: a security check (negative test).
  // Someone who is NOT logged in types the Files URL directly into the browser.
  // Nextcloud must not show the files; it must send them to the login page instead.
  test('AUTH-05: logged-out user can\'t open the Files app by URL', async ({ page }) => {

    // ---------- Arrange ----------
    // Nothing to do: every Playwright test starts with a fresh browser context (no cookies),
    // so this page is already logged out. beforeEach opened /login, but I go somewhere else next.

    // ---------- Act ----------

    // Try to open the Files app directly, without logging in.
    // '/apps/files' is added to baseURL from playwright.config.ts → http://localhost:8080/apps/files
    await page.goto('/apps/files');

    // ---------- Assert ----------

    // 1. Nextcloud redirected me to the login page instead of showing the files.
    //    redirect_url is how Nextcloud remembers where I wanted to go, so it can send me there after login.
    //    Checking it proves this redirect happened because I asked for Files (not just any login page).
    await expect(page).toHaveURL(/\/login\?redirect_url=\/apps\/files/);

    // 2. The login form is what the user sees, not the file list.
    await expect(page.getByRole('heading', { name: 'Log in to Nextcloud' })).toBeVisible();
  });
});
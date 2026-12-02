// "test" defines a test, "expect" checks results. Both come from Playwright.
import { test, expect } from '@playwright/test';

// A group of related tests. In the HTML report they appear together under "Authentication".
// All my login tests (AUTH-01 to AUTH-05 in TEST_PLAN.md) live inside this group.
test.describe('Authentication', () => {

  // beforeEach runs BEFORE EVERY test inside this describe block.
  // Both of my tests start on the login page, so I open it here once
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
});
// "test" defines a test, "expect" checks results. Both come from Playwright.
import { test, expect } from '@playwright/test';

// A group of related tests. In the HTML report they appear together under "Authentication".
// All my login tests (AUTH-01 to AUTH-05 in TEST_PLAN.md) will live inside this group.
test.describe('Authentication', () => {

    // One test. The "AUTH-01" in its name matches the ID in my TEST_PLAN.md,
    // so anyone can find which planned case this code covers.
    // { page } asks Playwright for a fresh browser tab (new for every test, so my tests don't affect each other).
    test('AUTH-01: user can log in with valid credentials', async ({ page }) => {

        // ---------- Arrange: get to the starting point ----------

        // Open the login page. '/login' is added to baseURL from playwright.config.ts
        // → http://localhost:8080/login
        // "await" = wait until the page has loaded before going to the next line.
        await page.goto('/login');

        // ---------- Act: do what the user does ----------

        // Find the textbox labelled "Account name or email" (I took the name from the page snapshot)
        // and type the admin username into it.
        // process.env.NEXTCLOUD_ADMIN_USER comes from my .env (loaded by dotenv in playwright.config.ts).
        // The "!" tells TypeScript: "trust me, this value is not empty".
        await page.getByRole('textbox', { name: 'Account name or email' }).fill(process.env.NEXTCLOUD_ADMIN_USER!);

        // Same for the password textbox. The value comes from NEXTCLOUD_ADMIN_PASSWORD in my .env.
        // The password never appears in my code, so it never reaches GitHub.
        await page.getByRole('textbox', { name: 'Password' }).fill(process.env.NEXTCLOUD_ADMIN_PASSWORD!);

        // Click the "Log in" button to submit the form.
        await page.getByRole('button', { name: 'Log in' }).click();

        // ---------- Assert: check the result ----------

        // After a successful login Nextcloud opens a page like /apps/dashboard/.
        // If the login failed, I would still be on /login, so this check would fail.
        // /\/apps\// is a pattern meaning "the URL contains /apps/" (the "\" before each "/" is required inside /.../).
        await expect(page).toHaveURL(/\/apps\//);
    });
});
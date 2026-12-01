import { test, expect } from '@playwright/test';

test('user can go from home page to the "Writing tests" docs', async ({ page }) => {
    // 1. Open the home page
    await page.goto('https://playwright.dev/');
    await expect(page).toHaveTitle(/Playwright/);

    // 2. Click "Get started"
    await page.getByRole('link', { name: 'Get started' }).click();

    // 3. Verify we landed on the Installation page
    await expect(page).toHaveURL(/.*intro/);
    await expect(page.getByRole('heading', { name: 'Installation' })).toBeVisible();

    // 4. Click "Writing tests" in the left sidebar
    //    (scoped to the sidebar because the page has more than one "Writing tests" link)
    const sidebar = page.getByRole('navigation', { name: 'Docs sidebar' });
    await sidebar.getByRole('link', { name: 'Writing tests' }).click();
    // 5. Verify we landed on the right page
    await expect(page).toHaveURL(/.*writing-tests/);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Writing tests');
});
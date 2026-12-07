import { type Page, type Locator } from '@playwright/test';

// A Page Object for the "Deleted files" page (Nextcloud's trash): http://localhost:8080/apps/files/trashbin
export class DeletedFilesPage {
  readonly page: Page;

  // The "Deleted files" heading. When it's visible, the trash page has loaded.
  readonly heading: Locator;

  constructor(page: Page) {
    this.page = page;
    this.heading = page.getByRole('heading', { name: 'Deleted files' });
  }

  async goto() {
    await this.page.goto('/apps/files/trashbin');
  }

  // Returns the row of a deleted file.
  // In the trash Nextcloud adds ".d" + the deletion time to the name, for example "report.txt.d1765123456".
  // getByRole matches the name as a substring by default, so I leave out the closing quote
  // and the row matches whatever time Nextcloud added.
  fileRow(fileName: string) {
    return this.page.getByRole('row', { name: `Toggle selection for file "${fileName}.d` });
  }
}

// "fs" is Node.js's built-in file system module. I use it to read my test files from disk.
import fs from 'fs';
import { type Page, type Locator } from '@playwright/test';

// A Page Object for Nextcloud's Files app (http://localhost:8080/apps/files).
export class FilesPage {
    readonly page: Page;

    // The "All files" heading at the top. When it's visible, the Files app has loaded.
    readonly heading: Locator;

    // The "New" button opens a menu with "Upload files", "New folder" and more.
    readonly newButton: Locator;

    // "Upload files" inside that menu. It's a menuitem, not a button.
    readonly uploadFilesMenuItem: Locator;

    constructor(page: Page) {
        this.page = page;
        this.heading = page.getByRole('heading', { name: 'All files' });
        this.newButton = page.getByRole('button', { name: 'New' });
        this.uploadFilesMenuItem = page.getByRole('menuitem', { name: 'Upload files' });
    }

    // Opens the Files app. '/apps/files' is added to baseURL → http://localhost:8080/apps/files
    async goto() {
        await this.page.goto('/apps/files');
    }

    // Uploads one file the same way a user does: New → Upload files → pick a file.
    // filePath: where the file is on my computer (in test-data/).
    // uploadName: the name the file gets in Nextcloud. I pass a unique name from the test,
    //             so a file from an earlier run never causes a "file already exists" conflict.
    // mimeType: the file type, for example 'text/plain' or 'image/png'.
    async uploadFile(filePath: string, uploadName: string, mimeType: string) {
        await this.newButton.click();

        // Clicking "Upload files" opens the operating system's file picker, which Playwright can't click in.
        // So I start waiting for the "filechooser" event BEFORE the click (without await),
        // otherwise the event could happen before I listen for it and I would miss it.
        const fileChooserPromise = this.page.waitForEvent('filechooser');
        await this.uploadFilesMenuItem.click();
        const fileChooser = await fileChooserPromise;

        // Instead of picking a file in the dialog, I give Playwright the file directly:
        // the contents come from my file on disk, the name is the unique uploadName.
        await fileChooser.setFiles({
            name: uploadName,
            mimeType: mimeType,
            buffer: fs.readFileSync(filePath),
        });
    }

    // Returns the table row of a file in the list, found by its name.
    // It's a method (not a readonly property) because the file name is different in every test.
    fileRow(fileName: string) {
        return this.page.getByRole('row', { name: `Toggle selection for file "${fileName}"` });
    }
}
// "fs" is Node.js's built-in file system module. I use it to read my test files from disk.
import fs from 'fs';
import { type Page, type Locator } from '@playwright/test';

// A Page Object for Nextcloud's Files app (http://localhost:8080/apps/files).
export class FilesPage {
  readonly page: Page;

  // The "All files" heading at the top. When it's visible, the Files app has loaded.
  readonly heading: Locator;

  // The "New" button opens a menu with "Upload files", "New folder" and more.
  // exact: true, because when the sidebar is open there is also a "Create a new share link" button,
  // and without exact Playwright would match both (strict mode violation).
  readonly newButton: Locator;

  // Items inside the "New" menu. They are menuitems, not buttons.
  readonly uploadFilesMenuItem: Locator;
  readonly newFolderMenuItem: Locator;

  // The "Create new folder" dialog: its name field and its "Create" button.
  readonly folderNameInput: Locator;
  readonly createFolderButton: Locator;

  // The text field that appears in a file's row after I click "Rename".
  readonly renameInput: Locator;

  // The dialog Nextcloud shows when I upload a file whose name already exists.
  readonly conflictDialog: Locator;

  constructor(page: Page) {
    this.page = page;
    this.heading = page.getByRole('heading', { name: 'All files' });
    this.newButton = page.getByRole('button', { name: 'New', exact: true });
    this.uploadFilesMenuItem = page.getByRole('menuitem', { name: 'Upload files' });
    this.newFolderMenuItem = page.getByRole('menuitem', { name: 'New folder' });
    this.folderNameInput = page.getByRole('textbox', { name: 'Folder name' });
    this.createFolderButton = page.getByRole('button', { name: 'Create' });
    this.renameInput = page.getByRole('textbox', { name: 'Filename' });
    this.conflictDialog = page.getByRole('dialog', { name: '1 file conflict' });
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

  // Creates a folder the way a user does: New → New folder → type the name → Create.
  async createFolder(folderName: string) {
    await this.newButton.click();
    await this.newFolderMenuItem.click();

    // fill() first clears the field (it has "New folder" in it), then types my name.
    await this.folderNameInput.fill(folderName);
    await this.createFolderButton.click();
  }

  // Opens the "..." Actions menu of one file or folder, then clicks one of its items.
  // I use it for "Rename" and "Delete file", so the menu logic lives in one place.
  async clickFileAction(row: Locator, actionName: string) {
    await row.getByRole('button', { name: 'Actions' }).click();
    await this.page.getByRole('menuitem', { name: actionName }).click();
  }

  // Renames a file: Actions → Rename → type the new name → Enter.
  async renameFile(oldName: string, newName: string) {
    await this.clickFileAction(this.fileRow(oldName), 'Rename');
    await this.renameInput.fill(newName);
    await this.renameInput.press('Enter');
  }

  // Deletes a file through the UI: Actions → Delete file. Nextcloud moves it to "Deleted files".
  async deleteFile(fileName: string) {
    // The row disappears from the list immediately, but the browser is still sending the delete
    // request to the server in the background. If a test navigates away too early, that request is
    // cancelled and the file is never deleted. So, like the file chooser, I start waiting for the
    // server's answer BEFORE the click, and only finish when the DELETE request for this file is done.
    const deleteResponsePromise = this.page.waitForResponse(
      (response) => response.request().method() === 'DELETE' && response.url().includes(encodeURIComponent(fileName)),
    );
    await this.clickFileAction(this.fileRow(fileName), 'Delete file');
    await deleteResponsePromise;
  }

  // Returns the table row of a file in the list, found by its name.
  // It's a method (not a readonly property) because the file name is different in every test.
  fileRow(fileName: string) {
    return this.page.getByRole('row', { name: `Toggle selection for file "${fileName}"` });
  }

  // Same as fileRow, but for folders: Nextcloud labels their rows with "folder" instead of "file".
  folderRow(folderName: string) {
    return this.page.getByRole('row', { name: `Toggle selection for folder "${folderName}"` });
  }
}

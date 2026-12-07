import { test, expect } from '@playwright/test';

// "path" is Node.js's built-in module for building file paths that work on every operating system.
import path from 'path';

import { LoginPage } from '../../pages/LoginPage';
import { FilesPage } from '../../pages/FilesPage';
import { DeletedFilesPage } from '../../pages/DeletedFilesPage';

// My API helpers: create test data quickly, read what's saved, and clean up after each test.
import { uploadFileViaApi, getFileContentViaApi, deleteFileViaApi } from '../../utils/nextcloudApi';

// All my file tests (FILE-01 to FILE-06 in TEST_PLAN.md) live inside this group.
test.describe('Files', () => {

  let filesPage: FilesPage;

  // The names of everything the current test created (files and folders), so afterEach can delete them.
  let createdItems: string[];

  // Every file test needs a logged-in user on the Files page, so I do both here once.
  test.beforeEach(async ({ page }) => {
    // Start every test with an empty list.
    createdItems = [];

    const loginPage = new LoginPage(page);
    await loginPage.goto();
    await loginPage.login(process.env.NEXTCLOUD_ADMIN_USER!, process.env.NEXTCLOUD_ADMIN_PASSWORD!);

    filesPage = new FilesPage(page);
    await filesPage.goto();

    // Guard assertion: the Files app really loaded before the test starts.
    await expect(filesPage.heading).toBeVisible();
  });

  // afterEach runs AFTER EVERY test, even when the test failed.
  // It deletes everything the test created (from my files AND from the trash),
  // so the next run starts clean. "request" is Playwright's built-in fixture for API requests.
  test.afterEach(async ({ request }) => {
    for (const name of createdItems) {
      await deleteFileViaApi(request, name);
    }
  });

  // FILE-01 in my TEST_PLAN.md: upload different file types (data-driven, like AUTH-03).
  const fileTypes = [
    { type: 'text', fileName: 'sample.txt', mimeType: 'text/plain' },
    { type: 'PNG image', fileName: 'sample.png', mimeType: 'image/png' },
    { type: 'PDF', fileName: 'sample.pdf', mimeType: 'application/pdf' },
  ];

  for (const fileType of fileTypes) {
    test(`FILE-01: user can upload a ${fileType.type} file`, async () => {

      // ---------- Arrange ----------
      // path.join builds the full path to my test file: <project>/test-data/sample.txt
      // process.cwd() is the folder I run "npx playwright test" from (my project root).
      const filePath = path.join(process.cwd(), 'test-data', fileType.fileName);

      // A unique name for every run: Date.now() is the current time in milliseconds.
      // Example: "file-01-1765123456789-sample.txt". This way tests never clash with each other's files.
      const uploadName = `file-01-${Date.now()}-${fileType.fileName}`;

      // ---------- Act ----------
      await filesPage.uploadFile(filePath, uploadName, fileType.mimeType);

      // Remember the file right after uploading, so afterEach deletes it even if the assert below fails.
      createdItems.push(uploadName);

      // ---------- Assert ----------
      // The new file shows up as a row in the file list.
      await expect(filesPage.fileRow(uploadName)).toBeVisible();
    });
  }

  // FILE-02 in my TEST_PLAN.md: the uploaded file is really saved on the server.
  test('FILE-02: uploaded file is still in the list after a page reload', async ({ page }) => {

    // ---------- Arrange ----------
    const filePath = path.join(process.cwd(), 'test-data', 'sample.txt');
    const uploadName = `file-02-${Date.now()}-sample.txt`;
    await filesPage.uploadFile(filePath, uploadName, 'text/plain');
    createdItems.push(uploadName);

    // Guard assertion: the upload worked before I reload.
    await expect(filesPage.fileRow(uploadName)).toBeVisible();

    // ---------- Act ----------
    // Reloading throws away everything the page had in memory and asks the server for the list again.
    await page.reload();

    // ---------- Assert ----------
    // If the file is still there, it was really saved on the server, not just shown in the browser.
    await expect(filesPage.fileRow(uploadName)).toBeVisible();
  });

  // FILE-03 in my TEST_PLAN.md: create a new folder.
  test('FILE-03: user can create a new folder', async () => {

    // ---------- Arrange ----------
    const folderName = `file-03-${Date.now()}-folder`;

    // ---------- Act ----------
    await filesPage.createFolder(folderName);
    createdItems.push(folderName);

    // ---------- Assert ----------
    // The folder shows up in the list. folderRow looks for a "folder" row, so a FILE with
    // the same name would not count: this proves Nextcloud really created a folder.
    await expect(filesPage.folderRow(folderName)).toBeVisible();
  });

  // FILE-04 in my TEST_PLAN.md: rename a file.
  test('FILE-04: user can rename a file', async ({ request }) => {

    // ---------- Arrange ----------
    // "API for setup, UI for verification": I create the file through the API, not the UI.
    // The upload itself is already tested in FILE-01, and a file created just before the page loads
    // is not locked anymore (renaming a file a moment after a UI upload fails with "Could not rename").
    const oldName = `file-04-${Date.now()}-original.txt`;
    const newName = oldName.replace('original', 'renamed');
    await uploadFileViaApi(request, oldName, 'File for my rename test');

    // I add BOTH names: whichever one exists at the end gets deleted, the other one just returns 404.
    createdItems.push(oldName, newName);

    // Reload the Files page so it shows the file I just created through the API.
    await filesPage.goto();
    await expect(filesPage.fileRow(oldName)).toBeVisible();

    // ---------- Act ----------
    await filesPage.renameFile(oldName, newName);

    // ---------- Assert ----------
    // 1. The file is listed with its new name.
    await expect(filesPage.fileRow(newName)).toBeVisible();

    // 2. The old name is gone. toHaveCount(0) means: no row with this name exists at all.
    await expect(filesPage.fileRow(oldName)).toHaveCount(0);
  });

  // FILE-05 in my TEST_PLAN.md: delete a file, and it goes to "Deleted files" (the trash).
  test('FILE-05: user can delete a file and it moves to Deleted files', async ({ page, request }) => {

    // ---------- Arrange ----------
    const fileName = `file-05-${Date.now()}-to-delete.txt`;
    await uploadFileViaApi(request, fileName, 'File for my delete test');
    createdItems.push(fileName);
    await filesPage.goto();
    await expect(filesPage.fileRow(fileName)).toBeVisible();

    // ---------- Act ----------
    await filesPage.deleteFile(fileName);

    // ---------- Assert ----------
    // 1. The file is no longer in my file list.
    await expect(filesPage.fileRow(fileName)).toHaveCount(0);

    // 2. It's in "Deleted files", so the user can still restore it.
    const deletedFilesPage = new DeletedFilesPage(page);
    await deletedFilesPage.goto();
    await expect(deletedFilesPage.heading).toBeVisible();
    await expect(deletedFilesPage.fileRow(fileName)).toBeVisible();
  });

  // FILE-06 in my TEST_PLAN.md: uploading a file whose name already exists (negative test).
  test('FILE-06: uploading a file with an existing name asks how to resolve the conflict', async ({ request }) => {

    // ---------- Arrange ----------
    // A file that already exists in Nextcloud, with known content.
    const fileName = `file-06-${Date.now()}-existing.txt`;
    const originalContent = 'Original content: must not be overwritten';
    await uploadFileViaApi(request, fileName, originalContent);
    createdItems.push(fileName);
    await filesPage.goto();
    await expect(filesPage.fileRow(fileName)).toBeVisible();

    // ---------- Act ----------
    // Upload a different file (sample.txt) under the SAME name.
    const filePath = path.join(process.cwd(), 'test-data', 'sample.txt');
    await filesPage.uploadFile(filePath, fileName, 'text/plain');

    // ---------- Assert ----------
    // 1. Nextcloud doesn't silently overwrite the file: it asks the user what to do.
    await expect(filesPage.conflictDialog).toBeVisible();

    // 2. The dialog is about MY file (it lists the conflicting file by name).
    await expect(filesPage.conflictDialog.getByRole('group', { name: fileName })).toBeVisible();

    // 3. I click "Cancel" and the dialog closes.
    await filesPage.conflictDialog.getByRole('button', { name: 'Cancel' }).click();
    await expect(filesPage.conflictDialog).toBeHidden();

    // 4. The file on the server still has its original content: nothing was overwritten.
    //    I check this through the API, because the UI doesn't show a file's content in the list.
    expect(await getFileContentViaApi(request, fileName)).toBe(originalContent);
  });
});

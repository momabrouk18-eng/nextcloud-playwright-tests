import { test, expect } from '@playwright/test';

// "path" is Node.js's built-in module for building file paths that work on every operating system.
import path from 'path';

import { LoginPage } from '../../pages/LoginPage';
import { FilesPage } from '../../pages/FilesPage';

// My helper that deletes a file through Nextcloud's API (used for cleanup).
import { deleteFile } from '../../utils/nextcloudApi';

// All my file tests (FILE-01 to FILE-06 in TEST_PLAN.md) live inside this group.
test.describe('Files', () => {

  let filesPage: FilesPage;

  // The names of the files the current test uploaded, so afterEach knows what to delete.
  let uploadedFiles: string[];

  // Every file test needs a logged-in user on the Files page, so I do both here once.
  test.beforeEach(async ({ page }) => {
    // Start every test with an empty list.
    uploadedFiles = [];

    const loginPage = new LoginPage(page);
    await loginPage.goto();
    await loginPage.login(process.env.NEXTCLOUD_ADMIN_USER!, process.env.NEXTCLOUD_ADMIN_PASSWORD!);

    filesPage = new FilesPage(page);
    await filesPage.goto();

    // Guard assertion: the Files app really loaded before the test starts.
    await expect(filesPage.heading).toBeVisible();
  });

  // afterEach runs AFTER EVERY test, even when the test failed.
  // It deletes the files the test uploaded, so the next run starts with a clean file list.
  // "request" is Playwright's built-in fixture for sending API requests (no browser needed).
  test.afterEach(async ({ request }) => {
    for (const fileName of uploadedFiles) {
      await deleteFile(request, fileName);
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
      uploadedFiles.push(uploadName);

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
    uploadedFiles.push(uploadName);

    // Guard assertion: the upload worked before I reload.
    await expect(filesPage.fileRow(uploadName)).toBeVisible();

    // ---------- Act ----------
    // Reloading throws away everything the page had in memory and asks the server for the list again.
    await page.reload();

    // ---------- Assert ----------
    // If the file is still there, it was really saved on the server, not just shown in the browser.
    await expect(filesPage.fileRow(uploadName)).toBeVisible();
  });
});

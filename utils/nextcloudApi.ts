// APIRequestContext is the type of Playwright's "request" fixture: it sends HTTP requests without a browser.
import { type APIRequestContext, expect } from '@playwright/test';

// Builds the "Authorization" header for Basic auth: "Basic " + base64("username:password").
// Nextcloud's API accepts the same admin credentials I use in the UI (from my .env).
function adminAuthHeader() {
  const credentials = `${process.env.NEXTCLOUD_ADMIN_USER}:${process.env.NEXTCLOUD_ADMIN_PASSWORD}`;
  return 'Basic ' + Buffer.from(credentials).toString('base64');
}

// WebDAV address of a file in the admin's files: /remote.php/dav/files/<username>/<file name>
// encodeURIComponent makes the name safe for a URL (for example spaces become %20).
function fileUrl(fileName: string) {
  return `/remote.php/dav/files/${process.env.NEXTCLOUD_ADMIN_USER}/${encodeURIComponent(fileName)}`;
}

// WebDAV address of the admin's trash (the "Deleted files" page in the UI).
function trashUrl() {
  return `/remote.php/dav/trashbin/${process.env.NEXTCLOUD_ADMIN_USER}/trash/`;
}

// Creates a text file through the API. I use it to prepare test data quickly ("API for setup"),
// so a test like "rename a file" only uses the UI for the part it really tests.
export async function uploadFileViaApi(request: APIRequestContext, fileName: string, content: string) {
  const response = await request.put(fileUrl(fileName), {
    headers: { Authorization: adminAuthHeader() },
    data: content,
  });

  // 201 Created = the file was created.
  expect(response.status()).toBe(201);
}

// Reads a file's content through the API, so a test can check what is really saved on the server.
export async function getFileContentViaApi(request: APIRequestContext, fileName: string) {
  const response = await request.get(fileUrl(fileName), { headers: { Authorization: adminAuthHeader() } });
  expect(response.status()).toBe(200);
  return response.text();
}

// Deletes a file or folder for good: first from my files, then from the trash.
// I use it to clean up after my tests, so no test data is left anywhere.
export async function deleteFileViaApi(request: APIRequestContext, fileName: string) {

  // Step 1: delete it from my files. In Nextcloud this only MOVES it to the trash.
  // Right after an upload, Nextcloud can still be busy with the file (for example making a preview)
  // and answers 423 Locked. toPass() repeats the whole block until it passes or 10 seconds are over.
  await expect(async () => {
    const response = await request.delete(fileUrl(fileName), { headers: { Authorization: adminAuthHeader() } });

    // 204 No Content = deleted. 404 Not Found = already gone (for example the test deleted it in the UI).
    expect([204, 404]).toContain(response.status());
  }).toPass({ timeout: 10_000 });

  // Step 2: remove it from the trash too, otherwise the trash keeps growing with every test run.
  // PROPFIND is the WebDAV way to list a folder. "Depth: 1" means: only the direct children.
  const listResponse = await request.fetch(trashUrl(), {
    method: 'PROPFIND',
    headers: { Authorization: adminAuthHeader(), Depth: '1' },
  });
  const xml = await listResponse.text();

  // In the trash, Nextcloud adds ".d" + the deletion time to the name, for example "report.txt.d1765123456".
  // I find every <d:href>...</d:href> in the answer that belongs to my file and delete it.
  const trashEntryStart = `${trashUrl()}${encodeURIComponent(fileName)}.d`;
  const hrefs = [...xml.matchAll(/<d:href>([^<]+)<\/d:href>/g)].map((match) => match[1]);
  for (const href of hrefs.filter((href) => href.startsWith(trashEntryStart))) {
    const response = await request.delete(href, { headers: { Authorization: adminAuthHeader() } });
    expect([204, 404]).toContain(response.status());
  }
}

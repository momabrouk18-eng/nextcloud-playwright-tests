// APIRequestContext is the type of Playwright's "request" fixture: it sends HTTP requests without a browser.
import { type APIRequestContext, expect } from '@playwright/test';

// Builds the "Authorization" header for Basic auth: "Basic " + base64("username:password").
// Nextcloud's API accepts the same admin credentials I use in the UI (from my .env).
function adminAuthHeader() {
  const credentials = `${process.env.NEXTCLOUD_ADMIN_USER}:${process.env.NEXTCLOUD_ADMIN_PASSWORD}`;
  return 'Basic ' + Buffer.from(credentials).toString('base64');
}

// Deletes a file from the admin's files through Nextcloud's WebDAV API.
// I use it to clean up after my tests: it's much faster than clicking through the UI,
// and it doesn't depend on the UI that my tests are checking.
export async function deleteFile(request: APIRequestContext, fileName: string) {

  // WebDAV address of a file: /remote.php/dav/files/<username>/<file name>
  // encodeURIComponent makes the name safe for a URL (for example spaces become %20).
  const url = `/remote.php/dav/files/${process.env.NEXTCLOUD_ADMIN_USER}/${encodeURIComponent(fileName)}`;

  // Right after an upload, Nextcloud can still be busy with the file (for example making a preview)
  // and answers 423 Locked. toPass() repeats the whole block until it passes or 10 seconds are over,
  // so a short lock doesn't break my cleanup.
  await expect(async () => {
    const response = await request.delete(url, { headers: { Authorization: adminAuthHeader() } });

    // 204 No Content = deleted. 404 Not Found = already gone (for example the test deleted it itself).
    // Anything else (like 423) makes this check fail, so toPass() tries again.
    expect([204, 404]).toContain(response.status());
  }).toPass({ timeout: 10_000 });
}

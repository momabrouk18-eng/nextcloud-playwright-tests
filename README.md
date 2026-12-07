# Nextcloud E2E Tests with Playwright

End-to-end test automation for [Nextcloud](https://nextcloud.com), the open-source collaboration platform used by companies and public institutions across Europe.

Built with **Playwright** and **TypeScript**. Nextcloud runs locally in **Docker**, so every test run starts from the same, known version of the app.

> 🚧 **Work in progress.** I'm building this project step by step while learning test automation. Progress is tracked in the [test plan](TEST_PLAN.md).

## What's covered so far

| ID      | Test                                                 | Type       |
| ------- | ---------------------------------------------------- | ---------- |
| AUTH-01 | User can log in with valid credentials               | ✅ Positive |
| AUTH-02 | User can't log in with a wrong password              | ❌ Negative |
| AUTH-03 | User can't log in with an empty username or password | ❌ Negative |
| AUTH-04 | User can log out and is redirected to the login page | ✅ Positive |
| AUTH-05 | Logged-out user can't open the Files app by URL      | ❌ Negative |
| FILE-01 | User can upload text, image and PDF files            | ✅ Positive |
| FILE-02 | Uploaded file is still there after a page reload     | ✅ Positive |
| FILE-03 | User can create a new folder                         | ✅ Positive |
| FILE-04 | User can rename a file                               | ✅ Positive |
| FILE-05 | Deleted file moves to Deleted files                  | ✅ Positive |
| FILE-06 | Uploading an existing file name shows a conflict     | ❌ Negative |

The full list of 27 planned test cases (login, files, sharing, user management, API and accessibility) is in **[TEST_PLAN.md](TEST_PLAN.md)**.

## Tech stack

| Tool           | Used for                                      |
| -------------- | --------------------------------------------- |
| Playwright     | Browser automation and test runner            |
| TypeScript     | Test code                                     |
| Docker Compose | Running Nextcloud 31 locally (pinned version) |
| Redis          | File locking for Nextcloud (no stuck locks)   |
| dotenv         | Keeping credentials out of the code           |
| Git & GitHub   | Version control                               |

## Project structure

```
├── pages/                     # Page Objects: locators and actions for each part of the UI
│   ├── LoginPage.ts           # Login page
│   ├── UserMenu.ts            # User menu (logout)
│   ├── FilesPage.ts           # Files app (upload, folders, rename, delete)
│   └── DeletedFilesPage.ts    # Deleted files (trash)
├── tests/
│   ├── auth/
│   │   └── login.spec.ts      # Login tests (AUTH-xx)
│   └── files/
│       └── files.spec.ts      # File tests (FILE-xx)
├── utils/
│   └── nextcloudApi.ts        # WebDAV API helpers (test data setup and cleanup)
├── test-data/                 # Sample files for upload tests
├── docker-compose.yml         # Starts Nextcloud (http://localhost:8080) and Redis
├── playwright.config.ts       # Playwright settings (base URL, browsers, reports)
├── TEST_PLAN.md               # All planned test cases and their status
└── .env                       # Admin credentials (not committed)
```

## Run it yourself

**Requirements:** Node.js and Docker Desktop.

1. Install the dependencies and browsers:
   ```bash
   npm install
   npx playwright install
   ```
2. Create a `.env` file in the project root with your own test credentials:
   ```
   NEXTCLOUD_ADMIN_USER=admin
   NEXTCLOUD_ADMIN_PASSWORD=choose-a-long-test-password
   ```
3. Start Nextcloud (the first start takes about a minute):
   ```bash
   docker compose up -d
   ```
4. Run the tests and open the report:
   ```bash
   npx playwright test --project=chromium
   npx playwright show-report
   ```
5. Stop Nextcloud when you're done:
   ```bash
   docker compose stop
   ```

## Roadmap

- [x] Project setup with Playwright and TypeScript
- [x] Nextcloud in Docker
- [x] Test plan
- [x] First login tests (positive and negative)
- [x] Page Object Model
- [x] File tests
- [ ] Sharing tests
- [ ] API tests
- [ ] Accessibility tests with axe-core
- [ ] CI with GitHub Actions

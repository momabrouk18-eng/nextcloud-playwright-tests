# Test Plan: Nextcloud

## 1. Objective
Verify the core user journeys of Nextcloud (authentication, file management, sharing and user administration) through automated end-to-end UI and API tests.

## 2. Scope

**In scope**
- Login and logout
- File and folder management (upload, create, rename, delete)
- Sharing files between users and share permissions
- User management by the admin
- Activity log
- REST/WebDAV API
- Accessibility (WCAG) of key pages

**Out of scope**
- Performance and load testing
- Mobile and desktop sync clients
- Third-party Nextcloud apps (Calendar, Talk, etc.)

## 3. Test environment

| Item        | Value                                                |
| ----------- | ---------------------------------------------------- |
| Application | Nextcloud 31 (official Docker image, pinned version) |
| Database    | SQLite                                               |
| Locking     | Redis (file locking, so files don't stay locked)     |
| Browsers    | Chromium, Firefox, WebKit                            |
| Framework   | Playwright + TypeScript                              |
| CI          | GitHub Actions                                       |

## 4. Approach
- **Risk-based:** high-priority cases cover what blocks users from working at all (login, upload, sharing).
- **API for setup, UI for verification:** test data (users, files) is created through the Nextcloud API to keep UI tests fast and stable.
- **Isolated tests:** every run starts from a fresh Nextcloud container and creates its own users, so tests never depend on each other.

## 5. Test cases

### Authentication
| ID      | Test case                                            | Type     | Priority | Status    |
| ------- | ---------------------------------------------------- | -------- | -------- | --------- |
| AUTH-01 | User can log in with valid credentials               | Positive | High     | Automated |
| AUTH-02 | User can't log in with a wrong password              | Negative | High     | Automated |
| AUTH-03 | User can't log in with an empty username or password | Negative | Medium   | Automated |
| AUTH-04 | User can log out and is redirected to the login page | Positive | Medium   | Automated |
| AUTH-05 | Logged-out user can't open the Files app by URL      | Negative | High     | Automated |

### Files
| ID      | Test case                                                               | Type     | Priority | Status    |
| ------- | ----------------------------------------------------------------------- | -------- | -------- | --------- |
| FILE-01 | User can upload files of different types (image, PDF, text)             | Positive | High     | Automated |
| FILE-02 | Uploaded file is still in the list after a page reload                  | Positive | High     | Automated |
| FILE-03 | User can create a new folder                                            | Positive | Medium   | Automated |
| FILE-04 | User can rename a file                                                  | Positive | Medium   | Automated |
| FILE-05 | User can delete a file and it moves to Deleted files                    | Positive | Medium   | Automated |
| FILE-06 | Uploading a file with an existing name asks how to resolve the conflict | Negative | Medium   | Automated |

### Sharing
| ID       | Test case                                                      | Type     | Priority | Status  |
| -------- | -------------------------------------------------------------- | -------- | -------- | ------- |
| SHARE-01 | User can share a file with another user, who then sees it      | Positive | High     | Planned |
| SHARE-02 | Recipient with edit permission can edit the shared file        | Positive | High     | Planned |
| SHARE-03 | Recipient with view-only permission can't edit the shared file | Negative | High     | Planned |
| SHARE-04 | After unsharing, the file disappears for the recipient         | Positive | Medium   | Planned |
| SHARE-05 | User can create a public share link that opens without login   | Positive | Medium   | Planned |

### User management
| ID      | Test case                                               | Type     | Priority | Status  |
| ------- | ------------------------------------------------------- | -------- | -------- | ------- |
| USER-01 | Admin can create a new account                          | Positive | High     | Planned |
| USER-02 | Newly created user can log in                           | Positive | High     | Planned |
| USER-03 | Admin can't create an account with an existing username | Negative | Medium   | Planned |
| USER-04 | Normal user can't access the Accounts admin page        | Negative | High     | Planned |
| USER-05 | Disabled user can't log in                              | Negative | Medium   | Planned |

### Activity
| ID     | Test case                                                         | Type     | Priority | Status  |
| ------ | ----------------------------------------------------------------- | -------- | -------- | ------- |
| ACT-01 | Editing a shared file shows the editor's name in the Activity log | Positive | Medium   | Planned |

### API
| ID     | Test case                                                      | Type     | Priority | Status  |
| ------ | -------------------------------------------------------------- | -------- | -------- | ------- |
| API-01 | Admin can create a user through the API                        | Positive | High     | Planned |
| API-02 | API rejects requests with wrong credentials (401)              | Negative | High     | Planned |
| API-03 | User can upload a file through WebDAV and it appears in the UI | Positive | Medium   | Planned |

### Accessibility
| ID      | Test case                                                      | Type     | Priority | Status  |
| ------- | -------------------------------------------------------------- | -------- | -------- | ------- |
| A11Y-01 | Login page has no critical accessibility violations (axe-core) | Positive | Medium   | Planned |
| A11Y-02 | Files page has no critical accessibility violations (axe-core) | Positive | Medium   | Planned |

## 6. Entry and exit criteria
- **Entry:** Nextcloud container is running and reachable on `localhost:8080`.
- **Exit:** all High-priority cases are automated and passing in CI on all three browsers.
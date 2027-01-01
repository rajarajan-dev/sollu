# Sollu vocabulary API

## Local development

Use Node 22 and PostgreSQL 15. From the repository root run `bash database/tests/isolated.sh --api` to build and exercise the HTTP routes against a disposable PostgreSQL cluster and Markdown directory.

For a persistent instance, apply `database/migrations/001_vocabulary.sql` once to the intended empty database. In apps/api copy any missing settings from .env.example into .env.development. Set VOCABULARY_ROOT to an existing, dedicated absolute directory owned by the server user. Use a private local filesystem. No client-supplied paths are used.

From apps/api run `pnpm run build`. To create the first admin, provide ADMIN_EMAIL and ADMIN_PASSWORD through the environment for one invocation of `node --env-file=.env.development dist/auth.js`. Use a unique password of at least 12 characters. Remove those variables afterwards. The script never replaces an existing admin. Start with `node --env-file=.env.development dist/index.js`.

The default host is loopback. Configure WEB_ORIGIN for the web client. Use HTTPS before sending credentials over a network. This is a single-process local API. Sessions expire after one hour or server restart. The prototype app login grants no API access.

## HTTP contract

Requests use JSON with a 2 MiB body limit for vocabulary changes. Login accepts email and password and returns a token and expiry in Unix milliseconds. Send `Authorization: Bearer <token>` on all admin requests.

| Method and path | Access | Behavior |
|---|---|---|
| POST /auth/login | Public | Sign in as administrator |
| POST /auth/logout | Admin | Invalidate current token |
| GET /vocabulary | Public | Approved metadata only |
| GET /vocabulary/:id | Public | Approved detail with Markdown, linked words and related expressions |
| GET /vocabulary/suggestions?title=Break%20the%20ice | Admin | Suggest approved word IDs for confirmation |
| GET /review | Admin | Pending metadata only |
| GET /review/:id | Admin | Pending detail including Markdown |
| POST /vocabulary | Admin | Create pending, or approve immediately with approve set to true |
| PUT /vocabulary/:id | Admin | Save a pending edit with markdown and version |
| POST /vocabulary/:id/approve | Admin | Approve pending with version and optional final edits |
| GET /vocabulary/:id/sync | Admin | File path relative to root, sync status, time and error |
| POST /vocabulary/:id/sync | Admin | Recheck tracked file or retry pending export |

List parameters include page (1-based), pageSize (default 8, max 100), count=true for an optional total, initial (A–Z or Other), entryType, partOfSpeech, exact, q and sort (word or modified). Exact title and alphabetical queries use the library indexes. Substring search across titles, forms and Markdown can scan the entire collection.

Example creation body

```json
{
  "markdown": "# Break the ice\n\nHelp people feel at ease.",
  "entryType": "idiom",
  "commonForms": ["broke the ice"],
  "wordIds": []
}
```

Use the first level-one heading outside fenced code or supply word explicitly. Type defaults to word. The backend recognizes a simple entry_type field in Markdown front matter. Explicit entryType overrides it. Pass partOfSpeech and commonForms as needed. Select approved word IDs from suggestions and pass them as wordIds for a phrase or idiom. Cancel needs no request.

Use the stable entry id in URLs. Echo the opaque version from the latest pending detail, or from approved detail if no draft exists. After a 409 reload before retrying. The last approved revision stays visible during edits.

## Storage behavior

One editable file per entry lives under its initial, for example B/break-the-ice.md. The database transaction commits before the file export. Inspect syncState even after a successful request. An approved revision can be visible while its file needs a retry. Retry sync rather than repeating creation.

Startup and periodic scans check tracked files only. SYNC_INTERVAL_SECONDS defaults to 300. Zero disables periodic scans. Disk changes become pending. Missing files do not delete database entries. Conflicting copies are retained for manual comparison. Back up both before reconciling them. The filesystem and PostgreSQL cannot commit atomically. Avoid simultaneous external writes during export. New untracked files, manual file moves and a conflict resolution UI are outside this API.

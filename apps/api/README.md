# Sollu vocabulary API

## Local development

Use Node 22 and PostgreSQL 15. From the repository root run `bash database/tests/isolated.sh --api` to build and exercise the HTTP routes against a disposable PostgreSQL cluster and Markdown directory.

For a persistent instance, apply the SQL files under `database/migrations` in numerical order, once each. Existing databases through 003 need `004_backups.sql`. In apps/api copy any missing settings from .env.example into .env.development. Set VOCABULARY_ROOT to an existing, dedicated absolute directory owned by the server user. Use a private local filesystem. No client-supplied paths are used.

From apps/api run `pnpm run build`. To create the first admin, provide ADMIN_EMAIL and ADMIN_PASSWORD through the environment for one invocation of `node --env-file=.env.development dist/auth.js`. Use a unique password of at least 12 characters. Remove those variables afterwards. The script never replaces an existing admin. Start with `node --env-file=.env.development dist/index.js`.

The default host is loopback. Configure WEB_ORIGIN for the web client. Use HTTPS before sending credentials over a network. This is a single-process local API. Sessions expire after one hour or server restart. The web and mobile apps use the same admin login. Tokens stay in memory. Sign in again after a reload. If a protected request expires, sign in again to resume the open draft and retry the action.

## Connecting clients

Use the server origin without an /api/v1 suffix. Web reads VITE_API_URL and Expo reads EXPO_PUBLIC_API_URL. Both default to http://localhost:3000 for local development. Android maps this localhost address to the emulator host at 10.0.2.2. For a physical phone set EXPO_PUBLIC_API_URL to a reachable HTTPS endpoint and restart Expo. Never put admin credentials in client environment variables.

From the repository root, run `pnpm --filter @repo/web dev` or `pnpm --filter @repo/mobile dev` after starting the API. Save writes a pending revision. Open Review Queue to resume the latest saved draft. Approve publishes the entry. Submit the search again to refresh the list after edits on another device. Storybook examples stay in memory.

The isolated API test also runs two independent instances of the shared client against the test server and checks stale writes, draft visibility, approval and the Markdown file.

## HTTP contract

Requests use JSON with a 2 MiB body limit for vocabulary changes. Login accepts email and password and returns a token and expiry in Unix milliseconds. Send `Authorization: Bearer <token>` on all admin requests.

| Method and path | Access | Behavior |
|---|---|---|
| POST /auth/login | Public | Sign in as administrator |
| POST /auth/logout | Admin | Invalidate current token |
| GET /admin/vocabulary | Admin | One row per entry, pending revision preferred over approved |
| GET /vocabulary | Public | Approved metadata only |
| GET /vocabulary/:id | Public | Approved detail with Markdown, linked words and related expressions |
| GET /vocabulary/suggestions?title=Break%20the%20ice | Admin | Suggest approved word IDs for confirmation |
| GET /review | Admin | Pending metadata only |
| GET /review/:id | Admin | Pending detail including Markdown |
| POST /vocabulary | Admin | Create pending, or approve immediately with approve set to true |
| PUT /vocabulary/:id | Admin | Save a pending edit with markdown and version |
| POST /vocabulary/:id/approve | Admin | Approve pending with version and optional final edits, or publish supplied Markdown against the current approved version |
| GET /vocabulary/:id/sync | Admin | File path relative to root, sync status, time and error |
| POST /vocabulary/:id/sync | Admin | Recheck tracked file or retry pending export |

List parameters include page (1-based), pageSize (default 8, max 100), count=true for an optional total, initial (A–Z or Other), entryType, partOfSpeech, exact, q and sort (word or modified). Modified sorting supports direction=asc or desc. The admin library accepts status=pending or approved, applied after choosing the current revision. Draft is a Storybook example only. Exact title and alphabetical queries use the library indexes. Substring search across titles, forms and Markdown can scan the entire collection.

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

## Changing vocabulary storage

Settings → Change folder accepts a single new or empty directory name on the API host. The parent defaults to the parent of VOCABULARY_ROOT. Set VOCABULARY_STORAGE_PARENT to an existing private absolute directory and restart the API to allow a different location. All API instances must share the database, configuration and filesystem. The workspace_storage row takes precedence over the initial root after a successful change.

Pause direct edits until copying finishes. The server copies visible .md files in A–Z and Other, including untracked Markdown. It rejects unresolved sync states, missing files, linked Markdown and changed tracked content. It verifies source and destination hashes before committing the switch. Original files stay in place. Unrelated files stay in the original directory. If interrupted, refresh usage to confirm the active path. A partial copy may remain in the destination. Use a fresh empty folder to retry. The database and revision history remain in PostgreSQL.

## Local recovery snapshots

Admin GET and POST /admin/settings/backups list and create PostgreSQL snapshots. POST /admin/settings/backups/:id/restore restores a selected snapshot. Both writes require the current storage directory in the source field. Pause manual edits during either action.

Each snapshot includes vocabulary entries, revisions, links, tracking metadata and visible Markdown in A–Z and Other, including untracked files. It excludes users, credentials, settings and other assets. Restoring creates a safety snapshot and writes a fresh Restored-* folder under the configured parent. The database switches only after verification. Old folders stay intact. Failed attempts may leave an unused folder. External edits remain subject to normal sync.

These are local restore points. Keep independent database backups for disaster recovery. Snapshots accumulate in PostgreSQL without automatic expiry. Monitor disk capacity and test recovery before schema changes.

# Sollu PostgreSQL schema

Run from the repository root with PostgreSQL 15 tools on PATH.

```sh
bash database/tests/isolated.sh
bash database/tests/isolated.sh --scale
```

Each run initializes a disposable cluster in a private temporary directory, disables TCP, runs the migration and checks, then stops and removes that cluster. The optional scale test needs several GB of free space. Its two query plans measure database execution only. They do not measure API latency or concurrent traffic.

## Integration notes

- Apply migrations once, in filename order. The migration creates no accounts. Provision the single admin separately. New users default to learner.
- Authenticate callers and enforce permissions in the API. The trigger validates the recorded admin IDs but cannot authenticate the caller. Disk edits may have no known author.
- Lock the entry row when publishing. In one transaction archive the current approval, approve the pending revision with its admin and timestamp, and mark the tracked file for writing. Roll back on failure. Keep links with their specific revision. The API should validate expression and word types and publish only links between approved entries.
- Reserve the case-insensitive relative path in vocabulary_files on first save. Use one editable file per entry. Resolve paths under the configured root in the backend, checking symlinks and comparing the last synced hash before writing. PostgreSQL retains the approved version while an edit awaits review.
- For English titles the initial skips leading ASCII punctuation and whitespace. Numbers and non-English initials use Other. Browse approved rows ordered by lower(word), entry_id. Load Markdown only on detail requests.
- See the [vocabulary API](../apps/api/README.md) for authentication, file synchronization and review routes.

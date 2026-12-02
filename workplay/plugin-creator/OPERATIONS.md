# Operating procedure

## 1. Discover and inspect

Use the Plugin Creator connector to retrieve plugin metadata and file lists using the exact backend plugin ID. Retain the observed `current_release_id`.

Use GitHub connector actions to inspect the target repository, branch, pull request, and CI evidence. Select the explicit GitHub account link before writes.

## 2. Prepare updates

For text-only plugin edits, inspect and use the current source files. For larger or binary edits, retrieve the plugin archive and inspect it before modifying. Preserve existing identity, hosting, app binding, scope, audience, and omitted files.

## 3. Guarded update

Call the Plugin Creator update operation only with the exact plugin ID, an archive built from inspected source, and the current `expected_release_id`. Do not retry a release conflict without rereading current state.

## 4. Verification

Re-read metadata and files after the update. Confirm the returned version, release ID, scope, and discoverability. Keep private update, workspace sharing, public submission, review, and publication as distinct states.

## 5. No-TinyFish fallback

Do not use a browser automation service. Use GitHub connector calls for GitHub-native work and Plugin Creator connector calls directly in ChatGPT. Where a required action has no connector/API, report the exact user-side step rather than simulating it.

## 6. Hard stops

Stop before:
- accepting terms or legal attestations;
- purchasing seats or processing payment;
- inviting people or granting permissions without explicit instruction;
- switching a plugin to public visibility or submitting/publishing it;
- merging into `main`;
- copying or requesting secrets in chat.

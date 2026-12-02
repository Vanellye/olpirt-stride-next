# GitHub + Plugin Creator Workplay

A repository-native execution plan for coordinating GitHub and the Plugin Creator integration without TinyFish.

## Scope

This workplay uses:
- GitHub connector tools for repository inspection, branch/PR work, CI and evidence.
- Plugin Creator tools for exact-ID plugin inspection and permitted package updates.
- GitHub Actions for repository-side validation and repeatable run checkpoints.

It deliberately does not use TinyFish, browser automation, stored credentials, or custom bearer tokens.

## Run

1. Open **Actions → GitHub + Plugin Creator Workplay**.
2. Select **Run workflow**.
3. Choose `validate`, `prepare`, or `release-check`.
4. Supply an exact plugin ID only when performing a human-supervised plugin operation.
5. Inspect workflow output before any write operation.

## Important boundary

GitHub Actions cannot impersonate ChatGPT's Plugin Creator connector. The connector is invoked from ChatGPT itself. This repository workflow validates and documents the work run; ChatGPT uses the GitHub and Plugin Creator connectors for actual plugin reads/writes.

The Plugin Creator interface currently creates private plugins and updates eligible existing plugins; this workflow does not claim or attempt to change public discoverability. Public submission remains a distinct review-and-approval process. Account sign-up, payment, legal attestations, and publication approval remain explicit user actions.

## Repo policy

- Work on this feature branch only until the owner reviews the PR.
- Never push to or merge into `main` automatically.
- Never add API keys, OAuth tokens, passwords, or browser cookies to this repository.
- Do not run publication, sharing, deletion, payment, or legal-attestation steps automatically.

# Architecture

The web app is not connected to this backend yet; that is phase 3. Until then the app keeps its data in the browser.

## Overview

```
Browser ── reads ──────────> Firestore and Storage   security rules check membership
Browser ── writes ─────────> Cloud Functions ──────> domain rule ──> Firestore transaction
Browser ── adds photos ────> Storage                 security rules check membership, type, size
```

- **Reads** go straight to Firestore, which gives live updates. `firebase/firestore.rules` lets people read only shelters they belong to.
- **Writes** go through Cloud Functions, one per action. The security rules refuse every direct write.
- **Business rules** live in `packages/domain/`. The functions load records, call a rule and save what it returns.

## Data

Everything belongs to one shelter and is stored under it.

| Path under `orgs/{orgId}`            | Contents                         | Readable by    |
| ------------------------------------ | -------------------------------- | -------------- |
| (the document itself)                | Name and timezone                | Members        |
| `members/{uid}`                      | Name, email and role             | Members        |
| `invites/{email}`                    | Role and expiry date             | Administrators |
| `animals`, `care`                    | Animal records and their care    | Members        |
| `stockItems`, `movements`            | Stock, with its current quantity | Members        |
| `events`                             | Activity log                     | Members        |
| `counters/animals-{year}`            | Last record number given         | Functions only |
| `commands/{commandId}`               | Finished commands, for a day     | Functions only |
| Storage: `orgs/{orgId}/photos/*.jpg` | Photos, under 1 MB               | Members        |

## What happens on a write

The browser sends `{ orgId, commandId, input }`. `functions/src/command.ts` then does the following in one transaction:

1. Checks that the user is signed in and is a member, or an administrator where required.
2. Returns the earlier answer if this `commandId` was already carried out. The browser makes up one ID per user action and sends the same one when it retries.
3. Runs the domain rule. The time, the shelter's date and the user come from the server.
4. Saves the records, the log entries and the `commandId` together.

If two people change the same record at once, Firestore runs one of the transactions again with the new data. That is why stock cannot go below zero and two animals cannot get the same number. Edit forms also send the `version` they started from and are refused with `stale` if someone else saved first.

Errors reach the browser as codes: `details.fields` for input, `details.code` for everything else.

## People

Nobody can sign up on their own. `npm run org:create` creates a shelter and invites its first administrator. An invitation is for one email address, lasts 14 days and needs a verified Google account with that address. No email is sent; the administrator passes the link on.

A removed member loses access at once, because membership is checked on every read and write.

## Working with the emulators

You need Java 21 or newer. No Firebase account is needed: the project ID `demo-bakim-defteri` keeps everything local.

```bash
npm run dev:backend        # start the emulators; http://127.0.0.1:4000 shows the data
npm run seed               # in a second terminal: fill them with a fictional shelter
npm run test:integration   # starts its own emulators, so stop the others first
```

`npm run seed` replaces the sample shelter each time and refuses to run against a real project.

## Before the first deployment

- Choose the region. The functions use `europe-west1`; a database's location cannot be changed later.
- Storage rules look up membership in Firestore. Firebase asks for permission for this on the first deployment.
- Turn on App Check, budget alerts and backups (phase 5).

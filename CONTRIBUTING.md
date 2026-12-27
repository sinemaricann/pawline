# Contributing

These rules apply to everyone who changes this repository, people and coding agents alike. This file is the single source of truth. `CLAUDE.md` and `AGENTS.md` only point here.

Rules marked **[auto]** are enforced by `npm run check`. Reviewers check the rest.

## Quick start

You need Node 24 or newer, and Java 21 or newer for the integration tests.

```bash
npm ci
npm run dev             # start the app
npm run check           # format, lint, types, unit tests, build
npm run test:integration  # server and security rules, on local emulators
npm run test:feature    # browser tests; uses your installed Chrome
npm run format          # fix formatting
```

## Where code goes

| Path               | Contents                                                     | Must not contain                |
| ------------------ | ------------------------------------------------------------ | ------------------------------- |
| `packages/domain/` | Data types, validation and business rules, as pure functions | React, Firebase, browser APIs   |
| `apps/web/`        | The React app                                                | Business rules                  |
| `functions/`       | Cloud Functions                                              | Rules that belong in the domain |
| `firebase/`        | Security rules and indexes                                   |                                 |
| `scripts/`         | Sample data and creating a shelter                           |                                 |
| `test/`            | All tests                                                    |                                 |

- The domain package never imports React or Firebase. **[auto]**
- Components and pages never import Firebase. They go through the data layer. **[auto]**
- The browser never writes to Firestore directly. Every write goes through a Cloud Function, which applies the domain rule in a transaction.

### Business rules

A rule in `packages/domain/` takes a `Context` and the records it needs. It returns the records to save and the log entries to write with them.

- It never reads the clock, creates an ID or looks up the user itself. Those come from the `Context`.
- It reports error codes (`ValidationError`, `DomainError`), not sentences. The app words them.
- Undo is its own rule that cancels one change. Never restore an old copy of the data, because that erases what others did since.

## Code style

We follow the [Google TypeScript Style Guide](https://google.github.io/styleguide/tsguide.html). Prettier decides formatting, so do not argue about it or format by hand. **[auto]**

The points that matter most:

- Use named exports, never default exports. **[auto]**
- Do not use `any`. Use `unknown` and narrow it. **[auto]**
- Use `const` unless a variable is reassigned. Never use `var`. **[auto]**
- Names: `UpperCamelCase` for types and components, `lowerCamelCase` for functions and variables, `CONSTANT_CASE` for module-level constants.
- Avoid type assertions (`as`) and non-null assertions (`!`). If one is needed, say why in a comment.
- Prefer plain functions to classes. `Error` subclasses are fine.
- Comments explain why, not what. Delete code instead of commenting it out.

Our exceptions to the Google guide:

- React component files are named after the component: `CareRow.tsx`.
- Tool configuration files may use a default export, because the tools require it.

## Language

- Code, comments, commit messages and documentation are in **English**.
- The user interface is in **Turkish**.
- New stored values and identifiers are in English.
- From phase 3, all visible text lives in translation files.

The prototype still has some Turkish comments and hard-coded text. Convert them when you work on that code; do not add more.

## User interface

- Use the shared components and the design tokens (CSS variables). Do not hard-code colours or spacing in a screen.
- Google AI Studio output is a visual reference. Do not paste its code into this repository.
- Every input has a label. Errors are announced and focus moves to the first invalid field.
- Text contrast meets WCAG AA. Touch targets are at least 44 px. Everything works with a keyboard and on a phone.

## Security and privacy

- Every query, function and storage path is scoped to one shelter.
- Never trust data from the browser. The user, their role and the current time come from the server.
- Every new collection or function needs a test proving that a user from another shelter is refused.
- Never commit secrets, service-account keys or real personal data. Test and sample data is fictional.
- Do not log names, emails or notes.

## Tests

| You changed                 | You add                                    |
| --------------------------- | ------------------------------------------ |
| A business rule             | A unit test in `test/unit/`                |
| A function or security rule | An integration test in `test/integration/` |
| Something users do          | A feature test in `test/feature/`          |
| A bug                       | A test that failed before the fix          |

- Name a test after the behaviour it protects: "can be emptied but never goes below zero".
- Fix the clock in date tests. Never depend on today's date or the machine's timezone.
- Feature tests find elements by role or label, as a user would, not by CSS class.
- Do not weaken or delete a failing test to get a green run. Fix the cause, or explain in the pull request why the behaviour changed.

## Dependencies

Before adding one, check whether the platform or an existing dependency already does the job. In the pull request, say what it is for and why it is worth maintaining. Commit `package-lock.json` with it.

## Workflow

1. Branch from an up-to-date `dev`. Keep each branch to one purpose.
2. Write commits as [Conventional Commits](https://www.conventionalcommits.org): `feat: add invite screen`, `fix: reject negative stock`.
3. Keep moves and reformatting in separate commits from behaviour changes.
4. Open a pull request into `dev` that says what changed, why, and how you checked it.

### Branches

| Branch                                    | Holds                              | Changes through                     |
| ----------------------------------------- | ---------------------------------- | ----------------------------------- |
| `main`                                    | Released versions only             | A release pull request from `dev`   |
| `dev`                                     | Finished work for the next release | Pull requests from working branches |
| `feature/…`, `fix/…`, `docs/…`, `chore/…` | One piece of work in progress      | Your commits                        |

- Never commit directly to `main` or `dev`.
- Merge only when CI passes. Delete the working branch afterwards.
- An urgent fix for a released version branches from `main` as `hotfix/…` and goes into `main`. Then merge `main` back into `dev`, so the fix is not lost.

### Versions and releases

Versions follow [Semantic Versioning](https://semver.org), as users experience them:

- **2.0.0**: a major change, such as a new interface or one that changes how people work
- **1.1.0**: new features
- **1.0.1**: fixes only

The first version a shelter really uses is **1.0.0**. Anything released before that is 0.x.

To release:

1. On a `chore/release-X.Y.Z` branch, set the version with `npm version X.Y.Z --no-git-tag-version` and merge it into `dev`.
2. Open a pull request from `dev` into `main` titled `Release X.Y.Z`. List what changed for users.
3. Merge it with a **merge commit**. Squashing would make `main` and `dev` drift apart.
4. Create the tag `vX.Y.Z` and a GitHub release on `main`.

### Done means

- [ ] `npm run check` passes, and `npm run test:feature` if users can notice the change
- [ ] `npm run test:integration` passes, if the domain, functions or security rules changed
- [ ] New behaviour has tests at the right level
- [ ] Access from another shelter is tested, if data access changed
- [ ] Screens were checked at phone width and with a keyboard
- [ ] Documentation still matches the code

### For coding agents

- Read the code you are changing and its tests first. Follow the patterns already there.
- Make the smallest change that solves the task. Do not refactor unrelated code.
- Report honestly: say which checks you ran, which you skipped and which failed.
- Ask before pushing, deploying, deleting data or adding a paid service.
- Do not add an AI tool as an author, co-author or contributor in commits or pull requests.

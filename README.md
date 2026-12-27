# Bakım Defteri

Bakım Defteri ("care log") is a record-keeping app for animal shelters: animals, health and care history, stock, and adoption status. The interface is in Turkish.

**Status:** being turned from a concept prototype into a product. For now it is still the prototype: all data is fictional and stays in your browser, and there are no accounts. Do not enter real data.

The original prototype is at https://sinemaricann.github.io/pawline/. It is an independent concept with no official affiliation with any shelter.

## Run it

You need Node 22.12 or newer.

```bash
npm ci
npm run dev
```

| Command                | What it does                                           |
| ---------------------- | ------------------------------------------------------ |
| `npm run check`        | Formatting, lint, types, unit tests and build          |
| `npm run test:feature` | Browser tests on desktop and phone sizes; needs Chrome |
| `npm run format`       | Fixes formatting                                       |

## Structure

```
apps/web/          React app
packages/domain/   Data types and business rules, independent of UI and storage
test/unit/         Tests for the rules
test/feature/      Browser tests of what users do
```

## Roadmap

- [x] Phase 0: project structure, tests, CI and conventions
- [x] Phase 1: business rules ready for several users and a server
- [ ] Phase 2: Firebase backend on local emulators
- [ ] Phase 3: Google sign-in and shared data in the app
- [ ] Phase 4: new user interface
- [ ] Phase 5: pilot with a first shelter

## Contributing

Read [CONTRIBUTING.md](CONTRIBUTING.md) first.

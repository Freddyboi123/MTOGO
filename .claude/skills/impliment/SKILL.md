---
name: impliment
description: Implement a user story or GitHub issue end to end - fresh branch from main, feature, tests, full CI checks locally, then a summary, a one-line commit message and a PR description.
argument-hint: <user story text | issue number | issue URL>
disable-model-invocation: true
---

# Implement a user story or issue

Task: $ARGUMENTS

Work through the steps below in order. Stop and tell the user if a step fails in a way you cannot fix.

## 1. Understand the task

- If the task is an issue number (`#123` or `123`) or a GitHub issue URL, read it with `gh issue view <n> --comments`. Note the issue number for the branch name and the `Closes #` line.
- Otherwise treat the text as the user story. If it has no acceptance criteria, derive them from the story and list them in the summary.
- If the story is too vague to implement, ask the user before writing code.

## 2. Start from an up-to-date main

1. Run `git status`. If the working tree is not clean, stop and ask the user what to do with the changes. Never stash, reset or discard them yourself.
2. `git checkout main`
3. `git pull`

## 3. Create and switch to a branch for the task

- Name: `<issue-number>-<short-kebab-description>` when there is an issue, otherwise `<type>-<short-kebab-description>` where type is `feature`, `fix` or `ci`. Keep it under about 50 characters. Examples: `US-13-delivery-bonus-overview`, `fix-wrong-role-403`.
- `git checkout -b <branch-name>`

## 4. Implement the feature

- Read the relevant code first and follow the patterns already used in `Backend/` (Java, Javalin, Hibernate) and `Frontend/` (React, Vite).
- The acceptance criteria must work from database to screen.
- Follow the code standards: no comments unless strictly necessary.
- Every text shown on a page must exist in both Danish and English.
- If a frontend API call is added or changed, make sure the matching backend route exists (the contract test checks this).
- Update affected documentation (`README.md`, `Frontend/README.md`, `docs/`).

## 5. Write tests

- Backend: unit or integration tests under `Backend/src/test`, covering the new behaviour, including error and permission cases.
- Frontend: Vitest tests under `Frontend/test` for new components, hooks and API calls.
- Add or update a Playwright test in `Frontend/Playwright` when the story is a user-facing flow.
- For a bug fix, include a test that fails without the fix.

## 6. Make sure it passes the pipeline

Run the same checks as CI and fix every failure before moving on:

- Backend (from `Backend/`): `mvn -B verify` - tests, the JaCoCo line-coverage minimum and SpotBugs must all pass.
- Frontend (from `Frontend/`): `npm test`, then `npm run build`.
- End to end (from `Frontend/`): `npm run test:e2e`.

Do not weaken, skip or delete existing tests, lower the coverage minimum or add SpotBugs exclusions to get green. If a check cannot run locally (missing tool or service), say so in the summary instead of claiming it passed.

## 7. Report

Do not commit, push or open the PR unless the user asks for it in this conversation. Finish with these three sections:

### Summary
What was built, which files changed and why, which tests were added, and the result of each check from step 6 (passed / failed / not run, with the reason).

### Commit message
One line, imperative mood, under about 72 characters, describing the change in plain words. Example: `Show the courier's estimated pickup time on the order page`. No prefixes, no trailers, no attribution lines.

### PR description
In a code block, ready to paste, following `.github/pull_request_template.md`:

```
Closes #<issue>

## What
<what the change does for the user>

## How
<the solution: key design decisions, backend changes, frontend changes, data/migration changes>

## Tests
<tests added or updated and what they cover; results of the CI checks>

## Checklist

- [x] The acceptance criteria are met and work from database to screen
- [x] Tests are added or updated, and they pass
- [ ] A bug fix includes a test that fails without the fix
- [x] The code follows the code standards, with no comments unless strictly necessary
- [x] Texts on the pages exist in Danish and English
- [x] Affected documentation is updated
```

Tick only the boxes that are actually true. Leave out the `Closes #` line when there is no issue. Do not mention Claude, AI or any generated-by line anywhere in the PR description or commit message.

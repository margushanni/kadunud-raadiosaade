# Project rules

## Issues and acceptance criteria
- Track each feature, fix, or maintenance task in a GitHub issue before implementation.
- Check open and closed issues first and update an existing issue when it already covers the work; avoid duplicate issues.
- Give each issue a clear title, a short description of the problem or goal, and testable acceptance criteria.
- Keep the issue updated when scope or implementation changes.

## Headings and error messages
- Write issue titles/headings in the Connextra user-story format: `As a [role], I want [goal], so that [benefit]` (in Estonian: `Mängijana soovin [eesmärk], et [kasu]`).
- Write user-facing errors and validation messages in clear, concise Estonian. Keep them consistent with the existing interface.

## Avoiding duplicate work
- Search the codebase and issue tracker for existing behavior before adding a new feature.
- Reuse or extend existing functions and components when that avoids duplicating logic.

## Branches and worktrees
- Work on each issue in a separate branch and Git worktree; do not implement issue work directly on `main`.
- Keep each worktree limited to its issue and remove it after the issue is complete.

## Finishing work
- After the changes meet the issue's acceptance criteria and are reviewed, combine them into one commit on `main`.
- Push the resulting `main` commit to GitHub, close the issue, and delete the issue branch and worktree.
- Do not perform the merge, push, issue closure, or branch/worktree deletion until the changes are approved.
- Apply these project practices to future hobby projects as well.

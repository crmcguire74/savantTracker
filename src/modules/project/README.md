# Project module

One project as a status report: phase stepper, decision and issue cards, owners, schedule slip, recent changes, and the **Update project** drawer for every field.

| | |
| --- | --- |
| Route | `#/project/<project id>` |
| Rail | No. Lights up Portfolio (`activeNav`) |
| Access | Every role may read a project (`requires: null`); writes need `canWrite` |

Nothing on the page is locked for an Admin or Editor. The **Update project** drawer holds a draft in its own state (`draftWith` from `@sdk`) and stores nothing until **Save**, which sends every changed field at once through `tracker.actions.updateProject(id, changes, baseline)`; **Cancel**, the close button, Escape and a click outside discard the draft after a confirm. The result says `saved`, `failed` (the drawer stays open) or `conflict` (someone else changed a drafted field; the drawer names it and a second Save wins). Quick actions on the page (phase stepper, decisions, issues) still save at once through `tracker.actions.updateProjectField`. While the monday.com sync is live and the project is linked, the tracker hook sends the name and the synced fields to monday.com first (`pushesToMonday` from `@sdk` tells the drawer to say so); the module itself never calls the server.

The **monday.com board link** (`mondayBoardUrl`) is edited under Scope and plan and shows as a **monday.com board** tag in the header, through `safeWebUrl` so only an http(s) address becomes a link.

While the monday.com sync is live, a linked project cannot be deleted here, and an **Open in monday** button appears when the account address is configured (`mondayLink` from `usePlatform()`).

An unknown or missing id renders "This project no longer exists" with a link back to the portfolio.

## Files

- `manifest.ts`: the plug.
- `entry.tsx`: lazy entry; `location.id` → `ProjectView`.
- `ProjectView.tsx`: the page and its drawer.

## Uses from the platform

`tracker` (state, settings, `updateProjectField`, `deleteProject`, issue actions), `contextOf`, `canWrite`, `ask`, `navigate`, `openChangeLog`.

## Links out

- `portfolio` with `pillar` / `initiative` params (breadcrumbs, and after deleting).

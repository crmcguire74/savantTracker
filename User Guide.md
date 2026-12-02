# User Guide

How to use the Savant Strategic Initiatives Tracker (WiseTrack). Written for the people who use it every week, not for developers. Developers and administrators: see the [README](README.md).

You can also read this inside the tracker. Open **Help** in the left menu for workflows by role, frequently asked questions and a glossary. The **User Guide** tab in Help shows this whole guide, with buttons to download it (as a web page or Markdown) or print it and save as PDF.

---

## 1. What the tracker is for

The tracker is one place to see how the firm's strategic work is going. It shows what is on track, what needs attention, who owns what, and which decisions are waiting.

Work is organized in three layers:

| Layer | What it is | Example use |
| --- | --- | --- |
| **Pillar** | A major strategic theme | "Pillar 1: Client Experience" |
| **Initiative** | A program or workstream inside a pillar | A multi-quarter effort |
| **Project** | One delivery effort inside an initiative. This is what gets updated | A single deliverable with an owner and dates |

Each project shows its status, trend, phase, progress, owners, dates, next milestone, key risk, decision and issues.

**Where the data comes from.** The tracker and the firm's project boards in monday.com hold the same projects. Project owners update their projects here, in the tracker, and the tracker saves each change to monday.com for them. Changes made in monday.com still arrive here at the next pull. The tracker also holds things monday.com does not: issues, decision outcomes, plan links, monday.com board links, and each initiative's scope statement, owners and quarters. See [section 8](#8-the-tracker-and-mondaycom).

## 2. Signing in and finding your way

Open the tracker address your administrator gave you. Sign in with your normal Savant (Microsoft) account, the same way you sign in to Outlook or Teams. There is no separate password.

If you see a **no role** page, you have not been added to a tracker group yet. Ask the person who manages tracker access, then sign out and sign back in.

### The screen

- **Left menu.** Portfolio, Board, Timeline, My work, Workload, PMO, Access, Settings and Help. You see only the pages your role may open. On a short window the menu items move closer together, and if they still do not fit, the menu scrolls up and down. On a phone the menu moves to the bottom.
- **Top bar.**
  - **monday data as of ...** shows when the tracker last pulled from monday.com. It turns amber when the data is more than a day old or the last pull failed. It hides on narrow windows.
  - **Three colored numbers** count your projects by status. A green dot is On track, amber is At risk, red is Off track. Click one to show only those projects. On a narrow window the words hide and the colored dot and number remain.
  - **Search** (press `/` anywhere).
  - **Theme button** (light or dark) and your **account menu** (My work, change log, export, theme, sign out).
- **Badges.** **View only** means your role cannot edit. **LOCAL** means you are on a test copy, not the real tracker.
- **Filter chips.** On track, At risk, Off track, Stale and Decisions. They work on Portfolio, Board and Timeline and stay applied as you move between them. Click **Clear** to reset.
  - **Stale** is a picker. Choose 7, 14, 30, 60 or 90 days, the tracker's own threshold (marked **default**), or **Custom days…** and type any number from 1 to 730, then **Apply**. You see projects nobody has updated for at least that long. Choose **Stale** at the top of the list to turn the filter off. Your choice changes only your view; the threshold in Settings stays as it is for everyone.

Every page has its own link. Bookmark a pillar, a board layout or a project and send it to a colleague.

## 3. Which role am I?

Your role decides what you see and what you can change. Roles come from Microsoft security groups, so a change in group changes your role at your next sign-in.

| Role | Who | Can do |
| --- | --- | --- |
| **Viewer** | Anyone who needs to stay informed | Read Portfolio, Board and Timeline. Open projects. Search, filter and export the reports the role is allowed. |
| **Executive** | Leadership | Everything a Viewer does, plus the Leadership brief, Pillar pace and Workload. Cannot edit. |
| **Editor** | Project owners, project managers and the PMO | Everything an Executive does, plus My work and PMO. Updates every project field, decisions and issues. Adds a project to an existing initiative. Edits pillar and initiative details: names, scope statement, owners, quarters and which pillar an initiative sits in. Cannot add pillars or initiatives, or reorder pillars. |
| **Admin** | Tracker administrators | Everything an Editor does, plus adding pillars and initiatives, Access, the monday.com sync, backups and pillar order. |

**PMO** is the portfolio upkeep page: stale projects, decisions waiting on leadership, recent edits and the monday.com sync status. Editors see it because chasing stale work is their job. Only Admins can run the sync from it.

These are the defaults. An Admin can open or close individual views for a role on the Access page.

To change your role, ask the owner of the tracker security groups (for example `SG-Tracker-Editors`) to move you. Admins cannot change group membership from inside the tracker.

## 4. Reading the portfolio

### Portfolio

Portfolio is the home page. Pick a layout at the top right:

- **Ledger.** Pillars on the left, the selected pillar's initiatives on the right. Each initiative line shows its owners and quarters. Expand an initiative to see its scope statement and its projects, then click a project to open it.
- **Heatmap.** One tile per initiative, colored by its worst project. Click a tile to open that initiative.
- **Leadership brief** (Executive and above). Headline numbers, one card per pillar, and a **Needs leadership attention** list of off-track projects and projects waiting on a decision. The headline tiles double as filters. **Open one-pager** makes a printable page for a pillar.
- **Pillar pace** (Executive and above). Compares how far along each pillar is with how much of its planned time has passed.

With any filter on, the ledger shows a flat list of every matching project.

### A project page

Click any project, anywhere, to open its page. It shows:

- status, trend, phase, stale and "decision waiting" tags, a link to the detailed plan when one is set, and a **monday.com board** link when the project owner has added one
- the **phase stepper** with progress
- scope, next milestone and key risk
- the **Decision** card: what was asked and what was decided
- **Issues**
- owners, schedule (including how many days the forecast has slipped) and recent changes

The breadcrumb at the top returns you to the pillar or initiative. **Open in monday** takes you to the project's row on its initiative's board in monday.com. The **monday.com board** link, when there is one, opens the project's own board.

### Board and Timeline

- **Board** shows project cards in columns **By phase** or **By status**. Cards show progress and tags for status, stale, decision and open issues.
- **Timeline** shows twelve months, grouped by pillar. A bar runs from start date to forecast end. A diamond marks the next milestone. The vertical line is today. Use the arrows to move by a quarter and **Today** to come back. Projects with no dates are counted under the chart.

### Search

Press `/` and type part of a project, an initiative or a person. Choose a result to jump to it, or choose **Filter all views by "..."** to apply the text as a filter everywhere. Search matches titles, all three owner fields, scope and initiative names.

### My work and Workload

- **My work** (Editor and Admin) lists the decisions, open issues and milestones on projects where you are business owner, delivery owner or project manager. The tracker matches your sign-in name to the owner fields. If it cannot, it asks you to pick your name once. Click **Not you?** to pick again.
- **Workload** (Executive and above) shows everyone named on projects: their projects by status and role and their open issues. Sort by size, off-track count, open issues or name. Click a person to see their work. **PM heat map** colors each project manager's portfolio.

## 5. Workflows by role

### Viewer

**See what needs attention**
1. In the top bar, click the red number (Off track) or the amber number (At risk).
2. Open a project from the list to read the key risk, the decision needed and the open issues.
3. Click **Clear** to see everything again.

**Read one project**
1. Press `/` and type part of the project name.
2. Read the status tags, phase stepper, scope, next milestone and key risk.
3. Scroll to **Decision**, **Issues** and recent changes.

**Check dates across the year**
1. Open **Timeline**.
2. Use the arrows to move by a quarter. **Today** returns you to now.

### Executive

**Run the weekly leadership review**
1. Open **Portfolio** and choose **Leadership brief**.
2. Work through **Needs leadership attention** from the top.
3. Click **Decisions** to list every decision waiting on leadership, longest wait first.
4. Switch to **Pillar pace** to see which pillars are behind their plan.

**Share a pillar on one page**
1. In the Leadership brief, choose a pillar with the pillar filter.
2. Click **Open one-pager**, then print it or save it as a PDF. The link back to the tracker still works in the PDF.

**See who carries what**
1. Open **Workload** and sort by off-track count or open issues.
2. Click a person to see their projects. Use the PM heat map for the portfolio-wide view.

### Editor

**Update my projects**
1. Open **My work**. Resolve finished issues and replace milestones you have hit.
2. Open a project that changed and click **Update project**. Change whatever moved: the name, status, trend, phase, validation, progress, next milestone, dependencies, key risk, decision needed, owners, dates, scope and links.
3. Click **Save**. Nothing is saved until you do. The bottom of the panel counts your unsaved changes.
4. To back out, click **Cancel**. The close button, the Escape key and a click outside the panel do the same. If you have unsaved changes, the tracker asks before it discards them.
5. On a project linked to monday.com, **Save** writes all your changes to monday.com first and then here. You do not update monday.com as well.
6. If a message says monday.com did not take the change, nothing was saved and the panel stays open with your changes. The message gives the reason (see [section 9](#9-questions-and-problems)). Fix it and click **Save** again.
7. If someone else changed one of the same fields while your panel was open, nothing is saved and the panel names the fields. Click **Save** again to keep your values, or **Cancel** to keep theirs.

Some things on the project page save at once, with no Save button: a click on the phase stepper, **Request a decision**, **Record the decision**, and adding or resolving an issue. Use the change log to undo those.

**Project manager** is a people field in monday.com. Type the name exactly as monday.com shows it. Put commas between several names.

**Add a project to an initiative**
1. In Portfolio (Ledger), select the pillar and expand the initiative.
2. Click **+ Add project**. Enter the project name. Business owner, delivery owner and the monday.com board link are optional.
3. Click **Add project**. The form shows **Saving…** while the tracker creates the project in the initiative's monday.com board (in the **Projects** group) and here.
4. Open the new project and click **Update project** to fill in status, dates and the rest.

If the initiative or pillar does not exist yet, ask an Admin to add it. Only Admins add pillars and initiatives.

**Link a project to its monday.com board**
1. In monday.com, open the project's board and copy the address from your browser.
2. In the tracker, open the project, click **Update project** and scroll to **Scope and plan**.
3. Paste the address into **monday.com board link** and click **Save**. The address must start with `https://`.
4. A **monday.com board** link now shows beside the status tags on the project page. Clear the field to remove it.

**Request and record a decision**
1. On the project page, click **Request a decision** and write the question. It appears under **Decisions needed** on the PMO page and under the **Decisions** filter.
2. When leadership decides, open the project and click **Record the decision**.

**Log and close an issue**
1. On the project page, add an issue and set its severity (Low, Medium or High).
2. Change the severity as things develop. Click **Resolve** when it is fixed.

**Find stale work**
1. Open **PMO**. **Stale projects** lists the longest quiet ones first.
2. Use **Stale for** (30, 60 or 90+ days) and the PM picker to focus.
3. Open each project and update it, or contact its owner.
4. On Portfolio, Board or Timeline, use the **Stale** chip to pick an age (7 to 90 days, or your own number) and see only those projects.

**Undo a mistake**
1. Open the project's **Change log**.
2. Find the edit and click **Restore previous**.

**Restore previous** also works after a **Save** in the Update project panel: each field you changed has its own line.

If someone else changed the same field while you were editing, you are asked to keep yours or theirs. The other value stays in the change log.

**Edit a pillar or an initiative**
1. In Portfolio (Ledger), select the pillar. Click the pencil beside its name to change the **Pillar** name or **Owner**.
2. To edit an initiative, expand it and click **Edit initiative**. You can change the **Initiative** name, **Pillar**, **Scope statement**, **Business owner**, **Delivery owner**, **Start quarter** and **End quarter**.
3. Click **Save**. The form shows **Saving…** and closes when the change is saved. If it stays open, the message at the bottom of the screen says why.

A record marked **Linked to monday.com** also changes in monday.com when you change its name, or move an initiative to another pillar. The owners, quarters and scope statement are kept in the tracker only, because monday.com has no place for them. Everyone sees them.

**Deleting.** You can delete only pillars, initiatives and projects that are not linked to monday.com. Deleting a pillar also deletes its initiatives and projects, and the change log cannot undo that. Linked records are deleted in monday.com, then removed by an Admin (see Admin, **Remove records monday.com no longer has**).

### Admin

**Pull the latest from monday.com**
1. Open **PMO** and click **Open sync**.
2. Choose **monday.com (live)** and click **Preview**. Read the counts and warnings. Preview saves nothing.
3. Click **Apply**.

**Set how often the tracker checks monday.com**
1. In **Open sync**, find **Automatic pulls**.
2. Choose Off, or 5 minutes up to once a day, then **Save**.
3. A check that finds nothing new changes nothing, and automatic pulls never remove records. Everyone sees **monday data as of** in the top bar.

**Remove records monday.com no longer has** (when a project was deleted, renamed or re-created in monday.com)
A pull adds new items and updates changed ones. It never deletes. A deleted item stays in the tracker, and a re-created item arrives as a new project, so you see both until you remove the old one.
1. Pull first: **Preview**, then **Apply**. Warnings say "no longer on its monday board" for items that left.
2. Open each project you expect to remove. Issues, decision outcomes and plan links live only in the tracker. They move to a project with the same title. If the project was renamed in monday.com, the titles differ and they do not move, so copy them over first.
3. In **Open sync**, tick **Also remove records monday.com does not have**, then **Preview**.
4. Read the **To remove** list and tick the box under it to confirm that exact list.
5. Click **Apply**. A backup is saved first. To undo, restore it from **Backups** in the same dialog or **Import file** in Settings.

**Add a pillar or an initiative** (Editors can add projects too; see Editor, **Add a project to an initiative**)
1. In Portfolio (Ledger), use **+** in the Pillars card for a pillar, **+ Initiative** beside the pillar name for an initiative, or expand an initiative and click **+ Add project**.
2. Fill in the form. Only the name is required. Click **Add**.
3. While the tracker is connected to monday.com, the tracker creates it there first:
   - a pillar becomes a top-level folder,
   - an initiative becomes a folder inside the pillar's folder, with a project board copied from the standard template,
   - a project becomes an item in the initiative's board, in the **Projects** group, with the business and delivery owners filled in.
4. A message confirms it. If monday.com already had something with the same name in the same place, the tracker links to it instead of making a copy, and says so. If the tracker already has that name in the same place, it refuses and tells you.
5. Open a new project and click **Update project** to fill in its status, dates and the rest. Each change is saved to monday.com too.

Without a monday.com connection (a test copy), the record is saved in the tracker only.

**Choose who sees what**
1. Open **Access**. Each row is a view or report and each column is a role.
2. Tick or untick a cell and click **Save access**. Admin always keeps everything.

**Change the pillar order**
1. In Portfolio, open the **Pillars** card and click **Reorder**.
2. Drag a pillar, or use the arrows, then click **Done**. **Use monday order** removes your override. Numbering the folders in monday.com ("Pillar 1:", "Pillar 2:") is the cleanest fix.

**Take and restore a backup**
1. **Settings, Data, Export file** saves the whole tracker as a JSON file.
2. **Import file** restores one. A backup of the current data downloads first, and importing replaces what is there.

## 6. Reports, export and the change log

- **Export.** Open your account menu and choose **Export** to download any spreadsheet report your role may use (status register, status by PM, needs attention, decision log, change log) or a full backup.
- **Change log.** Open it from a project page (that project first, with an **Everything** switch), from your account menu, or from PMO or Settings. Each entry shows what changed, who changed it, when, and the old and new values. Editors can click **Restore previous**.
- **Pillar one-pager.** Portfolio, Leadership brief, **Open one-pager**.

## 7. Settings and installing the app

- **Stale threshold.** A project is stale when nobody has updated it for longer than this: weekly, biweekly, monthly, every two months, quarterly or your own number of days. Settings shows how many projects each choice would flag. The **Stale** filter chip can use a different age for your own view.
- **Theme.** Light, Dark or Match system. The sun and moon button in the top bar toggles it.
- **Install as an app.** In Edge or Chrome click the install icon at the right of the address bar, or use **Settings, App**. On iPhone or iPad use Share, then **Add to Home Screen**. It is the same tracker with the same sign-in.
- **Updates.** Opening the tracker always loads the latest version. If it is open when a new version is published, a message says **A new version is available · Reload**. Reload when it suits you. Anything you saved is kept.
- **Sharing.** An installed app cannot be emailed. Send the tracker's web address instead.

## 8. The tracker and monday.com

The tracker and monday.com hold the same pillars, initiatives and projects, and they are kept the same in both directions.

- **Update in the tracker.** Project owners update their projects here. In **Update project**, nothing is saved until you click **Save**, and **Cancel** discards your changes. When you save a project linked to monday.com, the tracker writes the changes to monday.com first and then saves them here. If monday.com does not take the change, nothing is saved and a message tells you why.
- **What is saved to monday.com:** the project name, business owner, delivery owner, project manager, scope, RAG status, trend, phase, validation, progress, start date, original end date, forecast end date, key risk, dependencies, decision needed, next milestone and next milestone date. Also new projects, initiatives and pillars, pillar and initiative names, and moving an initiative to another pillar.
- **What the tracker keeps to itself:** issues, decision outcomes, plan links and monday.com board links on projects; the owner of each pillar; and the scope statement, business owner, delivery owner, start quarter and end quarter of each initiative. monday.com has no place for these. They live in the tracker's own database and everyone sees them.
- **Changes made in monday.com.** They still count. The next pull brings them here. If the same field is changed in both places between two pulls, the most recent save to monday.com wins and the change log keeps the other value.
- **Who can do what.** Editors (project owners) update projects and add a project to an existing initiative. Admins also add pillars and initiatives and set the pillar order.
- **Clearing a value.** Empty a field here and the tracker empties it in monday.com. Empty a field in monday.com (for example **Decision Needed** once the decision is made) and the next pull empties it here. The old value stays in the change log. RAG status, trend and progress are the exception: if they are blank in monday.com, the tracker keeps the last value.
- **How fresh is it?** Your own saves show at once. The top bar shows **monday data as of** the last good pull, which is when changes made in monday.com last came in. Pulls run automatically on the interval an admin chose, and an Admin can pull right away.
- **A project shows twice.** It was deleted or re-created in monday.com. Ask an Admin to remove the old record (section 5, Admin).
- **Something looks wrong.** Open the project's change log. It shows who changed each value and when; a line marked "monday sync" came from monday.com. If the data is old, ask an Admin to pull.
- **Test copies.** On a test copy (a **LOCAL** badge) nothing is sent to monday.com and the data may come from a saved file.

## 9. Questions and problems

**I cannot edit anything.** Your role is Viewer or Executive. The top bar shows **View only** when your role cannot edit. To get Editor, ask the group owner to add you to the Editors group.

**I cannot add a pillar or an initiative.** Only Admins can. Editors can add a project to an existing initiative and edit the details of existing pillars and initiatives.

**My save says "monday.com refused the change".** The tracker could not make the change in monday.com, so it saved nothing. Try again later, or ask an Admin to check the monday.com connection.

**My save says "monday.com has no option for ...".** The matching column on that project's monday.com board does not have the choice you picked (for example a phase). Pick another value, or ask an Admin to add the option in monday.com. Nothing was saved.

**My save says "... is not a monday.com user".** Project manager is a people field in monday.com. Type the name exactly as monday.com shows it, with commas between several names.

**A message says the field "was saved in WiseTrack only".** That project's monday.com board has no column for the field. Your value is safe here. Tell an Admin if it should also show in monday.com.

**A message says "Refresh WiseTrack and make the change again".** Your page was opened before an update to the tracker. Refresh the page and repeat the change.

**A decision (or risk) disappeared.** Someone cleared it, here or in monday.com. Open the project's change log to see who and the old value.

**I see "no role".** You are not in any tracker group. Ask for access, then sign out and in.

**My work is empty.** The tracker matches your name to the owner fields. Pick your name when asked, or use **Not you?**. If your name is spelled differently in monday.com, ask the PMO to align it.

**I cannot see Workload, PMO or Access.** Those views are limited by role. By default Workload is for Admin, Editor and Executive, PMO and My work for Admin and Editor, and Access for Admin only.

**Where did the Admin page go?** It is now called **PMO** in the left menu. It is the same page with the same link and the same access. It is the upkeep page for Editors and Admins (stale projects, waiting decisions, recent edits), so the old name was misleading. Administrator settings are on **Access**.

**A project shows as stale.** Nobody has updated it within the stale threshold. Update the project and the tag clears.

**Are my changes saved automatically?** Not in **Update project**. Click **Save** to keep them or **Cancel** to drop them. Quick actions on the project page (the phase stepper, decisions and issues) do save at once.

**I made a mistake.** Before you save, click **Cancel**. After you save, use the change log and **Restore previous**.

**The data looks old.** Check **monday data as of**. If it is amber, ask an Admin to pull from monday.com or to check the connection.

**I replaced data by importing a file.** Re-import the backup file that downloaded just before. Import always saves a backup first.

## 10. Best practices

- Keep owners, status and next milestone current in the tracker. The tracker passes each update to monday.com, so one update is enough.
- Add the monday.com board link to each project that has its own board, so anyone can get from the status to the detail.
- Record decisions in the tracker when they are made, so the list of waiting decisions stays true.
- Log blockers as issues, with a severity, and resolve them when done.
- Export a backup before any large import or restore.
- Keep the stale threshold meaningful for your review cycle.
- Use the change log as the audit trail.

## 11. Terms

The full glossary is in **Help, Glossary** inside the tracker. The short version:

| Term | Meaning |
| --- | --- |
| Pillar, initiative, project | The three layers of work, top to bottom |
| RAG status | Red, amber, green health. On track, At risk, Off track |
| Trend | Improving, Flat or Declining |
| Phase | Discovery, Planning, Execution, Review, Launch, Stabilize, Closed. Multi-Phase is for release-based work |
| Stale | Not updated within the stale threshold. The Stale chip can filter by another age |
| Scope statement | What an initiative sets out to deliver. Kept in the tracker |
| Decision needed | A question leadership has not answered yet |
| Issue | A current problem, with a severity of Low, Medium or High |
| Slip | How many days the forecast end is later than the original end |
| Change log | The record of every edit, with restore |
| Role | Admin, Editor, Executive or Viewer |
| monday.com board link | A link on a project to its own board in monday.com. Pasted in by the project owner |
| Linked to monday.com | A pillar, initiative or project that also exists in monday.com. Changes saved in the tracker are sent there first |

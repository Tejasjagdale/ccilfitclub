# OFF·PACE Company Events Portal

OFF·PACE manages company sports competitions from registration through final standings. Employees use the athlete portal to enter competitions, follow live results, and browse records and trophies. The administrator uses a dedicated workspace to create editions, run events, publish records, and manage the employee roster.

An **event type** identifies a sport and determines its scoring rules. An **event edition** is a single competition within that sport. For example, an edition named **Winter Team Challenge** can use the **HYROX** event type. Edition links use stable IDs, so multiple editions can share a sport or display name while opening the correct details.

## Contents

- [Run locally](#run-locally)
- [Roles and routes](#roles-and-routes)
- [Athlete portal](#athlete-portal)
- [Administrator workspace](#administrator-workspace)
- [Competition lifecycle and dates](#competition-lifecycle-and-dates)
- [Scoring and standings](#scoring-and-standings)
- [Records, achievements, and trophies](#records-achievements-and-trophies)
- [Application architecture](#application-architecture)
- [Domain and storage model](#domain-and-storage-model)
- [Authentication and authorization](#authentication-and-authorization)
- [Writes and synchronization](#writes-and-synchronization)
- [Deployment and verification](#deployment-and-verification)

## Run locally

Install Node.js and npm, then run these commands from the repository root.

```sh
npm ci
npm run dev
```

Open the local URL Vite prints. To use the browser-only demo, leave the Firebase web configuration values empty and the emulator flag off. To configure environment variables, copy [.env.example](.env.example) to `.env.local`. Vite reads environment variables at startup.

| Demo sign-in ID | Role and purpose |
| --- | --- |
| `ADM007` | Administrator. Opens the control room. |
| `EMP001`–`EMP004` | Active athletes. Browse and register for open events. |
| `EMP005` | Retired athlete. Browse event history without registration access. |

| Mode | Activation | Identity and storage |
| --- | --- | --- |
| Browser demo | Firebase web variables empty, emulator flag off | Seeded roster, browser-local data, and a tab session. Tabs on the same origin receive storage updates. |
| Firebase cloud | Set all four `VITE_FIREBASE_*` web values | Firebase Anonymous Auth and shared Firestore data. An incomplete config reports an error when Firebase loads. |
| Firebase emulator | Set `VITE_USE_FIREBASE_EMULATORS=true` | Fixed project ID `demo-offpace` with Auth on `127.0.0.1:9099` and Firestore on `127.0.0.1:8080`. Seed identity documents in the emulator before signing in. |

The four web values are `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, and `VITE_FIREBASE_APP_ID`. Cloud setup, administrator provisioning, and emulator instructions are in [Firebase setup](docs/firebase-setup.md).

## Roles and routes

| Capability | Active athlete | Retired athlete | Active administrator |
| --- | --- | --- | --- |
| Browse athlete dashboard, details, standings, and records | Yes | Yes | Redirects to the admin workspace |
| View an athlete profile or trophy cabinet | Yes | Yes | Admin workspace only |
| Register for an open edition | Own registration | No | No |
| Create, start, score, cancel, end, or delete an edition | No | No | Yes |
| Publish records and manage employees | No | No | Yes |

Removed employees lose sign-in access. The portal uses a single Employee ID field. After entry, route guards use the resolved roster role and status.

| Route | Purpose |
| --- | --- |
| `/signin` | Employee ID sign-in. Signed-in users are routed to their workspace. |
| `/`, `/events` | Athlete dashboard. `/events` redirects to `/`. Use `/?tab=live` or `/?tab=previous` to open a tab directly. |
| `/events/:eventId?competition=:editionId` | Event description and the selected edition’s registration status, participants, and results. Omitting the edition selects the latest available edition for the sport. Append `#records` to jump to sport records. |
| `/me` | Signed-in athlete’s trophy cabinet and registered editions. |
| `/athletes` | Athlete directory route with search and active or retired filters. |
| `/athletes/:employeeId` | Athlete profile route. The directory uses the internal person ID if the viewer lacks the employee ID. |
| `/admin`, `/admin?event=:editionId` | Admin control room and a selected edition’s operations page. |
| `/admin?view=users`, `/admin?view=records` | Employee management and the record ledger. |
| `/register` | Redirects to sign-in. The administrator creates employee accounts. |

## Athlete portal

1. Enter your Employee ID on the sign-in screen. The dashboard starts on **Open for registration**. Switch to **Live now** or **Previous events** in the same event list. Each tab shows its event count.
2. Select any part of an event row, including its icon, deadline, registration badge, or empty space, to open that edition’s description and details. The row link also works from the keyboard. **Register** saves an entry directly from the dashboard or from the edition page. The action is available to active athletes while registration is open and space remains.
3. Follow an edition’s live standings or revisit completed results. Event details show the sport, description, status, venue or start time when available, registered count, participants, standings, and matches. If the sport has several editions, switch between them in the quarter-grouped picker.
4. Find all-time records and unique achievements on the sport’s event page. **All events** takes you back to the dashboard tab you opened the edition from.
5. Open the header account menu to view your name and employee ID, open **Trophy cabinet**, or sign out. The cabinet shows earned awards and records, links to participated editions, and offers a **Preview designs** gallery. The theme control switches between light and dark modes.

The dashboard features a live edition first, then the nearest open registration deadline, then the latest completed edition. Its link opens that edition. When a featured sport photo is unavailable, the banner shuffles photos of marathon running, chess, HYROX, table tennis, and carrom. Use the pause control to hold the current photo. With reduced motion enabled, the banner stays on one photo.

| Dashboard tab | What appears |
| --- | --- |
| Open for registration | Editions whose registration window contains today in IST, ordered by closing date. Entries show the deadline and a register, full, or registered state as applicable. |
| Live now | Started editions, with a registered count and a link to standings and records. |
| Previous events | Completed editions with a date and winner when a first-place result is available. |

```mermaid
flowchart TD
    A["Athlete dashboard"] --> T["Choose an event tab"]
    T --> B["Select an event row"]
    T --> C["Select Register on an open event"]
    B --> D["Open the exact edition and its description"]
    D --> E["View standings, matches, and participants"]
    D --> F["Switch edition for the same sport"]
    D --> G["Select Register on the edition page"]
    C --> H{"Active athlete, open window, and space?"}
    G --> H
    H -->|Yes| I["Save own registration and show Registered"]
    H -->|No| J["Registration remains unavailable"]
    D --> K["View the sport's records and achievements"]
    A --> M["Account menu"]
    M --> N["Trophy cabinet or sign out"]
```

## Administrator workspace

### Events and the control room

- **Dashboard.** See total events, live events, total active registrations, and active athletes. Search by edition name and filter by all events, live, ready to start, registration open, or completed. The ready callout opens the ready filter.
- **Create event.** Use the main button or choose a sport from **Event types**. The main button preselects HYROX and fills **Event name** with `HYROX`. A sport shortcut fills the corresponding sport name. The suggestion follows the sport selection until you edit the name. Enter a registration deadline and save to open the new edition’s operations page.
- **Manage an edition.** Open the event from the table to see its status, registration deadline, participant roster, progress, and scoring area. Available actions depend on the state.
- **Registration and event actions.** Open an eligible draft, edit a deadline before an event goes live, start an edition after its deadline, score the live event, or end it to finalize results. The actions menu also provides cancellation for unfinished editions and permanent deletion. Deletion removes the edition, its registrations, results, matches, and linked records in the same app operation.
- **Load sample data.** An empty Firebase workspace shows **Import sample data**. It seeds the starter roster, events, registrations, scores, records, and trophy awards.

### User management

- Search the roster by employee name or ID. The table shows each account’s role and status.
- Add an athlete using first name, last name, and employee ID. The app trims the fields, uppercases the ID, and rejects a duplicate ID held by an existing, non-removed user.
- Confirm removal to revoke the athlete’s ID lookup and withdraw active registrations in draft, registration-open, or upcoming editions. The person’s internal record remains available for historical attribution. Live and completed results and registrations are preserved.

### Record ledger

Switch between **All-time records** and **Unique achievements**. Search the published entries by sport, record name, performance, holder, employee ID, or edition name. Open linked editions or expand verification notes. The **Add record** dialog is available here and from completed editions.

## Competition lifecycle and dates

New editions start in the stored `REGISTRATION_OPEN` state. The registration deadline is inclusive through the end of the selected date in India Standard Time (IST). **Ready to start** is computed from the stored state and the current IST day. It requires an administrator action to move the edition to **Live**.

```mermaid
flowchart TD
    A["Create edition"] --> C["Stored status is Registration open"]
    B["Existing draft"] -->|Admin opens registration| C
    C --> D{"Has the IST deadline passed?"}
    U["Existing upcoming edition"] --> D
    D -->|No| E["Wait for deadline or edit it"]
    E --> D
    D -->|Yes| F["Ready to start"]
    F -->|Admin starts event| G["Live and accepting scores"]
    G -->|Admin ends event| H["Completed with final results"]
    C -->|Admin cancels| I["Cancelled"]
    B -->|Admin cancels| I
    U -->|Admin cancels| I
    G -->|Admin cancels| I
```

| Deadline chosen at creation | Opening date stored | Result on creation |
| --- | --- | --- |
| Before today in IST | The selected past date | Registration is already closed. The edition is immediately ready to start in Admin. |
| Today in IST | Today | Registration is open until midnight at the start of the next IST day. |
| After today in IST | Today | Registration opens immediately and stays available through the deadline date. |

- The form accepts past, present, and future calendar dates and requires a non-blank name. The display name is trimmed on save. New editions derive their quarter and year from the deadline. They use the selected sport’s description, have no capacity limit, and get start and end timestamps when the admin starts and ends them.
- A deadline edit can also use a past date. If the new deadline predates the stored opening date, the opening date moves back to that deadline so the stored window stays ordered. Existing registration timestamps keep their original values.
- Registration checks the exact edition, the signed-in active athlete, the IST window, available capacity, and whether the athlete is already registered. A capacity of `0` means unlimited. While registration is open, a registered athlete can select **Unregister** on the event card or detail page. This removes their active roster entry, frees their spot, and lets them register again if space is available.
- Firestore stores the opening as inclusive midnight IST and the deadline as exclusive midnight IST of the following day. It checks the server request time against those bounds. The client uses the corresponding `YYYY-MM-DD` keys for display and lifecycle decisions.
- Ending a live edition marks its saved results `FINAL` and closes score entry. Cancelled editions leave the active dashboard tabs. Draft editions are excluded from athlete edition views.

## Scoring and standings

| Sport | Creation availability | How results are recorded |
| --- | --- | --- |
| HYROX | Create event | Enter a positive finish time as `HH:MM:SS`. Shorter times rank higher and tied times share a position, with the next position skipped. |
| Marathon | Create event | The distance category is scored by finish time and follows the same ranking rules as HYROX. |
| Chess | Create event | Select the round, winner, and opponent. Enter whole or half points. |
| Carrom | Create event | Select the round, winner, and opponent. Enter whole-number board scores. |
| Table Tennis | Existing editions | Retained in the archive with its knockout format. |
| Zenga | Existing editions | Retained as a points-based category. |

Scoring is limited to registered entrants while the edition is live. Timed saves update a participant’s finish and recompute positions for the edition. The generic numeric scorer supports an explicit place and a non-negative numeric value for applicable legacy formats.

Knockout rounds include Round of 64, Round of 32, Round of 16, Quarter final, Semi final, and Final. The winner must outscore the opponent. A player can appear only once per round and each edition can have one final. The administrator can correct an existing match while the event is live. The athlete view shows recorded matches and uses the final round for standings when a final exists.

```mermaid
flowchart TD
    A["Admin scores a live edition"] --> B{"Scoring format"}
    B -->|Timed| C["Choose entrant and enter finish time"]
    C --> D["Normalize time and rank all finishes"]
    B -->|Knockout| E["Choose round, players, and scores"]
    E --> F["Validate match and save winner and runner-up rows"]
    B -->|Legacy numeric| G["Enter performance and position"]
    D --> H["Save pending results for the edition"]
    F --> H
    G --> H
    H --> I["Athlete portal shows live updates"]
    H --> J["End event to finalize saved results"]
```

## Records, achievements, and trophies

| Item | How it is created | Athlete visibility |
| --- | --- | --- |
| All-time record | The administrator links an edition or uses manual entry for a historical performance. | Sport’s records section. |
| Unique achievement | The administrator links a completed edition and an eligible athlete. | Sport’s records section. |
| Trophy cabinet award | Derived from published podium results or loaded from stored profile awards. Includes the title, related event, date, placement, detail, and optional finish time. | Athlete’s profile and award detail dialog. |

The record form takes the sport, record type, edition or manual entry, holder, achievement date, record name, performance, and optional verification note. The date must be today or earlier. Linked entries offer athletes with a registration or final result in that edition. Manual entries offer current directory athletes, including retired athletes.

An all-time record is unique by sport and normalized record name. The form previews the existing value before replacement, and the save checks that the currently stored record still matches the selected replacement. Records are explicitly published. An event result can be final without creating a record or trophy.

### 3D trophy cabinet

The open shelves display all earned awards and record certificates. **Preview designs** displays the six models separately.

The shelf reveals the 3D models when they come into view and follows pointer movement across an award. Select an award to open its details and rotate it by dragging, swiping, or using the keyboard-accessible slider. With reduced motion enabled, the shelf uses still images. Devices without WebGL show the same compressed images in the cabinet and award details.

The geometry is generated locally from two meshes. Each material color uses the same geometry for its award type. A shared WebGL renderer draws shelf previews on demand, and one viewer renders the selected award. Six transparent WebP images provide first paint and fallback artwork without loading textures or a separate 3D library. [Geometry](src/components/awardGeometry.ts) · [Renderer](src/components/awardModel.ts) · [Shelf](src/components/AwardShelfArt.tsx) · [Viewer](src/components/AwardViewer.tsx)

## Application architecture

The runtime is a Vite-built React and TypeScript single-page application. React Router handles URLs and workspace access. MUI supplies the theme, dialogs, inputs, and icons. The app runs its business logic in the browser and uses either browser storage or Firebase for persistence. Firestore rules enforce database access for cloud clients.

```mermaid
flowchart LR
    A["Athlete browser"] --> R["React Router and role guards"]
    B["Admin browser"] --> R
    R --> P["Athlete portal and event details"]
    R --> O["Admin control room and dialogs"]
    P --> S["AppDataProvider"]
    O --> S
    S --> D["Domain types, lifecycle, scoring, and records"]
    S --> L["Demo: localStorage and sessionStorage"]
    S --> F["Firebase adapter and codecs"]
    F --> AU["Firebase Anonymous Auth"]
    F --> FS["Cloud Firestore"]
    X["Firestore security rules"] --> FS
```

| Layer | Responsibility | Entry points |
| --- | --- | --- |
| Bootstrap and shell | Mount React, initialize the theme and router, wait for session state, and enforce the workspace routes. Admin and trophy routes are lazy-loaded. | [main.tsx](src/main.tsx), [App.tsx](src/App.tsx), [theme.ts](src/theme.ts) |
| Athlete UI | Render the dashboard, edition details, directory, profiles, account menu, and trophy cabinet. | [HomePage.tsx](src/pages/HomePage.tsx), [EventDetailPage.tsx](src/pages/EventDetailPage.tsx), [AthletePortal.tsx](src/components/AthletePortal.tsx), [AthleteProfilePage.tsx](src/pages/AthleteProfilePage.tsx), [TrophyCabinet.tsx](src/components/TrophyCabinet.tsx) |
| Admin UI | Render search, filters, competition operations, scoring, user management, and record publishing. | [AdminPage.tsx](src/pages/AdminPage.tsx), [EventSchedule.tsx](src/pages/EventSchedule.tsx), [admin components](src/pages/admin/) |
| State and mutations | Expose typed reads and asynchronously apply authorized state changes. Resolve session, manage the IST day, load demo data, and report persistence errors. | [AppDataContext.tsx](src/context/AppDataContext.tsx), [appData.ts](src/data/appData.ts) |
| Domain rules | Define lifecycle, URL helpers, rankings, score validation, and record matching. | [domain.ts](src/types/domain.ts), [competitionLifecycle.ts](src/data/competitionLifecycle.ts), [athleteEvents.ts](src/data/athleteEvents.ts), [scoring.ts](src/data/scoring.ts), [eventRecords.ts](src/data/eventRecords.ts) |
| Cloud adapter | Resolve identity, listen for data updates, translate compact documents, and run scoped transactions. | [config.ts](src/firebase/config.ts), [backend.ts](src/firebase/backend.ts), [codec.ts](src/firebase/codec.ts) |
| Infrastructure | Enforce database permissions, configure indexes and emulator ports, and route deep links back to the SPA. | [firestore.rules](firestore.rules), [firestore.indexes.json](firestore.indexes.json), [firebase.json](firebase.json), [vercel.json](vercel.json) |

## Domain and storage model

The provider assembles an `AppData` object containing people, editions, registrations, results, matches, records, awards, and the current internal user ID. It combines the built-in sport catalog with stored custom categories when present. The same internal person and edition IDs join data in both storage modes.

```mermaid
erDiagram
    EVENT_CATEGORY ||--o{ COMPETITION : groups
    EVENT_CATEGORY ||--o{ EVENT_RECORD : classifies
    APP_USER ||--o{ COMPETITION : creates
    APP_USER ||--o{ REGISTRATION : enters
    COMPETITION ||--o{ REGISTRATION : receives
    COMPETITION ||--o{ COMPETITION_RESULT : produces
    APP_USER ||--o{ COMPETITION_RESULT : earns
    COMPETITION ||--o{ KNOCKOUT_MATCH : contains
    APP_USER ||--o{ KNOCKOUT_MATCH : wins
    APP_USER ||--o{ KNOCKOUT_MATCH : opposes
    COMPETITION |o--o{ EVENT_RECORD : supports
    APP_USER ||--o{ EVENT_RECORD : holds
    APP_USER ||--o{ EVENT_RECORD : verifies
    APP_USER ||--o{ CABINET_AWARD : displays
```

| Storage location | Content and access |
| --- | --- |
| `localStorage.offpace-app-v1` | Demo domain data persisted between loads. Older stored rosters are normalized and missing match or award data is filled when read. |
| `sessionStorage.offpace-session-user` | Demo session’s internal user ID. |
| `sessionStorage.offpace-firebase-session:<projectId>` | Cloud session with Firebase UID, internal person ID, employee ID, and role. |
| `settings/admin` | Active administrator lookup key. |
| `employeeKeys/{key}` | Exact employee lookup to an internal person ID. Keys are normalized and URL-encoded. The collection has no listing permission. |
| `access/{uid}` | Person ID and employee lookup key linked to the anonymous Firebase UID. |
| `core/directory` | Compact employee names and statuses plus trophy awards. |
| `core/employeeIds` | Admin-only map from internal person IDs to employee IDs. |
| `core/events` | Editions keyed by edition ID, with sport, display name, quarter, opening and deadline epochs, lifecycle status, capacity, and optional metadata. |
| `core/records` | Published records and unique achievements keyed by record ID. |
| `activity/{editionId}` | Registered athlete IDs, withdrawn or disqualified entries, result rows, and match rows for one edition. |

The codec converts compact Firestore rows into typed objects and back. Registration activity is partitioned by edition. The backend checks the serialized size of compact documents before writing them. The sample JSON shows the concrete wire format. [Firebase sample data](docs/firebase-data.example.json)

### Low-level design · following a finish into the cabinet

React Router selects the page. Pages read typed objects through AppDataContext and render with Material UI and CSS. In demo mode the provider seeds objects in TypeScript and persists domain state as browser JSON. In Firebase mode the backend reads and writes Firestore documents and the codec translates compact keys and positional arrays.

| JSON file | Role |
| --- | --- |
| `src/data/events.json`, `src/data/people.json` | Static samples. The dashboard gets editions and people from the provider. |
| `docs/firebase-data.example.json` | Reference example of the Firestore document layout. |
| `firebase.json`, `firestore.indexes.json` | Firebase configuration, emulator settings and database index definitions. |
| `vercel.json` | Hosting configuration for client-side routes. |
| `package.json`, `package-lock.json` | Build commands, dependencies and resolved versions. |

Example activity document for a completed marathon edition:

```json
{
  "r": { "u-4": "2026-10-01" },
  "s": { "result-4": ["u-4", "FINISH", 2, "00:24:18", "Finish time", true, "2026-10-10"] }
}
```

1. The document ID in `activity/{editionId}` identifies the edition in `core/events.e`. The edition's `k` identifies the sport. The key in `r` identifies a registered person in `core/directory.u`.
2. A row in `s` encodes athlete ID, stage, rank, score, label, final flag, update date and optional notes, in order. The codec expands this row to a final second-place result. Optional `m` entries hold knockout matches and `x` holds withdrawals and disqualifications.
3. The profile joins finalized results to completed editions by edition ID. Marathon and HYROX finishers earn medals. Chess and carrom podium finishers earn trophies. Rank 1 is gold, 2 silver and 3 bronze. Admins can record a **Third place** match for knockout bronze. Historical semifinal entries explicitly ranked third also qualify.
4. The cabinet renders one podium award per athlete and edition alongside stored special awards and record certificates. Here, athlete `u-4` sees a silver marathon medal with a finish time of 00:24:18. Existing completed editions use the same calculation on load, so no award backfill is needed.

## Authentication and authorization

The sign-in page normalizes the entered ID and resolves it against the roster. In Firebase mode, anonymous Auth establishes the browser UID. The app reads the exact employee lookup and writes an access document. Firestore validates that the lookup maps to the same person and that an administrator uses the currently configured admin key.

```mermaid
sequenceDiagram
    actor E as Employee
    participant UI as Sign-in page
    participant A as Firebase Auth
    participant F as Firestore
    participant P as AppDataProvider
    E->>UI: Enter assigned sign-in ID
    UI->>A: Obtain or reuse anonymous UID
    UI->>F: Read exact employee lookup
    alt ID exists and access write is allowed
        UI->>F: Write access document for UID
        UI->>P: Store resolved session
        P->>F: Subscribe to data and access checks
        F-->>P: Deliver initial snapshots
        P-->>E: Open athlete or admin workspace
    else ID or access is invalid
        UI-->>E: Show sign-in error
    end
```

- In the browser demo, `ADM007` is the administrator sign-in. In Firebase, use the sign-in ID configured for the active administrator lookup. The checked-in [setup guide](docs/firebase-setup.md) describes the private ID format accepted by the local rules.
- Signed-in roster users can read shared competition data. The employee-ID directory is administrator-only. Active athletes can add their own registration entry within the server-checked window and capacity. Rules restrict those athlete writes to the registration map.
- Administrator sessions can manage the shared documents. Removing an employee’s ID lookup invalidates that employee’s access. Cloud sign-out clears the tab session and deletes its access document.
- An employee ID acts as a credential in this design. Access is based on knowledge of that ID, so anyone who knows an athlete’s ID can act as that athlete.

## Writes and synchronization

```mermaid
sequenceDiagram
    actor U as Admin or athlete
    participant V as React view
    participant P as AppDataProvider
    participant B as Persistence adapter
    participant F as Firestore
    U->>V: Submit a form or action
    V->>P: Call typed mutation
    alt Browser demo
        P->>B: Read latest local state and apply domain checks
        B-->>P: Persist accepted change in browser storage
        P-->>V: Render updated state
    else Firebase
        P->>B: Send mutation and relevant edition scope
        B->>F: Read affected documents in a transaction
        B->>B: Decode, validate, and calculate changes
        B->>F: Commit changed documents under security rules
        F-->>B: Notify subscribed clients
        B-->>P: Assemble updated AppData
        P-->>V: Render updated state
    end
```

- Firebase listeners assemble the directory, events, records, and edition activity once the initial data and permission snapshots arrive. Subsequent changes can update live standings and registration badges across devices.
- A registration transaction rereads the current event and roster. Score and lifecycle changes read the relevant edition activity. Employee removal also reads activity for pending editions. This lets the mutation recheck state on retries and commit its related changes together.
- New editions get an activity document in the same transaction as their metadata. Deletion removes that activity document and updates the records document for linked entries.
- Demo writes reread local storage before applying the mutation and propagate to other tabs through the storage event. They stay within the current browser origin.
- Shared documents and activity listeners influence Firestore usage. Deployment notes include the document layout, read estimates, and quota references. [Firebase setup](docs/firebase-setup.md)

## Deployment and verification

```sh
npm run build
npm run preview
```

`npm run build` type-checks with TypeScript and bundles into `dist/`. The preview command serves that build locally. Vercel and Firebase Hosting both include SPA rewrites for direct routes such as `/admin` and `/events/HYROX`. For cloud deployment, configure the Firebase variables before building and deploy the Firestore rules and indexes to the same Firebase project. For Firebase Hosting, the public directory is `dist/`. [Firebase setup](docs/firebase-setup.md)

Use this walkthrough with demo or emulator data.

| Check | Expected result |
| --- | --- |
| Create a HYROX edition with a custom name and yesterday’s deadline. | HYROX is prefilled, the edited name appears in Admin, and the event is ready to start without an open registration tile. |
| Create an edition with today’s or a future deadline. | The edition appears under **Open for registration** for athletes. |
| Open an event by selecting the icon, the deadline, or blank space in its row. | Each opens the same edition detail URL. The keyboard link opens it as well. |
| Click **Register** as an active athlete. | The badge changes to **Registered** on the dashboard. The same user cannot create a duplicate registration. |
| Edit an upcoming deadline to a past date. | The event becomes ready to start and leaves the athlete registration list. |
| Start an event, score it, then end it. | Live results appear while scoring and final standings appear after completion. |
| Publish a linked record and then replace it with the same normalized sport and record name. | The first publish appears in athlete records. The replacement form previews the existing value. |
| Try registration as `EMP005`. | The retired athlete can browse but has no register action. |

The repository also contains a low-level design and a PostgreSQL reference schema for the relational model. The deployed application’s data path uses browser storage or Firestore as described above. [Low-level design](docs/low-level-design.md) · [Reference SQL schema](docs/schema.sql)

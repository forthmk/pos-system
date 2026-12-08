# QuickBite POS — Tickets & Branch Log

Every branch has a ticket here before code is written. Design: [QuickBite-System-Design.docx](QuickBite-System-Design.docx) · Code guide: [CODEBASE.md](CODEBASE.md).

The October 2026 branches (`addFeature/forthvargas/migration/initial-schema`, `…/api/auth`, `…/api/categories`, `…/api/menu-items`, `…/api/tables`, `…/api/orders`, `…/api/payments`) were built for an earlier, simpler design (restaurant tables, inventory). PRs #1–#4 merged some of them into `development` in October; `fixed/forthvargas/migration/revert-october-work` undoes those merges (merge it **before QB-001**). The code stays in git history and on its branches.

---

## How to create a ticket

1. Add an entry under the right status below — **Branch** is mandatory.
2. Cut the branch from `development`:
   ```bash
   git checkout development
   git pull origin development
   git checkout -b <branch-name>
   ```
3. Ready for PR → move to **In Review**. Merged → **Done**.

Branch names: `addFeature|refactor|fixed / forthvargas / <api|page|modal|component|hook|migration|shared> / <what>`.
Build order inside a ticket: migration → API module → shared model / api → hook → UI.
Max **2 PRs merged per day** into `development`.

---

## 🟠 In Review

### QB-001 — Project foundation: scaffold, codebase guide, database migrations

| Field | Value |
|---|---|
| **Type** | addFeature |
| **Branch** | `addFeature/forthvargas/migration/quickbite-schema` |
| **Layer** | api + shared + docs |
| **Status** | 🟠 In Review |

**What was built:**
- Monorepo scaffold (root, `apps/api`, `apps/web` shell, `packages/shared`) taken from the October scaffold, without its old schema and modules.
- 4 migrations → the 23 tables of design §6 (`20261125_a…d`), rollback tested (all down, all up).
- Migration runners moved to `src/scripts/` (`migrator.ts`, `migrate.ts`, `migrate-down.ts`) so the runner is never loaded as a migration; Kysely 0.29 `kysely/migration` import.
- `db:gen` → `src/config/database/types.gen.ts`; `database.service.ts` typed `Kysely<DB>`.
- `src/scripts/seed.ts` — store 01, KIOSK-01 / POS-01 / EXPO-01, 4 dev users, default settings, 5 discount types, the mock-up menu (5 categories, 18 items, 4 extras, 1 combo) in en / zh / ko.
- `packages/shared`: barrels for `model/`, `utils/`, `api/` (builds clean).
- Docs: `docs/CODEBASE.md` (structure + commissary reusable code map), `docs/QuickBite-System-Design.docx`, this file; `CLAUDE.md` points to both and records the forthmk / Terminal push rule.

**Checked:** migrate ✓ · rollback ×4 + migrate ✓ · seed ✓ · `tsc` shared ✓ · `tsc` api ✓ · `GET /health` → ok.

---

### QB-002 — Auth: staff PIN sign-in, roles, kiosk / KDS device sign-in

| Field | Value |
|---|---|
| **Type** | addFeature |
| **Branch** | `addFeature/forthvargas/api/auth-roles` (cut from QB-001's branch — merge QB-001 first) |
| **Layer** | api + shared |
| **Status** | 🟠 In Review |

**What was built** (design §2.2, §8.1):
- `packages/shared/utils/permissions.ts` — `PERMISSIONS` table (role / screen type → what it may do) and `can()`; used by the API now and by the web's `usePermission` in QB-003.
- `packages/shared/model/auth.model.ts` + `api/auth.ts` — `LoginBody`, `DeviceLoginBody`, `AuthStaff`, `AuthDevice`; `authApi.pinLogin / device / me`, `terminalApi.list / pair`.
- `src/middleware/authentication.ts` — `fastify.authenticate`, `fastify.checkPermission(permission)`; caller re-read from the DB on every request (switched-off user or re-paired screen → 401).
- `POST /api/auth/pin-login` (username + PIN + terminal code; staff can't sign in on the kiosk), `POST /api/auth/device`, `GET /api/auth/me`.
- `GET /api/terminals`, `POST /api/terminals/:id/pair` (admin; kiosk / KDS only; token shown once, SHA-256 stored).
- `utils/loginThrottle.ts` — 5 wrong PINs lock a username for 5 minutes (429).
- Error handler keeps 4xx for schema validation errors (was 500); dev auto-admin token uses the new token shape.
- `src/test/test-utils.ts` (from the commissary) + 26 tests: permissions, auth, terminals.

**Checked:** 26/26 tests · `tsc` shared + api · live API: wrong PIN 401, missing PIN 400, cashier login + /me, cashier → terminals 403, no token 401, admin pair POS 400 / KIOSK 201, kiosk device login + /me, kiosk → terminals 403, old kiosk JWT and token after re-pair 401, staff on kiosk 403.

---

### QB-003 — Web shell: commissary UI kit, PIN sign-in, screen pairing

| Field | Value |
|---|---|
| **Type** | addFeature |
| **Branch** | `addFeature/forthvargas/page/web-shell` (cut from QB-002's branch — merge QB-001, QB-002 first) |
| **Layer** | web + shared wiring |
| **Status** | 🟠 In Review |

**What was built** (CODEBASE §6):
- Copied from the commissary: App / store / i18n / theme / tailwind.css + assets/css, `services/api.ts`, form kit, DataTable + Pagination, StatsCard + cards, dialogs + `useConfirm`, Modal, SidePanel, list-page header / search, DateFilter + DatePicker, ui pieces, BlankLayout, Footer, LogoutButton, hooks (`useDebounce`, `useShakeOnError`, `useVisualViewport`, `useKeepDialogsOpen`), utils (`friendlyError` — now also reads the POS API's `{ error }`, `dateOnly`, `exportList` CSV / print, `closestNames`).
- New for the POS: `AuthProvider` (staff PIN session, paired-screen device sign-in, remembered terminal code), `AuthGuard`, `PermissionGuard` + `usePermission` on the shared `PERMISSIONS`, `Header` (QUICKBITE · terminal code, live clock, who is signed in), `DefaultLayout`, `PinPad`, pages `/login` (PIN sign-in), `/pair` (kiosk / kitchen screen setup), `/home` (who / where / what you can do), 404.
- `@shared/utils` wired (package exports, Vite alias, tsconfig path); Vite proxies `/api` → `localhost:3000` (`VITE_API_URL=/api`, `.env.example`); `vite-env.d.ts`; deps `sileo`, `react-day-picker`.
- `.claude/launch.json` (`pos-web`).

**Checked:** web `tsc` + `vite build` · in the browser: signed-out → /login · wrong PIN → “Wrong username or PIN.” · cashier PIN at POS-01 → home with the cashier's permissions · reload keeps the session (`/auth/me`) · Log out · EXPO-01 paired with a device code → “Kitchen Display 01”, kitchen permissions only, no Log out.

---

### QB-004a — Menu API: kiosk menu in one call, sold out / back in

| Field | Value |
|---|---|
| **Type** | addFeature |
| **Branch** | `addFeature/forthvargas/api/menu` (cut from QB-003's branch) |
| **Layer** | api + shared |
| **Status** | 🟠 In Review |

**What was built** (design §5.1 kiosk rules, §8.1, decision 19):
- `GET /api/kiosk/menu?lang=en|zh|ko` (`menu.view`): active categories → items → the extras each item offers; names in the kiosk language with English fallback; extras priced with `price_override` when set; sold-out items / extras kept and marked `available: false`; empty categories left out; kiosk settings (idle / reset seconds, online payment).
- `PATCH /api/menu-items/:id/availability` and `PATCH /api/addons/:id/availability` (`menu.availability` — cashier, manager, admin).
- Shared `menu.model.ts` (`KioskMenu`, `MenuCategory`, `MenuItem`, `MenuAddon`, `LANGUAGES`) and `kioskApi`, `menuItemApi`, `addonApi`.
- Tests: kiosk menu assembly (6), availability (4) — 36/36 in total.

**Checked live:** Korean menu (5 categories, translated names, ₱ prices), B5 extras, `lang=fr` → 400, cashier marks B4 sold out → kiosk sees it, chef → 403, back in, empty body → 400.

---

### QB-004b — Kiosk screens: start, menu, item + extras, cart

| Field | Value |
|---|---|
| **Type** | addFeature |
| **Branch** | `addFeature/forthvargas/page/kiosk` (cut from QB-004a's branch) |
| **Layer** | web |
| **Status** | 🟠 In Review |

**What was built** (design §5.1, UI references 1–5):
- `/kiosk` (full-screen `KioskLayout`, permission `orders.create`); a paired kiosk opening `/home` is sent there.
- Start: IN (eat here · table service) / OUT (grab & go · packed bag), English / 中文 / 한국어.
- Menu: categories on the left, item cards (icon, name, price, + Add; sold out greyed), top bar (IN • Dine-In ⇄, EN / 中文 / 한국, cart count), Cancel (asks first when the cart has items) + View Cart (count, total).
- Item: qty − / +, extras to tick (sold-out ones disabled), “Add to Order ₱(price + extras) × qty”.
- Cart: “Name (+ extras)”, “₱each • ₱line”, qty − / + (0 removes), GCash / Cash / Card, Total order. **Proceed Order is wired in QB-005** (the button appears once placing orders exists).
- `pages/Kiosk/cart.ts`: picks only (item ID, qty, extra IDs) — same item + same extras merge into one line; prices read from the menu in centavos; lines that went sold out are flagged.
- `useIdleReset` (“Still there?” → start over), `useKioskMenu` (per language, refreshed every minute), kiosk text in en / zh / ko (`public/locales`).

**Checked in the browser (tablet 768×1024):** start screen · IN → menu · Fries ×3 = ₱195 · Spicy Burger ×3 + Crispy Fries (S) = ₱555 · Iced Cola Fizz ×2 + Crispy Fries (S) = ₱160 · cart = 8 items, ₱910 (same as the mock-up) · 中文 switches everything and keeps the cart · Cancel → confirm → fresh start in English.

---

### QB-004c — Backend by system: auth · kiosk · pos · kds joined by one pipeline

| Field | Value |
|---|---|
| **Type** | refactor |
| **Branch** | `refactor/forthvargas/api/system-modules` (cut from QB-004b's branch) |
| **Layer** | api + shared + web (imports) + docs |
| **Status** | 🟠 In Review |

**Why:** one backend area per screen (kiosk, cashier, kitchen) connected by one order pipeline — clearer ownership and far fewer files than one module per table.

**What changed** (no behaviour change except the URLs below):
- New `src/pipeline/menu.ts` — the menu read (names, prices, extras, sold-out) and sold out / back in, used by kiosk and pos.
- `modules/kiosk` (menu), new `modules/pos` (menu, sold out), `modules/auth` now also pairs screens; `modules/users`, `terminals`, `menu-items`, `addons` and `kiosk.repository` folded in and removed (25 → 14 API files).
- URLs: `PATCH /api/pos/menu-items/:id/availability`, `PATCH /api/pos/addons/:id/availability`, `GET /api/pos/menu` (new), `GET /api/auth/terminals`, `POST /api/auth/terminals/:id/pair`.
- `packages/shared/api`: `auth.ts`, `kiosk.ts`, `pos.ts` (+ barrel); web hook file `useKiosk.ts`.
- Tests regrouped: `auth.test.ts`, `pipeline-menu.test.ts`, `permissions.test.ts` — 29/29.
- CLAUDE.md, CODEBASE.md and the design doc's endpoint list updated.

**Checked live:** kiosk menu (ko), pos menu, pos sold out / back in (cashier 200, chef 403), auth terminals (admin 200, cashier 403), pair POS 400, old URLs 404.

---

### QB-005 — Placing orders: pricing, numbering, orders pipeline + kiosk Proceed Order

| Field | Value |
|---|---|
| **Type** | addFeature |
| **Branch** | `addFeature/forthvargas/api/place-order` (cut from QB-004c's branch; `api/orders` is taken by an October branch) |
| **Layer** | api + shared + web |
| **Status** | 🟠 In Review |

**What was built** (design §5.8, §7.2–7.7):
- `pipeline/pricing.ts` — lines, extras, discounts (percent, fixed voucher, Senior / PWD with group share), VAT split, total due in centavos; tested on the design's worked examples (₱910, ₱306, ₱242.86, ₱315.71).
- `pipeline/numbering.ts` — `SELECT … FOR UPDATE` on `order_sequences` inside the order transaction → `ORD-000001`.
- `pipeline/orders.ts` — `placeOrder` (same client_ref → saved order; merge identical lines; 409 ITEM_UNAVAILABLE for sold-out / not-offered items and extras; 409 TOTAL_CHANGED; one transaction for number, order, lines, extras, first status event; duplicate-key race handled) and `getOrder`.
- `pipeline/status.ts` — `logEvent` into `order_status_events`.
- `POST /api/kiosk/orders` (paired kiosk only; saved as awaiting payment, 3-digit slip code) and `GET /api/kiosk/orders/:id`; the error handler now returns `details` (`{ code, … }`).
- Shared `order.model.ts` (`PlaceKioskOrderBody`, `OrderSummary`), `kioskApi.placeOrder / order`.
- Kiosk: Proceed Order (one client_ref per cart, `utils/uuid.ts` works on http LAN addresses), errors shown in the customer's language, Order Sent screen (number, “Please pay at the counter”, mode, payment, items, total, time, countdown).
- Tests: pricing (6), orders pipeline (9) — 44/44.

**Checked live:** mock-up cart → ORD-000001, ₱910, VAT ₱97.50, awaiting payment, names / extras saved, slip code; same tap → same order; total ₱900 → 409; fries sold out → 409; cashier on the kiosk endpoint → 403; qty 0 → 400; numbers not used by refused orders. In the browser as a paired KIOSK-01: OUT → Double Smash Burger → Cash → Proceed → “Order Sent! #000002 • Please pay at the counter” → countdown back to start.

---

### QB-006 — Kiosk order slip with barcode + cashier slip scan

| Field | Value |
|---|---|
| **Type** | addFeature |
| **Branch** | `addFeature/forthvargas/api/slip-scan` (cut from QB-005's branch) |
| **Layer** | api + shared + web |
| **Status** | 🟠 In Review |

**What was built** (design §5.9, §5.10, §7.11, decision 21):
- `packages/shared/utils/slip-code.ts` — `slipCode` (store + order number + slip code + Luhn check digit → `010007485278`), `formatSlipCode`, `parseSlipCode`; order summaries now carry `slip_code`.
- `pipeline/status.ts` — `ALLOWED` moves (§4.4) and `moveStatus` (only while still `from`, stamps, clears the lock, logs).
- `GET /api/pos/scan/:code` — ready (locked to this register) / already paid / expired (cancelled by the system after 30 min) / voided / in use at another register; `POST /api/pos/orders/:id/release`; `POST /api/kiosk/orders/:id/slip-printed`.
- Kiosk: the 80 mm order slip prints by itself on Order Sent (browser print, Code 128 via `jsbarcode`; Chrome `--kiosk-printing` skips the dialog), Reprint slip, barcode also on screen.
- Register (`/register`, linked from home): `useScannerInput` (12 digits + Enter in < 50 ms gaps, anywhere on the page), typed codes with dashes, check digit checked before asking the server, receipt panel, lock time, CLEAR, notices for paid / expired / voided / another register.
- Tests: slip code, scan outcomes, status moves — 57/57.

**Checked live:** ORD-000003 → slip code 010000038603, slip printed recorded, scan → ready on POS-01, typed with dashes, wrong check digit → 400, manager without a register → 400, kiosk → 403, 40-minute-old order → expired + cancelled (system event), release. In the browser: simulated scanner burst → order on the receipt panel; wrong digit → message; expired order notice; slip rendered (matches the design sample).

---

### QB-007a — Register API: shifts, discounts, walk-in orders, settle kiosk orders

| Field | Value |
|---|---|
| **Type** | addFeature |
| **Branch** | `addFeature/forthvargas/api/register` (cut from QB-006's branch) |
| **Layer** | api + shared |
| **Status** | 🟠 In Review |

**What was built** (design §5.3–5.4, §5.7, §7.4–7.6, decisions 11–12, 17, 23):
- `pipeline/discounts.ts` (Student %, Senior / PWD with ID + name + group share, vouchers with dates / uses / min spend), `pipeline/payments.ts` (cash ≥ total → change; GCash / card reference), `pipeline/orders.ts` — paid walk-in orders, `settleOrder`, order summaries with discount + payment.
- `modules/pos`: shifts (current, open), discount types, voucher check, next number, Kiosk # list, walk-in order, settle, cancel (README lists them).
- Shared `pos.model.ts` (`OpenShiftBody`, `DiscountInput`, `PaymentInput`, `PosOrderBody`, `SettleBody`, `KioskQueueItem`, …).
- Tests: discounts (7), payments (3), walk-in (4), settle (3) — 74/74.

**Checked live:** no shift → 409; open ₱2,000; open again → 409; design example B (Student, ₱340 → ₱306, cash ₱500 → change ₱194, VAT ₱32.79) and C (Senior → ₱242.86, VAT removed ₱36.43, GCash ref) on the real DB; Senior without ID → 400; cash short → 422; kiosk ₱910 order in the Kiosk # list → scanned → settled cash ₱1,000 (change ₱90) → preparing; settle again → 409; scan again → already paid; unpaid kiosk order cancelled.

---

### QB-007b — Register screen

| Field | Value |
|---|---|
| **Type** | addFeature |
| **Branch** | `addFeature/forthvargas/page/register` (cut from QB-007a's branch) |
| **Layer** | web + shared |
| **Status** | 🟠 In Review |

**What was built** (design §5.3–5.4, §5.7, §5.10, UI reference "Cashier Register"; README in `pages/Register/`):
- Pricing engine moved to `packages/shared/utils/pricing.ts` (the API re-exports it) so the on-screen totals are the same code the server charges with.
- `/register`: open-shift dialog, menu panel (tabs, Search SKU, tiles with SKU / BESTSELLER / "1x" / sold out), extras picker, receipt panel (lines − / +, Cash + Exact + Change, GCash / card ref), action bar (IN, OUT, PWD, Voucher, Student, Senior, GCash, Cash, Card, CLEAR, PROCEED, Kiosk #), Senior / PWD and voucher dialogs, Kiosk # list, Payment Settled, receipt printing (`utils/printReceipt.ts`).
- Scanner keeps working on the register; a scanned kiosk order fills the receipt (kiosk prices, its IN / OUT and payment choice).
- `posApi` / `usePos.ts`: shift, discount types, voucher check, next number, Kiosk # list, place order, settle, cancel.

**Checked in the browser (1440×900):** design example B rung up — receipt panel identical to the mock-up (Student (10%), Cash 500, Change ₱194.00, TOTAL ₱306) → PROCEED → Payment Settled (ORD-000008 • Sent to Kitchen KDS) → next number ORD-000009; kiosk order scanned with the simulated scanner → Senior (test ID) → preview ₱242.86 (design example C) → GCash ref → PROCEED; both orders paid, discounted and sent to the kitchen in the database.


### QB-008a — Live feed + kitchen API

| Field | Value |
|---|---|
| **Type** | addFeature |
| **Branch** | `addFeature/forthvargas/api/kitchen-live` (cut from QB-007b's branch) |
| **Layer** | api + shared |
| **Status** | 🟠 In Review |

**What was built** (design §5.5–5.6, §7.8, §8.2; READMEs in `pipeline/`, `modules/kds/`, `modules/live/`):
- **Live feed:** `GET /api/live?token=<JWT>` (WebSocket, `@fastify/websocket` 10). The token is checked like any request (bad / switched off → closed 4401); screens join by store; ping every 25 s. `pipeline/live.ts` publishes after each change commits: `order.created`, `order.sent_to_kitchen` (with the §7.8 ticket), `order.locked` / `order.released`, `order.completed` / `order.recalled` / `order.cleared`, `order.cancelled` (incl. expired slips), `menu.availability`. Every message carries `server_time`.
- **`pipeline/kitchen.ts`:** tickets (no prices; per station — lines without a station show everywhere), stats (pending, completed today, average prep), complete, recall (≤ `kds_recall_minutes`, before Clear Served, `completed_at` cleared), Clear Served, Orders board.
- **`modules/kds`** (`kds.use`): `GET /tickets?station=`, `POST /orders/:id/complete`, `POST /orders/:id/recall`, `POST /clear-served`. Station: `?station=` → the KDS screen's own → the KDS terminal a chef signed in at → every station.
- **`GET /api/kiosk/board`** (`orders.board`): Preparing / Ready display numbers.
- Shared: `model/kds.model.ts`, `api/kds.ts` (`kdsApi`).
- Tests: `pipeline-kitchen.test.ts`, `pipeline-live.test.ts` (87/87).

**Checked on the dev DB:** chef socket at EXPO-01 → cashier rings up a walk-in (GCash) → `order.sent_to_kitchen` arrives with the ticket (2 × Double Smash Burger, 1 × Golden Crispy Fries, OUT) → complete (board Ready 000010) → complete again 409 → recall → complete → Clear Served (board empty, recall now 409 RECALL_EXPIRED); cashier on `/kds/tickets` → 403; bad token → 4401.


### QB-008b — Kitchen display, Orders board, live refresh

| Field | Value |
|---|---|
| **Type** | addFeature |
| **Branch** | `addFeature/forthvargas/page/kitchen-display` (cut from QB-008a's branch) |
| **Layer** | web (+ one API fix) |
| **Status** | 🟠 In Review |

**What was built** (design §5.5–5.6, §8.2, UI references "Kitchen Display" and kiosk start screen; README in `pages/Kitchen/`):
- **`hooks/useLiveFeed.ts`**: one WebSocket to `/api/live` (Vite proxies it, `ws: true`); each event refreshes its TanStack queries; retries 1 → 15 s; on reconnect reloads everything; `online` + `clockOffset` (server clock).
- **`/kitchen`** (`kds.use`) from the mock-up: QUICKBITE KDS, station • LIVE / OFFLINE, Pending / Completed / Avg Prep, clock, Workflow strip + legend; Pending queue (oldest first, orange bar, red bar + red timer after `kds_delay_minutes`, extras under the item); drag (mouse anywhere, finger on the handle) or tap ✓ to complete; Completed Orders drop zone with frozen prep time, Recall (within `kds_recall_minutes`) and Clear Served. "+ New Kiosk Order" hidden (decision 10).
- Home: a paired KDS goes straight to `/kitchen`; chefs / managers get a Kitchen Display card.
- **Kiosk**: clock and **Orders (n)** on the start screen → Orders board (Preparing / Ready, live, closes itself after 1 min), en / 中文 / 한국어.
- **Register**: Kiosk # list, next number and sold-out refresh live (polling dropped to a 60 s safety net).
- API: the Completed counter now means "completed, not yet cleared" (as in the mock-up and §5.6).
- Kitchen border colours use Tailwind's `!` — darwin-ui's stylesheet sets every border colour outside Tailwind's layers.

**Checked in the browser (1440×900 and tablet 768×1024):** chef at EXPO-01 → walk-ins rung up by the cashier appear on the kitchen screen without reloading (000011, 000012, 000013) → mouse drag 000011 into Completed (Avg Prep updates) → tap ✓ on 000009 → Recall 000009 back to Pending → kiosk Orders board (manager) shows Preparing 6 / Ready 1, then 000012 moves to Ready by itself when the kitchen taps ✓ → Clear Served empties Completed and the board's Ready → API stopped: header shows OFFLINE — RECONNECTING; API back: LIVE again and the order placed meanwhile is on screen.


### QB-009a — Reports, close shift / Z-reading, void API

| Field | Value |
|---|---|
| **Type** | addFeature |
| **Branch** | `addFeature/forthvargas/api/reports` (cut from QB-008b's branch) |
| **Layer** | api + shared |
| **Status** | 🟠 In Review |

**What was built** (design §5.7, §7.9, decisions 14–18; no migration — `z_readings`, refunds and void fields were already in QB-001):
- **`pipeline/reports.ts`**: the shift figures from the report mock-up (gross shift sales = money collected after discounts, vs yesterday, transactions IN / OUT, average ticket, items / order, tender reconciliation + shares, audit log) plus the Z-reading figures (sales before discounts, discounts & VAT exemption, VAT split, voids, refunds, first / last order, cash drawer). Close shift → expected cash, over / short, shift closed, numbered Z-reading with running grand total. CSV: one row per order + totals.
- **`modules/pos`**: `GET /shifts`, `POST /shifts/:id/close`, `GET /reports/shift/:id`, `GET /reports/shift/:id/export.csv` (managers), `POST /orders/:id/void` (manager username + PIN; only paid orders in an open shift; payment refunded). Cashiers see only their own shifts.
- `modules/auth` `verifyApprover`: manager PIN check with the same 5-wrong-PIN lock.
- Live events `order.voided`, `shift.closed`. Shared `report.model.ts`, `posApi` additions.
- Tests: `pipeline-reports.test.ts` (design examples A–C + a void), `pos-void.test.ts` (99/99).

**Checked on the dev DB:** shift 1 report (₱3,227.72, 9 transactions, 5 IN · 4 OUT, GCash 27% · Cash 73%) → void ORD-000013: wrong PIN 401, cashier as approver 403, manager OK → gross ₱2,952.72, voids 1 / ₱275, expected cash ₱4,072 → void again 409 → CSV: cashier 403, manager `POS-01-X-2026-11-26.csv` → close with ₱4,070 counted: over / short −₱2, Z-0001, grand total ₱0 → ₱2,952.72 → close again 409, void in the closed shift 409, selling with no shift 409 → new shift opened with ₱2,000.


### QB-009b — Reports screen, Close Shift, Void, Export

| Field | Value |
|---|---|
| **Type** | addFeature |
| **Branch** | `addFeature/forthvargas/page/reports` (cut from QB-009a's branch) |
| **Layer** | web |
| **Status** | 🟠 In Review |

**What was built** (design §5.7, §7.9, UI reference "Sales Analytics & Shift Z-Reading Reports"; README in `pages/Reports/`):
- **Menu | Reports** switch on the register (`components/pos/RegisterTabs.tsx`), `/reports` route (`reports.view`), Home card.
- `/reports` from the mock-up: shift picker, four stat cards, Tender Reconciliation bars, Transaction Audit Log (VOID rows kept), cash drawer + X-reading (live) / Z-reading (saved).
- **Close Shift** dialog: expected cash, counted cash with live over / short, save → Z-reading done step.
- **Void** dialog from the audit log: reason, manager username + PIN, what will be refunded.
- **Export CSV / Z-Read** (managers) downloads the server's file; **Print X / Z-reading** on 58 mm (`utils/printZReading.ts`), only when tapped.
- Live refresh (`order.sent_to_kitchen`, `order.voided`, `shift.closed`).

**Checked in the browser (1440×900, test manager at POS-01):** new shift → two walk-ins appear live (₱550.00, 1 IN · 1 OUT, GCash 50% · Cash 50%) → Void ORD-000015: wrong PIN shows the error, right PIN → VOID, struck through, ₱275.00, GCash 0% → Close Shift: expected ₱2,275.00, ₱2,270 shows Short −₱5.00, ₱2,275 saved as Z-0002 (Balanced) → the picker lists Z-0002 and Z-0001 → register shows Menu | Reports; test shift reopened with ₱2,000.


### QB-010a — Admin API

| Field | Value |
|---|---|
| **Type** | addFeature |
| **Branch** | `addFeature/forthvargas/api/admin` (cut from QB-009b's branch) |
| **Layer** | api + shared |
| **Status** | 🟠 In Review |

**What was built** (design §8.1 `/api/admin/*`; README in `modules/admin/`; no migration):
- **Menu**: categories, items (SKU, price, bestseller, combo, sort, extras with price override), extras; Chinese / Korean names (empty = English); kitchen station per category.
- **Discounts** (name, order, on / off; Student % editable, Senior / PWD 20% fixed) and **vouchers** (managers too).
- **Staff**: add, role, PIN reset (bcrypt), switch off — always one active admin, nobody switches themselves off.
- **Screens**: add / edit terminals and kitchen stations, unpair a lost tablet.
- **Settings**: kitchen timers, kiosk idle / reset, slip expiry, register lock, scanner gap, with limits (`SETTINGS_SPEC`); VAT / Senior rates shown, not editable.
- Nothing deleted (switched off); store ownership checks; plain 409 for duplicates; live `menu.changed`, `settings.changed`.
- Shared `admin.model.ts`, `adminApi`. Tests: `admin.test.ts` (109/109).

**Checked on the dev DB:** admin reads the whole menu (5 categories with Chinese names, 4 extras, EXPO-01) → duplicate SKU B1 409 → cashier / manager on the menu 403, manager on vouchers 200 → Senior rate change 400 → demoting the only admin 409, switching yourself off 409 → kitchen delay 6 min: the kitchen API reports 6 at once → set back to 5; out-of-range 400; unknown keys (e.g. `vat_rate`) ignored.

---

### QB-010b — Store Setup screens

| Field | Value |
|---|---|
| **Type** | addFeature |
| **Branch** | `addFeature/forthvargas/page/admin` (cut from QB-010a's branch) |
| **Layer** | web (+ a photo field in the admin API) |
| **Status** | 🟠 In Review |

**What was built** (design §8.1; README in `pages/Admin/`):
- `/admin` **Store Setup** with a tab per area, each shown only to who may use it (`?tab=` in the URL); Home card.
- **Menu**: categories → items (SKU, price, description, **photo address** for the kiosk, bestseller, combo, extras with special price) → extras; Chinese / Korean names; **Mark sold out**.
- **Discounts**, **Vouchers**, **Staff** (PIN reset), **Screens** (Pair shows the device code once; Unpair), **Settings** (timers with limits).
- `menu_items.image_url` editable through `/api/admin/items` (`https://…` only, empty = category icon); seed gives the demo menu Unsplash photos and the admin PIN `9999`.

**Checked in the browser (1440×900, seed admin at POS-01):** every tab opens; item photo saved through the API (bad address → 400) and shown in the dialog preview; screenshots in `docs/ui/10–16`.

### QB-011 — Kiosk redesign

| Field | Value |
|---|---|
| **Type** | refactor |
| **Branch** | `refactor/forthvargas/page/kiosk-redesign` (cut from QB-010b's branch) |
| **Layer** | web |
| **Status** | 🟠 In Review |

**What was built** (user's kiosk reference; README in `pages/Kiosk/`): same files, hooks and order flow, new look —
- Start: IN / OUT photo cards, language cards (English / 中文 / 한국어); Live Order Queue panel.
- Menu: category rail, photo cards (Bestseller / Combo badge, sold out greyed), dark dock (Cancel Order, Review & Pay).
- Item: photo, base price, quantity card, extras card, Add to Order. Cart: Order Summary, photo lines with bin, payment cards, subtotal / total payable. Order Sent: dark order-number block, barcode, Reprint slip, countdown.
- Kiosk fonts Inter + JetBrains Mono (`font-kiosk`, `font-kmono`); all text in `public/locales/{en,zh,ko}` (react-i18next).
- No calories / prep time / packaging line (no data for them); "Order Sent!" stays (kiosk orders reach the kitchen after payment).

**Checked in the browser (820×1180 and 390×844, paired KIOSK-01):** start → Chinese → Orders → menu → item + extra (₱190) → cart → Cash → Proceed → Order Sent #000018; phone layout; screenshots in `docs/ui/17–22`, `phone-*`.

---

### QB-012 — Cashier shell · the terminal decides the screen · Store Setup admin only

| Field | Value |
|---|---|
| **Type** | refactor |
| **Branch** | `refactor/forthvargas/page/cashier-shell` (cut from QB-011's branch) |
| **Layer** | api + shared + web |
| **Status** | 🟠 In Review |

**What was built** (user's cashier reference + requirements "Cashier Register & KDS", "Store Setup – Admin only"):
- **The terminal decides the screen** (`TERMINAL_ROLES` in shared permissions): staff sign in with username + PIN; at a register (POS) admins / managers / cashiers get the cashier screens, at a kitchen screen (KDS) admins / managers / chefs get the kitchen display. Cashier at a kitchen screen / chef at a register → 403 with a plain message. Kitchen screens are no longer paired: pairing a KDS 400, an old KDS device token 401 — **both systems need a PIN**. Web: `useScreen`, `ScreenGuard`, route `screen`.
- **Cashier shell** (`components/Layouts/Sidebar.tsx`): QUICKBITE · POS-01 • who; **Report**, **Menu**, **Store Setup** (admin); SHIFT OPEN, clock, **Lock / Sign Out**; a top bar on phones. Old navbar and Menu | Reports switch removed.
- **Home**: "Welcome back" with Menu & Register, Shift Reports & Z-Read (+ Store Setup for the admin). Register: 7 : 5 menu / receipt, pill category tabs, two tiles per row; **Payment Settled** box → Next Customer. Kitchen display: Lock / Sign Out instead of Home.
- **Store Setup admin only**: `vouchers.manage` → admin; `/admin` needs `settings.manage`. Screens tab pairs kiosks only ("Staff PIN" on registers and kitchen screens).
- Tests: auth (terminal rules, kiosk-only pairing, old KDS tokens) and permissions — 114/114.

**Checked in the browser (1440×900 and 390×844):** cashier at EXPO-01 refused on the sign-in page; Cashier One at POS-01 → Home → Menu → 4 burgers + Student 10% = ₱526.50 → Cash, Exact → Payment Settled ORD-000020 → Report shows it; admin sees Store Setup; chef at EXPO-01 lands on the kitchen display with Lock / Sign Out; manager → vouchers API 403.

---

### QB-013a — Promotions API

| Field | Value |
|---|---|
| **Type** | addFeature |
| **Branch** | `addFeature/forthvargas/api/promotions` (cut from QB-012's branch) |
| **Layer** | migration + api + shared |
| **Status** | 🟠 In Review |

**What was built** (requirement "Store Setup – Admin only", promotional offers; READMEs in `pipeline/` and `modules/admin/`):
- Migration `20261201_a_promotions`: `promotions` (name, `percent` / `fixed_off` / `promo_price`, value, `starts_at` / `ends_at`, `items_only_during`, on / off) and `promotion_items` (cascade both sides).
- `pipeline/promotions.ts` → `promotionsNow`: a promotion applies only while `starts_at <= now < ends_at` — **it starts and expires by itself**. The menu (kiosk + register) shows today's price, `regular_price`, `promotion`, and `changes_at` (next start / end); order pricing uses the same price (a screen still on old prices → TOTAL_CHANGED). A promo-only meal (Valentine's Meal) is off the menu outside its dates and refused when ordered (ITEM_UNAVAILABLE). Several on one item → lowest price.
- `/api/admin/promotions` GET · POST · PUT (`promotions.manage`, admin): checks % ≤ 100, end after start, items of this store; list shows `status` scheduled · running · ended · off; saving sends `menu.changed`.
- Vouchers already expire by themselves (`valid_to` checked when used).
- Shared `utils/promotions.ts` (status, price, best of several), `PromotionBody` / `PromotionRow`, `adminApi.promotions`. Tests: `pipeline-promotions.test.ts`, menu, orders, admin — 129/129.

**Checked on the dev DB:** manager → 403; end before start → 400; admin creates "Burger Week" 10% on the 5 burgers (now → +7 days) → status running → register menu B1 ₱148.50 (was ₱165), B5 ₱135 (was ₱150), C1 unchanged ₱145; `changes_at` = its end. ("Burger Week" stays on the dev DB for QB-013b.)

---

### QB-013b — Promotions screens

| Field | Value |
|---|---|
| **Type** | addFeature |
| **Branch** | `addFeature/forthvargas/page/promotions` (cut from QB-013a's branch) |
| **Layer** | web |
| **Status** | 🟠 In Review |

**What was built** (README in `pages/Admin/`):
- Store Setup → **Promotions** tab (admin): list with Running · Scheduled · Ended · Off (worked out from the dates, so it flips to Ended by itself), offer, dates, items; dialog: name, Percent off / Pesos off / Special price, Starts / Ends (date + time), the items or meals (each with its promo price), "Only on the menu while it runs", on / off.
- Kiosk and register: the promotion's name as the badge, today's price in orange, the usual price struck through; both read the menu again at `changes_at` (`hooks/useRefreshAt.ts`).

**Checked in the browser:** Burger Week (10% off, running) → register tiles ₱148.50 ~~₱165~~ … ₱99 ~~₱110~~; kiosk cards and item screen with the "Burger Week" badge; new "Valentine's Day Meal" ₱199 special price on the Double Smash Meal, Feb 13 → 15 2027 → listed as Scheduled. Screenshots `docs/ui/23–27`.

---

## 📋 Planned (in build order)

| Ticket | What | Branch |
|---|---|---|

---

## ✅ Done

_None yet._

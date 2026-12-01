# pages/Admin — Store Setup

Design §8.1 `/api/admin/*`. Route `/admin` (`vouchers.manage` — admins and managers), Home card **Store Setup**. One page with a tab per area; each tab shows only for who may use it (admins: all; managers: Vouchers). The open tab is in the URL (`?tab=menu`).

| Tab | File | Permission | What |
|---|---|---|---|
| Menu | `tabs/MenuTab.tsx` + `tabs/MenuDialogs.tsx` | `menu.edit` | categories (code, name, kitchen station, order, on / off) → items (SKU, price, description, bestseller, combo, extras with special price) → extras; Chinese / Korean names (empty = English); **Mark sold out** for today |
| Discounts | `tabs/DiscountsTab.tsx` | `settings.manage` | the register's discount buttons: name, order, on / off; Student % (Senior / PWD 20% is law) |
| Vouchers | `tabs/VouchersTab.tsx` | `vouchers.manage` | % or ₱ off, minimum spend, valid dates (to the end of the day), max uses, used count |
| Staff | `tabs/StaffTab.tsx` | `users.manage` | username (fixed after creation), name, role, PIN (4–8 digits; reset, never shown), on / off |
| Screens | `tabs/ScreensTab.tsx` | `terminals.manage` | registers / kiosks / kitchen displays and kitchen stations; **Pair** shows a device code once (paste it on that screen's "Set up this screen" page); **Unpair** cuts off a lost tablet |
| Settings | `tabs/SettingsTab.tsx` | `settings.manage` | `SETTINGS_SPEC` timers with their limits; VAT, Senior / PWD and kiosk online payment shown as fixed |

`components/fields.tsx`: Field, Toggle, ActiveBadge, SaveButton, SectionHeader, AddButton, formatters.

**Rules shown on screen:** nothing is deleted (switch it off); duplicates and limits come back from the API as plain messages; the store keeps one active admin and nobody switches themselves off. Menu and settings saves reach the kiosk, register and kitchen live (`menu.changed`, `settings.changed`).

Data: `hooks/api/useAdmin.ts` (`adminApi`, plus `authApi.pairTerminal` and the register's sold-out endpoints). Server: `apps/api/src/modules/admin`.

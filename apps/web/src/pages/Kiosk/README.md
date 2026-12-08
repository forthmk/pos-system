# pages/Kiosk — the self-service kiosk screens

Design §5.1, UI references 1–5. Route `/kiosk` (full-screen `KioskLayout`, permission `orders.create`); a paired kiosk opening `/home` is sent here.

```
Kiosk.tsx            screen state: start → menu → item → cart → sent; Proceed Order (one client_ref per cart);
                     Cancel and "Still there?" reset
cart.ts              the cart: picks only (item ID, qty, extra IDs); same item + extras merge;
                     prices read from the menu in centavos (preview — the API prices the order)
components/
  StartScreen.tsx    clock, Orders (n), IN / OUT photo cards, English / 中文 / 한국어
  OrdersBoard.tsx    Live Order Queue: Preparing / Ready numbers, live; closes itself after 1 min
  MenuScreen.tsx     category rail, photo cards (Bestseller / Combo badge, sold out greyed),
                     dock: Cancel Order + Review & Pay (count, total)
  KioskTopBar.tsx    dark bar: QUICKBITE, IN • Dine-In ⇄, language, cart count
  ItemScreen.tsx     photo, category, name, base price, quantity, extras, Add to Order
  CartScreen.tsx     Order Summary: lines (photo, + extras, qty, bin), payment cards,
                     subtotal / total payable, Proceed Order + errors
  OrderSentScreen.tsx  number, mode, payment, items, total, time, barcode, countdown; prints the order slip
                     once (utils/printSlip.ts, 80 mm, Code 128) + Reprint slip
  MenuIcon.tsx       ItemPhoto (the item's photo, or its category icon when there is none / it can't load)
  QtyStepper.tsx     − qty + (the − becomes a bin on a cart line's last one)
images.ts            the IN / OUT card pictures
```

Look: warm off-white `#F8F7F4`, slate-950 bars, orange-600 accents; fonts `font-kiosk` (Inter) and
`font-kmono` (JetBrains Mono, labels and prices) — loaded in `index.html`, tokens in `tailwind.css`.
Item photos come from `menu_items.image_url` (Store Setup → Menu → Photo). A running promotion (Store Setup → Promotions) shows its name as the card badge and the usual price struck through; the menu is read again at `changes_at` (`hooks/useRefreshAt.ts`) so prices change the minute a promotion starts or ends. darwin-ui's stylesheet also
defines `.hidden` / `.flex` after Tailwind's, so responsive hiding here uses `max-sm:!hidden`.

Text is in `public/locales/{en,zh,ko}/translation.json` under `kiosk.*`; menu names come from the API in the chosen language. Data: `useKioskMenu(lang)` (`hooks/api/useKiosk.ts`), `useOrdersBoard()` (`hooks/api/useKds.ts`), both refreshed live by `useLiveFeed()` (sold out greys at once; the board moves as the kitchen bumps). Idle reset: `hooks/useIdleReset.ts`.

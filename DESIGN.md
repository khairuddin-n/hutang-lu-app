# Design

Source of truth: this repo (`index.html`, `css/`, `js/`; see README.md). Product context: [PRODUCT.md](PRODUCT.md).

## World: "struk"

A shared receipt between two people. The hero is a colored receipt slip with a scalloped tear edge; settled debt is a rubber "LUNAS" stamp. Faces and person colors carry meaning; words are a last resort.

## Color

- Page is warm paper (`--page #F5F1EA` light, `#12110F` dark); cards are white (`#1C1A17` dark).
- Text is warm ink: `--on`, plus `--on2` for secondary text (≥4.5:1 on page and card).
- Brand is the user-chosen accent. `applyTheme()` derives `--brand --acc --pri --brandsoft …` from `hl_accent`; the default is teal `#00695C`. Never hard-code the brand.
- Person colors: Dimbo `--dim` (indigo), Delpus `--del` (burnt orange), with `*soft` tints and `.bg-Dimbo` / `.bg-Delpus` / `.c-*` helpers. Use these tokens, not hex. Hex lives only in canvas drawings (`PCOL`) and the avatar ring.
- Category tiles (`.k-*`) keep their own pastel pairs in light and dark.

## Type

- Display: Bricolage Grotesque 700–800 for the hero amount, page titles, big money figures and the stamp. Tracking is negative (−.01 to −.03em).
- UI/body: Plus Jakarta Sans 400/600/700. Named after Jakarta, it fits an Indonesian product. Canvas share cards and Wrapped use it too.
- Sizes are whole pixels: 12 / 13 / 14 / 15 / 16 / 18 / 22 / 28 / 32 / 48. No fractional sizes.

## Shape & depth

- Cards: radius 20 with a soft warm shadow (`--shadow`); dark mode has no shadow.
- Pills: buttons and chips are fully rounded. Minimum tap height is 36px, 44–52px for primary actions.

## Signature moments

- The hero shows only the net debt: amount and Bayar/Tagih on the left, debtor avatar ┄▾ creditor avatar stacked on the right. Gross figures live on the Bayar page. No eye button when settled.
- Hero ground is banknote engraving (`guilloche`): fine wave lines plus one rosette behind the avatars, both in `--onbrand` at low opacity, drawn by script. The scalloped tear edge stays. Long amounts shrink (`fitBig`) instead of touching the avatars.
- Nav is a floating bar with a notch (`navShape`) holding the + button, a smooth-edged coin: thin white rim and reeded side, center in `--pri` with a ring of beads. Only the app color and white; no gold or silver. Pressing it pushes the face down.
- Rp0 is the `LUNAS` stamp. It animates in once (scale + rotate) and is static after that. `prefers-reduced-motion` is respected globally for view transitions.
- The money-flow "lane" (dashed line + arrowhead) is reused on the Bayar page.

## Interaction rules

- One entry form, ordered what → how much → who → when: Keterangan (+ category chips), Rincian per item (when open), Nominal / "Total di struk", Yang bayar, pembagian preview (split only, after the payer because it depends on it), Tanggal. Fields with defaults (payer = me, date = today) sit at the bottom.
- Opening the form never auto-focuses a field: the keyboard appears only when the user taps a field. Enter: Keterangan → Nominal → save.
- Scan is a `document_scanner` icon in a 40px brand-tint circle at the right end of the form's top bar, level with "Catat" and flush with the card edge: noticeable, but quieter than any field. It opens an in-app camera (getUserMedia, back camera): full-screen viewfinder with a receipt frame, shutter in the middle, gallery button bottom-left, × top-left; Android back closes it. No camera permission or support → the phone's camera app (`capture=environment`). Status line sits above Keterangan. Hidden without a Gemini key and while editing.
- Money fields use the phone keypad (`inputmode=tel`): digits only, live thousands dots, and a calculator (`+ − * / ( )`, evaluated on Enter/blur, live "= result" hint). iPhone's phone pad lacks those keys, so iOS alone gets an operator button row.
- "Rincian per item" expands item rows (the "Item (opsional)" name field is optional); the big field becomes "Total di struk" and suggests items + fee as its placeholder, used when left empty. × collapses back to a single amount.
- Yang bayar is a compact two-pill row (avatar + name). Tanggal is chips: Hari ini · Kemarin · Tanggal lain (native date picker inside the third chip).
- The Save button and the live owe pill sit in a sticky bottom bar. Enter moves to the next empty field or saves.
- Form, sheets and Wrapped push one history layer, so Android back closes them. Sheets take focus, trap Tab and close on Esc.
- Destructive or money actions confirm on a second tap. The confirm state shows avatar→avatar + amount.
- Home renders from the cached `hl_info` first. A chip shows only when offline (`cloud_off`) or when the data on screen is over 10 minutes old (`refresh` + age); tapping it reloads. Failed loads show "Coba lagi".
- Sign-in screens (`#setup`) reuse the receipt slip as a header, show at most two choices as large `.pick` cards, and put the primary action at the bottom within thumb reach.
- Avatars without a photo show the person's initial on their slot color. There are no illustrated faces.

## Statistik

- Period control under the title: ‹ [November 2026 ▾] ›. The arrows step one month; the pill opens a bottom sheet with a year switcher (‹ 2026 ›), a 4×3 month grid (selected = filled brand, this month = brand outline, months without data dimmed) and "Semua waktu". Works the same across any number of years. Swipe on the content to step months.
- Every card follows the selected period; nothing uses its own window.
- Charts are inline SVG in person colors (`--dim` / `--del`) with a light scale on the right (0 / half / top, rounded to nice values) and 11px `--on2` axis text. Lines stay thin: hairline dotted gridlines, a 1px solid baseline, 1px dashed average, 1.75px data line. Averages are a dashed brand line, explained once in the legend under the chart.
- Tap/drag a chart to read a value; the reading replaces the legend line under the chart. No hint text.
- Perjalanan saldo: the "lunas" line is always exactly in the middle (symmetric scale). Above = A owes B, below = B owes A, each half labeled in words with the person's name and color ("Dimbo utang ↑" / "Delpus utang ↓"). The line and its faint area take the debtor's color and switch where the direction flips. Drag to read a date ("12 Nov · Delpus utang Rp308.000").
- No sentences that restate what a chart already shows (no "paling sering …").

## Riwayat

- Search on top, then one chip per filter type: Status ▾ · Dibayar ▾ · Kategori ▾. Tapping a chip opens a bottom sheet of options (icon + label, ✓ on the current one, first option = "Semua …").
- An active chip shows its value with × (Dibayar shows only the person's avatar); active chips may shrink with an ellipsis so the row never needs horizontal scrolling. With any filter active a round × at the start clears all.

## Paper system (3.3.0)
- One rule for every page: an engraved header in `--brand` (`.gh`, waves from `--wave`, colored by `--onbrand`), and calm paper content below it. Lists are receipts (`.paper`): dashed separators and a jagged bottom drawn by `::after`, never by a mask on a long element.
- At most one rosette (`ROSE` / `.wm`) per page, and never behind a list, a chart or an input.
- Statistik: the total sits in the header; chart cards stay plain so numbers read well.
- Catat: one slip (`.slip`) whose sections are split by tear lines. Lunasi: a receipt (`.pap`) printed from a slot (`.slot`) once per visit; settled = short receipt with the LUNAS stamp.
- Riwayat, Statistik and Lunasi draw at once from the local copy (`HL.peek` via `swr()`), then refresh behind; never show a loading card when a copy exists.
- The receipt prints slowly (3s, jagged end first) once per app session, then 0.9s; a tap finishes it.
- Decorations must not widen the page: check that `innerWidth` equals the device width, not only `scrollWidth - innerWidth`.
- `.bleed` stretches the header past the 600px column; `.edge` adds the scalloped bottom.

## Motion
- Every signature motion is about money or paper: rolling digits (`roll`), a tossed coin on save (`toss`), LUNAS slammed like a rubber stamp, a row torn off on delete, a coin walking payer to payee while a payment is saved, the Wrapped ticket torn at its stub, receipts printed from the slot. Do not add effects without such a link.
- General motion stays under about 0.4s: tabs slide in from their side, cards rise in order, charts grow, buttons give when pressed.
- `play(el, cls, ms)` adds a class for one run. Background refreshes must never replay an entrance. Use transform, opacity or clip-path, and keep everything inside `prefers-reduced-motion: no-preference`.

## Notifications
- `snack(msg, action, fn)` is a small engraved ticket: a coin with an icon chosen from the message (`snIcon`), then the action on a stub behind a tear line. It hops in while the coin turns once; tapping the action tears the stub off. Never a plain dark bar or a system dialog.

## Shared cards
- `drawCard` draws the Lunasi receipt on canvas from the same engraving (`GUIL`). Bill = title, names, months or details; proof = LUNAS stamp or what is left. The caption carries the amount and the `#bayar` link.

## Camera, detail, sign-in
- The browser's permission box cannot be styled. `camAsk()` shows our own screen first while the permission is still open, and explains how to unblock it once it is blocked. Gallery is always offered.
- Shutter, sign-in and add button are the same coin (`coinSvg(icon)`). While a receipt is read, its photo sits under a moving scan line; the filled form then prints out.
- Transaction detail is a small receipt on the engraved ground: amount first, debtor to payer, category, then actions. Settled = LUNAS stamp, no actions.

## Same thing, different wording
- `HL.group(desc)` gives one name to entries that mean the same ("Naspad" → Nasi padang, "Gocar pulang" → Gocar). Used by Paling sering, Wrapped and the Riwayat search only. The sheet and the lists keep what the user typed.
- Add spellings to `ALIAS` and families to `FAM` in data.js. Too-general words (`UMUM`) never absorb longer names.

## Home
- Two cards under the hero: the receipt, then this month's calendar. Nothing here repeats Statistik or Riwayat as is.
- Receipt "Belum lunas": newest unpaid entries (5, or 4 + "n lainnya") and a Total equal to the hero amount. Entries that reduce the debt carry a minus. All settled → "Pelunasan terakhir" (payer → receiver, amount, date); no second LUNAS stamp, the hero already has it.
- Calendar: a filled date = someone paid, in that person's color, split when both did. Tap a date to list it, tap again to close. The header shows the month total and opens Statistik. The same card (`paintCal`) sits in Statistik under Harian and follows the chosen month; hidden for Semua waktu.
- `fitBig()` keeps the hero amount clear of the avatars; it needs `#bigAmt` to be `flex:none; white-space:nowrap`.
- The settings button is a plain gear, not a photo: the hero already shows both faces.

## Settings sheet
- Same paper look as the pages: engraved header, page-colored ground, two white cards. Card one = theme and color, card two = one list with tear lines. No section titles, no separate gray boxes.
- Changing the photo is rare, so it opens as its own page from the avatar (`stPhoto`, then `stCrop`); nothing appears or disappears inside the list. Email sits under the name.
- All nine colors stay on one row.

## Panels, loading, empty (3.9.0)
- Every bottom panel has the page color as ground; its content is a white card with tear lines (`.plist`). The photo viewer and transaction detail use the engraved ground.
- Loading = gray receipt rows (`.skr`), never the word "Memuat". Empty = a coin with an icon and a few words (`none(icon, text)`). A sheet with no entries shows Rp0, not LUNAS.
- Lunasi rows carry one amount only.

## Wrapped (3.9.0)

Entry point is Statistik. The Beranda ticket is off for 2026; from Wrapped 2027 it shows in December and January until Wrapped is opened once (`hl_wrseen` = year, per phone).
- One year as one receipt: engraved ground in the app color, paper fed from a slot below the controls, coins for winners, coin stacks for weekdays, LUNAS and year stamps. No gradients, no colors outside brand, white, ink and the two person colors.
- `WR.slides[i](g, t)` draws page i at t seconds on a 360-wide canvas, content between y 40 and 600. `wrRender` places it, shrinks it on short screens and also makes the 1080×1920 share image (t = end state). Still layers go through `wrLayer`.

- A setting that needs input opens a second page inside the same sheet (`.sht2`): the sheet keeps its height, nothing is focused automatically, the key is checked before it is saved, errors show under the field. Back returns to the first page.
- Nickname (`stNick`, `HL.call('setNick')`) lives in developer metadata `hl_names` and changes display only; column headers and Paid By in the sheet keep the original names.

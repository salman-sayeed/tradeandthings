# Admin UI: shell, shared patterns and screens

Last updated: 2026-10-22. Read `CLAUDE.md`, `docs/ADMIN.md` (what each screen does, who may use it) and `docs/DESIGN-TOKENS.md` first. This file is **how** the admin looks and is organised; `ADMIN.md` stays the source for **what** each screen does. Phase 1. Built Oct 25 to 30 (section 6).

Why: staff work in `/admin` all day with hundreds of products and orders. Today most screens are one long page with every item's form open (Home content, Content pages, Payments, Delivery, the product form), and the sidebar shows group names like links. The goal: find a thing in two clicks, edit one thing at a time, see what changed, and handle orders on a 360 px phone.

## 1. Shell

```
1024 px and wider
+----------------------+--------------------------------------------------------+
| [logo]               | Catalog > Products                     Salma Akter v   |  top bar 56 px, sticky
|                      +--------------------------------------------------------+
| SALES                |  Products / Blue denim shirt          (breadcrumbs)    |
|   [i] Dashboard      |  Blue denim shirt                [Remove] [View] ...   |  PageHeader
|   [i] Orders     (3) |  Help line in muted text                               |
|   [i] Customers      |  ------------------------------------------------------|
|   [i] Blocklist      |                                                        |
| CATALOG              |  page content, max var(--admin-content-max)            |
|  |[i] Products       |  (current page: accent background + bar on the left)  |
|   [i] Stock          |                                                        |
|   [i] Categories     |                                                        |
| STORE                |                                                        |
|   ...                |                                                        |
| SYSTEM ADMIN         |                                                        |
|   ...                |                                                        |
+----------------------+--------------------------------------------------------+
  256 px, fixed, scrolls by itself if taller than the screen
```

### 1.1 Sidebar (from 1024 px)
- Logo at the top (links to `/admin`), then the groups from `nav.ts`: **Sales, Catalog, Store, System Admin** (the last only for System Admins, as today).
- **Group heading:** not a link, not focusable. `text-xs`, bold, upper case, letter-spaced, colour `--color-accent-text`. (The accent green `#82cb27` fails as text on white, 2.0:1; `DESIGN-TOKENS.md` rule 2 says green text is always `--color-accent-text`.) Markup: `<p id="nav-sales">` and the links in `<ul aria-labelledby="nav-sales">`, all inside `<nav aria-label="Admin">`. 24 px space above each heading.
- **Links:** indented 12 px under the heading, 40 px tall, `text-sm`, a 20 px lucide icon (`aria-hidden`), then the label.
- **Current page** (`isCurrentLink`, unchanged): background `--color-accent`, text `--color-on-accent`, `font-semibold`, a 4 px bar in `--color-text` on the left edge, `aria-current="page"`. Hover on other links: `--color-bg-subtle`.
- **Orders badge** stays (`OrderBadge`): right-aligned pill, `--color-price` background, `--color-on-price` text, with an `aria-label` such as "3 unconfirmed".
- The name and Log out move from the sidebar bottom to the top bar's staff menu (section 1.3).

| Link | lucide icon | Link | lucide icon |
| --- | --- | --- | --- |
| Dashboard | `LayoutDashboard` | Home content | `House` |
| Orders | `ShoppingBag` | Content pages | `FileText` |
| Customers | `Users` | Delivery | `Truck` |
| Blocklist | `Ban` | Coupons | `TicketPercent` |
| Products | `Package` | Payments | `Wallet` |
| Stock | `Boxes` | Settings | `Settings` |
| Categories | `FolderTree` | Staff | `UserCog` |
| | | Audit log | `ScrollText` |

`NavLink` gains `icon: LucideIcon`; nav.ts stays pure data, so its tests still run in Node.

### 1.2 Phone and tablet (below 1024 px)
- The top bar shows a menu button (`Menu` icon, carries the order badge), the section label, and the staff menu.
- The button opens the **same** sidebar content in the existing native `<dialog>` drawer from the left (`Dialog`, 85% width, max 320 px). Focus stays inside, Esc and the backdrop close it, tapping a link closes it (as today).

### 1.3 Top bar
- Sticky, 56 px, `--color-bg`, bottom border `--shadow-navbar`. Rendered once by the layout (`AdminTopBar`).
- **Left:** the section label from the pathname, "Catalog › Products" (new pure function `sectionFor(pathname)` in `nav.ts`, unit-tested). On a phone only the page label ("Products").
- **Right:** the staff menu: the person's name with `ChevronDown` (initials only below 640 px). Opens a small popover (native `popover` attribute, no library): their name and role, **Change password** (`/admin/password`, `KeyRound`), **Order alerts on this device** (`/admin#alerts`, `Bell`), **Log out** (`LogOut`, the existing `signOut` action).
- The page title itself is the `<h1>` in `PageHeader` (section 2.1), never in the top bar, so it is not read twice.

### 1.4 Content area
- `main` holds the page, after a **Skip to content** link (first focusable element).
- Gutter `var(--gutter)` (16 px on phones, 24 px from 768, 32 px from 1280), 24 px from the top bar to the PageHeader, 24 px between page blocks, 16 px inside cards.
- Two new layout variables in `tokens.css` (and `DESIGN-TOKENS.md` section 4, same commit): `--admin-content-max: 1200px` for lists, `--admin-form-max: 720px` for edit forms. `--admin-sidebar-w: 256px`.
- Cards and form sections: `--color-bg`, 1 px `--color-border`, `--radius-md`. The page background is `--color-bg-subtle` so cards stand out.

### 1.5 At 360 px
```
+----------------------------------+
| [=](3)  Orders            [SA v] |  top bar
+----------------------------------+
| Orders                     [+]   |  PageHeader (action as icon button)
| Pending (5) Confirmed  Packed >  |  tabs scroll sideways
| [Search number or phone ] [Fil 2]|  Toolbar: search + Filters sheet
| +------------------------------+ |
| | TT-48291 · 10:42    ৳2,300   | |  one card per row
| | Rahim Uddin · 017xx          | |
| | [Pending] [bKash: Awaiting]  | |
| +------------------------------+ |
| +------------------------------+ |
| | ...                          | |
| 1-25 of 61         [<]  [>]      |  Pager
+----------------------------------+
| [ Confirm order ]  [ More v ]    |  order detail only: sticky action bar
+----------------------------------+
```
- No horizontal page scroll. Tap targets at least 44 x 44 px. Inputs `text-base` (no iOS zoom).
- Lists become cards below 768 px (section 2.3); filters move into a bottom sheet; the Save bar and the order action bar stick to the bottom, above the safe area (`env(safe-area-inset-bottom)`).

## 2. Shared patterns

All live in `src/features/admin/components/`, one component per file, typed props, server components unless marked **client**. They are presentational (rule 4): data comes from the area's `server/` files, actions are passed in as props.

### 2.1 PageHeader (server), replaces the current `PageHeader` and the hand-made title rows on Products
```ts
type Crumb = { href: string; label: string };
type PageHeaderProps = {
  title: string;
  help?: string;                 // one muted line under the title
  breadcrumbs?: Crumb[];         // sub-pages only; the last crumb is the parent
  action?: { href: string; label: string; icon?: LucideIcon };  // the one primary action
  children?: React.ReactNode;    // secondary actions (buttons, a "More" menu)
};
```
Breadcrumbs: `<nav aria-label="Breadcrumb">` with `ChevronRight` separators; on a phone only the parent ("‹ Products"). The primary action shows as an icon button with an `aria-label` below 640 px.

### 2.2 Tabs (server), new
```ts
type Tab = { key: string; label: string; count?: number; hidden?: boolean };
type TabsProps = { tabs: Tab[]; active: string; hrefFor: (key: string) => string; label: string };
```
- **State in the URL**: `?tab=<key>`, links, not buttons. Back and Forward work, a tab can be bookmarked, and the page loads **only the active tab's data** on the server (`switch (tab)` in `page.tsx`, each branch calls its own query).
- Markup: `<nav aria-label={label}>` with `aria-current="page"` on the active link (link tabs are navigation, not an ARIA tablist). Active: 2 px `--color-text` underline and `font-semibold`. Count in a small pill. Scrolls sideways on a phone; the active tab scrolls into view.
- Switching tab drops `page` and the tab's own filters; an unknown `tab` falls back to the first.
- **Exception, one form across tabs** (the product form, which saves in one `admin_save_product` call): `FormTabs` (client) shows and hides panels of the same `<form>` with `role="tablist"`, arrow keys, and writes `?tab=` with `history.replaceState`. All panels stay mounted so nothing is lost; a tab shows a red dot and "has errors" (visually hidden text) when a field inside it fails validation, and the first failing tab opens.

### 2.3 DataList (server), replaces `ProductList`, `OrderList`, `CustomerList`, `VariantList`, `CouponList`, `BlockList`, `StaffList`, `AuditList`, `ConsignmentList`, `CategoryTree` rows and every "one form per row" list
```ts
type Column<R> = { key: string; label: string; render: (row: R) => React.ReactNode;
  align?: "start" | "end"; hideBelow?: "md" | "lg"; srOnlyLabel?: boolean };
type RowAction = { label: string; href?: string; action?: ServerAction; icon?: LucideIcon;
  danger?: boolean; confirm?: ConfirmProps };
type DataListProps<R> = {
  rows: R[]; rowKey: (r: R) => string | number; caption: string;
  columns: Column<R>[];
  thumbnail?: (r: R) => { src?: string; alt: string } | null;  // 4:5, 40 px wide; grey box if none
  title: (r: R) => { text: string; href: string; meta?: string };  // the name links to the edit view
  badges?: (r: R) => StatusBadgeProps[];
  actions?: (r: R) => RowAction[];          // first 1 shown, the rest in a "More" popover
  reorder?: { move: ServerAction; label: (r: R) => string };   // up/down buttons
  empty: EmptyStateProps;
};
```
- **From 768 px:** a real `<table>` (`<caption class="sr-only">`, `<th scope="col">`), sticky header row, 56 px rows, row hover `--color-bg-subtle`, numbers right-aligned with `tabular-nums`.
- **Below 768 px:** the same data as a `<ul>` of cards: thumbnail left, title and badges, then the `meta` line and up to two columns marked for phones; actions in the "More" menu. Both are server-rendered and one is hidden with CSS (`display: none` also hides it from screen readers).
- **Reorder** (only where order shows in the shop: hero slides, home cards, brands, categories among siblings, payment methods, size sets, filter groups and options): `ArrowUp` / `ArrowDown` icon buttons, each a tiny form posting `{ id, direction }`; the server action swaps `sort_order` with the neighbour (re-spacing to 10, 20, 30 if they are equal). Disabled at the ends. `aria-label="Move Hero slide 2 up"`. `ReorderButtons` (client, small) keeps focus on the moved row's button after the refresh. No drag and drop (a library, and poor on phones and keyboards); product images keep their own drag plus arrows.

### 2.4 Toolbar (server, one client part), replaces `ProductFilters`, `OrderFilters`, `StockSearch`, `AuditFilters` and the search boxes on Customers, Coupons, Blocklist
```ts
type Filter = { name: string; label: string; options: { value: string; label: string }[]; value: string };
type ToolbarProps = {
  search?: { name: string; placeholder: string; value: string };
  filters?: Filter[]; sort?: Filter; total: number; keep?: Record<string, string>; // e.g. { tab }
};
```
- A plain `GET` form: everything is in the URL (`?q=&category=&stock=&sort=&page=`), so it works without JavaScript, the Back button restores it, and links can be shared between staff.
- `AutoSubmit` (client, a few lines) submits when a select changes; search submits on Enter or the `Search` icon button. Any change resets `page` to 1.
- Under the controls: "61 orders" and the active filters as removable chips (`X`), plus **Clear all**.
- **Below 768 px:** the search box stays; filters and sort go into a **Filters (2)** button (`SlidersHorizontal`) that opens a bottom sheet (`Dialog`) with an **Apply** button.
- **Pager** (kept, restyled): "1–25 of 312", previous and next icon buttons, "Page 2 of 13". 25 per page everywhere (unchanged).

### 2.5 Edit views
Two shapes, chosen by size:

**EditPage** (a route of its own): products, categories, orders, customers, content pages, stock size.
```
+--------------------------------------------------------------+
| Products > Blue denim shirt                                  |
| Blue denim shirt                    [Live]  [View] [More v]  |
| Details | Sizes and stock | Images (4) | Filters | SEO       |  Tabs
| +--------------------------------------+  max 720 px         |
| | Basics                               |  FormSection        |
| | Name [______________]                |                     |
| | Price [____]  Old price [____]       |                     |
| +--------------------------------------+                     |
| +--------------------------------------+                     |
| | Description                          |                     |
| | [                                  ] |                     |
| +--------------------------------------+                     |
+--------------------------------------------------------------+
| Unsaved changes          Will create 4 SKUs  [Discard] [Save]|  SaveBar, sticky bottom
+--------------------------------------------------------------+
```
**EditPanel** (client shell around server-rendered children): small row items: hero slides, home cards, brands, coupons, payment methods, delivery zones, blocklist entries, consignments, stock adjust, add category, add admin. A side panel from the right, 480 px (full screen below 640 px), opened by `?edit=<id>` or `?new=1` so Back closes it and the server loads only that one item. Close goes to the same URL without the parameter.

```ts
type FormSectionProps = { title: string; help?: string; children: React.ReactNode };
type SaveBarProps = { dirty: boolean; pending: boolean; saveLabel?: string; summary?: React.ReactNode; onDiscard?: () => void };
type EditPanelProps = { title: string; closeHref: string; children: React.ReactNode };
```
- `FormSection` (server): a card with an `<h2>` (or `<fieldset>`/`<legend>` for grouped inputs) and an optional help line.
- `SaveBar` (client, inside `ActionForm`): sticky to the bottom of the page or panel, shows "Unsaved changes" when the form differs, **Save** (primary, disabled while saving, label "Saving…"), **Discard** (resets the form). Delete or Remove never sits here; it goes in the header's "More" menu with a ConfirmDialog.
- **Unsaved-changes warning** (`useUnsavedChanges`, client, in `ActionForm` with `guard`): a form is dirty after an input event and clean again after a successful save or Discard. While dirty: `beforeunload` (closing or reloading the tab) and a capture-phase click listener on in-app links, tabs and panel close that opens ConfirmDialog "Leave without saving? Your changes to this product will be lost." (The App Router has no navigation-block API; the browser Back button is covered only by `beforeunload` on a full reload, accepted.)
- Errors stay next to the field (`aria-describedby`, `aria-invalid`) with a summary line at the top of the form that receives focus; never only a toast.

### 2.6 Small pieces
| Component | Props | Replaces |
| --- | --- | --- |
| `EmptyState` (server) | `icon: LucideIcon; title: string; text?: string; action?: { href; label }` | "No products found." lines |
| `Toaster` (client, in the shell) + `useToast()` | `toast({ tone: "success" \| "danger", text })` | the `?saved=1` "Saved." line and `FormMessage` success text |
| `ConfirmDialog` (client, on `Dialog`) | `title; body; confirmLabel; tone?: "danger"; typeToConfirm?: string` | `window.confirm` in `ActionForm`, `DeleteButton`, `RemoveButton` |
| `ImageUploadField` (client, extended) | adds `preview`, `hint` (size from `DESIGN-TOKENS.md` 5), `onRemove`, progress, error | the current field (same pipeline) |
| `StatusBadge` (server) | `tone: "neutral" \| "success" \| "warning" \| "danger" \| "accent"; label: string; icon?: LucideIcon` | coloured status text in lists |
| `MoreMenu` (native `popover`) | `label: string; items: RowAction[]` | rows of small buttons |
| `Button` / `IconButton` (server) | `variant: "primary" \| "secondary" \| "danger" \| "ghost"; size; icon` | `classes.ts` strings (kept as the source until all screens move) |

- **Toast:** bottom-right (bottom-centre on phones, above the Save bar), `z-index` 70, `role="status"`, 4 s, a close button. After a redirect save (new product) the next page shows it from a one-time `?saved=1` that is then removed from the URL.
- **ConfirmDialog:** focus starts on **Cancel**; Esc cancels. `typeToConfirm` only for **Log out all admins** and deleting a filter group (removes it from every product).
- **StatusBadge:** outline style with existing tokens only: 1 px border and text in the tone colour on `--color-bg`, `text-xs`, `--radius-sm`, always a text label (never colour alone). `accent` uses `--color-accent-text`. Open question 7 asks about filled tints.

## 3. Screens

Every page keeps `await requireStaff()` (System Admin pages `requireStaff("system_admin")`) as its first line. Routes and query parameters stay as today unless named here; old parameters (`?view=low`, `?status=`) redirect to the new ones.

**Dashboard (`/admin`).** PageHeader "Dashboard", help "Today in Dhaka time". Four count cards in a 2 x 2 grid (4 across from 1024 px), each a link with icon, number and label: New today, Unconfirmed, Awaiting payment check, Low-stock sizes. Below: "Oldest unconfirmed" (5 rows of DataList, link "All unconfirmed orders"). Order alerts card (`AlertSwitch`, anchor `#alerts`) at the bottom.

**Orders (`/admin/orders`).** Tabs by order status with counts: **Pending confirmation** (default, oldest first), Confirmed, Packed, Shipped, Delivered, Cancelled, Returned, All (others newest first, as today). Counts: one `count: "exact", head: true` query per tab in parallel (8 small queries, no migration). Toolbar: search number or phone; filters payment status, payment method, channel, date (today, a day); sort newest or oldest. Columns: order number + time, customer + phone, total, payment (method + StatusBadge), status badge, channel (hidden below `lg`). Phone card: number · time and total, name · phone, the two badges. Row action: Open. When the 30-second count rises while the list is open: a bar "2 new orders · Refresh" at the top (no auto reload while someone is reading).

**Order detail (`/admin/orders/[number]`).** No tabs: everything an Admin needs to decide is on one page. Breadcrumbs Orders › TT-…; header with the status and payment badges and **Copy number**. Desktop two columns: **left** (wide) Items and totals, Status (the allowed moves as buttons; Shipped and Cancelled open an EditPanel for courier + tracking or the reason), Payment (TrxID, Mark paid / Reject / Record payment), History; **right** Customer box (past orders, spent, cancel and return rate, other orders from this phone or IP in 24 h, block state), Shipping address with Copy phone, Courier links, Admin note, Block. Phone: one column in the order Status, Customer, Items, Payment, Shipping, Courier, Note, History, Block, plus a sticky bottom bar with the main next move (Confirm order) and the rest in "More". Returned keeps the per-line Restock or Damaged choice in an EditPanel.

**Customers (`/admin/customers`).** Toolbar: search phone or name; filter Blocked or not; sort last order (default), total spent, orders. Columns: name + phone, orders, total spent, cancel and return rate (warning badge at 30% or more, open question 6), last order, Blocked badge. Detail (EditPage, no tabs): stat cards, their orders (DataList, 25 per page), staff note, block or unblock, courier links.

**Blocklist (`/admin/blocklist`).** Tabs All, Phones, IPs. Columns: value, reason, added by, when. Row action Remove (ConfirmDialog). **Block a number or IP** opens an EditPanel (`BlockForm`). The Block buttons on orders and customers stay where they are.

**Products (`/admin/products`).** Primary action **New product**. Toolbar: search name or SKU; filters category (grouped by parent), status (Live, Removed, All), stock (All, Out of stock, Low stock); sort newest (default), name, price. Columns: thumbnail, name + code and sizes, category, price, stock badge (In stock, Low, Out of stock), status badge (Live, Removed). Row actions: Edit, then in More: Adjust stock, View in shop, Remove or Restore. Out of stock uses the existing `products.in_stock`; Low stock uses an inner join on `variants` against the threshold (no migration).

**Product edit (`/admin/products/[id]`, `/new`).** One form, one Save (`FormTabs`, section 2.2). Header: name, Live or Removed badge, **View in shop**, More: Remove or Restore. Tabs:
- **Details:** for a new product first the identity fields (category, style new or existing, colour, size set); on an existing one they show read-only with "locked after creation". Then name, price, old price, brand, description, specifications.
- **Sizes and stock:** new: sizes with opening stock and the consignment. Existing: each size with its SKU, current stock (read-only) and On/Off; add a size; "Change stock" links to the Stock screen for that size.
- **Images:** 1 to 5 image tiles with previews, arrows and drag, main and hover labels; the size chart override.
- **Filters:** the subcategory's filter groups as checkbox sets.
- **SEO:** title and description with character counts.
- The Save bar shows the SKU preview count ("Will create 4 SKUs", opens the list). After saving a new product: the edit page with a toast.

**Stock (`/admin/stock`).** Tabs **All sizes** (search SKU or product), **Low stock** (was `?view=low`, count in the tab), **Consignments**. Columns: thumbnail, product + size, SKU (copyable), stock (right-aligned, warning badge when low). Row action **Adjust** opens an EditPanel with `AdjustForm` and the last 10 movements; "Full history" goes to `/admin/stock/[id]` (EditPage: current stock, Adjust section, movements list). Consignments tab: list (number, date, origin, units in) and **New consignment** in an EditPanel.

**Categories (`/admin/categories`).** One tree, not paginated (tens of rows): top-level rows with their subcategories indented under them, each with name, slug, products count, Shown or Hidden badge, up/down among its siblings, Edit. Primary action **Add category** opens an EditPanel (parent chosen there). Category edit (EditPage) tabs: **Details** (name, slug, group label, intro with a counter, SEO title, size chart image, shown, read-only codes), and for categories that hold products **Size sets** (ordered list, first is the default, reorder) and **Filters** (groups as cards, each with its options; add, rename, reorder; delete with type-to-confirm). Parents show a line "Size sets and filters are set on each subcategory" instead of those tabs.

**Home content (`/admin/home`).** Tabs, each one list with thumbnails, a Shown or Hidden badge, up/down, Edit and New in an EditPanel:
- **Hero slides:** desktop and mobile thumbnails, alt text, link; help "The home page shows the first 6 shown slides". Slides past 6 get a muted "Not shown (over 6)" badge.
- **Hero settings:** a single small form (autoplay, seconds per slide, navbar text dark or light) with a Save bar.
- **Category cards:** image, label, target category; help "Desktop shows 12, phones the first 6".
- **Brands:** logo, name, Active, "Used by N products" (a used brand cannot be deleted: Delete is replaced by Switch off).
- New Arrival and the Men and Women sections fill themselves from products (`LANDING.md` 4 and 6); a muted line at the bottom says so. No other home data exists today.

**Content pages (`/admin/content`).** A list of the six fixed pages (no paging, no New): title, shop path (link, `ExternalLink`), StatusBadge **Live**, **Draft** or **Not written**, last saved (`content_pages.updated_at`, already there). Edit goes to `/admin/content/[slug]` (new route, EditPage): title, Markdown text (monospace textarea, tall), a collapsible "Formatting help" box (the text on the page today), and **Published** as a switch in the Save bar. No preview at launch (open question 4).

**Delivery (`/admin/delivery`).** Tabs **Zones** (the two zones as a DataList: name, charge, free over; Edit in an EditPanel) and **Dhaka city thanas** (one form: search box, Select all and Clear, checkboxes in two columns from 768 px, "18 of 50 ticked", Save bar).

**Coupons (`/admin/coupons`).** Tabs **Active**, **Disabled**, **All**. Toolbar search. Columns: code (copyable), discount, valid dates, uses so far / cap, status badge (Active, Scheduled, Expired, Disabled). Row actions Edit (EditPanel; the current `/admin/coupons/[id]` route redirects to `?edit=`), Enable or Disable. **New coupon** in an EditPanel.

**Payments (`/admin/payments`).** One list: method label, StatusBadge On or Off, a warning badge "Placeholder details" when the instructions still hold them, up/down. Edit in an EditPanel (label, instructions, on or off). Turning off the last method shows the server's message inline.

**Settings (`/admin/settings`).** One form per tab, each with a Save bar (saves only changed rows, as today): **Orders** (orders per phone and per IP per day, max quantity per item, unpaid-order expiry), **Stock** (low-stock threshold), **Protection** (failed lookups, wrong coupon codes, payment submissions, bot check at checkout). The group goes into `SETTINGS` in `settings/schemas.ts` as a `group` field.

**Staff (`/admin/users`, System Admin).** Columns: name + email, role badge, 2FA badge (On, Not set up), Active or Deactivated badge. Row More menu: Log out, Send password reset link, Reset 2FA, Deactivate or Reactivate, each with a ConfirmDialog; not shown for System Admins where the database refuses it. Header: **Add admin** (EditPanel) and **Log out all admins** (type-to-confirm). Until Brevo, Add admin and the reset link are disabled with the help line "Email is not set up yet: create staff in the Supabase dashboard" (`ADMIN.md` 4.12).

**Audit log (`/admin/audit`, System Admin).** Toolbar: person (email), action type, from and to dates. Columns: time, person, action label, what (table and row). Each row expands (`<details>`) to the changed fields, old and new side by side (stacked on phones). Failed logins carry a danger badge.

**Change password (`/admin/password`).** Reached from the staff menu; a single FormSection, unchanged otherwise.

## 4. Rules
- **Tokens only** (`DESIGN-TOKENS.md`); the three new layout variables in section 1.4 are added to `tokens.css` and the tokens doc in PR 1. No new colours.
- **Icons:** `lucide-react` only, imported by name, 20 px, stroke 1.75, `aria-hidden` next to text; icon-only buttons carry an `aria-label`.
- **No UI kit, no headless library, no drag-and-drop or animation library** (rule 12). Native `<dialog>`, `popover`, `<details>`, forms and links do the work.
- **Server components by default.** Client parts stay small and are listed in section 2: `FormTabs`, `SaveBar`, `useUnsavedChanges`, `EditPanel` shell, `ConfirmDialog`, `Toaster`, `AutoSubmit`, `ReorderButtons`, `ImageUploadField`, plus the existing alerts and product form parts.
- **Logic and looks apart** (rule 4): queries, actions and Zod schemas stay in each area's `server/` and `schemas.ts`; the shared pieces take plain props.
- **Keyboard and screen readers:** Skip to content; visible focus (2 px `--color-text` outline, 2 px offset) on everything; logical tab order (sidebar, top bar, page); one `<h1>` per page, `<h2>` per section; dialogs trap focus and return it to the opener; link tabs use `aria-current`, form tabs `role="tablist"` with arrow keys; tables have captions and column headers; every input has a `<label>`; toasts are `role="status"`, errors `role="alert"`; nothing relies on colour alone; reduced motion turns the panel slide-in off.
- **Security unchanged:** every page and action still starts with `requireStaff()` and `guard-coverage.test.ts` keeps checking it, including the new routes (`/admin/content/[slug]`) and new actions (the `move` reorder actions). URL parameters are parsed with Zod before use.
- **Speed:** list pages select only the columns they show; tabs load only their own data; thumbnails use the 400 px file with `loading="lazy"` and fixed size.
- **Database: no change needed.** Order tab counts are parallel head counts, out of stock uses `products.in_stock`, low stock an inner join, reorder swaps `sort_order` with two updates in one server action (audited by the existing triggers), content "last saved" uses `content_pages.updated_at`. If the eight order counts prove slow, one `admin_order_counts()` function would be the only migration (not planned).

## 5. What moves where (summary)
| Today | After |
| --- | --- |
| Sidebar groups look like links; name and Log out at the bottom | Accent headings, indented icon links, staff menu in the top bar |
| Home content: every slide, card and brand form open on one page | Four tabs, lists with thumbnails, one item at a time in a side panel |
| Content pages: six forms on one page | List of six with Live / Draft, then one edit page per page |
| Payments, Delivery zones: one form per row | Lists with side-panel edit |
| Product form: one long form | Same single save, in five tabs with error dots |
| Categories edit: details, size sets and filters stacked | Three tabs |
| Stock: three routes linked by text | Three tabs, Adjust in a side panel |
| Order filters as a row of selects | Status tabs with counts plus a Toolbar |
| `window.confirm`, "Saved." lines, ad hoc headers | ConfirmDialog, toasts, PageHeader everywhere |

## 6. Build plan (three PRs, each usable on its own)
1. **`feat/admin-shell`: shell and shared parts.** Sidebar, drawer, top bar with staff menu, skip link, layout variables, `sectionFor` in nav.ts (+ test), and every component in section 2. Swap `window.confirm` for ConfirmDialog in `ActionForm` and the success lines for toasts, so **every existing screen** gets the new shell, confirms and toasts at once. Apply the full pattern to two small screens as the reference: **Blocklist** and **Payments**. Done when all current screens still work at 360 px and `npm test`, `typecheck`, `build` pass.
2. **`feat/admin-catalog`: Products, Stock, Categories.** Products list Toolbar and DataList, product edit in FormTabs, Stock tabs and Adjust panel, Categories tree with reorder and the edit tabs. Old `?view=low` redirects.
3. **`feat/admin-sales-store-system`: everything else.** Dashboard, Orders tabs and detail (with the phone action bar), Customers, Home content tabs, Content pages list and `/admin/content/[slug]`, Delivery, Coupons, Settings tabs, Staff, Audit log. Old `/admin/coupons/[id]` redirects.

Each PR updates the touched area READMEs and `src/features/admin/README.md`, runs `npm run check:admin-auth` locally, and is checked on a phone profile before merging. Orders are the most used screen: if time runs short, PR 3 ships Orders and Dashboard first.

## 7. Open questions for the owner
1. **Sidebar headings colour:** the brand accent `#82cb27` is unreadable as text on white, so this doc uses the darker green `--color-accent-text`. Is that acceptable, or should headings be dark text with a green mark?
2. **Current page highlight:** full accent green background (as requested), or a light grey background with the green bar (calmer for all-day use)?
3. **Delivery, Coupons, Payments and Settings:** keep four sidebar links (this doc), or merge them into one **Settings** page with tabs?
4. **Content pages preview:** is a "Preview" of the Markdown before publishing needed for launch? It would share the shop's Markdown renderer with the admin.
5. **Dashboard:** counts and the oldest unconfirmed orders only, or also today's sales total? (Reports are after launch, `ADMIN.md` 4.14.)
6. **Customer risk:** at what cancelled-and-returned rate should a customer be flagged with a warning badge (30% is a placeholder)?
7. **Badge colours:** outline badges with the existing tokens, or add light tinted backgrounds (new colour tokens the owner would approve)?
8. **Bulk actions** (confirm several orders, hide several products): not in `ADMIN.md`; after launch?
9. **Orders list on new orders:** a "New orders · Refresh" bar (this doc), or reload the Pending tab by itself?

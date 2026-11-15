# Admin UI: shell, shared patterns and screens

Last updated: 2026-10-22 (owner's answers applied). Read `CLAUDE.md`, `docs/ADMIN.md` (what each screen does, who may use it) and `docs/DESIGN-TOKENS.md` first. This file is **how** the admin looks and is organised; `ADMIN.md` stays the source for **what** each screen does. Phase 1. Built Oct 25 to 30 (section 7).

Why: staff work in `/admin` all day with hundreds of products and orders. Today most screens are one long page with every item's form open (Home content, Content pages, Payments, Delivery, the product form), and the sidebar shows group names like links. The goal: find anything in two clicks or one search, edit one thing at a time, act on many rows at once, always know what was saved, and handle orders on a 360 px phone.

## 1. Look and feel

Calm, modern and dense enough for all-day work, in the spirit of current admin tools (clean cards, quiet colour, one strong action per screen).
- **Surfaces:** page background `--color-bg-subtle`; content sits in white cards (`--color-bg`, 1 px `--color-border`, `--radius-md`, no shadow). Shadows only on things that float: popovers, panels, toasts (`--shadow-popover`).
- **Type:** Inter. Page title `text-2xl` semibold; card and section titles `text-base` semibold; body `text-sm` in lists, `text-base` in inputs; table headers `text-xs` upper case, letter-spaced, `--color-text-muted`. Numbers and prices `tabular-nums`, right-aligned.
- **Colour:** neutral by default. Green only for the primary button, the current-page bar and success; red only for danger and errors. Status shows as tinted badges (section 2.6).
- **Controls:** 40 px tall buttons and inputs (44 px tap area on phones), `--radius-md`; one primary (accent) button per view, the rest secondary or ghost. Icons 20 px, stroke 1.75.
- **Feedback everywhere:** buttons show a spinning `Loader2` and "Saving…" while busy; every save ends in a toast; every route has a `loading.tsx` skeleton (grey blocks in the page's shape), so a click answers at once.
- **Small helpers:** relative times ("12 min ago") with the exact Dhaka time in `<time title>`; copy buttons (`Copy`) beside order numbers, phones, SKUs, TrxIDs and coupon codes; `Undo` in the toast after Remove product and Disable coupon.
- Motion: panels slide and toasts fade in `--duration-base`; none with reduced motion. No dark mode (tokens are light only).

## 2. Shell

```
1024 px and wider
+----------------------+--------------------------------------------------------+
| [logo]               | Catalog > Products   [Search orders, phones, SKUs  /]  Salma v |
|                      +--------------------------------------------------------+
| SALES                |  Products > Blue denim shirt            (breadcrumbs)  |
|   [i] Dashboard      |  Blue denim shirt                  [View] [More v]     |  PageHeader
|   [i] Orders     (3) |  Help line in muted text                               |
|   [i] Customers      |                                                        |
|   [i] Blocklist      |  +--------------------------------------------------+  |
| CATALOG              |  | white card                                       |  |
| ▌[i] Products        |  +--------------------------------------------------+  |
|   [i] Stock          |                                                        |
|   [i] Categories     |   (current page: light grey background, green bar)     |
| STORE                |                                                        |
|   [i] Home content   |                                                        |
|   [i] Settings       |                                                        |
| SYSTEM ADMIN         |                                                        |
|   [i] Staff          |                                                        |
|   [i] Audit log      |                                                        |
+----------------------+--------------------------------------------------------+
  256 px, white, fixed; scrolls by itself if taller than the screen
```

### 2.1 Sidebar (from 1024 px)
- Logo (`public/brand/logo.png`, about 32 px, links to `/admin`; also on `/admin/login`), then the groups from `nav.ts`: **Sales** (Dashboard, Orders, Customers, Blocklist), **Catalog** (Products, Stock, Categories), **Store** (Home content, Settings), **System Admin** (Staff, Audit log; only for System Admins, as today). Delivery, Coupons, Payments and Content pages move into Settings (section 4).
- **Group heading:** not a link, not focusable. `text-xs`, bold, upper case, letter-spaced, `--color-accent-text` (the brand accent `#82cb27` is unreadable as text on white; owner confirmed Oct 22). Markup: `<p id="nav-sales">` plus `<ul aria-labelledby="nav-sales">`, inside `<nav aria-label="Admin">`. 24 px above each heading.
- **Links:** indented 12 px under the heading, 40 px tall, `text-sm`, `--radius-md`, a 20 px lucide icon (`aria-hidden`) then the label. Hover: `--color-bg-subtle`.
- **Current page** (`isCurrentLink`, unchanged): background `--color-neutral-subtle` (light grey), a 4 px `--color-accent-text` bar on the left edge (4.3:1 on that grey, above the 3:1 needed for a marker), label `font-semibold` and `aria-current="page"`.
- **Orders badge** stays (`OrderBadge`): right-aligned pill, `--color-price` background, `--color-on-price` text, `aria-label` such as "3 unconfirmed".

| Link | lucide icon | Link | lucide icon |
| --- | --- | --- | --- |
| Dashboard | `LayoutDashboard` | Categories | `FolderTree` |
| Orders | `ShoppingBag` | Home content | `House` |
| Customers | `Users` | Settings | `Settings` |
| Blocklist | `Ban` | Staff | `UserCog` |
| Products | `Package` | Audit log | `ScrollText` |
| Stock | `Boxes` | | |

`NavLink` gains `icon`, a key such as `"orders"` that `AdminNavLinks` maps to the lucide component, so nav.ts stays pure data and its tests run in Node.

### 2.2 Phone and tablet (below 1024 px)
- The top bar shows a menu button (`Menu`, carries the order badge), the page label, a search button (`Search`) and the staff menu.
- The menu opens the **same** sidebar content in the existing native `<dialog>` drawer from the left (`Dialog`, 85% width, max 320 px). Focus stays inside; Esc and the backdrop close it; tapping a link closes it (as today).

### 2.3 Top bar
- Sticky, 56 px, `--color-bg`, bottom border `--shadow-navbar`. Rendered once by the layout (`AdminTopBar`).
- **Left:** the section label from the pathname, "Catalog › Products" (new pure `sectionFor(pathname)` in `nav.ts`, unit-tested). Phones: the page label only.
- **Centre: global search** (section 2.9), 360 px wide; on phones a search button that opens it full width.
- **Right: staff menu.** The name with `ChevronDown` (initials below 640 px) opens a native `popover`: name and role, **Change password** (`KeyRound`, `/admin/password`), **Order alerts on this device** (`Bell`, `/admin#alerts`), **Log out** (`LogOut`, the existing `signOut`).
- The page title is the `<h1>` in `PageHeader`, never in the top bar, so it is not read twice.

### 2.4 Content area
- **Skip to content** link first; then `main`.
- Gutter `var(--gutter)` (16 px phones, 24 px from 768, 32 px from 1280); 24 px from the top bar to the PageHeader and between blocks; 16 px inside cards (20 px from 768).
- New layout variables (added to `tokens.css` and `DESIGN-TOKENS.md` section 4 in PR 1, same commit): `--admin-sidebar-w: 256px`, `--admin-content-max: 1200px` (lists), `--admin-form-max: 720px` (edit forms).

### 2.5 At 360 px
```
+----------------------------------+
| [=](3)  Orders        [Q] [SA v] |  top bar
+----------------------------------+
| Orders                           |  PageHeader
| Pending (5) Confirmed  Packed >  |  tabs scroll sideways
| [Search number or phone] [Fil 2] |  Toolbar: search + Filters sheet
| ( 2 new orders · Show )          |  new-orders bar
| +------------------------------+ |
| |[ ] TT-48291 · 12 min  ৳2,300 | |  one card per row, checkbox for bulk
| |    Rahim Uddin · 017xx       | |
| |    (Pending) (bKash: Check)  | |
| +------------------------------+ |
| 1-25 of 61            [<]  [>]   |  Pager
+----------------------------------+
| 3 selected  [Confirm] [More v]   |  bulk bar (or, on order detail,
+----------------------------------+   the sticky next-move bar)
```
- No horizontal page scroll. Tap targets at least 44 x 44 px. Inputs `text-base` (no iOS zoom).
- Lists become cards below 768 px; filters go into a bottom sheet; the Save bar, bulk bar and order action bar stick to the bottom above `env(safe-area-inset-bottom)`.

## 3. Shared patterns

In `src/features/admin/components/`, one component per file, typed props, server components unless marked **client**. Presentational only (rule 4): data from each area's `server/`, actions passed in as props.

### 3.1 PageHeader (server), replaces the current `PageHeader` and the hand-made title rows (Products)
```ts
type Crumb = { href: string; label: string };
type PageHeaderProps = {
  title: string;
  help?: string;               // one muted line under the title
  breadcrumbs?: Crumb[];       // sub-pages only; phones show only the parent ("‹ Products")
  action?: { href: string; label: string; icon?: LucideIcon };  // the one primary action
  children?: React.ReactNode;  // secondary actions and the "More" menu
};
```
Breadcrumbs are `<nav aria-label="Breadcrumb">` with `ChevronRight`. Below 640 px the primary action becomes an icon button with an `aria-label`.

### 3.2 Tabs (server), new
```ts
type Tab = { key: string; label: string; count?: number; icon?: LucideIcon };
type TabsProps = { tabs: Tab[]; active: string; hrefFor: (key: string) => string; label: string };
```
- **State in the URL** (`?tab=<key>`), as links: Back works, a tab can be bookmarked, and the page loads **only the active tab's data** (`switch (tab)` in `page.tsx`, each branch its own query). An unknown key falls back to the first tab; switching drops `page` and the tab's own filters.
- `<nav aria-label={label}>`, `aria-current="page"` on the active link (navigation, not an ARIA tablist). Active: 2 px `--color-text` underline, `font-semibold`; counts in a small neutral pill. Scrolls sideways on phones, the active tab kept in view.
- **Exception, one form across tabs** (the product form saves in one `admin_save_product` call): `FormTabs` (client) shows and hides panels of the same `<form>` with `role="tablist"` and arrow keys, and writes `?tab=` with `history.replaceState`. Panels stay mounted; a tab with an invalid field shows a red dot plus visually hidden "has errors", and the first such tab opens.

### 3.3 DataList (server), replaces `ProductList`, `OrderList`, `CustomerList`, `VariantList`, `CouponList`, `BlockList`, `StaffList`, `AuditList`, `ConsignmentList`, the `CategoryTree` rows and every "one form per row" list
```ts
type Column<R> = { key: string; label: string; render: (row: R) => React.ReactNode;
  align?: "start" | "end"; hideBelow?: "md" | "lg"; onCard?: boolean };
type RowAction = { label: string; href?: string; action?: ServerAction; icon?: LucideIcon;
  danger?: boolean; confirm?: ConfirmProps };
type DataListProps<R> = {
  rows: R[]; rowKey: (r: R) => string | number; caption: string; columns: Column<R>[];
  thumbnail?: (r: R) => { src?: string; alt: string } | null;   // 4:5, 40 px; grey box if none
  title: (r: R) => { text: string; href: string; meta?: string }; // the name opens the edit view
  badges?: (r: R) => StatusBadgeProps[];
  actions?: (r: R) => RowAction[];        // first shown, the rest in "More"
  reorder?: { move: ServerAction; label: (r: R) => string };      // up/down buttons
  bulk?: { formId: string };              // adds row checkboxes (section 3.5)
  empty: EmptyStateProps;
};
```
- **From 768 px:** a real `<table>` (`<caption class="sr-only">`, `<th scope="col">`), sticky header, 56 px rows, hover `--color-bg-subtle`, the whole row's name is the link.
- **Below 768 px:** the same rows as a `<ul>` of cards: thumbnail, title, badges, `meta` and the `onCard` columns; actions in "More". Both are server-rendered and one is hidden with CSS (`display: none` also hides it from screen readers).
- **Reorder** where order shows in the shop (hero slides, home cards, brands, categories among siblings, payment methods, size sets, filter groups and options): `ArrowUp`/`ArrowDown` icon buttons, each a tiny form posting `{ id, direction }`; the server action swaps `sort_order` with the neighbour (re-spacing 10, 20, 30 when equal). Disabled at the ends; `aria-label="Move Hero slide 2 up"`. `ReorderButtons` (client, small) keeps focus on the moved row's button. No drag and drop (a library, poor on phones and keyboards); product images keep their own drag plus arrows.

### 3.4 Toolbar (server, one client part), replaces `ProductFilters`, `OrderFilters`, `StockSearch`, `AuditFilters` and the search boxes on Customers, Coupons, Blocklist
```ts
type Filter = { name: string; label: string; options: { value: string; label: string }[]; value: string };
type ToolbarProps = { search?: { name: string; placeholder: string; value: string };
  filters?: Filter[]; sort?: Filter; total: number; noun: string; keep?: Record<string, string> };
```
- A plain `GET` form; everything is in the URL (`?q=&category=&stock=&sort=&page=`): works without JavaScript, Back restores it, staff can share links.
- `AutoSubmit` (client, a few lines) submits when a select changes; search submits on Enter. Any change resets `page`.
- Under it: "61 orders", active filters as removable chips (`X`) and **Clear all**.
- **Below 768 px:** the search box stays; filters and sort fold behind **Filters (2)** (`SlidersHorizontal`) and open under it (`FiltersToggle`); a select change applies at once.
- **Pager** (kept, restyled): "1–25 of 312", previous and next icon buttons. 25 per page everywhere.

### 3.5 Bulk actions (new, decided Oct 22: at launch)
```ts
type BulkAction = { label: string; action: ServerAction; icon?: LucideIcon; danger?: boolean; confirm?: ConfirmProps };
type BulkBarProps = { formId: string; noun: string; actions: BulkAction[] };
```
- The row checkboxes are plain inputs (`name="ids"`, `form={formId}`) of one form whose submit buttons are the bulk actions, so the server gets the ids with no client state. `BulkBar` (client, small): "Select all on this page" in the header checkbox (indeterminate when some), the count, and a bar that slides up from the bottom when anything is selected (Esc clears).
- Selection is **this page only** (at most 25 rows). The server action runs the existing database function **once per row** (each one checked and audited as today) and answers with a toast: "8 confirmed · 1 skipped: TT-48291 changed in the meantime".
- Where: **Orders** Confirm (Pending tab), Mark packed (Confirmed tab), Cancel with one shared reason (ConfirmDialog with the reason field); **Products** Remove, Restore; **Coupons** Enable, Disable. Not bulk: Shipped (each needs its own tracking number), price edits (after launch, `ADMIN.md` 4.6).

### 3.6 Edit views
**EditPage** (its own route): products, categories, orders, customers, content pages, one stock size.
```
+--------------------------------------------------------------+
| Products > Blue denim shirt                                  |
| Blue denim shirt                   (Live)  [View] [More v]   |
| Details | Sizes and stock | Images (4) | Filters | SEO       |  Tabs
| +--------------------------------------+  max 720 px         |
| | Basics                               |  FormSection        |
| | Name [______________]                |                     |
| | Price [____]  Old price [____]       |                     |
| +--------------------------------------+                     |
| +--------------------------------------+                     |
| | Description                          |                     |
| +--------------------------------------+                     |
+--------------------------------------------------------------+
| • Unsaved changes      Will create 4 SKUs  [Discard]  [Save] |  SaveBar, sticky
+--------------------------------------------------------------+
```
**EditPanel** (client shell, server-rendered children): small items: hero slides, home cards, brands, coupons, payment methods, delivery zones, blocklist entries, consignments, stock adjust, add category, add admin, the Shipped and Cancel forms. A panel from the right, 480 px (full screen below 640 px), opened by `?edit=<id>` or `?new=1`, so Back closes it and the server loads only that item; close goes to the same URL without it.
```ts
type FormSectionProps = { title: string; help?: string; children: React.ReactNode };
type SaveBarProps = { dirty: boolean; pending: boolean; saveLabel?: string; summary?: React.ReactNode; onDiscard?: () => void };
type EditPanelProps = { title: string; closeHref: string; children: React.ReactNode };
```
- `FormSection` (server): a card with an `<h2>` (or `<fieldset>`/`<legend>` for grouped inputs) and a help line.
- `SaveBar` (client, in `ActionForm`): "Unsaved changes" with a dot when dirty, **Discard** and **Save** (disabled while saving). `Ctrl/Cmd+S` saves. Delete or Remove never sits here; it is in the header's "More" with a ConfirmDialog.
- **Unsaved-changes warning** (`useUnsavedChanges`, client, `ActionForm guard`): dirty after an input, clean after a successful save or Discard. While dirty: `beforeunload`, and a capture-phase listener on in-app links, tabs and panel close that opens ConfirmDialog "Leave without saving? Your changes will be lost." (The App Router has no navigation block; browser Back is only covered on a full reload, accepted.)
- Errors sit next to the field (`aria-describedby`, `aria-invalid`), with a summary at the top of the form that takes focus; never only a toast.

### 3.7 Small pieces
| Component | Props | Replaces |
| --- | --- | --- |
| `EmptyState` (server) | `icon; title; text?; action?: { href; label }` | "No products found." lines |
| `Toaster` (client, in the shell) + `useToast()` | `toast({ tone: "success" \| "danger", text, undo?: ServerAction })` | `?saved=1` "Saved." and `FormMessage` success text |
| `ConfirmDialog` (client, on `Dialog`) | `title; body; confirmLabel; tone?: "danger"; typeToConfirm?: string; children?` (extra fields such as the cancel reason) | `window.confirm` in `ActionForm`, `DeleteButton`, `RemoveButton` |
| `ImageUploadField` (client, extended) | adds `preview`, `hint` (size from `DESIGN-TOKENS.md` 5), `onRemove`, progress, error | the current field (same pipeline) |
| `StatusBadge` (server) | `tone: "neutral" \| "success" \| "warning" \| "danger"; label; icon?` | coloured status text in lists |
| `MoreMenu` (native `popover`) | `label; items: RowAction[]` | rows of small buttons |
| `StatCard` (server) | `label; value; href?; delta?: { text; tone }; icon` | dashboard count links |
| Button styles in `classes.ts` | `primaryButtonClass`, `buttonClass`, `dangerButtonClass`, `dangerSolidButtonClass`, `ghostButtonClass`, `iconButtonClass`, `cardClass` | the old plain button strings |

- **Toast:** bottom-right (bottom-centre on phones, above any sticky bar), `z-index` 70, `role="status"`, 5 s (8 s with Undo), a close button, `CheckCircle2` or `AlertCircle`. After a redirect save the next page shows it from a one-time `?saved=1` that is then removed from the URL.
- **ConfirmDialog:** focus starts on **Cancel**; Esc cancels. `typeToConfirm` only for **Log out all admins** and deleting a filter group (it leaves every product).
- **StatusBadge (decided Oct 22: tinted):** pill, `text-xs` medium, `--radius-full`, a tinted background with **dark text** (`--color-text`) and a 6 px dot or icon in the tone colour. Always a text label. New tokens, added in PR 1 (`tokens.css` and `DESIGN-TOKENS.md` section 2, with these contrast rows):

| Token | Value | Dot / icon | Dark text on it |
| --- | --- | --- | --- |
| `--color-neutral-subtle` | `#eef0eb` | `--color-text-muted` | 12.2:1 |
| `--color-success-subtle` | `#e8f5d8` | `--color-success` | 12.3:1 |
| `--color-warning-subtle` | `#fdf0e3` | `--color-warning` | 12.5:1 |
| `--color-danger-subtle` | `#fdeceb` | `--color-danger` | 12.2:1 |

### 3.8 New-orders bar (decided Oct 22)
Common practice in admin and feed tools: **never reload or reorder a list under someone's finger**; tell them and let them choose. When the 30-second count rises while an orders list or the dashboard is open, a pill appears above the list: "2 new orders · Show" (`role="status"`). Tapping it refreshes the page (`router.refresh()`, back to the top). The tab counts, sidebar badge, title "(3)" and chime update by themselves as today.

### 3.9 Global search (new)
- In the top bar: "Search orders, phones, products, SKUs". `/` or `Ctrl/Cmd+K` focuses it. A plain `GET` form to `/admin/search?q=` (server page, `requireStaff()`).
- An exact order number (`TT-…`) or SKU jumps straight to that order or stock size. Otherwise the page shows grouped results, 5 each with "See all" into the area's own filtered list: **Orders** (number or phone), **Customers** (phone or name), **Products** (name or SKU). Uses the areas' existing queries; no new index planned (add one by migration only if it proves slow).

## 4. Screens

Every page keeps `await requireStaff()` (System Admin pages `requireStaff("system_admin")`) as its first line. Routes stay unless named here; old routes and parameters redirect (`/admin/delivery`, `/admin/coupons`, `/admin/coupons/[id]`, `/admin/payments`, `/admin/content` → Settings tabs; `?view=low` → `?tab=low`).

**Dashboard (`/admin`).** PageHeader "Dashboard", help "Today, Dhaka time". A row of StatCards (2 x 2 on phones, 5 across from 1280 px): **Sales today** (sum of orders placed today, cancelled ones left out, with "N orders" and the change against yesterday, decided Oct 22), New today, Unconfirmed, Awaiting payment check, Low-stock sizes; each count links to its filtered list. Under it a **Last 7 days** card: one plain CSS bar per day with the amount on hover and focus (no chart library), and the total. Then "Oldest unconfirmed" (5 DataList rows, "All unconfirmed orders") and the Order alerts card (`AlertSwitch`, `#alerts`). Sales come from selecting the totals of those days' orders and adding them on the server (a few hundred rows; no migration; an RPC later if volume grows).

**Orders (`/admin/orders`).** Tabs with counts: **Pending confirmation** (default, oldest first), Confirmed, Packed, Shipped, Delivered, Cancelled, Returned, All (others newest first, as today). Counts: one `count: "exact", head: true` query per tab in parallel (no migration). Toolbar: search number or phone; payment status, payment method, channel, date; sort newest or oldest. Columns: number + relative time, customer + phone, total, payment (method + badge), status badge, channel (hidden below `lg`). Bulk: section 3.5. New-orders bar: 3.8.

**Order detail (`/admin/orders/[number]`).** No tabs: everything needed to decide is on one page. Breadcrumbs Orders › TT-…; header with status and payment badges and Copy. Desktop two columns: **left** Items and totals, Status (the allowed moves as buttons; the chosen move opens its small form in place: courier + tracking for Shipped, the reason for Cancelled), Payment (TrxID, Mark paid / Reject / Record payment), History as a timeline; **right** Customer box (past orders, spent, cancel and return rate with a **danger badge at 40% or more**, decided Oct 22; other orders from this phone or IP in 24 h; blocked), Shipping with Copy phone (and the confirmation email outcome under it), Courier links, Admin note, Block. Phone: one column (Status, Customer, Items, Payment, Shipping, Courier, Note, History, Block) and a sticky bar with the main next move (**Confirm order**) and the rest in "More". Returned keeps the per-line Restock or Damaged choice in an EditPanel.

**Customers (`/admin/customers`).** Toolbar: search phone or name; Blocked filter; sort last order (default), total spent, orders. Columns: name + phone, orders, total spent, cancel and return rate (danger badge at 40% or more), last order, Blocked badge. Detail (EditPage): StatCards, their orders (DataList), staff note, block or unblock, courier links. Header link **Phone numbers (N)** → `/admin/customers/phone-requests`: the open phone change requests as cards (Approve / Reject with a note), then, for System Admins only, **Release a phone number** (Toolbar search by phone, email or name; result cards with a danger **Release phone** button and a ConfirmDialog with a required reason; `ADMIN.md` 4.4).

**Blocklist (`/admin/blocklist`).** Tabs All, Phones, IPs. Columns: value (Copy), reason, added by, when. Row action Remove (ConfirmDialog). **Block a number or IP** in an EditPanel. The Block buttons on orders and customers stay.

**Products (`/admin/products`).** Primary action **New product**. Toolbar: search name or SKU; category (grouped by parent), status (Live, Removed, All), stock (All, Out of stock, Low stock, Upcoming); sort newest (default), name, price. Columns: thumbnail, name + code and sizes, category, price, stock badge (warning-tint **Upcoming** replaces it for an upcoming product), status badge. Row actions Edit; More: Adjust stock, View in shop, Remove or Restore. Bulk Remove and Restore. Out of stock uses `products.in_stock`; Low stock an inner join on `variants` against the threshold (no migration).

**Product edit (`/admin/products/[id]`, `/new`).** One form, one Save (`FormTabs`, 3.2). Header: name, Live or Removed badge, **View in shop**, More: Remove or Restore. Tabs:
- **Details:** new products first get the identity fields (category, style new or existing, colour, size set); existing ones show them read-only, "locked after creation". Then name, price (labelled "Expected price" while Upcoming is ticked), old price, the **Upcoming** checkbox and, under it while ticked, **Show the price in the shop**, brand, description, specifications.
- **Sizes and stock:** new: sizes with opening stock and the consignment. Existing: each size with SKU (Copy), current stock (read-only) and On/Off; add a size; "Change stock" opens the Stock screen for that size.
- **Images:** 1 to 5 tiles with previews, arrows and drag, "Main" and "Hover" labels; the size chart override.
- **Filters:** the subcategory's groups as checkbox sets. **SEO:** title and description with character counts and a search-result preview (plain text, no request).
- The Save bar shows "Will create 4 SKUs" (opens the list). After a new product's save: its edit page with a toast.

**Stock (`/admin/stock`).** Tabs **All sizes** (search SKU or product), **Low stock** (count in the tab), **Consignments**. Columns: thumbnail, product + size, SKU (Copy), stock (right-aligned, warning badge when low). **Adjust** opens an EditPanel with `AdjustForm` and the last 10 movements; "Full history" goes to `/admin/stock/[id]`. Consignments: number, date, origin, units in; **New consignment** in an EditPanel.

**Categories (`/admin/categories`).** One tree, not paginated: top-level rows with subcategories indented (and a `ChevronRight` toggle to fold), each with name, slug, products count, Shown or Hidden badge, up/down among siblings, Edit (no fold toggle: the tree stays short). **Add category** in an EditPanel (parent chosen there). Edit (EditPage) tabs: **Details** (name, slug, group label, intro with counter, SEO title, size chart image, shown, read-only codes); for categories that hold products **Size sets** (first is the default, reorder) and **Filters** (groups as cards with their options; add, rename, reorder; delete with type-to-confirm). Parents show "Size sets and filters are set on each subcategory" instead.

**Home content (`/admin/home`).** Tabs, each a list with thumbnails, Shown or Hidden badge, up/down, Edit and New in an EditPanel:
- **Hero slides:** desktop and mobile thumbnails, alt text, link. Slides past the first 6 shown get a neutral "Not shown (over 6)" badge. The slide panel shows each image uncropped with its pixel size, a focal point (click or drag the dot, or type X and Y), and a crop preview in laptop 16:10, wide 21:9, tablet 4:3 and phone 9:19.5 frames that uses the shop's object-position (LANDING.md 2).
- **Hero settings:** one small form (autoplay, seconds per slide, navbar text dark or light) with a Save bar.
- **Category cards:** image, label, target category; help "Desktop shows 12, phones the first 6".
- **Brands:** logo, name, Active, "Used by N products" (a used brand cannot be deleted: Switch off instead).
- A muted line: New Arrival and the Men and Women sections fill themselves from products (`LANDING.md` 4 and 6).

**Settings (`/admin/settings`, decided Oct 22: one page).** Tabs (icons in brackets):
- **General** (`SlidersHorizontal`): one form with four FormSections and one Save bar (saves only changed rows, as today): **Orders** (orders per phone and per IP per day, max quantity per item, unpaid-order expiry), **Stock** (low-stock threshold), **Protection** (failed lookups, wrong coupon codes, payment submissions, bot check at checkout), **Email** (order confirmation email on or off). The section goes into `SETTINGS` in `settings/schemas.ts` as a `group` field.
- **Delivery** (`Truck`): the two zones as a list (name, charge, free over; Edit in an EditPanel), then a **Dhaka city thanas** card: search, Select all and Clear, checkboxes in two columns from 768 px, "18 of 50 ticked", Save bar.
- **Payments** (`Wallet`): methods list: label, On or Off badge, warning badge "Placeholder details" while the instructions still hold them; Edit in an EditPanel (order stays a number field: methods are keyed by code). Turning off the last method shows the server's message inline.
- **Coupons** (`TicketPercent`): Toolbar search and a status filter (Active default, Scheduled, Expired, Disabled, All). Columns: code (Copy), discount, dates, uses / cap, status badge. Edit and **New coupon** in an EditPanel (`?tab=coupons&edit=`); bulk Enable and Disable.
- **Content pages** (`FileText`, decided Oct 22: moved here, no preview): the six fixed pages: title, shop path (`ExternalLink`), badge **Live**, **Draft** or **Not written**, last saved (`content_pages.updated_at`). Edit goes to `/admin/settings/content/[slug]` (EditPage, breadcrumbs Settings › Content pages): title, Markdown text (monospace, tall, word count), a collapsible "Formatting help" card (today's text), **Published** as a switch under the text, saved with the Save bar.
- The code stays in the `delivery/`, `payments/`, `coupons/`, `content/` and `settings/` feature folders; the Settings page only composes them.

**Staff (`/admin/users`, System Admin).** Columns: name + email, role badge, 2FA badge (On, Not set up), Active or Deactivated badge. Row More: Log out, Send password reset link, Reset 2FA, Deactivate or Reactivate, each with a ConfirmDialog; hidden where the database refuses it (System Admins). Header: **Add admin** (EditPanel) and **Log out all admins** (type-to-confirm). Until Brevo, Add admin and the reset link are disabled with "Email is not set up yet: create staff in the Supabase dashboard" (`ADMIN.md` 4.12).

**Audit log (`/admin/audit`, System Admin).** Toolbar: person (email), action type, from and to dates. Columns: time, person, action label, what (table and row). Each row expands (`<details>`) to the changed fields, old and new side by side (stacked on phones). Failed logins carry a danger badge.

**Change password (`/admin/password`).** From the staff menu; one FormSection.

## 5. Rules
- **Tokens only** (`DESIGN-TOKENS.md`); the new layout variables (2.4) and badge tints (3.7) land in `tokens.css` and the tokens doc in PR 1.
- **Icons:** `lucide-react` only, by name; `aria-hidden` next to text; icon-only buttons have an `aria-label`.
- **No UI kit, headless library, chart, drag-and-drop or animation library** (rule 12). Native `<dialog>`, `popover`, `<details>`, forms and links do the work.
- **Server components by default.** Client parts stay small: `FormTabs`, `SaveBar`, `useUnsavedChanges`, `EditPanel` shell, `ConfirmDialog`, `Toaster`, `AutoSubmit`, `ReorderButtons`, `BulkBar`, `ImageUploadField`, the search shortcut, plus the existing alerts and product form parts.
- **Logic and looks apart** (rule 4): queries, actions and Zod schemas stay in each area's `server/` and `schemas.ts`.
- **Keyboard and screen readers:** Skip to content; visible focus (2 px `--color-text` outline, 2 px offset) everywhere; tab order sidebar, top bar, page; one `<h1>` per page and `<h2>` per section; dialogs trap focus and return it; link tabs use `aria-current`, form tabs `role="tablist"` with arrow keys; tables have captions and column headers; every input and checkbox has a label ("Select TT-48291"); toasts `role="status"`, errors `role="alert"`; never colour alone; reduced motion removes slides and fades.
- **Security unchanged:** every page and action starts with `requireStaff()`; `guard-coverage.test.ts` covers the new routes (`/admin/search`, `/admin/settings/content/[slug]`) and actions (reorder, bulk). Bulk actions accept at most 25 ids, validated with Zod, and call the same database functions as single rows. URL parameters are parsed with Zod.
- **Speed:** lists select only the columns they show; tabs load only their data; thumbnails use the 400 px file, `loading="lazy"`, fixed size; `loading.tsx` skeletons on every route.
- **Database: no change needed.** Tab counts are parallel head counts; out of stock uses `products.in_stock`, low stock an inner join; sales totals are summed on the server; reorder swaps `sort_order` with two updates in one server action (audited by the existing triggers); bulk loops the existing functions; "last saved" uses `content_pages.updated_at`. Possible later migrations, not planned: an `admin_order_counts()` or sales-summary function if those queries prove slow, and a search index if global search does.

## 6. What moves where
| Today | After |
| --- | --- |
| Group names look like links; name and Log out at the sidebar bottom | Green headings, indented icon links, grey current page with a green bar, staff menu and search in the top bar |
| Store: six links | Home content and Settings (General, Delivery, Payments, Coupons, Content pages) |
| Home content: every form open on one page | Four tabs, lists with thumbnails, one item at a time in a side panel |
| Content pages: six forms on one page | A Settings tab listing the six, one edit page each |
| Payments, Delivery zones: one form per row | Lists with side-panel edit |
| Product form: one long form | Same single save, five tabs with error dots |
| Categories edit: everything stacked | Three tabs |
| Stock: three routes linked by text | Three tabs, Adjust in a side panel |
| Orders: a row of selects | Status tabs with counts, Toolbar, bulk Confirm / Pack / Cancel |
| Dashboard: four counts | Sales today, 7-day bars, counts, oldest unconfirmed |
| `window.confirm`, "Saved." lines | ConfirmDialog, toasts with Undo |

## 7. Build plan (three PRs, each usable on its own)
1. **`feat/admin-shell`: shell and shared parts.** Sidebar, drawer, top bar with staff menu (search box comes in PR 3), skip link, new tokens, `sectionFor` (+ test), every component in section 3 except `BulkBar` and `FormTabs` (built in PR 2 with their first screen) and `StatCard` (PR 3), `loading.tsx` skeletons. Filter groups and options keep their order numbers in PR 2 (no up/down yet). `ActionForm` switches to ConfirmDialog and toasts, so **every existing screen** gets the new shell, confirms and toasts at once. Full pattern on two small screens as the reference: **Blocklist** and **Staff**.
2. **`feat/admin-catalog`: Products, Stock, Categories.** Products Toolbar, DataList and bulk Remove/Restore; product edit in FormTabs; Stock tabs and Adjust panel; Categories tree with reorder and edit tabs.
3. **Split in two (Oct 23, to keep each session small).** **3a `feat/admin-sales-store`:** Dashboard, Orders (tabs, bulk, new-orders bar), order detail with the phone action bar, Customers, Audit log. **3b:** Home content tabs, the Settings page with its five tabs and the content page route (old routes redirect), global search. The original list: Dashboard with sales, Orders tabs, bulk and new-orders bar, order detail with the phone action bar, Customers, Home content tabs, the Settings page with its five tabs and the content page route (old routes redirect), Audit log, global search.

Each PR updates the touched READMEs and `src/features/admin/README.md`, runs `npm test`, `typecheck`, `build` and `check:admin-auth`, and is checked at 360 px before merging. Bulk actions, search and the 7-day chart were added on Oct 22 with five build days left: if time runs short, cut in this order (each can follow after launch): global search, 7-day bars, bulk Cancel, Undo in toasts. Orders and Dashboard go first in PR 3.

## 8. Decisions (Oct 22, owner)
Headings in `--color-accent-text`; current page light grey with a green bar; one Settings page with Delivery, Payments, Coupons and Content pages as tabs; no Markdown preview; Sales today on the dashboard; risk badge at 40%; tinted badges; bulk actions at launch; new orders shown with a "Show" bar, never an automatic reload. Sales today counts every order placed today except cancelled ones (unpaid and undelivered included). Bulk Cancel is allowed for Admins with one shared reason.

No open questions.

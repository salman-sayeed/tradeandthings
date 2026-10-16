# SKU Reference

Last updated: 2026-10-10. **Format v1.** This is the single reference for every code used in a SKU. Read `CLAUDE.md` and `docs/SPEC.md` first.

## 1. Who creates SKUs

- **The ERP creates items** and writes them to the database. **The website only reads them.**
- Until the ERP exists, the **admin product form** (`ADMIN.md` section 4.6) creates products. It builds the SKU from the picks below and follows exactly the same rules. When the ERP takes over, the same rules apply and the admin form is switched off (one owner at a time, `SPEC.md` section 11).
- Because the ERP writes straight to the database, **the database enforces the format and uniqueness** (section 7). A malformed SKU is rejected no matter who writes it.
- The inventory and database design may refine details of this format. If so, the change is documented here and applied as a migration. **SKUs that already exist in orders never change.**

## 2. Structure

`CC-SSS-NNN-COL-SIZE`

| Segment | Length | Meaning | Source |
| --- | --- | --- | --- |
| `CC` | 2 letters | Category | Table 5.1 |
| `SSS` | 3 letters | Subcategory. `GEN` when the category has no subcategories | Table 5.2 |
| `NNN` | 3 digits (grows to 4 after 999) | Style number: one design. Starts at 101, never starts with 0 | Counter per category + subcategory |
| `COL` | 3 letters | Colour. `NON` when the item has no colour | Table 5.3 |
| `SIZE` | 1 to 4 characters | Size label exactly as the customer sees it. `OS` for one-size or no size | Table 5.4 |

Three levels come from the same string:

| Level | Example | Meaning | Used for |
| --- | --- | --- | --- |
| **Style code** | `MN-PNJ-101` | One design, in any colour | Grouping the colours of one design |
| **Product code** | `MN-PNJ-101-RED` | One colour. This is one **product** on the website | Page before a size is chosen; Meta catalog item group |
| **Variant SKU** | `MN-PNJ-101-RED-M` | One size. This is one **variant** | **Stock, orders, ERP, WhatsApp message** |

Reading `MN-PNJ-101-RED-M`: Men, Punjabi, style 101, Red, size M.

## 3. Rules

1. Only uppercase letters `A-Z`, digits `0-9` and hyphens. No spaces, no other symbols.
2. **Parse by hyphen, never by character position.** The size segment is the last one and can be any length (`S`, `XXL`, `3XL`, `42`).
3. **Never zero-pad numbers.** Spreadsheets turn "08" into 8. Style numbers start at 101 for the same reason. Sizes are written as `8`, never `08`.
4. A SKU is an **identifier, not a classification.** It never changes after creation, even if the product is moved to another category. To fix a mistake, soft-delete the item and create a new one (only possible while it has no orders).
5. **One SKU = one sellable item.** Two units of the same item share one SKU (stock quantity 2). Different designs never share a SKU (section 4).
6. Every variant has the same 5 segments. A product with no sizes has a single variant with `OS`. A product with no colour uses `NON`. A category with no subcategories uses `GEN`.
7. The size segment must be one of the labels in the product's size set (table 5.4).
8. New categories, subcategories and colours get a **unique code when they are created**. Codes are locked once an item uses them. Add new codes to this file in the same change.
9. A SKU never contains information that can change (price, stock, season, supplier).

## 4. When is it the same SKU? (stock deduction)

| Situation | SKU result |
| --- | --- |
| Two units of the same shirt (same design, colour, size) | **Same SKU.** Stock is 2. Selling one makes it 1 |
| The same shirt in size M instead of XL | Different SKU: `...-M` vs `...-XL` |
| Another green men's formal shirt, different design, both XL | **Different style number:** `MN-FSH-101-GRN-XL` and `MN-FSH-102-GRN-XL` |
| The same design in red | `MN-FSH-101-RED-XL`. A new product with the same style code `MN-FSH-101` |

Rule of thumb: if the customer would be happy to receive either unit, it is the same SKU. If they would notice a difference (design, fabric, cut), it needs a different style number. Batches, cost and supplier are the ERP's concern (batch tracking), not part of the SKU. If two batches differ in what the customer receives, give them different style numbers.

## 5. Code tables

### 5.1 Categories

| Category | Code |
| --- | --- |
| Men | `MN` |
| Women | `WM` |
| Jewellery | `JW` |
| Cosmetics | `CS` |
| Footwear | `FT` |
| Bags | `BG` |
| Gadgets | `GD` |

### 5.2 Complete prefix table: every category and subcategory

The **prefix** is the first two segments. The size sets column says which size labels are allowed (first is the default; table 5.4). The example is `prefix-style-colour-size`.

| Category | Subcategory | Prefix | Size sets | Example SKU |
| --- | --- | --- | --- | --- |
| Men | Formal Shirt | `MN-FSH` | LETTER | `MN-FSH-101-WHT-M` |
| Men | Casual Shirt | `MN-CSH` | LETTER | `MN-CSH-101-BLU-L` |
| Men | Polo Tshirt | `MN-PLO` | LETTER | `MN-PLO-101-NVY-XL` |
| Men | Regular Tshirt | `MN-TSH` | LETTER | `MN-TSH-101-BLK-M` |
| Men | Formal Pants | `MN-FPN` | WAIST | `MN-FPN-101-BLK-32` |
| Men | Casual Pants | `MN-CPN` | WAIST | `MN-CPN-101-BGE-34` |
| Men | Joggers & Trousers | `MN-JTR` | LETTER, WAIST | `MN-JTR-101-GRY-L` |
| Men | Punjabi | `MN-PNJ` | LETTER | `MN-PNJ-101-RED-XL` |
| Men | Suits | `MN-SUT` | LETTER | `MN-SUT-101-NVY-L` |
| Men | Waist Coats | `MN-WCT` | LETTER | `MN-WCT-101-BLK-M` |
| Women | Kurti | `WM-KRT` | LETTER, FREE | `WM-KRT-101-PNK-M` |
| Women | Saree | `WM-SAR` | FREE | `WM-SAR-101-GRN-OS` |
| Women | Shirt | `WM-SHT` | LETTER | `WM-SHT-101-WHT-S` |
| Women | Pant | `WM-PNT` | WAIST, LETTER | `WM-PNT-101-BLK-30` |
| Women | Suits | `WM-SUT` | LETTER, FREE | `WM-SUT-101-MRN-M` |
| Women | Joggers & Trousers | `WM-JTR` | LETTER, WAIST | `WM-JTR-101-GRY-S` |
| Footwear | Men Formal Shoes | `FT-MFS` | SHOE | `FT-MFS-101-BLK-42` |
| Footwear | Men Running Shoes | `FT-MRS` | SHOE | `FT-MRS-101-WHT-43` |
| Footwear | Men Casual Shoes | `FT-MCS` | SHOE | `FT-MCS-101-BRN-41` |
| Footwear | Men Sandals | `FT-MSD` | SHOE | `FT-MSD-101-BLK-44` |
| Footwear | Women Formal Shoes | `FT-WFS` | SHOE | `FT-WFS-101-BLK-38` |
| Footwear | Women Running Shoes | `FT-WRS` | SHOE | `FT-WRS-101-PNK-39` |
| Footwear | Women Casual Shoes | `FT-WCS` | SHOE | `FT-WCS-101-WHT-37` |
| Footwear | Women Sandals | `FT-WSD` | SHOE | `FT-WSD-101-GLD-38` |
| Jewellery | none | `JW-GEN` | FREE | `JW-GEN-101-GLD-OS` |
| Cosmetics | none | `CS-GEN` | FREE | `CS-GEN-101-NON-OS` |
| Bags | none | `BG-GEN` | FREE | `BG-GEN-101-BLK-OS` |
| Gadgets | none | `GD-GEN` | FREE | `GD-GEN-101-BLK-OS` |

Subcategory codes `SUT` and `JTR` appear under both Men and Women. That is fine, because the category code in front makes every prefix unique.

### 5.3 Colours

Colours are a data table, so admins or the ERP can add more. Codes are 3 letters and unique.

| Colour | Code | Colour | Code | Colour | Code |
| --- | --- | --- | --- | --- | --- |
| Black | `BLK` | Green | `GRN` | Grey | `GRY` |
| White | `WHT` | Olive | `OLV` | Beige | `BGE` |
| Red | `RED` | Yellow | `YLW` | Cream | `CRM` |
| Blue | `BLU` | Orange | `ORG` | Gold | `GLD` |
| Navy | `NVY` | Pink | `PNK` | Silver | `SLV` |
| Sky Blue | `SKY` | Purple | `PRP` | Multicolour | `MLT` |
| Maroon | `MRN` | Brown | `BRN` | No colour | `NON` |

### 5.4 Size sets

A size set is an ordered list of size labels. A product uses **one** set. The label in the SKU is the label shown to customers.

| Set | Labels (in order) | Used for |
| --- | --- | --- |
| `LETTER` | `XS`, `S`, `M`, `L`, `XL`, `XXL`, `3XL` | Shirts, T-shirts, Punjabi, suits, kurti, joggers |
| `WAIST` | `26`, `28`, `30`, `32`, `34`, `36`, `38`, `40`, `42` (inches, steps of 2) | Pants and trousers |
| `SHOE` | `35` to `47`, **EU sizing** | All footwear |
| `FREE` | `OS` | Sarees, jewellery, cosmetics, bags, gadgets, anything with no sizes |

A product lists only the sizes it actually has. Odd waist sizes or other sets (ring size, necklace length, chest in inches) can be added later as data, with no code change.

### 5.5 Shoe sizes: EU is the single standard

Shops in Bangladesh mix EU, UK, US and JP sizes, so the system picks **one**: **EU** (35 to 47).
- EU numbers do not overlap UK or US numbers in the ranges people buy (EU 38 to 46 versus UK 5 to 12), so a number alone tells you which system it is.
- The **size chart image** for each footwear subcategory must show the conversion to UK and US and the **foot length in cm**, because foot length is the one measure nobody argues about.
- If shoes arrive in stock labelled UK, whoever enters them converts to EU at entry. Put a small conversion card at the entry desk.

## 6. Where a SKU appears

| Place | Shows |
| --- | --- |
| Product page, before a size is chosen | Product code (`MN-PNJ-101-RED`) in gray |
| Product page, after a size is chosen, or when the product has a single variant | Variant SKU |
| Cart and order lines | Variant SKU (copied onto the order item with name and price) |
| WhatsApp order message | Variant SKU or product code |
| Admin screens and search | Variant SKU. Search inside a category matches SKU |
| Meta product catalog (later) | Item id = variant SKU, item group id = product code |
| ERP | Variant SKU is the key it adopts. The ERP adds batches, costs and locations in its own tables |

## 7. What the database enforces

- `sku` is unique and not null, with a format check: `^[A-Z]{2}-[A-Z]{3}-[1-9][0-9]{2,}-[A-Z]{3}-[A-Z0-9]{1,4}$`
- A database function checks that the segments agree with the item: category code and subcategory code match the product's category, the colour code is in the colours table, and the size is a label of the product's size set. The website and the ERP both write through it.
- `style_code` (the first three segments) and `product_code` (the first four) are stored and indexed for grouping.
- Reference tables hold the category and subcategory codes, the colours, and the size sets with their labels. This file is the human copy of those tables.
- The ERP uses a limited database role. It cannot disable these checks.

## 8. Admin entry (until the ERP exists)

One plain form, no wizards (`ADMIN.md` section 4.6).
- Fields: category, subcategory, colour, size set, which sizes exist and their stock, style (**New style** by default, or pick an existing style number in that subcategory to add another colour of the same design).
- The next style number comes from a counter updated inside a database transaction, so two admins can never get the same number.
- The form shows the SKUs it will create before saving.

## 9. Open items

- [ ] Confirm the shoe size standard is EU, and who converts at entry.
- [ ] Confirm the allowed size sets in table 5.2 (for example, whether Punjabi and suits are stocked by letter or by chest number).
- [ ] Review the colour list. Remove or add before the first products are created.
- [ ] Confirm that Saree and other unstitched items use `OS`.

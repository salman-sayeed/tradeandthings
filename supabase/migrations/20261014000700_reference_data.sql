-- Reference data needed in every environment, production included (the seed file is dev only).
-- Sources: docs/SKU.md section 5 (codes, size sets, colours), docs/SPEC.md section 7 (category
-- tree, navbar order), docs/layouts/CHECKOUT.md sections 5 and 6 (zones, payment methods).
-- Values marked PLACEHOLDER must be replaced through the admin before launch (SPEC section 18).

insert into public.roles (code, name, description, is_system) values
  ('system_admin', 'System Admin', 'Developers. Everything, plus staff, roles, payment details, settings, audit log. Cannot be removed.', true),
  ('admin', 'Admin', 'Runs the shop: products, stock, orders, payments, content, coupons, delivery.', false);

insert into public.reserved_slugs (slug) values
  ('admin'),('api'),('cart'),('checkout'),('login'),('register'),('account'),('search'),('product'),
  ('order'),('track-order'),('forgot-password'),('reset-password'),('complete-profile'),('auth'),
  ('about'),('contact'),('terms'),('privacy'),('return-refund'),('payment-shipping'),('faq'),
  ('sitemap.xml'),('robots.txt');

insert into public.size_sets (code, name) values
  ('LETTER', 'Letter sizes'), ('WAIST', 'Waist sizes'), ('SHOE', 'Shoe sizes (EU)'), ('FREE', 'One size');

insert into public.size_labels (size_set, label, sort_order) values
  ('LETTER','XS',1),('LETTER','S',2),('LETTER','M',3),('LETTER','L',4),('LETTER','XL',5),('LETTER','XXL',6),('LETTER','3XL',7),
  ('FREE','OS',1);
insert into public.size_labels (size_set, label, sort_order)
  select 'WAIST', w::text, w from generate_series(26, 42, 2) w;
insert into public.size_labels (size_set, label, sort_order)
  select 'SHOE', s::text, s from generate_series(35, 47) s;

insert into public.colours (code, name, sort_order) values
  ('BLK','Black',1),('WHT','White',2),('RED','Red',3),('BLU','Blue',4),('NVY','Navy',5),('SKY','Sky Blue',6),
  ('MRN','Maroon',7),('GRN','Green',8),('OLV','Olive',9),('YLW','Yellow',10),('ORG','Orange',11),('PNK','Pink',12),
  ('PRP','Purple',13),('BRN','Brown',14),('GRY','Grey',15),('BGE','Beige',16),('CRM','Cream',17),('GLD','Gold',18),
  ('SLV','Silver',19),('MLT','Multicolour',20),('NON','No colour',99);

-- Category tree (navbar order) with SKU codes and allowed size sets
insert into public.categories (name, slug, code, sort_order) values ('Men', 'men', 'MN', 10);
insert into public.categories (parent_id, name, slug, code, group_label, sort_order) select id, 'Formal Shirt', 'formal-shirt', 'FSH', null, 10 from public.categories where parent_id is null and code = 'MN';
insert into public.category_size_sets (category_id, size_set, sort_order) select c.id, 'LETTER', 0 from public.categories c join public.categories t on t.id = c.parent_id where t.code = 'MN' and c.code = 'FSH';
insert into public.categories (parent_id, name, slug, code, group_label, sort_order) select id, 'Casual Shirt', 'casual-shirt', 'CSH', null, 20 from public.categories where parent_id is null and code = 'MN';
insert into public.category_size_sets (category_id, size_set, sort_order) select c.id, 'LETTER', 0 from public.categories c join public.categories t on t.id = c.parent_id where t.code = 'MN' and c.code = 'CSH';
insert into public.categories (parent_id, name, slug, code, group_label, sort_order) select id, 'Polo Tshirt', 'polo-tshirt', 'PLO', null, 30 from public.categories where parent_id is null and code = 'MN';
insert into public.category_size_sets (category_id, size_set, sort_order) select c.id, 'LETTER', 0 from public.categories c join public.categories t on t.id = c.parent_id where t.code = 'MN' and c.code = 'PLO';
insert into public.categories (parent_id, name, slug, code, group_label, sort_order) select id, 'Regular Tshirt', 'regular-tshirt', 'TSH', null, 40 from public.categories where parent_id is null and code = 'MN';
insert into public.category_size_sets (category_id, size_set, sort_order) select c.id, 'LETTER', 0 from public.categories c join public.categories t on t.id = c.parent_id where t.code = 'MN' and c.code = 'TSH';
insert into public.categories (parent_id, name, slug, code, group_label, sort_order) select id, 'Formal Pants', 'formal-pants', 'FPN', null, 50 from public.categories where parent_id is null and code = 'MN';
insert into public.category_size_sets (category_id, size_set, sort_order) select c.id, 'WAIST', 0 from public.categories c join public.categories t on t.id = c.parent_id where t.code = 'MN' and c.code = 'FPN';
insert into public.categories (parent_id, name, slug, code, group_label, sort_order) select id, 'Casual Pants', 'casual-pants', 'CPN', null, 60 from public.categories where parent_id is null and code = 'MN';
insert into public.category_size_sets (category_id, size_set, sort_order) select c.id, 'WAIST', 0 from public.categories c join public.categories t on t.id = c.parent_id where t.code = 'MN' and c.code = 'CPN';
insert into public.categories (parent_id, name, slug, code, group_label, sort_order) select id, 'Joggers & Trousers', 'joggers-trousers', 'JTR', null, 70 from public.categories where parent_id is null and code = 'MN';
insert into public.category_size_sets (category_id, size_set, sort_order) select c.id, 'LETTER', 0 from public.categories c join public.categories t on t.id = c.parent_id where t.code = 'MN' and c.code = 'JTR';
insert into public.category_size_sets (category_id, size_set, sort_order) select c.id, 'WAIST', 1 from public.categories c join public.categories t on t.id = c.parent_id where t.code = 'MN' and c.code = 'JTR';
insert into public.categories (parent_id, name, slug, code, group_label, sort_order) select id, 'Punjabi', 'punjabi', 'PNJ', null, 80 from public.categories where parent_id is null and code = 'MN';
insert into public.category_size_sets (category_id, size_set, sort_order) select c.id, 'LETTER', 0 from public.categories c join public.categories t on t.id = c.parent_id where t.code = 'MN' and c.code = 'PNJ';
insert into public.categories (parent_id, name, slug, code, group_label, sort_order) select id, 'Suits', 'suits', 'SUT', null, 90 from public.categories where parent_id is null and code = 'MN';
insert into public.category_size_sets (category_id, size_set, sort_order) select c.id, 'LETTER', 0 from public.categories c join public.categories t on t.id = c.parent_id where t.code = 'MN' and c.code = 'SUT';
insert into public.categories (parent_id, name, slug, code, group_label, sort_order) select id, 'Waist Coats', 'waist-coats', 'WCT', null, 100 from public.categories where parent_id is null and code = 'MN';
insert into public.category_size_sets (category_id, size_set, sort_order) select c.id, 'LETTER', 0 from public.categories c join public.categories t on t.id = c.parent_id where t.code = 'MN' and c.code = 'WCT';
insert into public.categories (name, slug, code, sort_order) values ('Women', 'women', 'WM', 20);
insert into public.categories (parent_id, name, slug, code, group_label, sort_order) select id, 'Kurti', 'kurti', 'KRT', null, 10 from public.categories where parent_id is null and code = 'WM';
insert into public.category_size_sets (category_id, size_set, sort_order) select c.id, 'LETTER', 0 from public.categories c join public.categories t on t.id = c.parent_id where t.code = 'WM' and c.code = 'KRT';
insert into public.category_size_sets (category_id, size_set, sort_order) select c.id, 'FREE', 1 from public.categories c join public.categories t on t.id = c.parent_id where t.code = 'WM' and c.code = 'KRT';
insert into public.categories (parent_id, name, slug, code, group_label, sort_order) select id, 'Saree', 'saree', 'SAR', null, 20 from public.categories where parent_id is null and code = 'WM';
insert into public.category_size_sets (category_id, size_set, sort_order) select c.id, 'FREE', 0 from public.categories c join public.categories t on t.id = c.parent_id where t.code = 'WM' and c.code = 'SAR';
insert into public.categories (parent_id, name, slug, code, group_label, sort_order) select id, 'Shirt', 'shirt', 'SHT', null, 30 from public.categories where parent_id is null and code = 'WM';
insert into public.category_size_sets (category_id, size_set, sort_order) select c.id, 'LETTER', 0 from public.categories c join public.categories t on t.id = c.parent_id where t.code = 'WM' and c.code = 'SHT';
insert into public.categories (parent_id, name, slug, code, group_label, sort_order) select id, 'Pant', 'pant', 'PNT', null, 40 from public.categories where parent_id is null and code = 'WM';
insert into public.category_size_sets (category_id, size_set, sort_order) select c.id, 'WAIST', 0 from public.categories c join public.categories t on t.id = c.parent_id where t.code = 'WM' and c.code = 'PNT';
insert into public.category_size_sets (category_id, size_set, sort_order) select c.id, 'LETTER', 1 from public.categories c join public.categories t on t.id = c.parent_id where t.code = 'WM' and c.code = 'PNT';
insert into public.categories (parent_id, name, slug, code, group_label, sort_order) select id, 'Suits', 'suits', 'SUT', null, 50 from public.categories where parent_id is null and code = 'WM';
insert into public.category_size_sets (category_id, size_set, sort_order) select c.id, 'LETTER', 0 from public.categories c join public.categories t on t.id = c.parent_id where t.code = 'WM' and c.code = 'SUT';
insert into public.category_size_sets (category_id, size_set, sort_order) select c.id, 'FREE', 1 from public.categories c join public.categories t on t.id = c.parent_id where t.code = 'WM' and c.code = 'SUT';
insert into public.categories (parent_id, name, slug, code, group_label, sort_order) select id, 'Joggers & Trousers', 'joggers-trousers', 'JTR', null, 60 from public.categories where parent_id is null and code = 'WM';
insert into public.category_size_sets (category_id, size_set, sort_order) select c.id, 'LETTER', 0 from public.categories c join public.categories t on t.id = c.parent_id where t.code = 'WM' and c.code = 'JTR';
insert into public.category_size_sets (category_id, size_set, sort_order) select c.id, 'WAIST', 1 from public.categories c join public.categories t on t.id = c.parent_id where t.code = 'WM' and c.code = 'JTR';
insert into public.categories (name, slug, code, sort_order) values ('Jewellery', 'jewellery', 'JW', 30);
insert into public.category_size_sets (category_id, size_set, sort_order) select id, 'FREE', 0 from public.categories where parent_id is null and code = 'JW';
insert into public.categories (name, slug, code, sort_order) values ('Cosmetics', 'cosmetics', 'CS', 40);
insert into public.category_size_sets (category_id, size_set, sort_order) select id, 'FREE', 0 from public.categories where parent_id is null and code = 'CS';
insert into public.categories (name, slug, code, sort_order) values ('Footwear', 'footwear', 'FT', 50);
insert into public.categories (parent_id, name, slug, code, group_label, sort_order) select id, 'Men Formal Shoes', 'men-formal-shoes', 'MFS', 'Men', 10 from public.categories where parent_id is null and code = 'FT';
insert into public.category_size_sets (category_id, size_set, sort_order) select c.id, 'SHOE', 0 from public.categories c join public.categories t on t.id = c.parent_id where t.code = 'FT' and c.code = 'MFS';
insert into public.categories (parent_id, name, slug, code, group_label, sort_order) select id, 'Men Running Shoes', 'men-running-shoes', 'MRS', 'Men', 20 from public.categories where parent_id is null and code = 'FT';
insert into public.category_size_sets (category_id, size_set, sort_order) select c.id, 'SHOE', 0 from public.categories c join public.categories t on t.id = c.parent_id where t.code = 'FT' and c.code = 'MRS';
insert into public.categories (parent_id, name, slug, code, group_label, sort_order) select id, 'Men Casual Shoes', 'men-casual-shoes', 'MCS', 'Men', 30 from public.categories where parent_id is null and code = 'FT';
insert into public.category_size_sets (category_id, size_set, sort_order) select c.id, 'SHOE', 0 from public.categories c join public.categories t on t.id = c.parent_id where t.code = 'FT' and c.code = 'MCS';
insert into public.categories (parent_id, name, slug, code, group_label, sort_order) select id, 'Men Sandals', 'men-sandals', 'MSD', 'Men', 40 from public.categories where parent_id is null and code = 'FT';
insert into public.category_size_sets (category_id, size_set, sort_order) select c.id, 'SHOE', 0 from public.categories c join public.categories t on t.id = c.parent_id where t.code = 'FT' and c.code = 'MSD';
insert into public.categories (parent_id, name, slug, code, group_label, sort_order) select id, 'Women Formal Shoes', 'women-formal-shoes', 'WFS', 'Women', 50 from public.categories where parent_id is null and code = 'FT';
insert into public.category_size_sets (category_id, size_set, sort_order) select c.id, 'SHOE', 0 from public.categories c join public.categories t on t.id = c.parent_id where t.code = 'FT' and c.code = 'WFS';
insert into public.categories (parent_id, name, slug, code, group_label, sort_order) select id, 'Women Running Shoes', 'women-running-shoes', 'WRS', 'Women', 60 from public.categories where parent_id is null and code = 'FT';
insert into public.category_size_sets (category_id, size_set, sort_order) select c.id, 'SHOE', 0 from public.categories c join public.categories t on t.id = c.parent_id where t.code = 'FT' and c.code = 'WRS';
insert into public.categories (parent_id, name, slug, code, group_label, sort_order) select id, 'Women Casual Shoes', 'women-casual-shoes', 'WCS', 'Women', 70 from public.categories where parent_id is null and code = 'FT';
insert into public.category_size_sets (category_id, size_set, sort_order) select c.id, 'SHOE', 0 from public.categories c join public.categories t on t.id = c.parent_id where t.code = 'FT' and c.code = 'WCS';
insert into public.categories (parent_id, name, slug, code, group_label, sort_order) select id, 'Women Sandals', 'women-sandals', 'WSD', 'Women', 80 from public.categories where parent_id is null and code = 'FT';
insert into public.category_size_sets (category_id, size_set, sort_order) select c.id, 'SHOE', 0 from public.categories c join public.categories t on t.id = c.parent_id where t.code = 'FT' and c.code = 'WSD';
insert into public.categories (name, slug, code, sort_order) values ('Bags', 'bags', 'BG', 60);
insert into public.category_size_sets (category_id, size_set, sort_order) select id, 'FREE', 0 from public.categories where parent_id is null and code = 'BG';
insert into public.categories (name, slug, code, sort_order) values ('Gadgets', 'gadgets', 'GD', 70);
insert into public.category_size_sets (category_id, size_set, sort_order) select id, 'FREE', 0 from public.categories where parent_id is null and code = 'GD';

insert into public.order_channels (code, label, sort_order) values
  ('website','Website',1),('facebook','Facebook',2),('instagram','Instagram',3),('tiktok','TikTok',4),
  ('whatsapp','WhatsApp',5),('phone','Phone',6),('wholesale','Wholesale',7);

insert into public.payment_methods (code, label, enabled, needs_payment_proof, instructions, sort_order) values
  ('cod',   'Cash on delivery', true,  false, 'Pay the delivery person when your order arrives.', 1),
  ('bkash', 'bKash',            true,  true,  'PLACEHOLDER: Send Money to 01XXXXXXXXX (Trade & Things). Use your order number as the reference.', 2),
  ('bank',  'Bank transfer',    true,  true,  'PLACEHOLDER: Bank Name, account Trade & Things, number 0000000000, branch Branch Name. Use your order number as the reference.', 3),
  ('nagad', 'Nagad',            false, true,  null, 4),
  ('cash',  'Cash',             false, false, 'Staff use only (ERP and manual payments).', 5);

-- PLACEHOLDER charges (CHECKOUT.md 5). Dhaka city thanas are mapped once the list is confirmed.
insert into public.delivery_zones (name, charge, is_default) values
  ('Inside Dhaka city', 100, false),
  ('Outside Dhaka city', 180, true);

insert into public.origins (name, sort_order) values
  ('India - Kolkata',1),('India - Delhi',2),('Pakistan',3),('China',4),('Local',5);

insert into public.settings (key, value, description, is_public, system_only) values
  ('hero.autoplay',                        'true', 'Hero slides advance by themselves', true, false),
  ('hero.interval_seconds',                '5',    'Seconds per hero slide (3 to 10)', true, false),
  ('checkout.max_qty_per_line',            '10',   'Maximum quantity of one item per order', true, true),
  ('checkout.low_stock_threshold',         '5',    'Show "Only N left" at or below this stock', true, true),
  ('checkout.max_orders_per_phone_per_day','3',    'Website orders allowed per phone in 24 hours', false, true),
  ('checkout.max_orders_per_ip_per_day',   '5',    'Website orders allowed per IP in 24 hours', false, true),
  ('checkout.turnstile_enabled',           'true', 'Emergency switch for the checkout bot check (SPEC 18)', false, true),
  ('orders.unpaid_expiry_hours',           '24',   'Unpaid bKash and bank orders are cancelled after this', true, true),
  ('orders.lookup_attempts_per_10min',     '10',   'Order lookups allowed per IP in 10 minutes', false, true);

# admin/categories
Implements: docs/ADMIN.md 4.8, CATEGORY-LISTING.md 11, SKU.md 5
Routes: /admin/categories (tree with up/down, ?new=1 add panel), /admin/categories/[id] (?tab=details|sizes|filters; the last two only for categories that hold products)
Components: CategoryTree (server, ReorderButtons, product counts), NewCategoryForm, CategoryForm (size chart via ImageUploadField), SizeSetsForm, FilterGroupsEditor (all server, forms in ActionForm)
Server: queries.ts -> listCategories, productCounts, getCategory (code locked when products use it); actions.ts -> moveCategory (reorder.ts), createCategory, updateCategory, saveSizeSets, saveFilterGroup, deleteFilterGroup, saveFilterOption, deleteFilterOption
Cache tags: every save expires `categories` and `products`
Gotchas: the database refuses reserved top-level slugs, a third level, moving a category, and changing a code products use; the messages come from those error codes.
Gotchas: deleting a filter group or option removes it from every product (cascade). The first size set is the product form's default.

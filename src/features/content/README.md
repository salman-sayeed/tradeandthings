# content
Implements: docs/layouts/CONTENT.md
Routes: /about, /terms, /privacy, /return-refund, /payment-shipping, /faq (ISR 300 s, 404 until published), /contact (static)
Components: ContentPage (server) title, last updated, body; MarkdownBody (server) blocks -> React text, never raw HTML; ContactPage (server) lines + footer SocialIcons
Server: getContentPage.ts -> getContentPage(slug) (cached, null on failure), getPublishedContentPages (sitemap); contentRoute.ts -> loadContentPage (404), contentMetadata; contact.ts -> contactLines, hasSocialLinks from config/site.ts
Pure (unit-tested): markdown.ts -> parseMarkdown, parseInline, firstParagraphText (CONTENT.md section 3 subset; unsafe links stay text)
Shared: config/content-pages.ts (slugs, labels) is used by the routes, sitemap and /admin/content; the database allows only these slugs
Cache tags: content (expired by /admin/content saves)
Gotchas: a new content page needs a route folder, a CONTENT_PAGES entry AND a migration widening the slug check. Category slugs cannot clash: these are in reserved_slugs.

# Creatop Resources Migration Plan

## Goal

Turn the current Resources audit into an implementation-ready migration plan so the content system can evolve from:
- Blog
- Guides
- Templates

into:
- Blog
- Guides
- Templates
- Compare
- Examples

without losing current URLs, content equity, or internal-link value.

---

## Success criteria

After this migration:
1. content collections match real user intent
2. every content page has a clearer job
3. Resources, homepage entrypoints, and content schema all align
4. internal linking becomes easier and more deliberate
5. future content production is less noisy and more scalable

---

## Phase 1 — schema and routing changes

## 1. Extend content collection types

### Current
```ts
export type ContentCollection = "blog" | "guides" | "templates";
```

### Target
```ts
export type ContentCollection = "blog" | "guides" | "templates" | "compare" | "examples";
```

### Files to update
- `src/content/types.ts`
- `src/content/index.ts`
- any collection-specific UI logic using hardcoded collection names

---

## 2. Add collection metadata for compare and examples

### Add to `collectionMeta`
- `compare`
- `examples`

### Suggested meta

#### compare
- title: `Creatop Comparisons`
- description: comparison pages for Creatop vs alternative tools, workflows, and approaches
- eyebrow: `Compare`
- heroTitle: `Compare the fastest path to better TikTok Shop scripts.`
- heroDescription: `See how Creatop stacks up against generic AI tools, manual workflows, and alternative creative systems.`

#### examples
- title: `Creatop Examples`
- description: real script examples, angle breakdowns, and reusable creative patterns
- eyebrow: `Examples`
- heroTitle: `Examples you can adapt, not just admire.`
- heroDescription: `Study real hooks, script structures, proof blocks, and ad patterns you can reuse across products and categories.`

---

## 3. Update collection counts and helpers

### Current `getCollectionCounts()` only returns
- blog
- guides
- templates
- total

### Target
Return:
- blog
- guides
- templates
- compare
- examples
- total

### Files
- `src/content/index.ts`
- any UI reading collection counts (`ResourcesPage`, collection cards, metrics blocks)

---

## 4. Ensure routes already match the collection model

Current routes already include:
- `/compare`
- `/compare/:slug`
- `/examples`
- `/examples/:slug`

This is good.

### Required follow-up
Make sure content for those routes actually exists in the content library and collection helpers.

---

## Phase 2 — page-by-page reclassification

## A. Final target collection mapping

### Keep in Blog
1. `best-tiktok-hooks-for-product-videos-in-2026`
2. `the-operator-era-of-tiktok-shop-what-sellers-should-change-in-2026`
3. `the-ai-assisted-creative-ops-system-for-tiktok-shop-brands`
4. `social-commerce-ai-tools-in-2026-what-should-stay-human`
5. `tiktok-script-generator-vs-generic-ai-writers-in-2026`
6. `ugc-brief-vs-ugc-script-what-high-performing-brands-separate-in-2026`
7. `how-to-script-low-aov-vs-high-aov-products-on-tiktok`
8. `the-7-day-tiktok-creative-sprint-for-launching-a-new-product`

### Move to Guides
1. `how-to-write-tiktok-shop-scripts-that-convert-in-2026`
2. `the-first-three-seconds-framework-for-tiktok-shop-creative-teams`
3. `creator-whitelisting-playbook-briefs-scripts-and-approval-loops`
4. `how-in-house-teams-can-scale-creator-led-ads-without-creative-chaos`
5. `how-to-build-a-winning-script-library-from-past-ad-performance`
6. `how-to-write-tiktok-shop-scripts-for-beauty-home-and-wellness-products`
7. `tiktok-shop-live-selling-script-framework-for-high-intent-viewers`
8. `ugc-ad-testing-matrix-how-to-generate-20-angles-from-one-product`
9. `how-to-turn-a-product-page-into-a-tiktok-shop-script-in-15-minutes`
10. `how-to-use-customer-reviews-to-write-better-tiktok-product-scripts`
11. `retention-first-script-editing-how-to-cut-dead-air-from-product-videos`
12. `spark-ads-script-strategy-how-to-write-native-ads-that-still-sell`
13. `the-pdp-to-video-messaging-matchbook-for-tiktok-shop-teams`

### Move to Templates
1. `tiktok-shop-creator-brief-template-for-faster-ugc-production`
2. `tiktok-shop-script-template-for-sellers-creators-and-ugc-teams`
3. `30-ugc-hook-lines-for-problem-solution-product-ads`
4. `comment-mining-for-hooks-turn-questions-into-sales-angles`
5. `tiktok-shop-script-qa-checklist-before-you-send-a-brief-to-a-creator`
6. `tiktok-shop-bundle-offer-scripts-that-raise-aov-without-killing-trust`
7. `tiktok-shop-shipping-delay-script-angles-that-protect-conversion-in-2026`
8. `cta-timing-in-short-form-ads-when-to-ask-for-the-click`

### Move to Examples
1. `ugc-ad-script-framework-for-product-videos-in-2026`
2. `before-after-bridge-scripts-for-short-form-conversion`
3. `tiktok-shop-review-video-script-examples-that-build-purchase-confidence`
4. `product-demo-scripts-for-functional-products-that-are-hard-to-make-exciting`
5. `how-to-script-comparison-videos-without-sounding-like-a-cheap-knockoff-brand`
6. `tiktok-shop-scripts-for-seasonal-promotions-without-sounding-desperate`

### Convert or duplicate into Compare
Seed from existing content:
1. `tiktok-script-generator-vs-generic-ai-writers-in-2026`
2. `ugc-brief-vs-ugc-script-what-high-performing-brands-separate-in-2026`
3. `social-commerce-ai-tools-in-2026-what-should-stay-human`

### Create new Compare pages
1. `creatop-vs-chatgpt-for-tiktok-scripts`
2. `creatop-vs-manual-tiktok-script-workflow`
3. `product-page-copy-vs-video-first-script-workflow`
4. `creator-research-workflow-spreadsheet-plus-chatgpt-vs-creatop`

---

## Phase 3 — implementation order

## Step 1: add collections without changing URLs yet

Reason:
Minimize risk.

### Implementation
- extend types
- extend collection meta
- extend count helpers
- update any collection filter UI
- make compare/examples render correctly in collection pages and cards

### Expected outcome
The content model supports the real site structure.

---

## Step 2: reclassify existing content items

For each entry in `content-library.ts`, update:
- `collection`
- `collectionLabel`
- any copy that depends on collection framing

### Important note
Do not change `slug` unless absolutely necessary.
Maintain current URLs where possible to avoid losing indexed paths and existing links.

---

## Step 3: update Resources page logic

`ResourcesPage` already expects:
- templates
- guides
- compare
- examples

But current content counts only partially support that.

### After migration
Update the Resources metrics/cards so they are driven by the real post-migration counts.

### Also improve the “Everything in the library” section
Allow filtering or grouping by collection, otherwise the full grid becomes noisy as the library expands.

---

## Step 4: add collection-specific page patterns

### Blog page pattern
- perspective-driven intro
- strong opinion block
- what most teams get wrong
- where Creatop fits
- related guide/template links

### Guide page pattern
- who this is for
- when to use it
- steps
- common mistakes
- related template
- related example
- CTA into product

### Template page pattern
- best-fit use case
- template structure
- variable fields
- examples
- mistakes
- related guide/example/tool

### Compare page pattern
- who each option is for
- strengths / weaknesses
- decision framework
- final recommendation
- product CTA

### Example page pattern
- example block(s)
- breakdown of why it works
- adaptation notes
- related template / guide / tool

---

## Phase 4 — rewrite priorities

## Highest-priority rewrites

### Templates first
These are the best candidates for stronger commercial intent.

Priority:
1. `tiktok-shop-script-template-for-sellers-creators-and-ugc-teams`
2. `tiktok-shop-creator-brief-template-for-faster-ugc-production`
3. `tiktok-shop-script-qa-checklist-before-you-send-a-brief-to-a-creator`
4. `comment-mining-for-hooks-turn-questions-into-sales-angles`
5. `30-ugc-hook-lines-for-problem-solution-product-ads`

### Examples second
Priority:
1. `tiktok-shop-review-video-script-examples-that-build-purchase-confidence`
2. `product-demo-scripts-for-functional-products-that-are-hard-to-make-exciting`
3. `before-after-bridge-scripts-for-short-form-conversion`
4. `ugc-ad-script-framework-for-product-videos-in-2026`

### Compare third
Create the compare cluster after schema support is in place.

---

## Phase 5 — internal linking migration

## Link rules by page type

### Blog
Must link to:
- 1 guide
- 1 template
- 1 product/tool CTA

### Guide
Must link to:
- 1 template
- 1 example
- 1 product/tool CTA

### Template
Must link to:
- 1 guide
- 1 example
- 1 product/tool CTA

### Example
Must link to:
- 1 template
- 1 guide
- 1 product/tool CTA

### Compare
Must link to:
- 1 guide
- 1 template
- 1 product/tool CTA

---

## Suggested engineering tasks

## Task 1 — content model support
- Update `ContentCollection` type
- Update `collectionMeta`
- Update `getCollectionCounts()`
- Verify collection pages render for compare/examples

## Task 2 — content reclassification
- Reclassify existing items in `content-library.ts`
- Keep slugs stable
- Update labels

## Task 3 — collection UX cleanup
- Improve Resources summary block
- Add clearer grouping or filtering in the full library view
- Ensure homepage / Resources entrypoints reflect real collection inventory

## Task 4 — template/page pattern upgrades
- Create reusable rendering patterns or authoring conventions for each collection type
- Start with Templates and Examples

## Task 5 — compare cluster build
- Add first 3–4 compare pages
- Add strong internal links from blog/editorial pages into compare pages

---

## Rollout strategy

### Safe rollout order
1. Schema support
2. Reclassify current items
3. Push compare/examples live as collections
4. Upgrade high-priority template/example pages
5. Add new compare pages

### Why this order
This avoids shipping more content into a messy architecture.

---

## Definition of done

The migration is complete when:
1. content schema supports all 5 collections
2. current pages are reclassified into the correct collection
3. Resources page matches actual inventory
4. compare/examples are real collections, not placeholder ideas
5. internal linking follows consistent next-step logic
6. Templates has at least 8–10 strong assets

---

## Next recommended action

If executing immediately, the next build task should be:

**Implement Phase 1 + Phase 2 together**
- add `compare` and `examples`
- reclassify current content items
- update Resources counts and metadata

This gives the fastest structural improvement with the least content-writing overhead.

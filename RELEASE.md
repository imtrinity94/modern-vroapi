# modernvroapi.in - Release Notes

## [v1.6.1] - 2026-12-12 - Pure Storage manager classes under their real names

### 🐛 Bug Fixes
- **Pure Storage manager classes**: the 21 manager classes were listed under their internal names (`_PSVolumeManager` and so on). They now use the names you call in scripts and see in API Explorer (`PSVolumeManager`, `PSSessionManager`, ...), and are marked as singletons.

## [v1.6.0] - 2026-12-12 - Pure Storage and Enumeration plugins

### ✨ New Features
- **Pure Storage plugin 4.1.0**: 106 classes, 412 methods and 366 attributes, taken from the plugin's own `vso.xml` after installing it on VCF Operations Orchestrator 9.1.2. Certified by Broadcom for vRO 8.x; the `.vmoapp` is a free download from Pure (Everpure).
- **Enumeration plugin 9.1.2** (in-built): the shared enum types `Enums:Backup`, `Enums:Disk`, `Enums:Environment`, `Enums:MSTimeZone` (75 time zones), `Enums:Performance`, `Enums:RAM` and `Enums:vCPU`, each shown as a class whose attributes are the allowed values.

## [v1.5.2] - 2026-12-10 - Header and footer fit on every screen width

### 🐛 Bug Fixes
- **No more sideways scrolling**: the header ran past the screen edge on phones (up to 480 px), at 640-700 px and at 1024-1100 px, and the footer links did so on phones.
- **Phones**: smaller title, tighter spacing, and the star count is hidden below 640 px. The Slack icon and divider are hidden below 768 px (Slack stays in the footer). The title shortens with an ellipsis only on very narrow screens (about 320 px).
- **1024-1279 px**: the text links (MCP for AI, Legacy vroapi, Official Docs) now appear from 1280 px; below that the MCP icon is shown instead. They no longer wrap onto two lines, the "Star" label appears from 1536 px, and the search box is a little narrower between 1280 and 1535 px.
- **Footer links** wrap onto a second line on narrow screens.
- **Long class names** (some are over 140 characters) now wrap in the breadcrumb and the page title instead of pushing the page wider.

## [v1.5.1] - 2026-12-10 - Last updated line in the footer

### 🔧 Improvements
- **Footer shows "Last updated"** with the date of the latest build and the site version.
- **One version constant** (`SITE_VERSION` in `Layout.tsx`) now feeds both the top-bar badge and the footer.

## [v1.5.0] - 2026-12-10 - Dense view and sortable columns on class pages

### ✨ New Features
- **Dense view**: a third, tighter view for methods (next to Detailed and Compact) and a new Compact / Dense switch for attributes. Dense shows one line per entry with smaller text; long descriptions and parameter lists are cut with an ellipsis and shown in full on hover.
- **Sort by any column**: click a column heading in the attribute and method tables to sort ascending, click again for descending, and a third time for the original order. Empty values go last.
- **Sort in Detailed view**: a small Sort menu appears next to the view switch when methods are shown as cards.
- **View choice is remembered** per browser for attributes and methods.

### 🔧 Improvements
- Rows now have unique keys, so classes with overloaded method names render and sort correctly.

### ⚠️ Notes
- v1.4.0 (problem reports) is on the `agent-reports` branch and not merged yet.

## [v1.3.0] - 2026-11-20 - Real URLs and pre-built pages for search engines

### ✨ New Features
- **Real page addresses**: pages moved from `/#/plugin/<id>/class/<Class>` to `/plugin/<id>/class/<Class>`, so every plugin and class has its own URL that search engines can index.
- **Pre-built HTML**: the build now writes a static page for the home page, the MCP page, each plugin and each class (12,845 pages) with the class description, attributes and methods in the HTML, its own title, description, canonical link and structured data. The React app takes over when it loads.
- **`sitemap.xml` and `robots.txt`** are generated on every build.
- **`/?q=term`** opens the home page with the plugin filter filled in.

### 🔧 Improvements
- **Old links keep working**: any `/#/...` link is sent to the new address when the page opens.
- **Titles and descriptions** now mention vRO and VCF Operations Orchestrator and come from one shared module (`src/lib/seoText.ts`) used by both the pages and the pre-render step.
- **No duplicate head tags**: each page has one description, one canonical link and one set of social tags.
- **Saved dark theme is applied before the page paints.**
- **MCP and `/api/v1` `docUrl` values** point to the new addresses.

### ⚠️ Notes
- Asset paths are now absolute (`base: '/'`), so the site must be served from the domain root.
- `vercel.json` sends unknown addresses to `app.html` (the plain app shell) instead of `index.html`.

## [v1.2.3] - 2026-11-20 - Reindex script fixed

### 🐛 Bug Fixes
- **`npm run reindex` is safe to run again**: Azure, Cohesity and VCF Automation for All Apps were missing from `scripts/plugin-names.ts`, so a reindex renamed them to upper-cased fallbacks. The names are now in the list and the script regenerates `index.json` with the same entries as before.
- **Site search finds every plugin**: the search index was missing the Azure and VCF Automation for All Apps plugins and had outdated names for Cohesity and Aria Automation.
- **Cross-references cleaned up**: removed 31 empty entries and the partial `String`, `boolean`, `Number` and `Object` entries that only the Azure plugin had; `VCFAHostManager.getHostBySid` is no longer listed as a parameter usage of `VCFAHost` (it only returns it).

### 🔧 Improvements
- **`scripts/reindex.ts` rewritten**: same output as before, with typed data, set-based de-duplication, a fixed file order and a warning that lists any plugin without a display name.
- **Old `scripts/reindex.js` removed**: an unused copy with an outdated name list.
- **Add-plugin workflow simplified**: the four index files are generated by `npm run reindex` instead of being edited by hand.

## [v1.2.2] - 2026-11-20 - Three more workflow item classes

### ✨ New Features
- **New core classes**: `WorkflowDecisionActivityItem`, `WorkflowForeachItem` and `WorkflowSwitchItem` added to System (Core Classes). They are not listed in the API Explorer.
- **Lab-verified attributes**: every attribute was read on VCF Operations Orchestrator 9.1.1.0 (build 25643527) across 1,236 workflows; behaviour seen in the lab is noted in the attribute descriptions.
- **Switch item note**: `outItems` and `conditions` are Java arrays that must be read with `.length` and `[i]`; passing or returning the array itself throws `InternalError: Invalid JavaScript value`.

## [v1.2.1] - 2026-11-15 - MCP page on the site

### ✨ New Features
- **MCP page** at `/#/mcp`: server URL with copy button, setup for Claude, ChatGPT, Claude Code, Cursor, VS Code and stdio clients, the four tools and a test prompt.
- **Discoverability**: "MCP for AI" link in the header (icon on smaller screens) and a one-line notice on the home page.

## [v1.2.0] - 2026-11-15 - MCP Server

### ✨ New Features
- **MCP server (1.0.0)**: `https://modernvroapi.in/api/mcp`, a remote, read-only Model Context Protocol endpoint (Streamable HTTP, stateless, no auth) with four tools: `search_api`, `get_class`, `list_plugins` and `get_method_signature`.
- **Search index**: `scripts/build-ai-api.mjs` now also writes `/api/v1/search-index.json`, a compact list of every class, method and attribute (used by the MCP search).
- **llms.txt** mentions the MCP endpoint.

### 🔧 Improvements
- The `/api/` CORS and cache headers in `vercel.json` now apply to `/api/v1/` only, so MCP responses are never cached.
- `npm run mcp:test` runs a local smoke test of every tool.

## [v1.1.0] - Azure Plugin Integration & Engine Update

### ✨ New Features
- **Azure Plugin Added**: Fully integrated the official `o11n-plugin-azure` to the modernvroapi.in documentation catalog.
- **Plugin Installation Reference**: Embedded the [official VCF Extensibility Installation Guide](https://techdocs.broadcom.com/us/en/vmware-cis/vcf/vcf-9-0-and-later/9-0/configuration-of-vmware-cloud-foundation-operations-orchestrator/vcf-ochestrator-plugins-overview/manage-the-orchestrator-plug-ins/install-update-or-delete-a-plug-in.html) dynamically beside downloadable plugin components across the site.
- **Top Bar Version Marker**: Added dynamic `1.1.0` badge on the global site header navigation.

### 🐛 Bug Fixes
- **Markdown Extraction Resilience**: Fixed a critical extraction bug in `update_docs_from_md.js` where properties lacking descriptions caused tables to collapse and misalignment of `Type` and `Read-only` values. 

### 🔧 Improvements
- **Array Value Type Formatting**: Hardened the conversion scripts to automatically transform clunky `Array/TypeName` syntax into standard `TypeName[]` syntax recursively.
- **Cross-Reference Inheritance for Arrays**: Overhauled the indexing logic (`update-indices`) so methods returning Array structures dynamically anchor back to base classes in the Reference tracking panels. 

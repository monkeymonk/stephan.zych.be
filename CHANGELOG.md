# Changelog

All notable changes to this project are documented here.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).
The version of record is the latest `vX.Y.Z` git tag, kept in sync with
`web/package.json`.

## [Unreleased]

## [1.17.4] - 2026-12-04

### Added
- New post: "Diagnosing an AI-Built Codebase"
  (`/blog/unslop-diagnose-codebase/`, French edition at
  `/fr/blog/unslop-diagnose-codebase/`), Part 2 of the series
  "From Vibe Coding to Software Engineering".

## [1.17.3] - 2026-12-02

### Changed
- French edition of "How to Unslop a Vibe-Coded Project" revised. Arguments, title, date and URL are unchanged.

## [1.17.2] - 2026-11-30

### Added
- New post: "How to Unslop a Vibe-Coded Project"
  (`/blog/unslop-a-vibe-coded-project/`, French edition at
  `/fr/blog/unslop-a-vibe-coded-project/`), Part 1 of the new series
  "From Vibe Coding to Software Engineering".

## [1.17.1] - 2026-11-30

### Changed
- Editorial refresh of every published post: the French editions are rewritten to read as French rather than translation, and the English editions get light copy edits. Arguments, facts, code, titles, dates and URLs are unchanged.

### Fixed
- Article tags wrap onto a second line instead of overflowing the page on narrow screens.
- Code block line numbers, and the line-number gutter in code view, now meet the 4.5:1 contrast minimum in every theme.
- Wide tables scroll horizontally inside their own focusable region, with a visible focus outline and a label naming the table, instead of turning the whole table into the scroller. Plain code blocks too wide for the screen get the same keyboard access.
- The series nav's "Reading" label meets the contrast minimum in every theme.

## [1.17.0] - 2026-11-28

### Added
- The SSH terminal home banner can be paused with space, which stops its
  animation and rotation for the rest of the session. The terminal version
  also stops animating while its window is unfocused, in terminals that
  report focus changes.

### Fixed
- The home banner no longer shows a cropped, zoomed-in slice of the art on
  phones. The block and box-drawing glyphs it is drawn with now ship with the
  site font instead of falling back to each device's own, wider glyphs, the
  stage re-measures once the font has loaded, and tapping the banner twice no
  longer triggers double-tap zoom.
- The donut banner now shows a single still frame under reduced motion
  instead of spinning.
- Animated home banners now stop drawing entirely while off-screen or in a
  hidden tab (the frame loop is cancelled and resumes on return), and the two
  CSS-animated variants pause there too.
- The home banner can now be paused: the banner itself is a button (click
  it, or Tab to it and press Enter or Space) that stops both the animation
  and the twenty-second rotation, and the choice is remembered in this
  browser. Clicking the decrypt and rain variants no longer replays them.

## [1.16.0] - 2026-11-25

### Added
- The home page banner now picks one of twelve animated ASCII variants of
  the name at random and rotates every twenty seconds (pausing when hidden,
  off-screen or hovered; a single static variant under reduced motion);
  each animation is loaded on demand so the first load stays as light as
  before.
- The SSH terminal home screen rotates the same twelve banners, drawn from
  the same letter bitmap in `content/data/startScreen.json`, shrinking to the
  terminal width and falling back to the static name on very narrow ones.

### Fixed
- The EN/FR language tags on the blog index meet WCAG AA contrast on mobile
  in every theme (they used a decoration-only colour for text).
- The accessibility gate follows the blog rows' title links and the longer
  contact page, so it tests the site as it is again.

## [1.15.2] - 2026-11-23

### Added
- The contact page lists the conversations worth starting without a business
  case: mentoring, advisory, non-profit and community work, experimental
  projects and talks.

## [1.15.1] - 2026-11-23

### Fixed
- The build no longer fails looking for the removed hand-written theme
  stylesheets: the styleguide's design tokens are read from the themes
  generated out of `content/data/themes.json`.
- In the SSH TUI, a long article title no longer pushes the key hints off the
  status line; the breadcrumb is shortened instead.

## [1.15.0] - 2026-11-23

### Added
- UI labels for the bilingual blog live in `content/labels/en.md` and `fr.md`,
  shared by the web and the SSH TUI, so French pages get French interface text.
- French blog posts under `/fr/blog/` (`content/blog/fr/`; a post with the same
  slug as an English one is its translation).
- Language switcher on the blog index and on blog posts (pill/seg
  variants, see `/dev/lang-switch/` preview).
- Language chips (`post-row__langs`) on blog index rows showing which
  languages a post is available in.
- `hreflang` alternate links for translated posts and for the blog indexes.
- French translations of all nine blog posts.
- French posts and a language switcher in the SSH TUI (`L` on a post,
  `:lang fr|en`).

### Changed
- The blog listing title and description come from `content/blog/_index.md` and
  `content/blog/fr/_index.md`, which also describe the folder when browsing the
  content as plain Markdown; both renderers skip `_`-prefixed files as posts.
- Colour themes are defined once in `content/data/themes.json`; the web generates
  its theme stylesheets from it and the SSH TUI reads it, so a new theme is one
  JSON entry. Catppuccin's `sky` now uses the upstream `#89dceb`.
- Series descriptions and the about-page profile (identity card, timeline, stats,
  skills) moved from JSON into Markdown: `content/series/*.md` and the front
  matter of `content/pages/about.md`.
- Blog index tag filters are a single row of small chips (horizontally
  scrollable), with a reserved slot for a future language filter.
- The post language switcher now matches the markdown/html view toggle and
  overlays the top-right of the hero image, aligned with the content column.
- The blog index language switcher sits to the right of the tag filters.
- The markdown/html view toggle is now a discreet text toggle
  (`markdown / html`) matching the breadcrumb on the same row.
- Blog index rows list their languages as links to each version, next to the
  date and reading time.
- Resized the GoAccess dashboard poster to 1600px wide.

### Fixed
- On mobile, the blog and projects filter bars no longer touch the
  titlebar: they keep a small gap, also once stuck while scrolling.
- On mobile, scrolled rows no longer show through a hairline seam between the
  titlebar and the stuck filter bar.
- Article breadcrumb no longer sits off-centre next to the view toggle: it
  now hugs the window's left edge, mirroring the toggle on the right.
- Site search no longer lists a post twice when it exists in both languages;
  results follow the page language.
- Hreflang alternates are only emitted for posts that actually have a
  translation.
- The code view's series block on a French post lists the French parts.
- Post hero images declare their dimensions, so the page no longer shifts
  while they load.
- "I Run My AI Agents in a Box" carries a dated correction: gVisor is a user-space
  kernel, not a microVM.

## [1.14.0] - 2026-11-19

### Added
- Command usage analytics: every `:` palette command run on the web and in
  the TUI sends one cookieless Umami `command` event carrying only the
  command's name (`colorscheme`, `matrix`, `cv`, ...). Arguments and anything
  typed freely are never sent; the `web`/`tui` tag tells the two apart.

### Fixed
- `analytics.zych.be` is reachable again. Containers started by hand without
  the deploy secrets left Umami crash-looping on an empty database password
  and Caddy without the analytics site block (no certificate), while two
  deploys that ran out of disk still reported success. The deploy script now
  stops on the first failing command and prunes images before pulling, Umami
  is pinned to an image digest instead of `postgresql-latest`, compose refuses
  to start without `UMAMI_DB_PASSWORD`/`UMAMI_APP_SECRET`, and
  `ANALYTICS_ADDRESS` defaults to `analytics.zych.be` like `SITE_ADDRESS`.

## [1.13.2] - 2026-11-19

### Fixed
- Command palette notifications (`:coffee`, `:sudo`, ...) and the `:matrix`
  and `:party` effects now show while the terminal window is in browser
  fullscreen. They lived outside the fullscreen element, so the browser never
  painted them; they now render in the top layer as manual popovers.
- The copyright footer plate now has visible side padding, and its text is
  optically centred. Its padding was set on the component host, where the
  page reset's `* { padding: 0 }` silently zeroed it; it now lives on an
  inner wrapper, trimmed to cap height and baseline (`text-box`) so the
  text no longer rides high in the plate.

## [1.13.1] - 2026-11-18

### Security
- Bumped the Go toolchain pin from 1.26.6 to 1.26.11 (CI `go-version` in
  both Go jobs, and `tui/Dockerfile`'s digest-pinned base image) and
  `golang.org/x/net` from v0.57.0 to v0.60.0, clearing the 11 standard
  library advisories `govulncheck` reported against `net/http`,
  `net/textproto`, `crypto/tls` and `crypto/x509` (GO-2026-6603 through
  GO-2026-6859). Verified with `GOTOOLCHAIN=go1.26.11 govulncheck ./...`:
  no vulnerabilities found.

## [1.13.0] - 2026-11-18

### Added
- `<sz-rotate>`: an inline component that shows one item of a list at a
  time, cycling every 2.8s with a fade, sized to its widest item so
  nothing around it moves. Both renderers understand it, and any neofetch
  identity-card row whose value is pipe-separated rotates through its
  items. The about card's `Role` is the first user: it cycles the four CV
  framings (**application & web architect**, technical lead, fullstack
  PHP, fullstack React), so the card says in four words what the CV
  variants say in four pages. Reduced motion pins it to the first item.

### Changed
- The about page, `whoami`, the neofetch identity card and the site-wide
  `Person` JSON-LD now say **application & web architect** instead of
  *frontend architect*, matching `content/cv/index.md`'s own label and
  tagline. The frontend framing was the Cherry Pulp-era identity and had
  drifted a layer narrower than the CV it links to.
- About's "What I actually do" picks up the half of the current CV it was
  missing: shared Docker environments, CI pipelines, containerised
  deployment and observability, across concurrent projects and a
  distributed team. AI-assisted engineering moves out of "Off the clock"
  into its own section, since the CV lists it as core expertise rather
  than a hobby.
- The about CV panel now names the `lead` variant alongside `php` and
  `react`; `/cv/lead/` has existed since v1.12.0 but went unadvertised.
- `whoami`'s synopsis gains a `--delivery` option, matching the same
  reframing.
- `content/data/profile.json`: the timeline's rich-media row no longer
  claims a 2009 start (TBWA/Agency.com ran 2011–2013); Com2B Networks
  2009–2011 is now its own row, so the gitlog still accounts for the full
  fifteen years. The skills bar drops Astro, which appears in no CV
  variant's stack.

### Fixed
- `check-cv-drift.mjs` now pins the CV role vocabulary too, not just the
  headline numbers and section headings. That gap is the only reason the
  about page could fall out of step with the CV without CI noticing.

## [1.12.1] - 2026-09-25

### Fixed
- CI's `check-cv` job (`node web/scripts/check-cv-drift.mjs`, run with no
  `npm ci` step by design) failed outright after v1.12.0 added a
  `gray-matter` import to that script — replaced with a minimal, local
  front-matter splitter so the job stays dependency-free, matching every
  other whole-repo check next to it. The new `check-cv-parser.mjs` unit
  test (added in v1.12.0, needs `gray-matter` via `cvContent.js`) now runs
  in the `verify-keys` job instead, which already does `npm ci`.

## [1.12.0] - 2026-09-25

### Added
- Role-variant CV pages: `/cv/php/`, `/cv/react/` and `/cv/lead/` alongside
  the default `/cv/`, each a real, shareable, printable static page with
  its own print twin (`/cv/print/php/`, `/cv/print/react/`,
  `/cv/print/lead/`) and a plain-links switcher between variants. The SSH
  TUI's `cv` reader gets the same switching through the command palette
  (`:cv`, `:cv php`, `:cv react`, `:cv lead`).
  CV prose can now call out a term inline, mid-sentence, with
  `<sz-tag>text</sz-tag>` — a real Lit web component on the web, rendered
  as backtick-highlighted text in the terminal; structured bullets
  (expertise, technical stack, interests) need no markup at all, their
  chip styling already comes from the surrounding list.
- A dedicated "Hiring, or staffing a role?" panel on the about page,
  pointing recruiters straight at the CV (`/cv/`), its plain-text cut, and
  the printable version — previously that link only lived at the bottom of
  the "Say hi" section.

### Changed
- CV content moved from `content/data/cv.json` to `content/cv/index.md`
  plus one Markdown file per role variant: YAML front matter now carries
  only the flat identity/contact scalars (name, tagline, location, email,
  website, linkedin, github, photo), and every other section (work
  experience, core expertise, technical stack, interests, selected
  engineering work, earlier roles, leadership & community, education,
  language skills) is a `##` heading in the Markdown body, so adding a
  role is authoring a file rather than editing JSON.

### Fixed
- The article/page reading column (header, prose, breadcrumb, footer,
  pager) and the CV page's own column now widen with the "aA" text-size
  control instead of staying pinned at a fixed pixel width — larger text
  no longer gets squeezed into a proportionally narrower line.

## [1.11.3] - 2026-09-23

### Changed
- Every article, project and page `<img>` now ships as a responsive WebP
  `srcset` (400/800/1200/1600px), resized at build time instead of served at
  full source size. Hero images load eager (they're the page's LCP element);
  everything else loads lazy. Originals are still served as-is for social
  previews (`og:image`) and the CV's structured data.

### Fixed
- Image alt text dropped any inline code it contained, so screen readers
  heard "the  command palette" instead of "the : command palette", and the
  `workmux list` screenshot's description started mid-sentence. Inline code
  in an image description now reaches the `alt` attribute as plain text.

## [1.11.2] - 2026-09-18

### Added
- New post: "CI Is Where I Put Things I Don't Want to Remember"
  (`/blog/ci-things-i-dont-want-to-remember/`) — CI as the place mechanical
  decisions go once you are tired of depending on somebody to remember them,
  told through this repo's own pipeline: release-only social-asset gating that
  deliberately stays out of the local build, the three-way keybinding drift
  check, the architecture gate guarding a rule that had already decayed once,
  the rule left to human review because every mechanical approximation cried
  wolf, SHA-tagged images against the `:latest` the compose file still pulls,
  and the scans that report without gating the deploy. Broadens into the same
  pattern in agency work, keeps the line between mechanical transport and
  human judgement, and closes on the question underneath all of it: whose day
  does this actually make easier? Illustrated with a wire-room poster (WebP +
  JPG twin for LinkedIn) and two Mermaid diagrams.

### Fixed
- The TUI keyboard harness's link-picker case counted the picker's own border
  chrome as link rows, so its cursor index was two rows short and `⏎` landed
  on whatever the cursor clamped to. It passed for a year because the newest
  article always happened to end on an internal link; a post ending on an
  external one made it copy a URL instead of navigating. It now counts only
  rows carrying a link's metadata.

## [1.11.1] - 2026-09-15

### Fixed
- Mobile now has one horizontal gutter. Four surfaces disagreed about where
  the edge of the page is: the updates notice and the Updates block ran flush
  to both screen edges, article prose sat 30px in because the body wrapper
  added a gutter outside the one the content already had, the breadcrumb sat
  at 48px for the same stacking reason, and a blog row's text sat at 30px
  because the archive inset its list and then the row padded itself again.
  Everything a reader's eye lines up on now sits at 16px, at every phone
  width, which is also the relationship these blocks have always had on
  desktop. Archive rows and project panes go edge to edge with it, so a tap
  target is the full width of the screen. The series nav carried the
  full-bleed bug too, plus a mobile rule that had never applied — it sat above
  the definition it was meant to override, at equal specificity — and is fixed
  with them.

## [1.11.0] - 2026-09-12

### Added
- Published articles can now record their own evolution. An `updates` entry in
  a post's front matter carries what changed and when, and the body it
  annotates is never edited: a superscript marker is injected at render time
  onto the exact sentence whose claim moved, linking to the full entry in a new
  Updates block at the foot of the article, which links back. A notice at the
  top says when the post was last updated, and the blog index marks it. Entries
  are either a `revision` (it was right when published, the subject moved) or a
  `correction` (it was wrong), numbered by their position in the file so
  appending one never renumbers the markers already in the prose. The marker's
  anchoring is enforced at build time: a snippet that no longer matches its
  prose exactly once fails the build rather than silently drifting off the claim
  it belongs to. `dateModified` in the `BlogPosting` JSON-LD,
  `article:modified_time` and the sitemap's `lastmod` all follow the latest
  update date, where before they always repeated the publication date. Both
  renderers carry it: the terminal shows `[n]` cues in the prose and the same
  block underneath. Applied to two posts so far, "I Run My AI Agents in a Box"
  and "Typing Got Cheap. Judgement Didn't.".

### Fixed
- In-page fragment links never worked. The article scrolls inside its own
  container, so a native `#anchor` click moved the document instead and nothing
  happened: the outline rail worked only because it scrolls itself, and the
  shareable heading permalinks the build has been emitting all along did
  nothing when clicked. Every same-page anchor now scrolls the container that
  is actually on screen, on click and on load.

## [1.10.0] - 2026-09-11

### Added
- The CV's earlier roles now carry the client list from that rich-media era:
  IKEA, L'Oréal, Nespresso, Sony Pictures, bpost and the European Parliament.
  The company site's brand wall had been claiming those names for a while and
  nothing on the CV backed them, so the one document a reader would check for
  evidence listed four employers and no work. The names sit at the section
  level rather than against a single employer, because the assignments ran
  across those years and pinning each one to a row would state a precision the
  record does not have. All three renderers show it: the web page, the
  Markdown export at `/cv.md`, and the terminal.

### Fixed
- The printed CV went to four pages when the earlier-roles client list above
  was added, the fourth holding a single line. The extra line was not the
  cause: the two "Selected engineering work" entries were each held together
  as one unbreakable block, and the taller of the two could not fit in the
  76pt left at the foot of page 2, so it moved whole to page 3 and pushed the
  tail of the document over the edge. That is the same trap 1.5.0 removed from
  the role bullet groups. Those entries now split across a page break, with at
  least two lines kept either side of it and the source URL pinned to its
  prose. The sheet is three pages again, no page is left a third empty, and
  font size, line-height and page margins are untouched.
- The `main` branch label in the terminal statusbar was never actually
  centred. The bar was a three-child `space-between` flex row, which centres
  the middle child in the space the two side segments leave over, not in the
  bar. With `NORMAL ~/route` on the left and theme · encoding · socials on the
  right, that put the label about 80px left of centre, and moved it again
  whenever the theme name or the route changed length. The bar is a grid with
  equal side tracks now, so the label is pinned to the bar's true centre and a
  long route ellipsises instead of pushing it aside.

## [1.9.3] - 2026-09-11

### Changed
- Terminal sessions now report a location, and the stand-in address introduced
  in 1.9.2 is gone. Umami takes the country from the same address it hashes
  into a session id, so an address chosen to be unroutable bought distinct
  visitors at the cost of every location. Each session sends the client's
  network prefix instead: the last block of an IPv4 address zeroed, everything
  below an IPv6 `/48` dropped, which is the same reduction this server already
  applies to its own access log. Sessions still split per network, the country
  resolves, and the part of an address that identifies a person still never
  leaves the machine. `/privacy/` describes exactly what is sent and why.

### Fixed
- Terminal sessions stopped being reported as laptops. Umami guesses the device
  from the screen size when the payload does not say, and the TUI's screen is
  columns by rows — 120x40 looked like a small laptop display. The device is
  now stated outright, and the terminal program comes through from `TERM`
  (kitty, Alacritty, Ghostty, WezTerm and foot identify themselves; a
  multiplexer wins over the terminal under it; anything generic stays generic).
  The client's operating system is reported only when the SSH identification
  string actually names one, which is rarely, so most sessions say "Unknown"
  rather than a guess.

## [1.9.2] - 2026-09-11

### Fixed
- Terminal sessions are counted as separate visitors again. Umami derives a
  session from the website, the User-Agent and the caller's address, and every
  SSH session reaches the collector from the server itself — so with one shared
  User-Agent the whole terminal read as a single visitor. Each session now
  sends a stand-in address derived from the client's by a keyed hash, with the
  key random, in-memory and discarded on restart, so it cannot be reversed or
  recreated to recognise anyone later. The stand-in sits in RFC 6598 space,
  which is not routable, so no location is inferred from it. The visitor's real
  address is still never sent and never stored, and `/privacy/` now says
  exactly that rather than the shorter claim it made before.

## [1.9.1] - 2026-09-11

### Fixed
- The dashboard counted the site's own test runs as visitors. The tracker had
  no `data-domains`, so it reported from any hostname that served the page:
  `npm run dev` on localhost, and the headless browser runs behind
  `verify:keys` and `check:a11y`. That is how `/styleguide/` and `/404.html`
  arrived in the live figures from `127.0.0.1`. The tracker is now pinned to
  the canonical host, and both harnesses answer the analytics host with an
  empty script so a dropped attribute cannot quietly reopen it.

## [1.9.0] - 2026-09-11

### Fixed
- Turning single-key shortcuts off no longer locks you out of turning them back
  on. `:set keys off` used to disable `:`, `/` and `?` along with everything
  else, so a keyboard-only visitor had no way left to type `:set keys on`. Those
  three are the switch's own control surface and now stay live in both states;
  every other bare-key shortcut still answers to it.
- The SSH terminal's analytics recorded nothing at all. Umami runs a bot check
  on the User-Agent and answers a flagged request with `200 {"beep":"boop"}`
  while storing no hit, so the sender — which discards every error on purpose,
  because analytics must never be audible in a terminal — could not tell
  success from silent rejection. The honest string it sent, `szych-tui (SSH)`,
  is flagged by every version of that check: since isbot v5 the library rejects
  anything that does not look like a browser rather than matching a list of
  known bots. The header is now browser-shaped while still naming itself, and
  a test pins the two rules so the next reword cannot quietly turn tracking
  off again.
- The work-experience timeline on `/cv/` lines up with the rest of the page.
  Its rail and role markers sat half a pixel outside the content box, in a
  column nothing else used, while the role bullets hung a few pixels right of
  the text above them. The rail now sits on the gutter the CV already has (the
  centre of a section's `##` marker, where the plain lists put their bullets
  too) and each bullet hangs exactly on its entry's text column. The résumé
  print sheet is unaffected: it rules off each role instead of drawing a rail.
- Opening one panel closes the other. Pressing `l` for the link picker and then
  `/` for search used to leave both on screen, two modal surfaces at once. Any
  panel now takes the keyboard from whichever had it.
- Escape stops leaking. Closing a panel with Escape used to also back you out of
  the article behind it, because two independent listeners both handled the key.
- In the SSH terminal, `q` and Escape now go back from everywhere. Following a
  link inside an article left `q` doing nothing at all (it "returned" to the
  article you were already reading), and pressing `?` while the help screen was
  open trapped you there with no way out. Both came from remembering one
  previous screen instead of a history; there is a real back stack now.
- In the terminal, `q` at the top level asks before disconnecting instead of
  ending the session on one keystroke. `Ctrl+C` still disconnects immediately,
  deliberately.
- The link picker no longer swallows `:`, `/` and `?`, so the palette, search
  and help are reachable from inside it.
- French reads "Native" rather than "Mother tongue" on the CV.
- The two-second stall on the first visit to `/cv/` from another page. Its
  stylesheet is inlined with the rest, so the page arrives styled instead of
  waiting, timing out, and then restyling in front of you.
- The desktop background stopped repainting the entire viewport on every frame.
  Its slow hue drift is a fifteen-degree wander over thirty seconds, which was
  costing a full-screen filter repaint sixty times a second, on every page,
  forever. It now steps once every two seconds and looks the same.
- Content no longer jumps on load. The page shell is made of custom elements,
  so before their script runs the raw document painted full-width in the corner
  and then relayouted into the terminal window when they upgraded. The
  pre-upgrade paint is now positioned where the window will be, which also
  makes the no-JavaScript rendering look deliberate rather than broken.

### Changed
- Every site-wide keyboard shortcut is now declared in one place instead of
  being handled by thirteen separate listeners that each decided for themselves
  whether a key was allowed to act. A key's scope, and whether the accessibility
  switch applies to it, are properties of the binding. Keys that belong to a
  single widget — a Tab trap inside a dialog, arrow keys inside a grid — stay
  with that widget, because those must keep working regardless.
- The same treatment in the SSH terminal: one binding table, one back
  implementation, and the help screen is generated from the bindings, so it can
  no longer describe keys the program does not have.
- The command palette, its man page, the link picker and the diagram lightbox
  announce themselves as dialogs to screen readers, with real focus handling.
  The man page now takes focus when it opens, which it needed before it could
  honestly claim to be one.
- `/styleguide/` documents every component and every design token the site
  ships. The component roster and the colour swatches are read from the source
  at build time, so they cannot fall behind, and a build now fails if a
  component is added with no entry.
- `/404` carries a real description, is marked `noindex`, and tells you about
  `/` to search rather than only the command palette.

## [1.8.1] - 2026-09-06

### Fixed
- The bottom chrome no longer grows while you scroll on iOS. Safari retracts its
  toolbar as the page moves, and `env(safe-area-inset-bottom)` flips between `0`
  and the home-indicator height while it does; that value was feeding the tab
  bar's `height`, so the tabs visibly got taller mid-scroll. The dynamic inset
  now only lifts the bar off the bottom edge (a background strip paints the area
  underneath it), space is reserved from the constant
  `env(safe-area-max-inset-bottom)`, and the bar's own height is fixed.
- Tables are readable on a phone. Cells align to the top of their row instead of
  floating in the middle of it, rows carry a separator, and a step down in size
  with tighter padding puts every column on screen — the last column used to be
  cut off behind a horizontal scroll with nothing to hint it was there. Only
  inline code may still break mid-token.

### Changed
- Em-dashes are rationed across the whole corpus: roughly 500 of them became
  colons, commas, parentheses and full stops, taking the site from one every ~50
  words down to a handful in total. The dash-per-paragraph cadence reads as
  machine-written, and it was not how any of this was meant to sound. The
  TL;DR label is now `**TL;DR:**`, project page titles are `"Client: Subtitle"`,
  and page-title separators are the house `·` throughout.

## [1.8.0] - 2026-09-05

### Added
- Printing the on-site CV — `Ctrl+P` on `/cv/`, the browser's own print
  command, anything — now produces the **résumé print version** rather than a
  de-terminalised screen CV: pixel-for-pixel the same document `/cv/print/`
  serves, verified page by page. `styles/cv.css` and `styles/cv-print.css` are
  the two twins over one markup source (`_includes/cv-body.njk`), so they are
  now linked at `media="screen"` and `media="print"` respectively instead of
  both reaching paper and fighting in the cascade.
- A **print stylesheet for the whole site**. Any article, project or page now
  prints as a typeset document instead of one clipped page of terminal chrome:
  sans-serif prose with a real heading size ramp, monospace kept for code, code
  blocks that wrap instead of running off the page edge, external link
  addresses written out beside their text, and page breaks that never strand a
  heading at the foot of a page. Six components carry their own `@media print`
  block because their internals live in a shadow root a document stylesheet
  cannot reach. Two traps worth recording: an article's header exists twice in
  the DOM (the reading view and its markdown-source twin), so the sheet pins
  one and a reader in either view gets the same paper; and `/blog/` would have
  printed only the first ten posts, because the lazy-load window hides the rest
  with an inline style. `/cv/print/` is untouched — it was already right.
- Jump-scroll keys — <kbd>gg</kbd>, <kbd>G</kbd>, <kbd>Home</kbd>,
  <kbd>End</kbd> — plus a tap-to-top control in the mobile titlebar, and
  <kbd>j</kbd>/<kbd>k</kbd> finally documented in the shared keymap after
  existing undocumented since the keyboard layer was written.
- A switch for the single-key shortcuts (`:set keys off`, or the control in the
  tmux bar). The vim bindings stay on by default — they are the point of the
  site — but unmodified single characters are a WCAG 2.1.4 failure without a way
  off: they kill the browser's own type-ahead-find, and a keystroke passed
  through by assistive tech navigates the page out from under its reader. The
  modified bindings (<kbd>Alt+1-5</kbd>, <kbd>Alt+W/F/N</kbd>) are unaffected.
- `npm run check:a11y` — an accessibility gate that fails the build on any WCAG
  violation across 8 routes × 3 themes × 2 viewports, any Lighthouse
  accessibility regression against `audit/baseline.json`, or any of 22
  behavioural checks that static scanning cannot express: a real Tab journey
  through the composed tree, dialog focus handling, the scroll model at both
  widths, and print output. It exists because the trap below sat behind a 92-97
  Lighthouse score for months — axe reads a static DOM, and never once pressed a
  key. Deliberately not part of `npm run build`, on the same reasoning as
  `check:assets`.

### Changed
- The CV contact row carries the **real LinkedIn and GitHub addresses** instead
  of the words "LinkedIn" and "GitHub", matching the two rows above it (email,
  website) and the SSH TUI, which already rendered them that way. The words
  were dead ink on a printed CV: an address the reader cannot click is worth
  nothing without the URL beside it.
- Links inside prose are **underlined**. They were distinguished from body text
  by colour alone at a 1.45:1 difference — a WCAG 1.4.1 failure, and invisible
  to a reader who does not separate those two hues. The underline is 1px,
  dimmed to 45% and offset 3px, so it reads as a link without reading as 1995.
- Muted text that a reader is actually meant to read moved onto a new per-theme
  `--sz-muted` token. `--sz-overlay0`/`1`/`2` keep their canonical Catppuccin,
  Gruvbox and TokyoNight values and are now **decoration only** — borders,
  gutters, glyphs, separators. Article dates, reading times, breadcrumbs, code
  comments, the command palette's hints and paths were all real content
  rendered in decoration tokens, some as low as 2.15:1.
- The project index watermark numbers are generated content rather than DOM
  text. They are a background flourish carrying no information, and as real
  text the only way to pass contrast was to make a watermark as legible as the
  prose. As a counter they also renumber contiguously when the list is
  filtered, where the old build-time index left gaps.
- The mobile tap-to-top control now appears only once you are more than half a
  viewport down, and sits flush against the right edge of the screen rather
  than inset by the titlebar's notch padding. Parked at the top of the page it
  was a no-op occupying a tab stop.
- Search results stack on a phone — title on one line, the path or description
  full width beneath it at 0.85×, and rows tall enough to be real touch
  targets. The desktop row is two columns pushed apart, which at 390px
  squeezed both halves into slivers. The panel had simply never been designed
  for that width, because the palette only started shipping to mobile in this
  same release.

### Fixed
- Archive pages overflowed **horizontally by 12px** at phone width. The filter
  row is full-bleed so it can scroll edge to edge, and it got there with
  negative margins cancelling the host's padding — which works only while
  something clips, and nothing does since the host stopped being a scroller.
  The knock-on was the reported vertical symptom: a horizontal scrollbar eats
  vertical space, which pushes `100dvh` content past the fold and parks the
  fixed tab bar underneath it. Children carry their own inset now.
- The mobile search button never closed the palette, and on a cold phone load
  did nothing at all. Two separate faults: the palette's outside-click handler
  runs in the **capture** phase, so it hid the palette *before* the button's own
  handler re-opened it — a toggle that could only open; and the palette module
  was bundled as desktop-only, so on a phone the button was a visible, labelled
  control with nothing behind it unless the session happened to start at desktop
  width. It now lazy-loads on first press, toggles, and reports `aria-expanded`.
- Mermaid leaves a global tooltip `div` on `<body>` and styles it only inside
  the rendered SVG's scope, so at document level it was an unstyled in-flow
  block. It outlived its diagram: after visiting any page with one, every later
  page carried 6px of phantom scroll extent.
- **Tapping the status bar on iOS no longer does nothing.** The whole UI hung
  off a `position: fixed` window with `html, body { overflow: hidden }`, so the
  document had *zero* scroll extent and the real scroller was a `<main>` five
  boxes deep behind two shadow roots. iOS delivers that gesture to the main
  frame's scroll view only and never walks into an `overflow: auto` subtree, so
  it was a silent no-op. Under 768px the document scrolls again and the chrome
  is pinned. Three more symptoms of the same root cause went with it: the URL
  bar never collapsed, there was no pull-to-refresh, and Back always dumped you
  at the top of the page. Content below the fold is now also reachable with
  JavaScript disabled, which it was not.
- **A permanent keyboard trap** around the terminal window (WCAG 2.1.2, level
  A). The focus trap armed on the first <kbd>Tab</kbd> and was never released,
  so the skip link, the wallpaper controls and the Terms & Conditions and
  Privacy links were unreachable by keyboard for the rest of the session. It
  now arms only for a genuinely modal window, releases on <kbd>Esc</kbd>, and
  returns focus to whatever opened it.
- **`/404.html` rendered none of its own content.** The whole page body was
  written as light-DOM children of a component that has no `<slot>`, so it was
  silently dropped for every visitor the moment the component upgraded; all a
  reader ever saw was a stray line of keyboard hints. It is now plain markup
  with a real `<h1>`, and its ASCII slab is hidden from screen readers instead
  of being read out as 150 box-drawing characters.
- A closed terminal window stayed focusable and readable by screen readers —
  invisible, but still in the tab order behind the start screen. It is `inert`.
- The link picker declared itself a modal dialog but never moved focus into
  itself, which told assistive tech to hide the page *and* left the dialog
  unreachable. It manages and restores focus properly, as does the diagram
  lightbox, which had no dialog semantics at all.
- Landmarks and headings: the site had exactly one landmark, and its primary
  navigation contributed none at all because a `role="tablist"` was overriding
  it. `/`, `/blog/` and `/projects/` had no `<h1>`, and the projects list
  started at `<h3>`.
- Client-side navigation is announced to screen readers. It updated the title
  and moved focus, but said nothing; the only thing that spoke was the status
  bar accidentally re-reading `NORMAL ~/path` on every route change.
- Diagrams rendered at roughly one fifth their size for anyone with
  `prefers-reduced-motion` set — a transition on the SVG was still settling
  when Mermaid measured the graph, and the reduced-motion path skipped the
  animation that used to hide it.
- The copyright and legal links sat `position: fixed` over a rotating
  wallpaper photograph at unbounded contrast, and lost their focus ring
  entirely. They now have a backdrop and a real indicator.
- `prefers-contrast` and `forced-colors` are honoured. In Windows High Contrast
  Mode the `color-mix()` focus tints and `box-shadow` rings vanished completely,
  leaving no focus indicator anywhere.
- The CV contact links were under the 24×24px minimum touch target (WCAG 2.5.8).

## [1.7.0] - 2026-09-05

### Added
- The SSH TUI now reports audience measurement too, so terminal readers show up
  next to browser ones. It posts to the **same** Umami website as the web build
  over the internal compose network (`umami:3000` — no public egress, no new
  secret), using the website id already in `content/data/site.json` and the
  canonical web permalinks (`/blog/<slug>/`, `/projects/`, …) so one URL row
  counts reads from both surfaces. The two are told apart by tag — `tui` on
  every SSH event, `web` on the browser tag — and per-session counting uses a
  `crypto/rand` UUID rather than the visitor's IP, which is never forwarded.
  Terminal size is reported as the screen dimension; session start/end give
  visit duration. Tracking is silently off when `UMAMI_URL` is unset, and every
  failure — full queue, dead collector, timeout — is dropped without ever
  touching the input path.

### Fixed
- The privacy notice was inaccurate: it claimed the site runs **no analytics
  script in the browser** and documented only the masked-access-log/GoAccess
  measurement path, both of which stopped being true when self-hosted Umami was
  added four days after that notice was written. `/privacy/` now describes both
  systems, and spells out what the Umami script does and does not touch on the
  device (no cookie, no write to `localStorage`/`sessionStorage`, only a read of
  the optional `umami.disabled` opt-out flag) plus how to opt out. No change to
  what is actually collected — the notice now matches it.
- The Umami tag now honours **`Do Not Track`**. Umami's DNT check is gated
  behind the `data-do-not-track` attribute, which the tag never set — so a
  browser sending DNT had its signal read and ignored. With the attribute in
  place the script sends nothing at all for those visitors, and `/privacy/` says
  so.
- The TL;DR of *The Cookie Banner Was Always Optional* still claimed the browser
  runs **zero analytics JavaScript**, contradicting the post's own Umami section
  further down (added days later, when Umami landed). The summary now matches
  the body.

## [1.6.0] - 2026-09-04

### Added
- A build-time gate on content social-preview art: a post whose `poster` or
  `ogImage` is missing, malformed, or points at a file that isn't in the repo
  (or a project missing its `poster`) now fails the deploy gate instead of
  silently shipping with no social-preview image — LinkedIn's crawler renders
  WebP link previews unreliably, so the `.jpg` `ogImage` twin is mandatory
  alongside the `.webp` poster. Run it locally with `npm run check:assets`;
  it is deliberately not part of `npm run build`, so drafting a post before
  its art exists still builds.
- A copy-link control in the blog article share row, rendered as a real link so
  the browser's own "copy link address" works and it still functions with
  JavaScript disabled. It copies the clean canonical URL — never the campaign
  parameters the visitor may have arrived with.
- <kbd>y</kbd> copies the current article's URL in both renderers — the web
  reader and the SSH TUI, which puts it on the client's clipboard over OSC 52
  and echoes it in the status line for terminals that ignore the sequence.
- Share-intent tracking: clicking a share target (LinkedIn, X, Bluesky, email,
  or copy) records a `share` event with the network, so outgoing shares are
  measurable and not just inbound landings.

### Fixed
- The email share link tagged itself `utm_medium=social`; it now says `email`.
  The utm parameters were assembled as a pre-urlencoded literal, which is what
  hid the wrong value — they are now built readably from the canonical URL.
- Campaign parameters (`utm_*`, `fbclid`, `gclid`) are now cleared from the
  address bar once the landing page view has been recorded, so they no longer
  travel along when a visitor copies the URL and shares it themselves.
- The SSH TUI never actually copied anything to the client's clipboard. The
  OSC 52 escape was prefixed onto the rendered frame, but bubbletea's renderer
  resets its frame buffer on every message and only flushes on the framerate
  ticker, so the frame carrying the sequence was overwritten before it could
  reach the wire — the status line said `copied:` while the clipboard stayed
  untouched. The escape is now written straight to the session. This also
  repairs copying an external link out of an article's link list.

### Security
- Bumped `golang.org/x/crypto` 0.55.0 → 0.56.0 in the TUI, clearing GO-2026-6354
  and GO-2026-6355 — two SSH channel-deadlock DoS advisories reachable through
  `tui.runSSH` → `ssh.Server.ListenAndServe` → `ssh.NewServerConn`, published
  after the 0.55.0 bump and failing the `govulncheck` gate. `x/crypto` 0.56.0
  requires a `go 1.26.0` directive (Go orders `1.26` before `1.26.0`), so
  `tui/go.mod` states the patch version; CI and the Docker builder already pin
  Go 1.26.6.

## [1.5.1] - 2026-09-03

### Security
- Bumped `golang.org/x/crypto` 0.52.0 → 0.55.0 in the TUI, clearing GO-2026-6303
  — reachable through `tui.runSSH` → `ssh.Server.ListenAndServe` → the SSH
  server handshake — which was failing the `govulncheck` deploy gate.

### Fixed
- The article outline rail (`sz-toc`) appended a stray `§` to every entry on a
  hard page load: it stripped the heading's `##` level indicator but not the
  `§` permalink `sz-markdown` injects alongside it. Whether the leak showed
  depended on load order — on SPA navigation the outline was collected before
  the permalinks existed — so both chrome nodes are now stripped unconditionally.

## [1.5.0] - 2026-08-31

### Changed
- The CV now separates capabilities from technologies. In the shared source
  (`content/data/cv.json`), `expertise` moved from a flat list to labelled
  groups — the shape `skills` already used — and the technology stack is grouped
  into five curated categories instead of seven exhaustive ones. All three
  renderers follow: the web include, the `/cv.md` export, and the Go/TUI
  generator.
- Reworked the CV's section set and order: a new **Selected engineering work**
  section (backed by a new `evidence` key, with optional source links) sits
  after Work experience, "Digital skills" became **Technical stack** and moved
  above Education, and the Interests section is gone. Nine sections, still in
  lockstep across the three renderers per the `check:cv` drift guard.
- Editorial pass over the CV copy: a shorter summary, deduplicated capability
  lists, tightened role bullets and a curated stack. The printed CV is back to
  **3 A4 pages** from 5, with no change to font size, line-height or margins.
- Updated the `/cv/` meta description to match the page's wording.

### Fixed
- The printed CV wasted up to a full page of blank space: `.sz-cv__job` and
  `.sz-cv__job-group` were `break-inside: avoid`, so a role — or a single bullet
  group — that no longer fit in a page remainder jumped whole to the next page.
  Nothing inside a role is atomic now; what is pinned instead is every
  heading-to-body join (`break-after: avoid` on the job title, its meta line and
  each group label), and individual bullets, which never split mid-item.
- The CV photo carried `loading="lazy"` despite sitting above the fold, so a
  print/PDF render that never scrolls the print page dropped it silently.
- Copy and typography nits in the CV source: a hyphenated compound that broke
  across a line as "long-" / "term", ASCII quotes where the printed page wants
  typographic ones, and a non-parallel bullet construction.

## [1.4.2] - 2026-08-27

### Fixed
- `/cv/` rendered unstyled when reached by in-page navigation (the `/cv/` links on
  `about` and `whoami`) instead of a fresh load. The SPA router replaces only
  `#main-content` and never touched `<head>`, so `cv.css` — which `base.njk`
  emits per page — was never loaded, leaving the CV with base styles only.
  Page-scoped stylesheets now carry a `page-css-*` id, and the router adopts
  whichever one the destination page needs but the current document lacks,
  waiting for a linked sheet so the new content is never painted unstyled. This
  also restores syntax highlighting when an article is reached from a page that
  carries no Prism styles — the same latent bug, one page-scoped stylesheet over.
- `/cv/print/` never opened the print dialog, and its "Print / Save as PDF"
  button did nothing. The behaviour was an inline `<script>`, and the site's CSP
  (`script-src 'self' https://analytics.zych.be`, with no `'unsafe-inline'`)
  blocks inline execution. Moved to `/assets/cv-print.js`, served from `'self'`;
  the CSP is unchanged.

## [1.4.1] - 2026-08-27

### Fixed
- The `szych-web` image build failed on v1.4.0: `npm run build` ran the CV drift
  guard, which reads `tui/cv.go`, but the web image's build context deliberately
  contains only `content/` and `web/` — so the check hit
  `ENOENT: /repo/tui/cv.go` and took the build (and therefore the deploy) down.
  The guard is a repo-level, cross-renderer check, so it moved out of
  `npm run build` into its own `check-cv` CI job over the full checkout, and
  `deploy` now waits on it — the same "cannot be skipped" guarantee, in the one
  place that can actually see all three renderers.

### Security
- Bumped the TUI's Go toolchain 1.26.5 → 1.26.6 (CI `setup-go` + `golang` base
  image) and `golang.org/x/net` 0.54.0 → 0.55.0, clearing five reachable
  standard-library vulnerabilities reported by `govulncheck` — GO-2026-6218
  (`net/url` quadratic `resolvePath`), GO-2026-6090 (`crypto/tls`
  post-handshake messages), GO-2026-6088 (`encoding/xml`), GO-2026-5972
  (`encoding/asn1`), and GO-2026-5026 (`net/http` + `x/net`). Reachable via
  `tui.FetchWakapi` and Glamour's markdown rendering.

## [1.4.0] - 2026-08-27

### Added
- CV / résumé page at `/cv/` (web) and a matching `cv` screen in the TUI, both rendered from a single structured source, `content/data/cv.json`. Europass-informed structure (Work experience, Education & training, Digital/Language skills) with CEFR language levels, covering version control & CI/CD alongside the frontend/backend/infrastructure stack. Reached from the `about` and `whoami` pages — deliberately not a top-nav tab.
- The page is styled in the site's own vocabulary rather than as a foreign document: the identity block is framed as a `❯ whoami --full` panel (the same chrome the content widgets use), section headings carry prose's `##` indicator and tinted band, work experience runs down a timeline rail with one marker per role, lists use the site's `●`/`○` markers, skills render as the article tag chip, and all vertical spacing sits on the `--sz-line-px` line grid.
- Plain-text/Markdown résumé at `/cv.md` — `curl stephan.zych.be/cv.md` returns the CV, generated from the same source.
- Print-optimised `/cv/print/` page: a chrome-free A4 layout with a "Print / Save as PDF" button, so the reader exports a clean PDF straight from the browser — no committed binary, no typesetting toolchain, always in sync with the data.
- Rich `Person`/`ProfilePage` JSON-LD on `/cv/` (occupation, employer, education, skills).
- `npm run check:cv` drift guard (wired into `build`) — fails if the shared headline facts, or the CV section headings across the web/TUI/Markdown renderers, drift apart.

### Changed
- The rendered **html** view is now the site-wide default (it was the line-numbered **markdown**/code view). Pages ship `data-view="reading"` in the markup, so first paint — and a no-JS visit, where the code view's line-number gutter is never generated — already lands on the rendered view. A visitor who picks **markdown** still gets it back on the next page.
- Retitled the internal styleguide page to just "Styleguide" — it no longer opens in the code view.

### Security
- Bumped `golang.org/x/text` 0.37.0 → 0.39.0 in the TUI to clear GO-2026-5970, reachable via `tui.main` → `log.Warn` → `norm.Form.Properties`, which was failing the deploy's `govulncheck` gate.

## [1.3.1] - 2026-08-02

### Added
- New post: "Typing Got Cheap. Judgement Didn't." (`/blog/terminal-agent-workbench/`) — review as the scarce resource once agents do the typing, and the terminal workflow built around it: a worktree per agent (workmux + tmux), prompts written in Neovim (prompt.nvim), rules enforced by machines, and line-anchored review in tuicr that exports straight back as the next prompt. Illustrated with `tuicr` and `workmux` screenshots captured in a sample repo.

## [1.3.0] - 2026-07-28

### Changed
- Blog posts are now filed as `content/blog/YYYY-MM-DD-<slug>.md`, so the markdown corpus reads in publication order on disk instead of alphabetically. **URLs are unchanged** — Eleventy already drops a date prefix from `page.fileSlug`, and the TUI now strips it too (`tui/content.go`), so both renderers keep resolving `/blog/<slug>/`.
- Redesigned the in-article series nav to fit the terminal aesthetic and align with the reading column. Reading view shows a constrained card with numbered part rows (`01`, `02`, …), the current part highlighted and tagged `Reading`; code view now renders a markdown-source twin (`.sz-md-series`) inside the numbered body so line numbers run through it — mirroring the TUI's "part N of …" block. Replaces the full-width, plain bulleted list that read as broken with a single published part.
- Reworked the blog-archive series badge (`.post-row__series`) — a `≡` glyph, the series name in lavender, and the part number as an accent chip, in place of the flat single pill.

### Security
- Bumped the TUI's Go toolchain 1.26.2 → 1.26.5 (CI `setup-go` + `golang` Docker base image) to clear five reachable standard-library vulnerabilities via `tui.FetchWakapi` — GO-2026-5856 (crypto/tls ECH), GO-2026-5039 (net/textproto), GO-2026-5037 (crypto/x509), GO-2026-4971 (net), GO-2026-4918 (net/http HTTP/2) — which were failing the deploy's `govulncheck` gate.

## [1.2.2] - 2026-07-08

### Security
- Bumped `github.com/yuin/goldmark` 1.7.8 → 1.7.17 in the TUI (transitive via Glamour) to clear GO-2026-5320 (goldmark XSS), which was failing the deploy's `govulncheck` gate.

## [1.2.1] - 2026-07-08

### Removed
- Phone number on the Terms & Conditions page — email remains the contact channel.

## [1.2.0] - 2026-07-06

### Added
- `BlogPosting` JSON-LD now emits `publisher` (Organization + logo) and `dateModified`.
- Share links carry `utm_source`/`utm_medium=social` so referred visits are attributable in Umami.
- Reusable `<sz-glass>` UI primitive — an Apple-style "liquid glass" material (SVG-displacement refraction, tint, inset specular shine) that wraps any content and is themeable via CSS custom properties (`--glass-radius`, `--glass-tint`, `--glass-shine-*`, `--glass-backdrop`, `--glass-shadow`) and a `scale` attribute.

### Changed
- Retitled the terminal-style-site post to "I Reimplemented tmux in CSS" (URL/slug unchanged).
- The start-screen launcher now sits on the `<sz-glass>` material, and each launcher item adapts its ink to the wallpaper directly behind it — a button over a light patch flips to dark text/icons while its neighbours over dark areas stay light. Hover is a soft translucent lozenge that follows the same per-item tone.

### Fixed
- Blog-post social preview images are now JPG (`og:image`/`twitter:image` via a new `ogImage` front-matter twin of each WebP poster) so LinkedIn renders link previews reliably.

## [1.1.0] - 2026-07-02

### Added
- Project pages now show a metadata card (client · role · when, plus a live link
  when a project has a public URL) at the top of the case study, in both the web
  reading/code views and the TUI. Driven by optional `client`, `role`, `timeframe`,
  and `liveUrl` front matter on `content/projects/*.md`; each row renders only when
  its field is set.
- The eFarmz case study now carries inline illustrations — the product box photo and
  a responsive device mockup of the storefront.
- Site-wide keyboard navigation on desktop: Up/Down arrows and `j`/`k` scroll any
  page; on the projects and blog listings the first item is focused on load and
  arrows / `h j k l` roam the (filtered) items, Tab jumps to the tag filters, and a
  focused filter hands back to the arrows; `space` (as well as `enter`) activates
  the focused link/menu item; `q` mirrors `esc` — closing overlays, backing a blog
  post or project page out to its archive, or otherwise dropping focus back to the
  content.
- Company-name mentions (STEPHANZYCH / STEPHAN ZYCH SRL) now link to the company
  site (https://stephanzych.be) on the about, contact, privacy, and terms pages.
- Person JSON-LD now declares the employer (`worksFor` STEPHANZYCH / STEPHAN ZYCH
  SRL, VAT, stephanzych.be), linking the personal site to the company for SEO.
- Inline illustrations across several case studies — AMA La Girafe, Boxify,
  Climespace, MyTribuNews, minds&more, and Réseau Entreprendre Bruxelles now carry
  in-content imagery.
- Réseau Entreprendre Bruxelles now has a project poster (previously none).
- The Art Blanc case study embeds a short, self-hosted showcase video (MP4,
  autoplay/loop/muted); the TUI reader renders a "▶ video" note in its place.
- Six more case studies embed a self-hosted showcase video (Abattoir, minds&more,
  Melting Pom, Réseau Entreprendre Bruxelles, 20km de Bruxelles, The Pod BW).
- Two new project case studies — **20km de Bruxelles** (2014) and **The Pod BW**
  (2022).

### Changed
- Refreshed project posters with higher-quality visuals: Boxify (302×167 → 1140×855
  device mockup), Climespace (765×575 → 1536×890 mockup), Daoust (400×293 → a
  dajobs.be hero screenshot), AMA La Girafe (→ the classroom-app screenshot), and
  MyTribuNews (→ a Tribu magazine hero; the compositor UI moved in-content).
- The default Open Graph / Twitter image is now a real homepage screenshot
  (`/assets/social-card.jpg`, 1200×630, generated by `screenshot.mjs`) instead of
  a decorative wallpaper. Posts and projects still use their own `poster`.

### Removed
- The Orange Digital Center project page and its poster asset.
- Live-site links on project pages — both the in-prose "Live at …" links and the
  `liveUrl` metadata-card rows — since the agency client sites are now offline and
  the links 404ed.
- The mobile top-bar text-size ("aA") control — mobile browsers provide their own
  text zoom. Desktop keeps the control.

### Fixed
- Corrected role/attribution on three project pages: Réseau Entreprendre Bruxelles
  (frontend + WordPress integration and setup, not backend/deployment), MyTribuNews
  (frontend plus integration with a Laravel backend built by another engineer), and
  AMA La Girafe (dropped an overstated "designed to evolve over time" claim).
- Article breadcrumb no longer wraps to a second line on narrow (mobile)
  viewports: the `~`/section crumbs stay put and only the current slug truncates
  with an ellipsis, keeping the breadcrumb on one line.
- Statusbar path no longer wraps to a second line on narrow (mobile) viewports:
  a long route now stays on one line and truncates with an ellipsis.
- Homepage typewriter tagline now centers every line: when a tagline wraps to two
  lines on narrow (mobile) viewports, the shorter line no longer hugs the left edge.
- Homepage `<title>` (and og/twitter titles) is now "Stéphan Zych — engineering
  notes & experiments" instead of the redundant, mis-accented "Home — Stephan Zych".

## [1.0.0] - 2026-06-30

### Added
- Two front-ends over one shared `content/` source: an Eleventy static site
  (`web/`, Lit + TypeScript) and a real terminal UI served over SSH (`tui/`,
  Go + Charm — Wish · Bubble Tea · Glamour).
- Content system for blog posts, project case studies, and standalone pages,
  with in-article **series navigation** rendered on both the web and the TUI.
- Cookieless, no-banner analytics: a Caddy access-log + **GoAccess** `/_stats`
  dashboard, plus self-hosted **Umami** at `analytics.zych.be` for the static
  sibling sites.
- SEO and metadata generation (OpenGraph, Twitter cards, JSON-LD) with an
  auto-generated `sitemap.xml` and `robots.txt`.
- Performance and accessibility work: build-time critical-CSS inlining,
  code-split JS, font preloading, and a Lighthouse/axe audit harness.
- Dockerised deployment — distroless SSH server + Caddy — with a GitHub Actions
  build-and-deploy pipeline.

[Unreleased]: https://github.com/monkeymonk/stephan.zych.be/compare/v1.17.4...HEAD
[1.17.4]: https://github.com/monkeymonk/stephan.zych.be/compare/v1.17.3...v1.17.4
[1.17.3]: https://github.com/monkeymonk/stephan.zych.be/compare/v1.17.2...v1.17.3
[1.17.2]: https://github.com/monkeymonk/stephan.zych.be/compare/v1.17.1...v1.17.2
[1.17.1]: https://github.com/monkeymonk/stephan.zych.be/compare/v1.17.0...v1.17.1
[1.17.0]: https://github.com/monkeymonk/stephan.zych.be/compare/v1.16.0...v1.17.0
[1.16.0]: https://github.com/monkeymonk/stephan.zych.be/compare/v1.15.2...v1.16.0
[1.15.2]: https://github.com/monkeymonk/stephan.zych.be/compare/v1.15.1...v1.15.2
[1.15.1]: https://github.com/monkeymonk/stephan.zych.be/compare/v1.15.0...v1.15.1
[1.15.0]: https://github.com/monkeymonk/stephan.zych.be/compare/v1.14.0...v1.15.0
[1.14.0]: https://github.com/monkeymonk/stephan.zych.be/compare/v1.13.2...v1.14.0
[1.13.2]: https://github.com/monkeymonk/stephan.zych.be/compare/v1.13.1...v1.13.2
[1.13.1]: https://github.com/monkeymonk/stephan.zych.be/compare/v1.13.0...v1.13.1
[1.13.0]: https://github.com/monkeymonk/stephan.zych.be/compare/v1.12.1...v1.13.0
[1.12.1]: https://github.com/monkeymonk/stephan.zych.be/compare/v1.12.0...v1.12.1
[1.12.0]: https://github.com/monkeymonk/stephan.zych.be/compare/v1.11.3...v1.12.0
[1.11.3]: https://github.com/monkeymonk/stephan.zych.be/compare/v1.11.2...v1.11.3
[1.11.2]: https://github.com/monkeymonk/stephan.zych.be/compare/v1.11.1...v1.11.2
[1.11.1]: https://github.com/monkeymonk/stephan.zych.be/compare/v1.11.0...v1.11.1
[1.11.0]: https://github.com/monkeymonk/stephan.zych.be/compare/v1.10.0...v1.11.0
[1.10.0]: https://github.com/monkeymonk/stephan.zych.be/compare/v1.9.3...v1.10.0
[1.9.3]: https://github.com/monkeymonk/stephan.zych.be/compare/v1.9.2...v1.9.3
[1.9.2]: https://github.com/monkeymonk/stephan.zych.be/compare/v1.9.1...v1.9.2
[1.9.1]: https://github.com/monkeymonk/stephan.zych.be/compare/v1.9.0...v1.9.1
[1.9.0]: https://github.com/monkeymonk/stephan.zych.be/compare/v1.8.1...v1.9.0
[1.8.1]: https://github.com/monkeymonk/stephan.zych.be/compare/v1.8.0...v1.8.1
[1.8.0]: https://github.com/monkeymonk/stephan.zych.be/compare/v1.7.0...v1.8.0
[1.7.0]: https://github.com/monkeymonk/stephan.zych.be/compare/v1.6.0...v1.7.0
[1.6.0]: https://github.com/monkeymonk/stephan.zych.be/compare/v1.5.1...v1.6.0
[1.5.1]: https://github.com/monkeymonk/stephan.zych.be/compare/v1.5.0...v1.5.1
[1.5.0]: https://github.com/monkeymonk/stephan.zych.be/compare/v1.4.2...v1.5.0
[1.4.2]: https://github.com/monkeymonk/stephan.zych.be/compare/v1.4.1...v1.4.2
[1.4.1]: https://github.com/monkeymonk/stephan.zych.be/compare/v1.4.0...v1.4.1
[1.4.0]: https://github.com/monkeymonk/stephan.zych.be/compare/v1.3.1...v1.4.0
[1.3.1]: https://github.com/monkeymonk/stephan.zych.be/compare/v1.3.0...v1.3.1
[1.3.0]: https://github.com/monkeymonk/stephan.zych.be/compare/v1.2.2...v1.3.0
[1.2.2]: https://github.com/monkeymonk/stephan.zych.be/compare/v1.2.1...v1.2.2
[1.2.1]: https://github.com/monkeymonk/stephan.zych.be/compare/v1.2.0...v1.2.1
[1.2.0]: https://github.com/monkeymonk/stephan.zych.be/compare/v1.1.0...v1.2.0
[1.1.0]: https://github.com/monkeymonk/stephan.zych.be/compare/v1.0.0...v1.1.0
[1.0.0]: https://github.com/monkeymonk/stephan.zych.be/releases/tag/v1.0.0

import { LitElement, html, css, nothing } from "lit";
import { customElement, property, state } from "lit/decorators.js";
import { scrollbarStyles, mobileQuery } from "../core/styles.js";
import { observerRoot } from "../core/scroll.js";
import { isInputFocused, singleKeyAllowed } from "../core/keyboard.js";

@customElement("sz-portfolio")
export class SzPortfolio extends LitElement {
  @property({
    attribute: "filters",
    converter: {
      fromAttribute: (value: string | null) =>
        value
          ? value
              .split(",")
              .map((filter) => filter.trim())
              .filter(Boolean)
          : [],
      toAttribute: (value: string[]) => value.join(","),
    },
  })
  filters: string[] = [];

  // Initial number of items shown, and the batch revealed each time the
  // user scrolls to the bottom (lazy-load / infinite scroll).
  @property({ attribute: "page-size", type: Number }) pageSize = 20;

  // "grid" (default) renders slotted items as a tiled card grid (projects);
  // "list" flows them as a plain block so a slotted list keeps its own styling (blog).
  @property({ attribute: "layout" }) layout = "grid";

  // Blog-only: squeeze the filter bar to one row that scrolls, leaving room
  // for the slotted language filter reserved below. Projects do not set this.
  @property({ type: Boolean, reflect: true }) compact = false;

  @state() private activeFilter = "";
  @state() private visible = 0;
  @state() private matchedCount = 0;
  @state() private countAnnouncement = "";

  private observer?: IntersectionObserver;
  /** Only announce counts the user caused; the first render is not news. */
  private announceCount = false;
  private rovingActive: HTMLElement | null = null;

  static styles = [
    scrollbarStyles,
    css`
      :host {
        display: block;
        padding: 20px;
        height: 100%;
        overflow-y: auto;
      }
      .filter-bar {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        margin-bottom: 16px;
        padding-bottom: 12px;
        padding-left: 10px;
        padding-right: 10px;
        border-bottom: 1px solid var(--sz-surface0, #313244);
        position: sticky;
        top: 0;
        background: var(--sz-base, #1e1e2e);
        z-index: 2;
      }
      /* display:contents keeps the tag buttons as direct flex items of
         .filter-bar outside compact mode, so the layout is unchanged. */
      .filter-bar__tags {
        display: contents;
      }
      :host([compact]) .filter-bar {
        flex-wrap: nowrap;
        align-items: center;
        gap: 8px;
        padding-bottom: 8px;
        margin-bottom: 12px;
      }
      :host([compact]) .filter-bar__tags {
        display: flex;
        flex: 1 1 auto;
        min-width: 0;
        gap: 6px;
        overflow-x: auto;
        scrollbar-width: none;
      }
      :host([compact]) .filter-bar__tags::-webkit-scrollbar {
        display: none;
      }
      /* Right-edge fade hints that the row scrolls further. */
      :host([compact]) .filter-bar__tags {
        mask-image: linear-gradient(to right, #000 calc(100% - 24px), transparent);
      }
      /* Reserved slot for a future language filter: separated once something
         is actually slotted into it. */
      :host([compact]) ::slotted([slot="lang-filter"]) {
        display: flex;
        align-items: center;
        flex: none;
        border-left: 1px solid var(--sz-surface0, #313244);
        padding-left: 8px;
      }
      :host([compact]) .filter-btn {
        padding: 2px 8px;
        font-size: calc(var(--sz-font-size, 13px) * 0.82);
        border-radius: 999px;
        flex-shrink: 0;
        line-height: 1.5;
      }
      .filter-btn {
        padding: 4px 12px;
        border: 1px solid var(--sz-surface1, #45475a);
        border-radius: 4px;
        background: transparent;
        color: var(--sz-subtext, #a6adc8);
        cursor: pointer;
        font-family: inherit;
        font-size: var(--sz-font-size, 13px);
        transition: all 0.2s;
      }
      .filter-btn:hover {
        border-color: var(--sz-accent, #89b4fa);
        color: var(--sz-text, #cdd6f4);
      }
      .filter-btn.active {
        background: var(--sz-accent, #89b4fa);
        color: var(--sz-base, #1e1e2e);
        border-color: var(--sz-accent, #89b4fa);
      }
      /* tmux tiled-pane grid: 1px gaps over a border-coloured backplate
       render as shared single-line pane separators */
      .list {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
        grid-auto-rows: 1fr;
        gap: 1px;
        background: var(--sz-surface0, #313244);
        border: 1px solid var(--sz-surface0, #313244);
      }
      @media (max-width: 768px) {
        .list {
          grid-template-columns: 1fr;
        }
      }
      /* plain block: let the slotted list (e.g. .post-list) keep its own layout */
      .list--list {
        display: block;
        grid-template-columns: none;
        gap: 0;
        background: transparent;
        border: 0;
      }

      /* zero-height marker observed to trigger the next lazy-load batch */
      .sentinel {
        height: 1px;
      }

      /* tmux-style status footer */
      .pager {
        display: flex;
        align-items: center;
        justify-content: flex-end;
        gap: 12px;
        margin-top: 16px;
        padding-top: 12px;
        border-top: 1px solid var(--sz-surface0, #313244);
        font-size: calc(var(--sz-font-size, 13px) * 0.9);
        /* The result count is content a reader reads, and at 0.9x there is no
           large-text exemption; --sz-overlay1 is 3.70-4.48:1 across the themes. */
        color: var(--sz-muted, #989caf);
      }
      .pager__info {
        white-space: nowrap;
      }

      @media (max-width: 768px) {
        /* Stop being a scroller: iOS Safari only delivers the status-bar
           scroll-to-top tap to the main frame's scroll view, and a nested
           overflow:auto host swallows the gesture for the whole archive.

           No horizontal padding on the host either. The filter row wants to be
           full-bleed so it can scroll edge to edge, and the obvious way to get
           there — negative margins cancelling the host's padding — overflowed
           the document by exactly that padding on the right, because nothing in
           this subtree clips any more now that the host is overflow:visible.
           Children that want the inset carry it themselves instead, at the
           16px every other mobile surface uses (article prose, page prose,
           CV, article header and footer) — the archive used to sit at 12 and
           read as a misaligned column against them. */
        :host {
          padding: 12px 0;
          height: auto;
          overflow: visible;
        }
        /* Filter tags: one horizontally-scrollable line instead of wrapping
           into many rows. The titlebar is position:fixed here, so a sticky top
           of 0 would park the bar underneath it. The host's 12px top padding
           never applies (the page's global "* { padding: 0 }" reset outranks
           :host), so the bar carries its own gap below the titlebar, which
           also keeps it off the titlebar once stuck. It sits and sticks 1px up, tucked
           under the titlebar, and pads 1px more to compensate: at fractional
           device-pixel ratios the two edges round apart and scrolled rows
           showed through the hairline seam. */
        .filter-bar {
          top: calc(var(--sz-mobile-chrome-top) - 1px);
          margin-top: -1px;
          padding-top: 7px;
          flex-wrap: nowrap;
          overflow-x: auto;
          scrollbar-width: none;
          padding-left: 16px;
          padding-right: 16px;
        }
        .filter-bar::-webkit-scrollbar {
          display: none;
        }
        /* Compact mode scrolls .filter-bar__tags, not .filter-bar itself;
           keep the bar's own 16px side padding, just drop its overflow. */
        :host([compact]) .filter-bar {
          overflow: visible;
        }
        .filter-btn {
          flex-shrink: 0;
        }
        /* .list is deliberately absent: a post row and a project pane are
           tap targets, so they run edge to edge and carry the 16px gutter in
           their own padding (styles/base.css). Insetting the list too would
           stack the two and push the text to 30px. */
        .sentinel,
        .pager {
          margin-left: 16px;
          margin-right: 16px;
        }
      }

      /* Print: the archive becomes a plain list of every entry. After the
         mobile block because an A4 page box is ~680px wide, so
         (max-width: 768px) matches while printing too. */
      @media print {
        :host {
          display: block;
          padding: 0;
          height: auto;
          overflow: visible;
        }
        /* Filtering, lazy-load and the tmux-style counter are all interaction
           state that paper cannot carry — and the filter bar is sticky, so it
           would reprint on every page. */
        .filter-bar,
        .sentinel,
        .pager {
          display: none;
        }
        /* The 1px-gap-over-a-backplate trick that fakes shared tmux pane
           separators prints as a wall of dark gridded cards. Flow the panes
           instead: a printed grid also fragments unpredictably across page
           boundaries, while blocks break cleanly (each pane carries its own
           hairline box from styles/print.css). */
        .list,
        .list--list {
          display: block;
          gap: 0;
          background: none;
          border: 0;
        }
      }

      /* Announcement-only. Clipped rather than display:none — a hidden live
         region is never announced. */
      .sr-live {
        position: absolute;
        width: 1px;
        height: 1px;
        margin: -1px;
        padding: 0;
        overflow: hidden;
        clip-path: inset(50%);
        white-space: nowrap;
        border: 0;
      }
    `,
  ];

  private toggleFilter(filter: string) {
    this.activeFilter = this.activeFilter === filter ? "" : filter;
    this.announceCount = true;
    this.visible = this.pageSize; // reset the lazy-load window on filter change
    this.dispatchEvent(
      new CustomEvent("filter-change", {
        detail: { filter: this.activeFilter },
        bubbles: true,
        composed: true,
      }),
    );
  }

  protected firstUpdated() {
    this.visible = this.pageSize;
    this.syncScrollRegion();
    this.applyView();
    const slot = this.shadowRoot?.querySelector("slot");
    slot?.addEventListener("slotchange", () => this.applyView());
    this.setupObserver();

    document.addEventListener("keydown", this.onRovingKey, true);
    // The lazy-load root differs per scroll mode, and a stale root just stops
    // intersecting — the archive would silently never load its next batch.
    mobileQuery.addEventListener("change", this.onScrollModeChange);

    if (!mobileQuery.matches) {
      this.applyRoving();
      requestAnimationFrame(() => {
        const first = this.focusables()[0];
        first?.focus();
      });
    }
  }

  // axe flags a scrollable container that no keyboard user can reach
  // (scrollable-region-focusable). On desktop this host IS the scroller, so it
  // needs a tab stop and a name; wave 1 handed scrolling back to the document
  // under 768px, where a tab stop here would be a dead end.
  private syncScrollRegion() {
    if (mobileQuery.matches) {
      this.removeAttribute("tabindex");
      this.removeAttribute("role");
      this.removeAttribute("aria-label");
      return;
    }
    this.tabIndex = 0;
    this.setAttribute("role", "region");
    this.setAttribute("aria-label", "Entries");
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    this.observer?.disconnect();
    mobileQuery.removeEventListener("change", this.onScrollModeChange);
    document.removeEventListener("keydown", this.onRovingKey, true);
  }

  protected updated(changed: Map<PropertyKey, unknown>) {
    if (
      changed.has("activeFilter") ||
      changed.has("visible") ||
      changed.has("pageSize")
    ) {
      this.applyView();
      // Keep filling while the sentinel stays in view (e.g. container taller
      // than one batch): re-observing re-fires the callback with current state.
      if (this.visible < this.matchedCount) this.reobserve();
    }
  }

  private get items(): HTMLElement[] {
    return Array.from(this.querySelectorAll<HTMLElement>("[data-tags]"));
  }

  private matched(): HTMLElement[] {
    if (!this.activeFilter) return this.items;
    return this.items.filter((el) =>
      (el.getAttribute("data-tags") ?? "")
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean)
        .includes(this.activeFilter),
    );
  }

  private applyView() {
    const all = this.items;
    const matched = this.matched();
    this.matchedCount = matched.length;
    const shown = new Set(matched.slice(0, this.visible));
    for (const el of all) {
      el.style.display = shown.has(el) ? "" : "none";
    }
    this.applyGroups(shown);

    if (this.announceCount) {
      const noun = this.matchedCount === 1 ? "entry" : "entries";
      this.countAnnouncement =
        shown.size < this.matchedCount
          ? `Showing ${shown.size} of ${this.matchedCount} ${noun}`
          : `${this.matchedCount} ${noun}`;
    }

    // Keep the roving tabindex valid as items are filtered/lazy-loaded, without
    // stealing focus — only firstUpdated()'s initial pass focuses an item.
    if (!this.rovingActive || !this.focusables().includes(this.rovingActive)) {
      this.applyRoving();
    }
  }

  // Month groups (blog archive): hide a group whose posts are all filtered out
  // or beyond the lazy-load window, and keep its header count in sync with the
  // visible posts. No-op for layouts without `.post-group` (e.g. projects).
  private applyGroups(shown: Set<HTMLElement>) {
    const groups = this.querySelectorAll<HTMLElement>(".post-group");
    for (const group of groups) {
      const posts = group.querySelectorAll<HTMLElement>("[data-tags]");
      let count = 0;
      for (const p of posts) if (shown.has(p)) count++;
      group.style.display = count ? "" : "none";
      const badge = group.querySelector<HTMLElement>(".post-month__count");
      if (badge) badge.textContent = String(count);
    }
  }

  // Roving-focus target for each currently visible matched item, in DOM order.
  // A hidden item (display:none, or inside a closed <details>) has no
  // offsetParent, so this naturally tracks the same set applyView() shows.
  private focusables(): HTMLElement[] {
    const targets: HTMLElement[] = [];
    for (const el of this.items) {
      if (el.offsetParent === null) continue;
      const target = el.matches("a")
        ? el
        : el.querySelector<HTMLElement>("[data-row-link]") ?? el.querySelector<HTMLElement>("a");
      if (target) targets.push(target);
    }
    return targets;
  }

  // Give the active item (default: the first) the sole Tab stop; everyone
  // else drops out of sequential Tab order via tabindex="-1".
  private applyRoving(active?: HTMLElement) {
    const list = this.focusables();
    const target = active ?? list[0];
    for (const el of list) {
      el.setAttribute("tabindex", el === target ? "0" : "-1");
    }
    this.rovingActive = target ?? null;
  }

  // Number of columns in the current row, for ArrowUp/ArrowDown grid movement.
  private columns(): number {
    if (this.layout === "list") return 1;
    const list = this.focusables();
    if (list.length === 0) return 1;
    const firstTop = list[0].offsetTop;
    const count = list.filter((el) => el.offsetTop === firstTop).length;
    return Math.max(1, count);
  }

  private moveRoving(dx: number, dy: number) {
    const list = this.focusables();
    if (list.length === 0) return;
    const current = this.rovingActive ? list.indexOf(this.rovingActive) : -1;
    const from = current >= 0 ? current : 0;
    const next = Math.min(
      Math.max(from + dx + dy * this.columns(), 0),
      list.length - 1,
    );
    if (next === from) return;
    this.applyRoving(list[next]);
    list[next].focus();
    list[next].scrollIntoView({ block: "nearest" });
  }

  // Deepest focused element, walking into shadow roots.
  private deepActive(): Element | null {
    let el: Element | null = document.activeElement;
    while (el?.shadowRoot?.activeElement) {
      el = el.shadowRoot.activeElement;
    }
    return el;
  }

  // Capture-phase so this wins over the bubble-phase tmux-bar/neovim letter
  // and scroll shortcuts while focus is inside the grid.
  private onRovingKey = (e: KeyboardEvent) => {
    if (mobileQuery.matches) return;
    if (isInputFocused()) return;
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    // Document-level capture-phase listener: on /styleguide/ a sz-markdown
    // wide-table demo shares the page with this grid. Let arrow keys scroll
    // a focused table wrapper natively instead of moving roving focus.
    if ((e.target as Element | null)?.closest?.(".sz-table-scroll")) return;

    // The hjkl aliases are bare character keys and answer to the WCAG 2.1.4
    // switch; the arrow keys they mirror are not, and always work.
    const chars = singleKeyAllowed();

    const active = this.deepActive();
    if (!active) return;

    // A focused filter button hands off to the grid: arrows/hjkl jump focus
    // into the (already filter-restricted) roving item instead of no-op'ing.
    const navKey =
      ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(e.key) ||
      (chars && ["h", "j", "k", "l"].includes(e.key));
    const onFilter =
      !!this.shadowRoot?.contains(active) && !!(active as HTMLElement).closest?.(".filter-btn");
    if (onFilter) {
      if (!navKey) return;
      const list = this.focusables();
      if (list.length === 0) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      const target = this.rovingActive && list.includes(this.rovingActive) ? this.rovingActive : list[0];
      this.applyRoving(target);
      target.focus();
      target.scrollIntoView({ block: "nearest" });
      return;
    }

    const gridItem = active.closest("[data-tags]");
    const inGrid =
      this.focusables().includes(active as HTMLElement) ||
      (gridItem !== null && this.items.includes(gridItem as HTMLElement));
    if (!inGrid) return;

    switch (e.key) {
      case "ArrowLeft":
        e.preventDefault();
        e.stopImmediatePropagation();
        this.moveRoving(-1, 0);
        return;
      case "h":
        if (!chars) return;
        e.preventDefault();
        e.stopImmediatePropagation();
        this.moveRoving(-1, 0);
        return;
      case "ArrowRight":
        e.preventDefault();
        e.stopImmediatePropagation();
        this.moveRoving(1, 0);
        return;
      case "l":
        if (!chars) return;
        e.preventDefault();
        e.stopImmediatePropagation();
        this.moveRoving(1, 0);
        return;
      case "ArrowUp":
        e.preventDefault();
        e.stopImmediatePropagation();
        this.moveRoving(0, -1);
        return;
      case "k":
        if (!chars) return;
        e.preventDefault();
        e.stopImmediatePropagation();
        this.moveRoving(0, -1);
        return;
      case "ArrowDown":
        e.preventDefault();
        e.stopImmediatePropagation();
        this.moveRoving(0, 1);
        return;
      case "j":
        if (!chars) return;
        e.preventDefault();
        e.stopImmediatePropagation();
        this.moveRoving(0, 1);
        return;
      case "Enter":
      case " ":
        e.preventDefault();
        e.stopImmediatePropagation();
        this.rovingActive?.click();
        return;
      case "Tab": {
        if (e.shiftKey) return;
        const btn = this.shadowRoot?.querySelector<HTMLElement>(".filter-btn");
        if (!btn) return;
        e.preventDefault();
        e.stopImmediatePropagation();
        btn.focus();
        return;
      }
      default:
        return;
    }
  };

  private onScrollModeChange = () => {
    // Defer a frame: the media query and the layout it drives do not flip in a
    // guaranteed order, and observerRoot() measures the live scroller.
    requestAnimationFrame(() => {
      this.setupObserver();
      // The host stops being the scroller under 768px, so its tab stop and
      // region role have to come and go with the breakpoint.
      this.syncScrollRegion();
    });
  };

  private setupObserver() {
    const sentinel = this.shadowRoot?.querySelector(".sentinel");
    if (!sentinel) return;
    // On desktop the host is the scroller; under 768px the document is, and an
    // IntersectionObserver rooted at the host would never intersect again.
    const root = observerRoot();
    this.observer?.disconnect();
    this.observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) this.revealMore();
      },
      { root, rootMargin: "300px" },
    );
    this.observer.observe(sentinel);
  }

  private reobserve() {
    const sentinel = this.shadowRoot?.querySelector(".sentinel");
    if (!sentinel || !this.observer) return;
    this.observer.unobserve(sentinel);
    this.observer.observe(sentinel);
  }

  private revealMore() {
    if (this.visible >= this.matchedCount) return;
    this.announceCount = true;
    this.visible = Math.min(this.matchedCount, this.visible + this.pageSize);
  }

  render() {
    const noun = this.matchedCount === 1 ? "entry" : "entries";
    const shown = Math.min(this.visible, this.matchedCount);
    const hasMore = shown < this.matchedCount;
    return html`
      ${this.filters.length > 0
        ? html`
            <div class="filter-bar" role="group" aria-label="Filter entries by tag">
              <div class="filter-bar__tags">
                <button
                  class="filter-btn ${this.activeFilter === "" ? "active" : ""}"
                  aria-pressed=${this.activeFilter === ""}
                  @click=${() => this.toggleFilter("")}
                >
                  All
                </button>
                ${this.filters.map(
                  (f) => html`
                    <button
                      class="filter-btn ${this.activeFilter === f
                        ? "active"
                        : ""}"
                      aria-pressed=${this.activeFilter === f}
                      @click=${() => this.toggleFilter(f)}
                    >
                      ${f}
                    </button>
                  `,
                )}
              </div>
              <slot name="lang-filter"></slot>
            </div>
          `
        : nothing}
      <div class="list list--${this.layout}">
        <slot></slot>
      </div>
      <div class="sentinel" aria-hidden="true"></div>
      <div class="pager">
        <span class="pager__info">
          ${hasMore
            ? `${shown} of ${this.matchedCount} — scroll to load more`
            : `${this.matchedCount} ${noun}`}
        </span>
      </div>
      ${/* Filtering and lazy-loading both change the result count silently:
            the pager text is not a live region and the items themselves are
            just shown or hidden. */ ""}
      <span class="sr-live" role="status" aria-live="polite">${this.countAnnouncement}</span>
    `;
  }
}

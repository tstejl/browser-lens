/**
 * English, the source language. Every other catalog has the type of this one, so a missing or
 * extra message fails the typecheck. A message with a number or a name in it is a function that
 * returns the whole sentence: word order and plurals differ between languages, so the UI never
 * glues translated words together. The vocabulary is in AGENTS.md, "Wording".
 */

function count(n: number, one: string, many = `${one}s`): string {
  return `${String(n)} ${n === 1 ? one : many}`;
}

export const en = {
  pageTitle: "Browser Lens history",

  /** Words and buttons that several views share. */
  common: {
    cancel: "Cancel",
    close: "Close",
    showMore: "Show more",
    loading: "Loading",
    select: "Select",
    pages: (n: number) => count(n, "page"),
    selected: (n: number) => `${String(n)} selected`,
    redirects: (n: number) => count(n, "redirect"),
    /** A period of time, as in "Sun, Dec 13, 22:07 to 22:31". */
    range: (from: string, to: string) => `${from} to ${to}`
  },

  nav: {
    views: "Views",
    browse: "Browse",
    rules: "Rules",
    history: "History",
    domains: "Sites",
    sessions: "Sessions",
    hidden: "Hidden entries",
    "keep-list": "Keep list",
    settings: "Settings",
    toLight: "Switch to light mode",
    toDark: "Switch to dark mode",
    loadingHistory: "Loading history",
    about: (view: string) => `About ${view}`
  },

  /** The help in each view's info panel, one short point per item. */
  pageInfo: {
    history: [
      "Your normal history. Each page shows the redirects that led to it.",
      "Selecting a day or hour selects its pages. Kept pages are skipped unless they carry trackers.",
      "Deleting a page also deletes its redirects. You can turn that off in Settings."
    ],
    domains: [
      "Every site in your history, with its pages and redirects.",
      "Selecting a site selects its pages. Kept pages are skipped unless they carry trackers."
    ],
    sessions: [
      "Pages of one site visited within 30 minutes of each other form a session.",
      "Selecting a session selects its pages. Kept pages are skipped unless they carry trackers."
    ],
    hidden: [
      "The browser leaves redirects and embedded pages out of its history list.",
      "This view finds them in a copy of the History file.",
      "Deleting goes through the browser. The file is not changed."
    ],
    "keep-list": [
      "Selecting a whole day, hour, site or session skips these pages.",
      "Pages with trackers are still selected.",
      "Cleanup never deletes kept pages.",
      "To delete one, select it yourself."
    ]
  },

  refresh: {
    idle: "Refresh",
    busy: "Refreshing",
    done: "Up to date",
    reading: "Reading history",
    newPages: (n: number) => count(n, "new page"),
    updated: (time: string) => `Updated ${time}`
  },

  search: {
    open: "Search",
    openHint: "Search (/ or Ctrl+K)",
    closeHint: "Close search and clear it",
    placeholder: "Search words, site:example.com or re:pattern",
    history: "Search history",
    hidden: "Search hidden entries",
    invalidRegex: "Invalid regex in search"
  },

  filter: {
    open: "Filter",
    openHint: "Filter by type and age",
    closeHint: "Close filters and clear them",
    type: "Type",
    olderThan: "Older than",
    olderThanDate: "Older than a date",
    months: (n: number) => count(n, "month"),
    reset: "Reset",
    ordinary: "Normal",
    hops: "Redirects",
    trackers: "Trackers",
    embedded: "Embedded"
  },

  /** What narrows a list. A list both searched and filtered shows only what matches both. */
  matching: {
    search: "Matching search",
    filters: "Matching filters",
    both: "Matching search and filters"
  },

  bar: {
    clear: "Clear",
    delete: "Delete",
    deleting: "Deleting",
    move: "Move the action bar",
    moveHint: "Drag to the top or bottom. Double-click to switch between fixed and floating."
  },

  confirm: {
    deletePages: (pages: number, redirects: number) =>
      redirects > 0
        ? `Delete ${count(pages, "page")} and ${count(redirects, "redirect")}?`
        : `Delete ${count(pages, "page")}?`,
    deleteHidden: (n: number) => `Delete ${count(n, "hidden entry", "hidden entries")}?`,
    keptPages: (n: number) => `Includes ${count(n, "kept page", "kept pages")}`,
    keptPagesWithTrackers: (n: number) => `Includes ${String(n)} kept, with trackers`,
    onKeepList: (n: number) => `Includes ${count(n, "kept entry", "kept entries")}`,
    alsoFromHistory: (n: number) => `Includes ${String(n)} from normal history`,
    final: "This can't be undone"
  },

  /** The toast after a deletion. */
  done: {
    pages: (n: number) => `${count(n, "page")} deleted`,
    hidden: (n: number) => `${count(n, "hidden entry", "hidden entries")} deleted`,
    redirectsToo: (n: number) => `and ${count(n, "redirect")} with them`
  },

  history: {
    today: "Today",
    yesterday: "Yesterday",
    /** Over the date in the bar when it is neither today nor yesterday. */
    showing: "Showing",
    previousDay: "Previous day",
    nextDay: "Next day",
    goToDay: "Go to a day",
    previousMonth: "Previous month",
    nextMonth: "Next month",
    perHour: "Pages per hour, newest first",
    hourPages: (hour: string, n: number) => `${hour}, ${count(n, "page")}`,
    selectMatches: (n: number) => `Select all ${count(n, "match", "matches")}`,
    noMatch: "No pages match.",
    empty: "No history yet.",
    kept: "Kept",
    sameSite: "Same site",
    rowDelete: (title: string) => `Delete ${title}`,
    /** How a redirect was made: by the server's answer, or by the page itself. */
    server: "server",
    client: "client",
    trackerCount: (n: number) => count(n, "tracker"),
    trackingParameterCount: (n: number) => count(n, "tracking parameter"),
    trackingParameters: "Tracking parameters"
  },

  groups: {
    sites: (n: number) => count(n, "site"),
    sessions: (n: number) => count(n, "session"),
    lastVisit: (when: string) => `Last visit ${when}`,
    selectGroup: (title: string) => `Select ${title}`,
    openAll: (n: number) => `Open all ${String(n)} pages in History`,
    open: "Open in History",
    empty: "Nothing in your history yet."
  },

  hidden: {
    choose: "Choose your History file",
    chooseDetail: "Read on this device and never changed.",
    chooseFile: "Choose file",
    chooseAnother: "Choose another file",
    reading: "Reading",
    loadedAt: (time: string) => `Loaded at ${time}`,
    drop: "Drop your History file",
    dropDetail: "Anywhere on this page works",
    notHistoryFile: "This is not a browser History file.",
    readFailed: (reason: string) => `Couldn't read the file: ${reason}`,
    where: "Where is the History file?",
    whereHelp:
      "Paste the path into the file picker's name box. If the browser won't let it be read while it runs, copy the file somewhere else and choose the copy.",
    whereProfiles: "Other profiles use their folder name instead of Default.",
    allShown: "All shown",
    entries: (n: number) => count(n, "entry", "entries"),
    entriesMatching: {
      search: (n: number) => `${count(n, "entry", "entries")} matching search`,
      filters: (n: number) => `${count(n, "entry", "entries")} matching filters`,
      both: (n: number) => `${count(n, "entry", "entries")} matching search and filters`
    },
    found: (n: number) => `${String(n)} found`,
    deleted: (n: number) => `${String(n)} deleted`,
    noneLeft: "Nothing hidden left in this file.",
    noMatch: "No hidden entries match.",
    /** In front of the address a redirect ended on. */
    ledTo: "Led to",
    more: (n: number) => `and ${String(n)} more`,
    visits: (n: number) => count(n, "visit"),
    legend: "Tags",
    legendTitle: "What the tags mean",
    tags: {
      hop: {
        label: "Redirect",
        about: "A page the browser passed through on the way to another page."
      },
      keyword: {
        label: "Search keyword",
        about: "Typed into the address bar as a site search."
      },
      embedded: {
        label: "Embedded",
        about: "Loaded inside another page, never opened by you."
      },
      trackers: {
        label: "Trackers",
        about: "The address carries tracking parameters."
      },
      visible: {
        label: "In history",
        about: "Also in your normal history. Selecting all skips it."
      },
      kept: {
        label: "Kept",
        about: "Matches your keep list. Selecting all skips it."
      }
    }
  },

  keepList: {
    types: {
      site: { label: "Site", explains: "Every page of the site and its subdomains." },
      "starts-with": { label: "Starts with", explains: "Addresses that begin with this." },
      exact: { label: "Exact", explains: "Only this address, character for character." },
      pattern: { label: "Regex", explains: "Addresses matching a JavaScript regex." }
    },
    showType: "Show rules of type",
    all: "All",
    addRule: "Add rule",
    ruleType: "Rule type",
    rule: "Rule",
    keeps: "Keeps",
    skips: "Skips",
    scheme: "Scheme",
    valueLabel: "Rule value",
    /** Shown around the rule just added: before, the rule, after. */
    added: (pages: number) => ({
      before: "Added ",
      after: `, keeps ${count(pages, "page")}. Type the next one.`
    }),
    matchesNothing: "Matches nothing in your history yet.",
    keepsPages: (n: number) => `Keeps ${count(n, "page")} in your history.`,
    /** Followed by the address that would match. */
    withWww: (n: number) => `With www. it keeps ${count(n, "page")}:`,
    withoutWww: (n: number) => `Without www. it keeps ${count(n, "page")}:`,
    useThis: "Use this",
    finish: "Done",
    save: "Save",
    edit: "Edit",
    remove: "Remove",
    removeTitle: "Remove this rule?",
    removeNone: "It keeps no pages in your history right now.",
    removeDetail: (n: number) =>
      `${count(n, "page")} will no longer be kept. Your history itself is not changed.`,
    empty: "No rules yet. Nothing is kept.",
    emptyType: "No rules of this type.",
    errors: {
      empty: "Type something to keep.",
      site: "A site is a name like example.com.",
      address: "Use a full address, starting with https://",
      regex: (reason: string) => `Invalid regex: ${reason}`
    }
  },

  debug: {
    panel: "Debug panel",
    panelDetail:
      "Tools to tune looks and try features on the real pages. Release builds leave it out.",
    close: "Close",
    reset: "Reset",
    copy: "Copy values",
    copied: "Copied",
    glass: "Glass",
    glassNote: "The floating bar and its panels. Turn on Floating to see it.",
    presets: { thin: "Thin", middle: "Middle", thick: "Thick" },
    glassValues: {
      fillLight: "Fill, light",
      fillDark: "Fill, dark",
      blur: "Blur",
      saturate: "Saturation",
      bend: "Edge bend",
      rimLight: "Rim, light",
      rimDark: "Rim, dark",
      controlLight: "Buttons, light",
      controlDark: "Buttons, dark",
      shadow: "Shadow",
      gap: "Gap to panels",
      reach: "Blur past the edge"
    },
    lowestContrast: (light: string, dark: string) =>
      `Lowest text contrast: ${light} in light, ${dark} in dark`
  },

  settings: {
    title: "Settings",
    system: "System",
    systemIs: (example: string) => `System (${example})`,
    savedAt: (time: string) => `Saved at ${time}`,
    cleanupRunning: "Running cleanup",
    cleanupFinished: "Cleanup finished",
    cleanupFailed: "Cleanup failed",

    deleting: "Deleting",
    ask: "Ask before deleting two or more pages",
    askDetail: "Deleting just one never asks.",
    cascade: "Also delete a page's redirects",
    cascadeDetail: "When you delete a page, the redirects that led to it go too.",

    appearance: "Appearance",
    theme: "Theme",
    light: "Light",
    dark: "Dark",
    density: "Density",
    densityDetail: "Compact makes text and spacing smaller everywhere.",
    normal: "Normal",
    compact: "Compact",
    actionBar: "Action bar",
    actionBarDetail: "Where search, filters and Delete sit in each list.",
    top: "Top",
    bottom: "Bottom",
    barStyle: "Action bar style",
    barStyleDetail: "Floating lets the list scroll under a glass bar.",
    fixed: "Fixed",
    floating: "Floating",
    reduceTransparency: "Reduce transparency",
    reduceTransparencyDetail:
      "Solid bar and menus instead of glass. Also follows the system setting.",

    debug: "Debug",
    darkWeight: "Text weight in dark mode",
    darkWeightDetail: "Lighter offsets light text looking bolder on dark.",
    lighter: "Lighter",
    regular: "Regular",

    region: "Language, date and time",
    language: "Language",
    languageDetail: "System follows the browser's language.",
    dateFormat: "Date format",
    dateFormatDetail: "System follows the language. Day headings keep the weekday.",
    timeFormat: "Time format",
    hour24: (example: string) => `24-hour (${example})`,
    hour12: (example: string) => `12-hour (${example})`,
    weekStart: "Week starts on",
    weekStartDetail: "For the calendar.",

    cleanup: "Automatic cleanup",
    cleanupAbout:
      "A redirect is deleted only if every visit to it is older than its rule, it is not on the keep list, and your normal history shows no visits to it. Runs every 15 minutes, for redirects recorded since install.",
    cleanupAboutLabel: "When a redirect is deleted automatically",
    cleanupOn: "Delete redirects after a while",
    cleanupOnDetail: "Off by default. Pages you visited are never touched.",
    cleanupRules: "Cleanup rules",
    cleanupRulesDetail:
      "One per line: a site or * for every redirect, then a time in m, h or d. The most specific site wins.",
    saveRules: "Save cleanup rules",
    saveAndRun: "Save and run now",
    ruleError: (line: number, message: string) => `Line ${String(line)}: ${message}`,
    ruleFormat: 'Expected "<site or *> <number><m|h|d>"',
    ruleDuplicate: (site: string) => `"${site}" already has a rule`,

    log: "Recent cleanups",
    logEmpty: "Nothing has been cleaned up yet.",
    logShowAll: (n: number) => `Show all ${String(n)}`,
    logShowFewer: "Show fewer",
    logAutomatic: "Automatic cleanup",
    logPage: "Page deleted",
    logKept: {
      "keep-list": (url: string) => `Kept ${url}, on the keep list`,
      "has-visible-visits": (url: string) => `Kept ${url}, still in your history`,
      "final-of-other-chain": (url: string) => `Kept ${url}, a page you visited`,
      "recent-visit": (url: string) => `Kept ${url}, visited recently`,
      "not-a-url": (url: string) => `Kept ${url}, not a web address`
    }
  }
};

export type Messages = typeof en;

import type { Messages } from "./en";

/** Traditional Chinese, with Taiwan terms (網站, 重新導向, 預設), not converted from Simplified. */
export const zhTW: Messages = {
  pageTitle: "Browser Lens 歷史記錄",

  common: {
    cancel: "取消",
    close: "關閉",
    showMore: "顯示更多",
    loading: "載入中",
    select: "選取",
    pages: (n) => `${String(n)} 個網頁`,
    redirects: (n) => `${String(n)} 個重新導向`,
    range: (from, to) => `${from} 至 ${to}`
  },

  nav: {
    views: "檢視",
    browse: "瀏覽",
    rules: "規則",
    history: "歷史記錄",
    domains: "網站",
    sessions: "工作階段",
    hidden: "隱藏的項目",
    "keep-list": "保留清單",
    settings: "設定",
    toLight: "切換至淺色模式",
    toDark: "切換至深色模式",
    loadingHistory: "正在載入歷史記錄"
  },

  refresh: {
    idle: "重新整理",
    busy: "正在重新整理",
    done: "已是最新狀態",
    reading: "正在讀取歷史記錄",
    newPages: (n) => `${String(n)} 個新網頁`,
    updated: (time) => `更新時間：${time}`
  },

  search: {
    open: "搜尋",
    openHint: "搜尋（/ 或 Ctrl+K）",
    closeHint: "關閉搜尋並清除搜尋內容",
    placeholder: "輸入關鍵字、site:example.com 或 re:正規表示式",
    history: "搜尋歷史記錄",
    hidden: "搜尋隱藏的項目",
    invalidRegex: "搜尋內容中的正規表示式無效"
  },

  filter: {
    open: "篩選",
    openHint: "依類型和時間篩選",
    closeHint: "關閉篩選並清除條件",
    type: "類型",
    olderThan: "早於",
    olderThanDate: "早於特定日期",
    months: (n) => `${String(n)} 個月前`,
    reset: "重設",
    ordinary: "一般",
    hops: "重新導向",
    trackers: "追蹤器",
    embedded: "內嵌"
  },

  matching: {
    search: "符合搜尋條件",
    filters: "符合篩選條件",
    both: "同時符合搜尋和篩選條件"
  },

  bar: {
    clear: "取消選取",
    delete: "刪除",
    deleting: "正在刪除",
    pagesSelected: (n) => `已選取 ${String(n)} 個網頁`,
    sitesSelected: (n) => `已選取 ${String(n)} 個網站`,
    sessionsSelected: (n) => `已選取 ${String(n)} 個工作階段`,
    hiddenSelected: (n) => `已選取 ${String(n)} 個隱藏的項目`,
    onDays: (n) => `分布在 ${String(n)} 天`,
    plusRedirects: (n) => `連同 ${String(n)} 個重新導向`,
    keptSkipped: (n) => `已略過 ${String(n)} 個保留的網頁`,
    facts: (parts) => parts.join("，")
  },

  confirm: {
    deletePages: (pages, redirects) =>
      redirects > 0
        ? `要刪除 ${String(pages)} 個網頁和 ${String(redirects)} 個重新導向嗎？`
        : `要刪除 ${String(pages)} 個網頁嗎？`,
    deleteHidden: (n) => `要刪除 ${String(n)} 個隱藏的項目嗎？`,
    keptPages: (n) => `其中 ${String(n)} 個網頁在保留清單中，也會一併刪除`,
    keptPagesWithTrackers: (n) =>
      `其中 ${String(n)} 個網頁雖在保留清單中，但含有追蹤器，也會一併刪除`,
    onKeepList: (n) => `其中 ${String(n)} 個在保留清單中，也會一併刪除`,
    alsoFromHistory: (n) => `其中 ${String(n)} 個也會從一般歷史記錄中刪除`,
    final: "這項操作無法復原"
  },

  done: {
    pages: (n) => `已刪除 ${String(n)} 個網頁`,
    hidden: (n) => `已刪除 ${String(n)} 個隱藏的項目`,
    redirectsToo: (n) => `以及 ${String(n)} 個重新導向`
  },

  history: {
    today: "今天",
    yesterday: "昨天",
    showing: "目前顯示",
    previousDay: "前一天",
    nextDay: "後一天",
    goToDay: "前往特定日期",
    previousMonth: "上個月",
    nextMonth: "下個月",
    perHour: "每小時的網頁數，由新到舊",
    hourPages: (hour, n) => `${hour}，${String(n)} 個網頁`,
    selectIn: (day) => `選取${day}的網頁`,
    selectMatches: (n) => (n === 1 ? "選取 1 個相符項目" : `選取全部 ${String(n)} 個相符項目`),
    allPages: "所有網頁",
    ordinary: "一般網頁",
    hops: "含重新導向的網頁",
    trackers: "含追蹤器的網頁",
    noMatch: "沒有符合條件的網頁。",
    empty: "還沒有歷史記錄。",
    kept: "已保留",
    sameSite: "同一網站",
    rowDelete: (title) => `刪除 ${title}`,
    server: "伺服器",
    client: "網頁",
    trackerCount: (n) => `${String(n)} 個追蹤器`,
    trackingParameterCount: (n) => `${String(n)} 個追蹤參數`,
    trackingParameters: "追蹤參數"
  },

  groups: {
    sites: (n) => `${String(n)} 個網站`,
    sessions: (n) => `${String(n)} 個工作階段`,
    sessionsAbout: "同一網站的網頁，如果造訪間隔不超過 30 分鐘，就歸為一個工作階段。",
    lastVisit: (when) => `上次造訪：${when}`,
    selectGroup: (title) => `選取 ${title}`,
    openAll: (n) => `在歷史記錄中查看全部 ${String(n)} 個網頁`,
    open: "在歷史記錄中查看",
    empty: "歷史記錄中還沒有內容。"
  },

  hidden: {
    title: "隱藏的項目",
    about:
      "瀏覽器不會在歷史記錄清單中顯示重新導向和內嵌網頁。這個頁面會從 History 檔案的副本中找出這些項目；刪除作業由瀏覽器在自己的歷史記錄中執行，不會變更該檔案。",
    aboutLabel: "關於隱藏的項目",
    choose: "選擇你的 History 檔案",
    chooseDetail: "檔案只會在這部裝置上讀取，內容絕不會變更。",
    chooseFile: "選擇檔案",
    chooseAnother: "選擇其他檔案",
    reading: "正在讀取",
    loadedAt: (time) => `已於 ${time} 載入`,
    drop: "將你的 History 檔案拖放到這裡",
    dropDetail: "拖放到這個頁面的任何位置都可以",
    notHistoryFile: "這不是瀏覽器的 History 檔案。",
    readFailed: (reason) => `無法讀取檔案（${reason}）`,
    where: "History 檔案在哪裡？",
    whereHelp:
      "將路徑貼到檔案選擇視窗的「檔案名稱」欄位。如果瀏覽器執行時無法讀取該檔案，請將檔案複製到其他位置，再選擇副本。",
    whereProfiles: "如果使用其他設定檔，請將路徑中的 Default 換成該設定檔的資料夾名稱。",
    allShown: "清單中的所有項目",
    entries: (n) => `${String(n)} 個項目`,
    entriesMatching: {
      search: (n) => `${String(n)} 個項目符合搜尋條件`,
      filters: (n) => `${String(n)} 個項目符合篩選條件`,
      both: (n) => `${String(n)} 個項目同時符合搜尋和篩選條件`
    },
    found: (n) => `找到 ${String(n)} 個`,
    deleted: (n) => `已刪除 ${String(n)} 個`,
    noneLeft: "沒有可刪除的隱藏項目。",
    noMatch: "沒有符合條件的隱藏項目。",
    ledTo: "導向至",
    more: (n) => `以及另外 ${String(n)} 個`,
    visits: (n) => `${String(n)} 次造訪`,
    legend: "標籤",
    legendTitle: "標籤的意義",
    tags: {
      hop: { label: "重新導向", about: "瀏覽器開啟另一個網頁時，中途自動經過的網頁。" },
      keyword: { label: "搜尋關鍵字", about: "在網址列中使用網站搜尋時輸入的內容。" },
      embedded: { label: "內嵌", about: "在另一個網頁內載入，並不是你開啟的。" },
      trackers: { label: "追蹤器", about: "網址中含有追蹤參數。" },
      visible: { label: "在歷史記錄中", about: "也在一般歷史記錄中。全選時會略過。" },
      kept: { label: "已保留", about: "符合保留清單中的規則。全選時會略過。" }
    }
  },

  keepList: {
    title: "保留清單",
    about:
      "選取整天、整個小時、網站或工作階段時，會略過符合這些規則的網頁，但含有追蹤器的除外。自動清理絕不會刪除任何符合規則的網頁。你仍然可以自行選取個別網頁並刪除。",
    types: {
      site: { label: "網站", explains: "該網站及其子網域的所有網頁。" },
      "starts-with": { label: "開頭為", explains: "以此內容開頭的網址。" },
      exact: { label: "完全相符", explains: "僅限這個網址，每個字元都必須相同。" },
      pattern: { label: "正規表示式", explains: "與 JavaScript 正規表示式相符的網址。" }
    },
    showType: "要顯示的規則類型",
    all: "全部",
    addRule: "新增規則",
    ruleType: "規則類型",
    rule: "規則",
    keeps: "相符",
    skips: "不相符",
    scheme: "通訊協定",
    valueLabel: "規則內容",
    added: (pages) => ({
      before: "已新增 ",
      after: `，保留 ${String(pages)} 個網頁。可以繼續輸入下一條。`
    }),
    matchesNothing: "歷史記錄中還沒有相符的網頁。",
    keepsPages: (n) => `這條規則會保留歷史記錄中的 ${String(n)} 個網頁。`,
    withWww: (n) => `加上 www. 後可保留 ${String(n)} 個網頁：`,
    withoutWww: (n) => `去掉 www. 後可保留 ${String(n)} 個網頁：`,
    useThis: "使用這個網址",
    finish: "完成",
    save: "儲存",
    edit: "編輯",
    remove: "移除",
    removeTitle: "要移除這條規則嗎？",
    removeNone: "目前歷史記錄中沒有符合這條規則的網頁。",
    removeDetail: (n) => `${String(n)} 個網頁將不再受保留清單保護。歷史記錄本身不會改變。`,
    empty: "還沒有規則。目前沒有網頁受到保護。",
    emptyType: "沒有這個類型的規則。",
    errors: {
      empty: "請輸入要保留的內容。",
      site: "請輸入網站的網域名稱，例如 example.com。",
      address: "請使用以 https:// 開頭的完整網址",
      regex: (reason) => `正規表示式無效（${reason}）`
    }
  },

  settings: {
    title: "設定",
    system: "跟隨系統",
    systemIs: (example) => `自動（${example}）`,
    savedAt: (time) => `已於 ${time} 儲存`,
    cleanupRunning: "正在清理",
    cleanupFinished: "清理完成",
    cleanupFailed: "清理失敗",

    deleting: "刪除",
    ask: "刪除兩個以上的網頁前先確認",
    askDetail: "只刪除一個網頁時不會詢問。",
    cascade: "同時刪除網頁的重新導向",
    cascadeDetail: "刪除網頁時，導向該網頁的重新導向也會一併刪除。",

    appearance: "外觀",
    theme: "主題",
    light: "淺色",
    dark: "深色",
    density: "顯示密度",
    densityDetail: "緊湊模式會縮小所有文字和間距。",
    normal: "標準",
    compact: "緊湊",
    actionBar: "動作列",
    actionBarDetail: "搜尋、篩選和「刪除」按鈕在各個清單中的位置。",
    top: "頂端",
    bottom: "底部",

    debug: "偵錯",
    darkWeight: "深色模式的文字粗細",
    darkWeightDetail: "淺色文字在深色背景上會顯得較粗，選擇「較細」可抵銷這種效果。",
    lighter: "較細",
    regular: "標準",

    region: "語言、日期和時間",
    language: "語言",
    languageDetail: "「自動」使用瀏覽器的語言。",
    dateFormat: "日期格式",
    dateFormatDetail: "「自動」使用所選語言的格式。日期標題一律顯示星期。",
    timeFormat: "時間格式",
    hour24: (example) => `24 小時制（${example}）`,
    hour12: (example) => `12 小時制（${example}）`,
    weekStart: "每週的第一天",
    weekStartDetail: "用於日曆。",

    cleanup: "自動清理",
    cleanupAbout:
      "重新導向必須同時符合以下條件才會刪除：所有造訪都已超過規則指定的時間長度、不在保留清單中，而且一般歷史記錄中沒有它的造訪記錄。每 15 分鐘執行一次，只處理安裝這項擴充功能後記錄到的重新導向。",
    cleanupAboutLabel: "何時自動刪除重新導向",
    cleanupOn: "一段時間後刪除重新導向",
    cleanupOnDetail: "預設為關閉。自動清理絕不會刪除你造訪過的網頁。",
    cleanupRules: "清理規則",
    cleanupRulesDetail:
      "每行一條：先寫重新導向所在的網站（* 代表所有重新導向），再寫時間長度，單位為 m（分鐘）、h（小時）或 d（天）。如果有多條規則適用，以網站指定得最精確的規則為準。",
    saveRules: "儲存清理規則",
    saveAndRun: "儲存並立即清理",
    ruleError: (line, message) => `第 ${String(line)} 行：${message}`,
    ruleFormat: "格式應為 <網站或 *> <數字><m|h|d>",
    ruleDuplicate: (site) => `${site} 已有規則`,

    log: "最近的清理記錄",
    logEmpty: "還沒有清理過任何內容。",
    logAutomatic: "自動清理",
    logPage: "手動刪除網頁",
    logKept: {
      "keep-list": (url) => `未刪除 ${url}：在保留清單中`,
      "has-visible-visits": (url) => `未刪除 ${url}：仍在一般歷史記錄中`,
      "final-of-other-chain": (url) => `未刪除 ${url}：是你造訪過的網頁`,
      "recent-visit": (url) => `未刪除 ${url}：最近造訪過`,
      "not-a-url": (url) => `未刪除 ${url}：不是網址`
    }
  }
};

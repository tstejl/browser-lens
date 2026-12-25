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
    views: "檢視畫面",
    browse: "瀏覽",
    rules: "規則",
    history: "歷史記錄",
    domains: "網站",
    sessions: "工作階段",
    hidden: "隱藏項目",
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
    placeholder: "搜尋關鍵字、site:example.com 或 re:正規表示式",
    history: "搜尋歷史記錄",
    hidden: "搜尋隱藏項目",
    invalidRegex: "搜尋中的正規表示式無效"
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
    search: "符合搜尋",
    filters: "符合篩選",
    both: "同時符合搜尋和篩選"
  },

  bar: {
    clear: "取消選取",
    delete: "刪除",
    deleting: "正在刪除",
    pagesSelected: (n) => `已選取 ${String(n)} 個網頁`,
    sitesSelected: (n) => `已選取 ${String(n)} 個網站`,
    sessionsSelected: (n) => `已選取 ${String(n)} 個工作階段`,
    hiddenSelected: (n) => `已選取 ${String(n)} 個隱藏項目`,
    onDays: (n) => `分布在 ${String(n)} 天`,
    plusRedirects: (n) => `另有 ${String(n)} 個重新導向`,
    keptSkipped: (n) => `已略過 ${String(n)} 個保留的網頁`,
    facts: (parts) => parts.join("，")
  },

  confirm: {
    deletePages: (pages, redirects) =>
      redirects > 0
        ? `要刪除 ${String(pages)} 個網頁和 ${String(redirects)} 個重新導向嗎？`
        : `要刪除 ${String(pages)} 個網頁嗎？`,
    deleteHidden: (n) => `要刪除 ${String(n)} 個隱藏項目嗎？`,
    keptPages: (n) => `其中 ${String(n)} 個是保留的網頁`,
    keptPagesWithTrackers: (n) => `其中 ${String(n)} 個是含追蹤器的保留網頁`,
    onKeepList: (n) => `其中 ${String(n)} 個在保留清單中`,
    alsoFromHistory: (n) => `其中 ${String(n)} 個也會從歷史記錄中消失`,
    final: "這項操作無法復原"
  },

  done: {
    pages: (n) => `已刪除 ${String(n)} 個網頁`,
    hidden: (n) => `已刪除 ${String(n)} 個隱藏項目`,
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
    selectMatches: (n) => `選取全部 ${String(n)} 個相符項目`,
    allPages: "所有網頁",
    ordinary: "一般網頁",
    hops: "有重新導向的網頁",
    trackers: "有追蹤器的網頁",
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
    openAll: (n) => `在歷史記錄中開啟全部 ${String(n)} 個網頁`,
    open: "在歷史記錄中開啟",
    empty: "歷史記錄中還沒有內容。"
  },

  hidden: {
    title: "隱藏項目",
    about:
      "瀏覽器不會在歷史記錄清單中顯示重新導向和內嵌網頁。這個頁面會從 History 檔案的副本中找出這些項目；刪除作業仍透過瀏覽器進行。",
    aboutLabel: "關於隱藏項目",
    choose: "選擇你的 History 檔案",
    chooseDetail: "只在這部裝置上讀取，絕不會變更。",
    chooseFile: "選擇檔案",
    chooseAnother: "選擇其他檔案",
    reading: "正在讀取",
    loadedAt: (time) => `載入時間：${time}`,
    drop: "拖放你的 History 檔案",
    dropDetail: "放在這個頁面的任何位置都可以",
    notHistoryFile: "這不是瀏覽器的 History 檔案。",
    readFailed: (reason) => `無法讀取檔案（${reason}）`,
    where: "History 檔案在哪裡？",
    whereHelp:
      "將路徑貼到檔案選擇視窗的名稱欄位。如果瀏覽器執行時無法讀取該檔案，請將檔案複製到其他位置，再選擇副本。",
    whereProfiles: "其他設定檔使用各自的資料夾名稱，而不是 Default。",
    allShown: "顯示的所有項目",
    entries: (n) => `${String(n)} 個項目`,
    entriesMatching: {
      search: (n) => `${String(n)} 個項目符合搜尋`,
      filters: (n) => `${String(n)} 個項目符合篩選`,
      both: (n) => `${String(n)} 個項目同時符合搜尋和篩選`
    },
    found: (n) => `找到 ${String(n)} 個`,
    deleted: (n) => `已刪除 ${String(n)} 個`,
    noneLeft: "這個檔案中已沒有隱藏項目。",
    noMatch: "沒有符合條件的隱藏項目。",
    ledTo: "通往",
    more: (n) => `以及另外 ${String(n)} 個`,
    visits: (n) => `${String(n)} 次造訪`,
    legend: "標籤",
    legendTitle: "標籤的意義",
    tags: {
      hop: { label: "重新導向", about: "瀏覽器在前往另一個網頁途中經過的網頁。" },
      keyword: { label: "搜尋關鍵字", about: "在網址列中以網站搜尋方式輸入的內容。" },
      embedded: { label: "內嵌", about: "在另一個網頁內載入，並不是你開啟的。" },
      trackers: { label: "追蹤器", about: "網址中含有追蹤參數。" },
      visible: { label: "在歷史記錄中", about: "也在一般歷史記錄中。全選時會略過。" },
      kept: { label: "已保留", about: "符合你的保留清單。全選時會略過。" }
    }
  },

  keepList: {
    title: "保留清單",
    about:
      "選取整天、整個小時、網站或工作階段時會略過這些網頁，自動清理也絕不會刪除它們。你仍然可以自行選取某個網頁並刪除。",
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
    keeps: "保留",
    skips: "不保留",
    scheme: "通訊協定",
    valueLabel: "規則內容",
    added: (pages) => ({
      before: "已新增 ",
      after: `，保留 ${String(pages)} 個網頁。可以繼續輸入下一條。`
    }),
    matchesNothing: "歷史記錄中還沒有相符的網頁。",
    keepsPages: (n) => `保留歷史記錄中的 ${String(n)} 個網頁。`,
    withWww: (n) => `加上 www. 後可保留 ${String(n)} 個網頁：`,
    withoutWww: (n) => `去掉 www. 後可保留 ${String(n)} 個網頁：`,
    useThis: "使用這個網址",
    finish: "完成",
    save: "儲存",
    edit: "編輯",
    remove: "移除",
    removeTitle: "要移除這條規則嗎？",
    removeNone: "目前這條規則沒有保留歷史記錄中的任何網頁。",
    removeDetail: (n) => `將不再保留 ${String(n)} 個網頁。歷史記錄本身不會改變。`,
    empty: "還沒有規則，不會保留任何網頁。",
    emptyType: "沒有這個類型的規則。",
    errors: {
      empty: "請輸入要保留的內容。",
      site: "網站應為 example.com 這樣的名稱。",
      address: "請使用以 https:// 開頭的完整網址",
      regex: (reason) => `正規表示式無效（${reason}）`
    }
  },

  settings: {
    title: "設定",
    system: "跟隨系統",
    systemIs: (example) => `跟隨系統（${example}）`,
    savedAt: (time) => `已於 ${time} 儲存`,
    cleanupRunning: "正在清理",
    cleanupFinished: "清理完成",
    cleanupFailed: "清理失敗",

    deleting: "刪除",
    ask: "刪除兩個以上的網頁前先確認",
    askDetail: "只刪除一個網頁時不會詢問。",
    cascade: "同時刪除網頁的重新導向",
    cascadeDetail: "刪除網頁時，通往該網頁的重新導向也會一併刪除。",

    appearance: "外觀",
    theme: "主題",
    light: "淺色",
    dark: "深色",
    density: "顯示密度",
    densityDetail: "緊湊模式會縮小所有文字和間距。",
    normal: "標準",
    compact: "緊湊",
    actionBar: "動作列",
    actionBarDetail: "搜尋、篩選和刪除在各個清單中的位置。",
    top: "頂端",
    bottom: "底部",

    debug: "偵錯",
    darkWeight: "深色模式的文字粗細",
    darkWeightDetail: "較細的文字可以抵銷淺色文字在深色背景上顯得較粗的效果。",
    lighter: "較細",
    regular: "標準",

    region: "語言、日期和時間",
    language: "語言",
    languageDetail: "「跟隨系統」使用瀏覽器的語言。",
    dateFormat: "日期格式",
    dateFormatDetail: "「跟隨系統」使用所選語言的格式。日期標題一律顯示星期。",
    timeFormat: "時間格式",
    hour24: (example) => `24 小時制（${example}）`,
    hour12: (example) => `12 小時制（${example}）`,
    weekStart: "每週的第一天",
    weekStartDetail: "用於日曆。",

    cleanup: "自動清理",
    cleanupAbout:
      "只有當某個重新導向的所有造訪都早於規則指定的時間、不在保留清單中，而且一般歷史記錄中沒有相關造訪時，才會將其刪除。每 15 分鐘執行一次，只處理安裝後記錄的重新導向。",
    cleanupAboutLabel: "何時自動刪除重新導向",
    cleanupOn: "一段時間後刪除重新導向",
    cleanupOnDetail: "預設為關閉。絕不會刪除你造訪過的網頁。",
    cleanupRules: "清理規則",
    cleanupRulesDetail:
      "每行一條：先寫網站（* 代表所有重新導向），再寫時間，單位為 m（分鐘）、h（小時）或 d（天）。最明確的網站優先。",
    saveRules: "儲存清理規則",
    saveAndRun: "儲存並立即執行",
    ruleError: (line, message) => `第 ${String(line)} 行：${message}`,
    ruleFormat: "格式應為 <網站或 *> <數字><m|h|d>",
    ruleDuplicate: (site) => `${site} 已有規則`,

    log: "最近的清理",
    logEmpty: "還沒有清理過任何內容。",
    logAutomatic: "自動清理",
    logPage: "已刪除網頁",
    logKept: {
      "keep-list": (url) => `已保留 ${url}：在保留清單中`,
      "has-visible-visits": (url) => `已保留 ${url}：仍在歷史記錄中`,
      "final-of-other-chain": (url) => `已保留 ${url}：是你造訪過的網頁`,
      "recent-visit": (url) => `已保留 ${url}：最近造訪過`,
      "not-a-url": (url) => `已保留 ${url}：不是網址`
    }
  }
};

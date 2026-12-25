import type { Messages } from "./en";

/** Simplified Chinese, with mainland terms (网站, 重定向, 默认). */
export const zhCN: Messages = {
  pageTitle: "Browser Lens 历史记录",

  common: {
    cancel: "取消",
    close: "关闭",
    showMore: "显示更多",
    loading: "正在加载",
    select: "选择",
    pages: (n) => `${String(n)} 个网页`,
    redirects: (n) => `${String(n)} 个重定向`,
    range: (from, to) => `${from} 至 ${to}`
  },

  nav: {
    views: "视图",
    browse: "浏览",
    rules: "规则",
    history: "历史记录",
    domains: "网站",
    sessions: "会话",
    hidden: "隐藏条目",
    "keep-list": "保留列表",
    settings: "设置",
    toLight: "切换到浅色模式",
    toDark: "切换到深色模式",
    loadingHistory: "正在加载历史记录"
  },

  refresh: {
    idle: "刷新",
    busy: "正在刷新",
    done: "已是最新",
    reading: "正在读取历史记录",
    newPages: (n) => `${String(n)} 个新网页`,
    updated: (time) => `更新于 ${time}`
  },

  search: {
    open: "搜索",
    openHint: "搜索（/ 或 Ctrl+K）",
    closeHint: "关闭搜索并清除搜索内容",
    placeholder: "搜索关键词、site:example.com 或 re:正则表达式",
    history: "搜索历史记录",
    hidden: "搜索隐藏条目",
    invalidRegex: "搜索中的正则表达式无效"
  },

  filter: {
    open: "筛选",
    openHint: "按类型和时间筛选",
    closeHint: "关闭筛选并清除条件",
    type: "类型",
    olderThan: "早于",
    olderThanDate: "早于某个日期",
    months: (n) => `${String(n)} 个月前`,
    reset: "重置",
    ordinary: "普通",
    hops: "重定向",
    trackers: "跟踪器",
    embedded: "嵌入"
  },

  matching: {
    search: "符合搜索",
    filters: "符合筛选",
    both: "同时符合搜索和筛选"
  },

  bar: {
    clear: "取消选择",
    delete: "删除",
    deleting: "正在删除",
    pagesSelected: (n) => `已选择 ${String(n)} 个网页`,
    sitesSelected: (n) => `已选择 ${String(n)} 个网站`,
    sessionsSelected: (n) => `已选择 ${String(n)} 个会话`,
    hiddenSelected: (n) => `已选择 ${String(n)} 个隐藏条目`,
    onDays: (n) => `分布在 ${String(n)} 天`,
    plusRedirects: (n) => `另有 ${String(n)} 个重定向`,
    keptSkipped: (n) => `已跳过 ${String(n)} 个保留的网页`,
    facts: (parts) => parts.join("，")
  },

  confirm: {
    deletePages: (pages, redirects) =>
      redirects > 0
        ? `要删除 ${String(pages)} 个网页和 ${String(redirects)} 个重定向吗？`
        : `要删除 ${String(pages)} 个网页吗？`,
    deleteHidden: (n) => `要删除 ${String(n)} 个隐藏条目吗？`,
    keptPages: (n) => `其中 ${String(n)} 个是保留的网页`,
    keptPagesWithTrackers: (n) => `其中 ${String(n)} 个是带跟踪器的保留网页`,
    onKeepList: (n) => `其中 ${String(n)} 个在保留列表中`,
    alsoFromHistory: (n) => `其中 ${String(n)} 个也会从历史记录中消失`,
    final: "此操作无法撤消"
  },

  done: {
    pages: (n) => `已删除 ${String(n)} 个网页`,
    hidden: (n) => `已删除 ${String(n)} 个隐藏条目`,
    redirectsToo: (n) => `以及 ${String(n)} 个重定向`
  },

  history: {
    today: "今天",
    yesterday: "昨天",
    showing: "当前显示",
    previousDay: "前一天",
    nextDay: "后一天",
    goToDay: "转到某一天",
    previousMonth: "上个月",
    nextMonth: "下个月",
    perHour: "每小时的网页数，从新到旧",
    hourPages: (hour, n) => `${hour}，${String(n)} 个网页`,
    selectIn: (day) => `选择${day}的网页`,
    selectMatches: (n) => `选择全部 ${String(n)} 个匹配项`,
    allPages: "所有网页",
    ordinary: "普通网页",
    hops: "有重定向的网页",
    trackers: "有跟踪器的网页",
    noMatch: "没有符合条件的网页。",
    empty: "还没有历史记录。",
    kept: "已保留",
    sameSite: "同一网站",
    rowDelete: (title) => `删除 ${title}`,
    server: "服务器",
    client: "网页",
    trackerCount: (n) => `${String(n)} 个跟踪器`,
    trackingParameterCount: (n) => `${String(n)} 个跟踪参数`,
    trackingParameters: "跟踪参数"
  },

  groups: {
    sites: (n) => `${String(n)} 个网站`,
    sessions: (n) => `${String(n)} 个会话`,
    sessionsAbout: "同一网站的网页，如果访问间隔不超过 30 分钟，就归为一个会话。",
    lastVisit: (when) => `上次访问：${when}`,
    selectGroup: (title) => `选择 ${title}`,
    openAll: (n) => `在历史记录中打开全部 ${String(n)} 个网页`,
    open: "在历史记录中打开",
    empty: "历史记录中还没有内容。"
  },

  hidden: {
    title: "隐藏条目",
    about:
      "浏览器不会在历史记录列表中显示重定向和嵌入网页。此页面从 History 文件的副本中找出它们；删除仍通过浏览器进行。",
    aboutLabel: "关于隐藏条目",
    choose: "选择您的 History 文件",
    chooseDetail: "仅在此设备上读取，绝不更改。",
    chooseFile: "选择文件",
    chooseAnother: "选择其他文件",
    reading: "正在读取",
    loadedAt: (time) => `加载于 ${time}`,
    drop: "拖放您的 History 文件",
    dropDetail: "放在此页面的任意位置均可",
    notHistoryFile: "这不是浏览器的 History 文件。",
    readFailed: (reason) => `无法读取文件（${reason}）`,
    where: "History 文件在哪里？",
    whereHelp:
      "将路径粘贴到文件选择窗口的名称框中。如果浏览器运行时无法读取该文件，请将它复制到其他位置，然后选择副本。",
    whereProfiles: "其他个人资料使用各自的文件夹名称，而不是 Default。",
    allShown: "显示的全部条目",
    entries: (n) => `${String(n)} 个条目`,
    entriesMatching: {
      search: (n) => `${String(n)} 个条目符合搜索`,
      filters: (n) => `${String(n)} 个条目符合筛选`,
      both: (n) => `${String(n)} 个条目同时符合搜索和筛选`
    },
    found: (n) => `找到 ${String(n)} 个`,
    deleted: (n) => `已删除 ${String(n)} 个`,
    noneLeft: "此文件中已没有隐藏条目。",
    noMatch: "没有符合条件的隐藏条目。",
    ledTo: "通往",
    more: (n) => `以及另外 ${String(n)} 个`,
    visits: (n) => `${String(n)} 次访问`,
    legend: "标签",
    legendTitle: "标签的含义",
    tags: {
      hop: { label: "重定向", about: "浏览器在前往另一个网页的途中经过的网页。" },
      keyword: { label: "搜索关键词", about: "在地址栏中作为网站搜索输入的内容。" },
      embedded: { label: "嵌入", about: "在另一个网页内加载，并不是您打开的。" },
      trackers: { label: "跟踪器", about: "网址中带有跟踪参数。" },
      visible: { label: "在历史记录中", about: "也在正常历史记录中。全选时会跳过。" },
      kept: { label: "已保留", about: "符合您的保留列表。全选时会跳过。" }
    }
  },

  keepList: {
    title: "保留列表",
    about:
      "选择整天、整个小时、网站或会话时会跳过这些网页，自动清理也绝不会删除它们。您仍可以亲自选择某个网页并将其删除。",
    types: {
      site: { label: "网站", explains: "该网站及其子域名的所有网页。" },
      "starts-with": { label: "开头为", explains: "以此内容开头的网址。" },
      exact: { label: "完全匹配", explains: "仅限此网址，每个字符都必须相同。" },
      pattern: { label: "正则表达式", explains: "与 JavaScript 正则表达式匹配的网址。" }
    },
    showType: "要显示的规则类型",
    all: "全部",
    addRule: "添加规则",
    ruleType: "规则类型",
    rule: "规则",
    keeps: "保留",
    skips: "不保留",
    scheme: "协议",
    valueLabel: "规则内容",
    added: (pages) => ({
      before: "已添加 ",
      after: `，保留 ${String(pages)} 个网页。可以继续输入下一条。`
    }),
    matchesNothing: "历史记录中还没有匹配的网页。",
    keepsPages: (n) => `保留历史记录中的 ${String(n)} 个网页。`,
    withWww: (n) => `加上 www. 后可保留 ${String(n)} 个网页：`,
    withoutWww: (n) => `去掉 www. 后可保留 ${String(n)} 个网页：`,
    useThis: "使用此网址",
    finish: "完成",
    save: "保存",
    edit: "编辑",
    remove: "移除",
    removeTitle: "要移除此规则吗？",
    removeNone: "目前它没有保留历史记录中的任何网页。",
    removeDetail: (n) => `将不再保留 ${String(n)} 个网页。历史记录本身不会改变。`,
    empty: "还没有规则，不会保留任何网页。",
    emptyType: "没有此类型的规则。",
    errors: {
      empty: "请输入要保留的内容。",
      site: "网站应为 example.com 这样的名称。",
      address: "请使用以 https:// 开头的完整网址",
      regex: (reason) => `正则表达式无效（${reason}）`
    }
  },

  settings: {
    title: "设置",
    system: "跟随系统",
    systemIs: (example) => `跟随系统（${example}）`,
    savedAt: (time) => `已于 ${time} 保存`,
    cleanupRunning: "正在清理",
    cleanupFinished: "清理完成",
    cleanupFailed: "清理失败",

    deleting: "删除",
    ask: "删除两个或更多网页前先确认",
    askDetail: "只删除一个网页时不会询问。",
    cascade: "同时删除网页的重定向",
    cascadeDetail: "删除网页时，通往该网页的重定向也会一并删除。",

    appearance: "外观",
    theme: "主题",
    light: "浅色",
    dark: "深色",
    density: "显示密度",
    densityDetail: "紧凑模式会缩小所有文字和间距。",
    normal: "标准",
    compact: "紧凑",
    actionBar: "操作栏",
    actionBarDetail: "搜索、筛选和删除在各个列表中的位置。",
    top: "顶部",
    bottom: "底部",

    debug: "调试",
    darkWeight: "深色模式的文字粗细",
    darkWeightDetail: "较细的文字可以抵消浅色文字在深色背景上显得更粗的效果。",
    lighter: "较细",
    regular: "常规",

    region: "语言、日期和时间",
    language: "语言",
    languageDetail: "“跟随系统”使用浏览器的语言。",
    dateFormat: "日期格式",
    dateFormatDetail: "“跟随系统”使用所选语言的格式。日期标题始终显示星期。",
    timeFormat: "时间格式",
    hour24: (example) => `24 小时制（${example}）`,
    hour12: (example) => `12 小时制（${example}）`,
    weekStart: "每周的第一天",
    weekStartDetail: "用于日历。",

    cleanup: "自动清理",
    cleanupAbout:
      "只有当某个重定向的所有访问都早于规则规定的时间、它不在保留列表中，并且正常历史记录中没有它的访问时，才会将其删除。每 15 分钟运行一次，仅处理安装后记录的重定向。",
    cleanupAboutLabel: "何时自动删除重定向",
    cleanupOn: "一段时间后删除重定向",
    cleanupOnDetail: "默认关闭。绝不会删除您访问过的网页。",
    cleanupRules: "清理规则",
    cleanupRulesDetail:
      "每行一条：先写网站（* 表示所有重定向），再写时间，单位为 m（分钟）、h（小时）或 d（天）。最具体的网站优先。",
    saveRules: "保存清理规则",
    saveAndRun: "保存并立即运行",
    ruleError: (line, message) => `第 ${String(line)} 行：${message}`,
    ruleFormat: "格式应为 <网站或 *> <数字><m|h|d>",
    ruleDuplicate: (site) => `${site} 已有规则`,

    log: "最近的清理",
    logEmpty: "还没有清理过任何内容。",
    logAutomatic: "自动清理",
    logPage: "已删除网页",
    logKept: {
      "keep-list": (url) => `已保留 ${url}：在保留列表中`,
      "has-visible-visits": (url) => `已保留 ${url}：仍在历史记录中`,
      "final-of-other-chain": (url) => `已保留 ${url}：是您访问过的网页`,
      "recent-visit": (url) => `已保留 ${url}：最近访问过`,
      "not-a-url": (url) => `已保留 ${url}：不是网址`
    }
  }
};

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
    selected: (n) => `已选择 ${String(n)} 个`,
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
    hidden: "隐藏的条目",
    "keep-list": "保留列表",
    settings: "设置",
    toLight: "切换到浅色模式",
    toDark: "切换到深色模式",
    loadingHistory: "正在加载历史记录",
    about: (view) => `关于${view}`
  },

  /** The help in each view's info panel, one short point per item. */
  pageInfo: {
    history: [
      "您的普通历史记录。每个网页会显示通往它的重定向。",
      "选择某天或某小时会选择其中的网页。保留列表中的网页会被跳过，带有跟踪器的除外。",
      "删除网页时也会删除它的重定向。可以在设置中关闭。"
    ],
    domains: [
      "历史记录中的所有网站，以及它们的网页和重定向。",
      "选择网站会选择其中的网页。保留列表中的网页会被跳过，带有跟踪器的除外。"
    ],
    sessions: [
      "同一网站的网页，如果访问间隔不超过 30 分钟，就归为一个会话。",
      "选择会话会选择其中的网页。保留列表中的网页会被跳过，带有跟踪器的除外。"
    ],
    hidden: [
      "浏览器不会在历史记录列表中显示重定向和嵌入的网页。",
      "此页面从 History 文件的副本中找出它们。",
      "删除由浏览器执行，不会改动该文件。"
    ],
    "keep-list": [
      "选择整天、整个小时、网站或会话时，会跳过这些网页。",
      "带有跟踪器的网页仍会被选择。",
      "清理绝不会删除保留列表中的网页。",
      "要删除某个网页，请手动选择它。"
    ]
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
    placeholder: "输入关键词、site:example.com 或 re:正则表达式",
    history: "搜索历史记录",
    hidden: "搜索隐藏的条目",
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
    search: "符合搜索条件",
    filters: "符合筛选条件",
    both: "同时符合搜索和筛选条件"
  },

  bar: {
    clear: "取消选择",
    delete: "删除",
    deleting: "正在删除",
    move: "移动操作栏",
    moveHint: "拖到顶部或底部。双击可在固定和悬浮之间切换。"
  },

  confirm: {
    deletePages: (pages, redirects) =>
      redirects > 0
        ? `要删除 ${String(pages)} 个网页和 ${String(redirects)} 个重定向吗？`
        : `要删除 ${String(pages)} 个网页吗？`,
    deleteHidden: (n) => `要删除 ${String(n)} 个隐藏的条目吗？`,
    keptPages: (n) => `包括 ${String(n)} 个保留的网页`,
    keptPagesWithTrackers: (n) => `包括 ${String(n)} 个带跟踪器的保留网页`,
    onKeepList: (n) => `包括 ${String(n)} 个保留的条目`,
    alsoFromHistory: (n) => `包括普通历史记录中的 ${String(n)} 个`,
    final: "此操作无法撤销"
  },

  done: {
    pages: (n) => `已删除 ${String(n)} 个网页`,
    hidden: (n) => `已删除 ${String(n)} 个隐藏的条目`,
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
    selectMatches: (n) => (n === 1 ? "选择 1 个匹配项" : `选择全部 ${String(n)} 个匹配项`),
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
    lastVisit: (when) => `上次访问：${when}`,
    selectGroup: (title) => `选择 ${title}`,
    openAll: (n) => `在历史记录中查看全部 ${String(n)} 个网页`,
    open: "在历史记录中查看",
    empty: "历史记录中还没有内容。"
  },

  hidden: {
    choose: "选择您的 History 文件",
    chooseDetail: "仅在此设备上读取，绝不更改。",
    chooseFile: "选择文件",
    chooseAnother: "选择其他文件",
    reading: "正在读取",
    loadedAt: (time) => `加载于 ${time}`,
    drop: "将您的 History 文件拖放到此处",
    dropDetail: "拖放到此页面的任意位置均可",
    notHistoryFile: "这不是浏览器的 History 文件。",
    readFailed: (reason) => `无法读取文件（${reason}）`,
    where: "History 文件在哪里？",
    whereHelp:
      "将路径粘贴到文件选择窗口的“文件名”框中。如果浏览器运行时无法读取该文件，请将它复制到其他位置，然后选择副本。",
    whereProfiles: "如果使用其他个人资料，请将路径中的 Default 换成该个人资料的文件夹名称。",
    allShown: "列表中的所有条目",
    entries: (n) => `${String(n)} 个条目`,
    entriesMatching: {
      search: (n) => `${String(n)} 个条目符合搜索条件`,
      filters: (n) => `${String(n)} 个条目符合筛选条件`,
      both: (n) => `${String(n)} 个条目同时符合搜索和筛选条件`
    },
    found: (n) => `找到 ${String(n)} 个`,
    deleted: (n) => `已删除 ${String(n)} 个`,
    noneLeft: "没有可删除的隐藏条目。",
    noMatch: "没有符合条件的隐藏条目。",
    ledTo: "跳转到",
    more: (n) => `以及另外 ${String(n)} 个`,
    visits: (n) => `${String(n)} 次访问`,
    legend: "标签",
    legendTitle: "标签的含义",
    tags: {
      hop: { label: "重定向", about: "浏览器打开另一个网页时，中途自动经过的网页。" },
      keyword: { label: "搜索关键词", about: "在地址栏中使用网站搜索时输入的内容。" },
      embedded: { label: "嵌入", about: "在另一个网页内加载，并不是您打开的。" },
      trackers: { label: "跟踪器", about: "网址中带有跟踪参数。" },
      visible: { label: "在历史记录中", about: "也在普通历史记录中。全选时会跳过。" },
      kept: { label: "已保留", about: "符合保留列表中的规则。全选时会跳过。" }
    }
  },

  keepList: {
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
    keeps: "匹配",
    skips: "不匹配",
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
    removeNone: "目前历史记录中没有符合此规则的网页。",
    removeDetail: (n) => `${String(n)} 个网页将不再受保留列表保护。历史记录本身不会改变。`,
    empty: "还没有规则。目前没有网页受到保护。",
    emptyType: "没有此类型的规则。",
    errors: {
      empty: "请输入要保留的内容。",
      site: "请输入网站域名，例如 example.com。",
      address: "请使用以 https:// 开头的完整网址",
      regex: (reason) => `正则表达式无效（${reason}）`
    }
  },

  debug: {
    panel: "调试面板",
    panelDetail: "在真实页面上调整外观、试用功能的工具。发布版本不包含它。",
    close: "关闭",
    reset: "重置",
    copy: "复制数值",
    copied: "已复制",
    glass: "玻璃",
    glassNote: "悬浮操作栏及其面板。打开“悬浮”即可看到。",
    presets: { thin: "薄", middle: "中", thick: "厚" },
    glassValues: {
      fillLight: "填充（浅色）",
      fillDark: "填充（深色）",
      blur: "模糊",
      saturate: "饱和度",
      bend: "边缘折射",
      rimLight: "边框（浅色）",
      rimDark: "边框（深色）",
      controlLight: "按钮（浅色）",
      controlDark: "按钮（深色）",
      shadow: "阴影",
      gap: "与面板的间距",
      reach: "边缘外的模糊范围"
    },
    lowestContrast: (light: string, dark: string) => `最低文字对比度：浅色 ${light}，深色 ${dark}`
  },

  settings: {
    title: "设置",
    system: "跟随系统",
    systemIs: (example) => `自动（${example}）`,
    savedAt: (time) => `已于 ${time} 保存`,
    cleanupRunning: "正在清理",
    cleanupFinished: "清理完成",
    cleanupFailed: "清理失败",

    deleting: "删除",
    ask: "删除两个或更多网页前先确认",
    askDetail: "只删除一个网页时不会询问。",
    cascade: "同时删除网页的重定向",
    cascadeDetail: "删除网页时，跳转到该网页的重定向也会一并删除。",

    appearance: "外观",
    theme: "主题",
    light: "浅色",
    dark: "深色",
    density: "显示密度",
    densityDetail: "紧凑模式会缩小所有文字和间距。",
    normal: "标准",
    compact: "紧凑",
    actionBar: "操作栏",
    actionBarDetail: "搜索、筛选和“删除”按钮在各个列表中的位置。",
    top: "顶部",
    bottom: "底部",
    barStyle: "操作栏样式",
    barStyleDetail: "悬浮时，列表会在玻璃质感的操作栏下方滚动。",
    fixed: "固定",
    floating: "悬浮",
    reduceTransparency: "降低透明度",
    reduceTransparencyDetail: "使用不透明的操作栏和菜单代替玻璃效果。也会遵循系统设置。",

    debug: "调试",
    darkWeight: "深色模式的文字粗细",
    darkWeightDetail: "浅色文字在深色背景上会显得更粗，选择“较细”可抵消这种效果。",
    lighter: "较细",
    regular: "常规",

    region: "语言、日期和时间",
    language: "语言",
    languageDetail: "“自动”使用浏览器的语言。",
    dateFormat: "日期格式",
    dateFormatDetail: "“自动”使用所选语言的格式。日期标题始终显示星期。",
    timeFormat: "时间格式",
    hour24: (example) => `24 小时制（${example}）`,
    hour12: (example) => `12 小时制（${example}）`,
    weekStart: "每周的第一天",
    weekStartDetail: "用于日历。",

    cleanup: "自动清理",
    cleanupAbout:
      "重定向必须同时满足以下条件才会被删除：所有访问都已超过规则设定的时长，不在保留列表中，并且普通历史记录中没有它的访问记录。每 15 分钟运行一次，仅处理安装本扩展程序后记录的重定向。",
    cleanupAboutLabel: "何时自动删除重定向",
    cleanupOn: "一段时间后删除重定向",
    cleanupOnDetail: "默认关闭。自动清理绝不会删除您访问过的网页。",
    cleanupRules: "清理规则",
    cleanupRulesDetail:
      "每行一条：先写重定向所在的网站（* 表示所有重定向），再写时长，单位为 m（分钟）、h（小时）或 d（天）。如有多条规则适用，以最具体的网站为准。",
    saveRules: "保存清理规则",
    saveAndRun: "保存并立即清理",
    ruleError: (line, message) => `第 ${String(line)} 行：${message}`,
    ruleFormat: "格式应为 <网站或 *> <数字><m|h|d>",
    ruleDuplicate: (site) => `${site} 已有规则`,

    log: "最近的清理记录",
    logEmpty: "还没有清理过任何内容。",
    logShowAll: (n) => `显示全部 ${String(n)} 条`,
    logShowFewer: "收起",
    logAutomatic: "自动清理",
    logPage: "手动删除网页",
    logKept: {
      "keep-list": (url) => `未删除 ${url}：在保留列表中`,
      "has-visible-visits": (url) => `未删除 ${url}：仍在普通历史记录中`,
      "final-of-other-chain": (url) => `未删除 ${url}：是您访问过的网页`,
      "recent-visit": (url) => `未删除 ${url}：最近访问过`,
      "not-a-url": (url) => `未删除 ${url}：不是网址`
    }
  }
};

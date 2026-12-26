import type { Messages } from "./en";

/** Japanese. Buttons are nouns or verb stems (削除, 選択); sentences use です・ます. */
export const ja: Messages = {
  pageTitle: "Browser Lens 履歴",

  common: {
    cancel: "キャンセル",
    close: "閉じる",
    showMore: "さらに表示",
    loading: "読み込み中",
    select: "選択",
    pages: (n) => `${String(n)} ページ`,
    selected: (n) => `${String(n)} 件を選択`,
    redirects: (n) => `リダイレクト ${String(n)} 件`,
    range: (from, to) => `${from}～${to}`
  },

  nav: {
    views: "表示の切り替え",
    browse: "閲覧",
    rules: "ルール",
    history: "履歴",
    domains: "サイト",
    sessions: "セッション",
    hidden: "非表示の項目",
    "keep-list": "保持リスト",
    settings: "設定",
    toLight: "ライトモードに切り替え",
    toDark: "ダークモードに切り替え",
    loadingHistory: "履歴を読み込み中",
    about: (view) => `${view}について`
  },

  /** The help in each view's info panel, one short point per item. */
  pageInfo: {
    history: [
      "通常の履歴です。各ページに、そこへ至ったリダイレクトが表示されます。",
      "日や時間帯を選択すると、そのページが選択されます。保持リストのページは、トラッカー付きでない限り選ばれません。",
      "ページを削除すると、そのリダイレクトも削除されます。設定でオフにできます。"
    ],
    domains: [
      "履歴にあるすべてのサイトと、そのページやリダイレクトです。",
      "サイトを選択すると、そのページが選択されます。保持リストのページは、トラッカー付きでない限り選ばれません。"
    ],
    sessions: [
      "同じサイトのページを 30 分以内の間隔で開くと、ひとつのセッションにまとまります。",
      "セッションを選択すると、そのページが選択されます。保持リストのページは、トラッカー付きでない限り選ばれません。"
    ],
    hidden: [
      "ブラウザは、リダイレクトと埋め込みページを履歴の一覧に表示しません。",
      "この画面では、それらを History ファイルのコピーから見つけます。",
      "削除はブラウザを通して行われます。ファイルは変更されません。"
    ],
    "keep-list": [
      "日、時間帯、サイト、セッション単位でまとめて選択しても、これらのページは選択されません。",
      "ただし、トラッカー付きのページは選択されます。",
      "保持リストのページは、クリーンアップでは一切削除されません。",
      "削除するには、個別に選択してください。"
    ]
  },

  refresh: {
    idle: "更新",
    busy: "更新中",
    done: "最新の状態です",
    reading: "履歴を読み込み中",
    newPages: (n) => `新しいページ ${String(n)} 件`,
    updated: (time) => `最終更新 ${time}`
  },

  search: {
    open: "検索",
    openHint: "検索（/ または Ctrl+K）",
    closeHint: "検索を閉じて条件を消去",
    placeholder: "キーワード、site:example.com、re:正規表現",
    history: "履歴を検索",
    hidden: "非表示の項目を検索",
    invalidRegex: "検索の正規表現が正しくありません"
  },

  filter: {
    open: "絞り込み",
    openHint: "種類と日付で絞り込む",
    closeHint: "絞り込みを閉じて条件を消去",
    type: "種類",
    olderThan: "次より古い",
    olderThanDate: "指定した日付より前",
    months: (n) => `${String(n)} か月`,
    reset: "リセット",
    ordinary: "通常",
    hops: "リダイレクト",
    trackers: "トラッカー",
    embedded: "埋め込み"
  },

  matching: {
    search: "検索結果",
    filters: "絞り込み結果",
    both: "検索と絞り込みの結果"
  },

  bar: {
    clear: "選択解除",
    delete: "削除",
    deleting: "削除中",
    move: "操作バーを移動",
    moveHint: "上か下へドラッグします。ダブルクリックで固定とフローティングを切り替えます。"
  },

  confirm: {
    deletePages: (pages, redirects) =>
      redirects > 0
        ? `${String(pages)} ページとリダイレクト ${String(redirects)} 件を削除しますか？`
        : `${String(pages)} ページを削除しますか？`,
    deleteHidden: (n) => `非表示の項目 ${String(n)} 件を削除しますか？`,
    keptPages: (n) => `保持リストの ${String(n)} ページを含む`,
    keptPagesWithTrackers: (n) => `トラッカー付きの保持 ${String(n)} ページを含む`,
    onKeepList: (n) => `保持リストの ${String(n)} 件を含む`,
    alsoFromHistory: (n) => `通常の履歴の ${String(n)} 件を含む`,
    final: "この操作は元に戻せません"
  },

  done: {
    pages: (n) => `${String(n)} ページを削除しました`,
    hidden: (n) => `非表示の項目 ${String(n)} 件を削除しました`,
    redirectsToo: (n) => `リダイレクト ${String(n)} 件も削除しました`
  },

  history: {
    today: "今日",
    yesterday: "昨日",
    showing: "表示中",
    previousDay: "前の日",
    nextDay: "次の日",
    goToDay: "日付を指定して移動",
    previousMonth: "前の月",
    nextMonth: "次の月",
    perHour: "時間帯ごとのページ数（新しい順）",
    hourPages: (hour, n) => `${hour}、${String(n)} ページ`,
    selectMatches: (n) =>
      n === 1 ? "一致した 1 ページを選択" : `一致した ${String(n)} ページをすべて選択`,
    noMatch: "一致するページはありません。",
    empty: "履歴はまだありません。",
    kept: "保持",
    sameSite: "同じサイト",
    rowDelete: (title) => `${title} を削除`,
    server: "サーバー",
    client: "ページ",
    trackerCount: (n) => `トラッカー ${String(n)} 個`,
    trackingParameterCount: (n) => `トラッキングパラメータ ${String(n)} 個`,
    trackingParameters: "トラッキングパラメータ"
  },

  groups: {
    sites: (n) => `${String(n)} サイト`,
    sessions: (n) => `${String(n)} セッション`,
    lastVisit: (when) => `最終アクセス ${when}`,
    selectGroup: (title) => `${title} を選択`,
    openAll: (n) => `${String(n)} ページすべてを履歴に表示`,
    open: "履歴に表示",
    empty: "履歴にはまだ何もありません。"
  },

  hidden: {
    choose: "History ファイルを選択してください",
    chooseDetail: "このデバイス上で読み込むだけで、変更はしません。",
    chooseFile: "ファイルを選択",
    chooseAnother: "別のファイルを選択",
    reading: "読み込み中",
    loadedAt: (time) => `${time} に読み込みました`,
    drop: "History ファイルをドロップ",
    dropDetail: "この画面のどこにでもドロップできます",
    notHistoryFile: "これはブラウザの History ファイルではありません。",
    readFailed: (reason) => `ファイルを読み込めませんでした（${reason}）`,
    where: "History ファイルの場所",
    whereHelp:
      "ファイル選択画面のファイル名の入力欄にパスを貼り付けてください。ブラウザの起動中に読み込めない場合は、ファイルを別の場所にコピーして、そのコピーを選択してください。",
    whereProfiles:
      "ほかのプロファイルの場合は、パスの Default をそのプロファイルのフォルダ名に置き換えてください。",
    allShown: "表示中のすべて",
    entries: (n) => `${String(n)} 件`,
    entriesMatching: {
      search: (n) => `検索に一致した ${String(n)} 件`,
      filters: (n) => `絞り込みに一致した ${String(n)} 件`,
      both: (n) => `検索と絞り込みに一致した ${String(n)} 件`
    },
    found: (n) => `${String(n)} 件を検出`,
    deleted: (n) => `${String(n)} 件削除済み`,
    noneLeft: "削除できる非表示の項目は残っていません。",
    noMatch: "一致する非表示の項目はありません。",
    ledTo: "リダイレクト先",
    more: (n) => `ほか ${String(n)} 件`,
    visits: (n) => `アクセス ${String(n)} 回`,
    legend: "タグ",
    legendTitle: "タグの意味",
    tags: {
      hop: {
        label: "リダイレクト",
        about: "別のページへ移動する途中でブラウザが通過したページです。"
      },
      keyword: {
        label: "検索キーワード",
        about: "アドレスバーのサイト内検索で入力したキーワードです。"
      },
      embedded: {
        label: "埋め込み",
        about: "別のページの中に読み込まれたもので、直接開いたページではありません。"
      },
      trackers: {
        label: "トラッカー",
        about: "アドレスにトラッキングパラメータが含まれています。"
      },
      visible: {
        label: "履歴にあり",
        about: "通常の履歴にもあります。まとめて選択しても選ばれません。"
      },
      kept: {
        label: "保持",
        about: "保持リストのルールに一致します。まとめて選択しても選ばれません。"
      }
    }
  },

  keepList: {
    types: {
      site: { label: "サイト", explains: "サイトとそのサブドメインのすべてのページ。" },
      "starts-with": { label: "前方一致", explains: "この文字列で始まるアドレス。" },
      exact: { label: "完全一致", explains: "このアドレスと完全に同じものだけ。" },
      pattern: { label: "正規表現", explains: "JavaScript の正規表現に一致するアドレス。" }
    },
    showType: "表示するルールの種類",
    all: "すべて",
    addRule: "ルールを追加",
    ruleType: "ルールの種類",
    rule: "ルール",
    keeps: "一致",
    skips: "不一致",
    scheme: "スキーム",
    valueLabel: "ルールの値",
    added: (pages) => ({
      before: "",
      after: ` を追加しました。${String(pages)} ページを保持します。続けて次のルールを入力できます。`
    }),
    matchesNothing: "一致するページは履歴にまだありません。",
    keepsPages: (n) => `履歴の ${String(n)} ページを保持します。`,
    withWww: (n) => `www. を付けると ${String(n)} ページを保持します：`,
    withoutWww: (n) => `www. を外すと ${String(n)} ページを保持します：`,
    useThis: "これを使う",
    finish: "完了",
    save: "保存",
    edit: "編集",
    remove: "外す",
    removeTitle: "このルールをリストから外しますか？",
    removeNone: "現在、このルールで保持している履歴のページはありません。",
    removeDetail: (n) => `${String(n)} ページが保持されなくなります。履歴そのものは変わりません。`,
    empty: "ルールがまだないため、保持対象のページはありません。",
    emptyType: "この種類のルールはありません。",
    errors: {
      empty: "保持する対象を入力してください。",
      site: "サイトは example.com のような名前で入力してください。",
      address: "https:// から始まる完全なアドレスを入力してください。",
      regex: (reason) => `正規表現が正しくありません（${reason}）`
    }
  },

  debug: {
    panel: "デバッグパネル",
    panelDetail:
      "実際のページで見た目を調整し、機能を試すためのツールです。リリース版には含まれません。",
    close: "閉じる",
    reset: "リセット",
    copy: "値をコピー",
    copied: "コピーしました",
    glass: "ガラス",
    glassNote: "フローティングのバーとそのパネルです。フローティングをオンにすると確認できます。",
    presets: { thin: "薄い", middle: "中間", thick: "厚い" },
    glassValues: {
      fillLight: "塗り（ライト）",
      fillDark: "塗り（ダーク）",
      blur: "ぼかし",
      saturate: "彩度",
      bend: "縁の屈折",
      rimLight: "縁取り（ライト）",
      rimDark: "縁取り（ダーク）",
      controlLight: "ボタン（ライト）",
      controlDark: "ボタン（ダーク）",
      shadow: "影",
      gap: "パネルとの間隔",
      reach: "縁の外までぼかす"
    },
    lowestContrast: (light: string, dark: string) =>
      `最も低い文字コントラスト：ライト ${light}、ダーク ${dark}`
  },

  settings: {
    title: "設定",
    system: "システム",
    systemIs: (example) => `自動（${example}）`,
    savedAt: (time) => `${time} に保存しました`,
    cleanupRunning: "クリーンアップを実行中",
    cleanupFinished: "クリーンアップが完了しました",
    cleanupFailed: "クリーンアップに失敗しました",

    deleting: "削除",
    ask: "2 ページ以上を削除する前に確認する",
    askDetail: "1 ページだけの削除では確認しません。",
    cascade: "ページのリダイレクトも削除する",
    cascadeDetail: "ページを削除すると、そこに至るまでのリダイレクトも削除します。",

    appearance: "外観",
    theme: "テーマ",
    light: "ライト",
    dark: "ダーク",
    density: "表示密度",
    densityDetail: "コンパクトにすると、全体の文字と余白が小さくなります。",
    normal: "標準",
    compact: "コンパクト",
    actionBar: "操作バー",
    actionBarDetail: "各一覧で検索、絞り込み、削除を表示する位置です。",
    top: "上",
    bottom: "下",
    barStyle: "操作バーのスタイル",
    barStyleDetail: "フローティングでは、一覧がガラスのようなバーの下をスクロールします。",
    fixed: "固定",
    floating: "フローティング",
    reduceTransparency: "透明度を下げる",
    reduceTransparencyDetail:
      "ガラスの代わりに不透明なバーとメニューを使います。システムの設定にも従います。",

    debug: "デバッグ",
    darkWeight: "ダークモードの文字の太さ",
    darkWeightDetail: "「細め」は、暗い背景で明るい文字が太く見えるのを補正します。",
    lighter: "細め",
    regular: "標準",

    region: "言語と日時",
    language: "言語",
    languageDetail: "「自動」はブラウザの言語に合わせます。",
    dateFormat: "日付の形式",
    dateFormatDetail: "「自動」は言語に合わせます。日付の見出しには曜日も表示します。",
    timeFormat: "時刻の形式",
    hour24: (example) => `24 時間制（${example}）`,
    hour12: (example) => `12 時間制（${example}）`,
    weekStart: "週の始まり",
    weekStartDetail: "カレンダーに使います。",

    cleanup: "自動クリーンアップ",
    cleanupAbout:
      "次の条件をすべて満たすリダイレクトだけを削除します。すべてのアクセスがルールの期間より古いこと、保持リストに一致しないこと、通常の履歴にアクセスが表示されていないこと。対象はインストール後に記録したリダイレクトで、クリーンアップは 15 分ごとに実行されます。",
    cleanupAboutLabel: "リダイレクトが自動で削除される条件",
    cleanupOn: "一定期間後にリダイレクトを削除する",
    cleanupOnDetail: "初期設定はオフです。自分で開いたページは削除しません。",
    cleanupRules: "クリーンアップルール",
    cleanupRulesDetail:
      "1 行に 1 つ、リダイレクトのサイト（すべてのリダイレクトなら *）と期間を書きます。期間の単位は m（分）、h（時間）、d（日）です。複数のルールが当てはまる場合は、より具体的なサイトのルールが優先されます。",
    saveRules: "クリーンアップルールを保存",
    saveAndRun: "保存して今すぐ実行",
    ruleError: (line, message) => `${String(line)} 行目：${message}`,
    ruleFormat: "「<サイトまたは *> <数字><m|h|d>」の形式で入力してください",
    ruleDuplicate: (site) => `「${site}」のルールはすでにあります`,

    log: "最近のクリーンアップ",
    logEmpty: "クリーンアップはまだ行われていません。",
    logShowAll: (n) => `すべて表示（${String(n)} 件）`,
    logShowFewer: "表示を減らす",
    logAutomatic: "自動クリーンアップ",
    logPage: "ページの削除時",
    logKept: {
      "keep-list": (url) => `${url} は削除していません：保持リストに一致するため`,
      "has-visible-visits": (url) => `${url} は削除していません：通常の履歴に残っているため`,
      "final-of-other-chain": (url) => `${url} は削除していません：自分で開いたページのため`,
      "recent-visit": (url) => `${url} は削除していません：最近アクセスしたため`,
      "not-a-url": (url) => `${url} は削除していません：ウェブページのアドレスではないため`
    }
  }
};

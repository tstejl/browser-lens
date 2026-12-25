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
    redirects: (n) => `リダイレクト ${String(n)} 件`,
    range: (from, to) => `${from}～${to}`
  },

  nav: {
    views: "ビュー",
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
    loadingHistory: "履歴を読み込み中"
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
    placeholder: "キーワード、site:example.com、re:正規表現 で検索",
    history: "履歴を検索",
    hidden: "非表示の項目を検索",
    invalidRegex: "検索の正規表現が正しくありません"
  },

  filter: {
    open: "絞り込み",
    openHint: "種類と古さで絞り込む",
    closeHint: "絞り込みを閉じて条件を消去",
    type: "種類",
    olderThan: "これ以前",
    olderThanDate: "指定した日付より前",
    months: (n) => `${String(n)} か月前`,
    reset: "リセット",
    ordinary: "通常",
    hops: "リダイレクト",
    trackers: "トラッカー",
    embedded: "埋め込み"
  },

  matching: {
    search: "検索に一致",
    filters: "絞り込みに一致",
    both: "検索と絞り込みに一致"
  },

  bar: {
    clear: "選択解除",
    delete: "削除",
    deleting: "削除中",
    pagesSelected: (n) => `${String(n)} ページを選択中`,
    sitesSelected: (n) => `${String(n)} サイトを選択中`,
    sessionsSelected: (n) => `${String(n)} セッションを選択中`,
    hiddenSelected: (n) => `非表示の項目を ${String(n)} 件選択中`,
    onDays: (n) => `${String(n)} 日分`,
    plusRedirects: (n) => `ほかにリダイレクト ${String(n)} 件`,
    keptSkipped: (n) => `保持ページ ${String(n)} 件を除外`,
    facts: (parts) => parts.join("、")
  },

  confirm: {
    deletePages: (pages, redirects) =>
      redirects > 0
        ? `${String(pages)} ページとリダイレクト ${String(redirects)} 件を削除しますか？`
        : `${String(pages)} ページを削除しますか？`,
    deleteHidden: (n) => `非表示の項目 ${String(n)} 件を削除しますか？`,
    keptPages: (n) => `${String(n)} 件は保持ページです`,
    keptPagesWithTrackers: (n) => `${String(n)} 件はトラッカー付きの保持ページです`,
    onKeepList: (n) => `${String(n)} 件は保持リストにあります`,
    alsoFromHistory: (n) => `${String(n)} 件は通常の履歴からも消えます`,
    final: "この操作は元に戻せません"
  },

  done: {
    pages: (n) => `${String(n)} ページを削除しました`,
    hidden: (n) => `非表示の項目 ${String(n)} 件を削除しました`,
    redirectsToo: (n) => `リダイレクト ${String(n)} 件も削除`
  },

  history: {
    today: "今日",
    yesterday: "昨日",
    showing: "表示中",
    previousDay: "前の日",
    nextDay: "次の日",
    goToDay: "日付に移動",
    previousMonth: "前の月",
    nextMonth: "次の月",
    perHour: "時間帯ごとのページ数（新しい順）",
    hourPages: (hour, n) => `${hour}、${String(n)} ページ`,
    selectIn: (day) => `${day}のページを選択`,
    selectMatches: (n) => `一致した ${String(n)} 件をすべて選択`,
    allPages: "すべてのページ",
    ordinary: "通常のページ",
    hops: "リダイレクトのあるページ",
    trackers: "トラッカーのあるページ",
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
    sessionsAbout:
      "同じサイトのページを 30 分以内の間隔で開くと、ひとつのセッションにまとまります。",
    lastVisit: (when) => `最終アクセス ${when}`,
    selectGroup: (title) => `${title} を選択`,
    openAll: (n) => `${String(n)} ページすべてを履歴で開く`,
    open: "履歴で開く",
    empty: "履歴にはまだ何もありません。"
  },

  hidden: {
    title: "非表示の項目",
    about:
      "ブラウザは、リダイレクトと埋め込みページを履歴の一覧に表示しません。このページは、それらを History ファイルのコピーから見つけます。削除はブラウザを通して行われます。",
    aboutLabel: "非表示の項目について",
    choose: "History ファイルを選択してください",
    chooseDetail: "このデバイス上で読み取るだけで、変更はしません。",
    chooseFile: "ファイルを選択",
    chooseAnother: "別のファイルを選択",
    reading: "読み取り中",
    loadedAt: (time) => `${time} に読み込みました`,
    drop: "History ファイルをドロップ",
    dropDetail: "このページのどこにでもドロップできます",
    notHistoryFile: "これはブラウザの History ファイルではありません。",
    readFailed: (reason) => `ファイルを読み取れませんでした（${reason}）`,
    where: "History ファイルの場所",
    whereHelp:
      "ファイル選択画面の名前欄にパスを貼り付けてください。ブラウザの実行中に読み取れない場合は、ファイルを別の場所にコピーして、そのコピーを選択してください。",
    whereProfiles: "ほかのプロファイルでは、Default の代わりにそのフォルダ名を使います。",
    allShown: "表示中のすべて",
    entries: (n) => `${String(n)} 件`,
    entriesMatching: {
      search: (n) => `検索に一致した ${String(n)} 件`,
      filters: (n) => `絞り込みに一致した ${String(n)} 件`,
      both: (n) => `検索と絞り込みに一致した ${String(n)} 件`
    },
    found: (n) => `${String(n)} 件見つかりました`,
    deleted: (n) => `${String(n)} 件削除済み`,
    noneLeft: "このファイルに非表示の項目は残っていません。",
    noMatch: "一致する非表示の項目はありません。",
    ledTo: "移動先",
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
        about: "アドレスバーからサイト内検索として入力されたものです。"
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
        about: "通常の履歴にもあります。すべて選択しても対象外です。"
      },
      kept: {
        label: "保持",
        about: "保持リストに一致します。すべて選択しても対象外です。"
      }
    }
  },

  keepList: {
    title: "保持リスト",
    about:
      "日、時間、サイト、セッションをまとめて選択しても、ここに一致するページは対象になりません。自動クリーンアップでも削除されません。自分で個別に選択すれば削除できます。",
    types: {
      site: { label: "サイト", explains: "サイトとそのサブドメインのすべてのページ。" },
      "starts-with": { label: "前方一致", explains: "この文字列で始まるアドレス。" },
      exact: { label: "完全一致", explains: "文字がすべて一致する、このアドレスだけ。" },
      pattern: { label: "正規表現", explains: "JavaScript の正規表現に一致するアドレス。" }
    },
    showType: "表示するルールの種類",
    all: "すべて",
    addRule: "ルールを追加",
    ruleType: "ルールの種類",
    rule: "ルール",
    keeps: "保持",
    skips: "対象外",
    scheme: "スキーム",
    valueLabel: "ルールの値",
    added: (pages) => ({
      before: "",
      after: ` を追加しました。${String(pages)} ページを保持します。続けて次のルールを入力できます。`
    }),
    matchesNothing: "履歴に一致するページはまだありません。",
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
    empty: "ルールはまだありません。保持されるページはありません。",
    emptyType: "この種類のルールはありません。",
    errors: {
      empty: "保持する対象を入力してください。",
      site: "サイトは example.com のような名前で入力してください。",
      address: "https:// から始まる完全なアドレスを入力してください。",
      regex: (reason) => `正規表現が正しくありません（${reason}）`
    }
  },

  settings: {
    title: "設定",
    system: "システム",
    systemIs: (example) => `システム（${example}）`,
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

    debug: "デバッグ",
    darkWeight: "ダークモードの文字の太さ",
    darkWeightDetail: "「細め」は、暗い背景で明るい文字が太く見えるのを補正します。",
    lighter: "細め",
    regular: "標準",

    region: "言語と日時",
    language: "言語",
    languageDetail: "「システム」はブラウザの言語に合わせます。",
    dateFormat: "日付の形式",
    dateFormatDetail: "「システム」は言語に合わせます。日付の見出しには曜日も表示します。",
    timeFormat: "時刻の形式",
    hour24: (example) => `24 時間制（${example}）`,
    hour12: (example) => `12 時間制（${example}）`,
    weekStart: "週の始まり",
    weekStartDetail: "カレンダーに使います。",

    cleanup: "自動クリーンアップ",
    cleanupAbout:
      "リダイレクトが削除されるのは、すべてのアクセスがルールの期間より古く、保持リストになく、通常の履歴にもアクセスが表示されていない場合だけです。インストール後に記録したリダイレクトを対象に、15 分ごとに実行します。",
    cleanupAboutLabel: "リダイレクトが自動で削除される条件",
    cleanupOn: "一定期間後にリダイレクトを削除する",
    cleanupOnDetail: "初期設定はオフです。自分で開いたページは削除しません。",
    cleanupRules: "クリーンアップルール",
    cleanupRulesDetail:
      "1 行に 1 つ、サイト（すべてのリダイレクトなら *）と期間を書きます。期間の単位は m（分）、h（時間）、d（日）です。より具体的なサイトのルールが優先されます。",
    saveRules: "クリーンアップルールを保存",
    saveAndRun: "保存して今すぐ実行",
    ruleError: (line, message) => `${String(line)} 行目：${message}`,
    ruleFormat: "「<サイトまたは *> <数字><m|h|d>」の形式で入力してください",
    ruleDuplicate: (site) => `「${site}」のルールはすでにあります`,

    log: "最近のクリーンアップ",
    logEmpty: "クリーンアップはまだ行われていません。",
    logAutomatic: "自動クリーンアップ",
    logPage: "ページを削除",
    logKept: {
      "keep-list": (url) => `${url} を保持：保持リストにあるため`,
      "has-visible-visits": (url) => `${url} を保持：通常の履歴に残っているため`,
      "final-of-other-chain": (url) => `${url} を保持：アクセスしたページのため`,
      "recent-visit": (url) => `${url} を保持：最近アクセスしたため`,
      "not-a-url": (url) => `${url} を保持：ウェブアドレスではないため`
    }
  }
};

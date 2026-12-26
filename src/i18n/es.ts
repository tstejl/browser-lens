import type { Messages } from "./en";

function count(n: number, one: string, many = `${one}s`): string {
  return `${String(n)} ${n === 1 ? one : many}`;
}

/**
 * Spanish, neutral between Spain and Latin America, with "tú". Borrar takes something out of the
 * history; Quitar takes a rule off the list.
 */
export const es: Messages = {
  pageTitle: "Historial de Browser Lens",

  common: {
    cancel: "Cancelar",
    close: "Cerrar",
    showMore: "Mostrar más",
    loading: "Cargando",
    select: "Seleccionar",
    pages: (n) => count(n, "página"),
    selected: (n) => count(n, "seleccionada", "seleccionadas"),
    redirects: (n) => count(n, "redirección", "redirecciones"),
    range: (from, to) => `${from} a ${to}`
  },

  nav: {
    views: "Vistas",
    browse: "Explorar",
    rules: "Reglas",
    history: "Historial",
    domains: "Sitios",
    sessions: "Sesiones",
    hidden: "Entradas ocultas",
    "keep-list": "Páginas protegidas",
    settings: "Configuración",
    toLight: "Cambiar al modo claro",
    toDark: "Cambiar al modo oscuro",
    loadingHistory: "Cargando el historial",
    about: (view) => `Acerca de ${view}`
  },

  /** The help in each view's info panel, one short point per item. */
  pageInfo: {
    history: [
      "Tu historial normal. Cada página muestra las redirecciones que llevaron a ella.",
      "Al seleccionar un día o una hora se seleccionan sus páginas. Las páginas protegidas se omiten, salvo si llevan rastreadores.",
      "Al borrar una página también se borran sus redirecciones. Puedes desactivarlo en Configuración."
    ],
    domains: [
      "Todos los sitios de tu historial, con sus páginas y redirecciones.",
      "Al seleccionar un sitio se seleccionan sus páginas. Las páginas protegidas se omiten, salvo si llevan rastreadores."
    ],
    sessions: [
      "Las páginas de un mismo sitio forman una sesión si no pasan más de 30 minutos entre una visita y la siguiente.",
      "Al seleccionar una sesión se seleccionan sus páginas. Las páginas protegidas se omiten, salvo si llevan rastreadores."
    ],
    hidden: [
      "La lista del historial del navegador no muestra las redirecciones ni las páginas incrustadas.",
      "Esta vista las encuentra en una copia del archivo History.",
      "El borrado se hace a través del navegador. El archivo no cambia."
    ],
    "keep-list": [
      "Al seleccionar todo un día, una hora, un sitio o una sesión, estas páginas se omiten.",
      "Las que llevan rastreadores sí se seleccionan.",
      "La limpieza nunca borra las páginas protegidas.",
      "Para borrar una, selecciónala tú."
    ]
  },

  refresh: {
    idle: "Actualizar",
    busy: "Actualizando",
    done: "Al día",
    reading: "Leyendo el historial",
    newPages: (n) => count(n, "página nueva", "páginas nuevas"),
    updated: (time) => `Actualizado: ${time}`
  },

  search: {
    open: "Buscar",
    openHint: "Buscar (/ o Ctrl+K)",
    closeHint: "Cerrar la búsqueda y borrar el texto",
    placeholder: "Busca palabras, site:example.com o re:regex",
    history: "Buscar en el historial",
    hidden: "Buscar entradas ocultas",
    invalidRegex: "Regex no válida en la búsqueda"
  },

  filter: {
    open: "Filtrar",
    openHint: "Filtrar por tipo y antigüedad",
    closeHint: "Cerrar los filtros y quitarlos",
    type: "Tipo",
    olderThan: "Más de",
    olderThanDate: "Anterior a una fecha",
    months: (n) => count(n, "mes", "meses"),
    reset: "Quitar",
    ordinary: "Normales",
    hops: "Redirecciones",
    trackers: "Rastreadores",
    embedded: "Incrustadas"
  },

  matching: {
    search: "Resultados de la búsqueda",
    filters: "Resultados de los filtros",
    both: "Resultados de la búsqueda y los filtros"
  },

  bar: {
    clear: "Deseleccionar",
    delete: "Borrar",
    deleting: "Borrando",
    move: "Mover la barra de acciones",
    moveHint: "Arrástrala arriba o abajo. Haz doble clic para cambiar entre fija y flotante."
  },

  confirm: {
    deletePages: (pages, redirects) =>
      redirects > 0
        ? `¿Borrar ${count(pages, "página")} y ${count(redirects, "redirección", "redirecciones")}?`
        : `¿Borrar ${count(pages, "página")}?`,
    deleteHidden: (n) => `¿Borrar ${count(n, "entrada oculta", "entradas ocultas")}?`,
    keptPages: (n) => `Incluye ${count(n, "página protegida", "páginas protegidas")}`,
    keptPagesWithTrackers: (n) => `Incluye ${count(n, "protegida", "protegidas")}, con rastreo`,
    onKeepList: (n) => `Incluye ${count(n, "entrada protegida", "entradas protegidas")}`,
    alsoFromHistory: (n) => `Incluye ${String(n)} del historial normal`,
    final: "No se puede deshacer"
  },

  done: {
    pages: (n) => count(n, "página borrada", "páginas borradas"),
    hidden: (n) => count(n, "entrada oculta borrada", "entradas ocultas borradas"),
    redirectsToo: (n) => `junto con ${count(n, "redirección", "redirecciones")}`
  },

  history: {
    today: "Hoy",
    yesterday: "Ayer",
    showing: "Mostrando",
    previousDay: "Día anterior",
    nextDay: "Día siguiente",
    goToDay: "Ir a un día",
    previousMonth: "Mes anterior",
    nextMonth: "Mes siguiente",
    perHour: "Páginas por hora, las más recientes primero",
    hourPages: (hour, n) => `${hour}, ${count(n, "página")}`,
    selectMatches: (n) =>
      n === 1 ? "Seleccionar 1 coincidencia" : `Seleccionar las ${String(n)} coincidencias`,
    noMatch: "Ninguna página coincide.",
    empty: "Todavía no hay historial.",
    kept: "Protegida",
    sameSite: "Mismo sitio",
    rowDelete: (title) => `Borrar ${title}`,
    server: "servidor",
    client: "página",
    trackerCount: (n) => count(n, "rastreador", "rastreadores"),
    trackingParameterCount: (n) =>
      count(n, "parámetro de seguimiento", "parámetros de seguimiento"),
    trackingParameters: "Parámetros de seguimiento"
  },

  groups: {
    sites: (n) => count(n, "sitio"),
    sessions: (n) => count(n, "sesión", "sesiones"),
    lastVisit: (when) => `Última visita: ${when}`,
    selectGroup: (title) => `Seleccionar ${title}`,
    openAll: (n) =>
      n === 1 ? "Ver la página en Historial" : `Ver las ${String(n)} páginas en Historial`,
    open: "Ver en Historial",
    empty: "Todavía no hay nada en tu historial."
  },

  hidden: {
    choose: "Elige tu archivo History",
    chooseDetail: "Se lee en este dispositivo y nunca se modifica.",
    chooseFile: "Elegir archivo",
    chooseAnother: "Elegir otro archivo",
    reading: "Leyendo",
    loadedAt: (time) => `Cargado: ${time}`,
    drop: "Suelta tu archivo History",
    dropDetail: "Puedes soltarlo en cualquier parte de esta pantalla",
    notHistoryFile: "Este archivo no es el archivo History de un navegador.",
    readFailed: (reason) => `No se pudo leer el archivo: ${reason}`,
    where: "¿Dónde está el archivo History?",
    whereHelp:
      "Pega la ruta en el campo del nombre de archivo de la ventana para elegir archivos. Si el archivo no se puede leer mientras el navegador está abierto, cópialo a otro lugar y elige la copia.",
    whereProfiles:
      "Para otros perfiles, sustituye Default en la ruta por el nombre de la carpeta del perfil.",
    allShown: "Todas las mostradas",
    entries: (n) => count(n, "entrada"),
    entriesMatching: {
      search: (n) => `${count(n, "entrada coincide", "entradas coinciden")} con la búsqueda`,
      filters: (n) => `${count(n, "entrada coincide", "entradas coinciden")} con los filtros`,
      both: (n) =>
        `${count(n, "entrada coincide", "entradas coinciden")} con la búsqueda y los filtros`
    },
    found: (n) => count(n, "encontrada"),
    deleted: (n) => count(n, "borrada"),
    noneLeft: "No quedan entradas ocultas por borrar.",
    noMatch: "Ninguna entrada oculta coincide.",
    ledTo: "Llevó a",
    more: (n) => `y ${String(n)} más`,
    visits: (n) => count(n, "visita"),
    legend: "Etiquetas",
    legendTitle: "Qué significan las etiquetas",
    tags: {
      hop: {
        label: "Redirección",
        about: "Una página por la que pasó el navegador de camino a otra."
      },
      keyword: {
        label: "Término de búsqueda",
        about: "Escrito en la barra de direcciones al buscar en un sitio."
      },
      embedded: {
        label: "Incrustada",
        about: "Cargada dentro de otra página; tú no la abriste."
      },
      trackers: {
        label: "Rastreadores",
        about: "La dirección lleva parámetros de seguimiento."
      },
      visible: {
        label: "En el historial",
        about: "También está en tu historial normal. Se omite al seleccionar todo."
      },
      kept: {
        label: "Protegida",
        about: "Coincide con una regla de Páginas protegidas. Se omite al seleccionar todo."
      }
    }
  },

  keepList: {
    types: {
      site: { label: "Sitio", explains: "Todas las páginas del sitio y de sus subdominios." },
      "starts-with": { label: "Empieza por", explains: "Direcciones que empiezan por esto." },
      exact: { label: "Exacta", explains: "Solo esta dirección, carácter por carácter." },
      pattern: {
        label: "Regex",
        explains: "Direcciones que coinciden con una regex de JavaScript."
      }
    },
    showType: "Tipo de reglas que se muestran",
    all: "Todas",
    addRule: "Añadir regla",
    ruleType: "Tipo de regla",
    rule: "Regla",
    keeps: "Coincide",
    skips: "No coincide",
    scheme: "Esquema",
    valueLabel: "Valor de la regla",
    added: (pages) => ({
      before: "Se añadió ",
      after: `, que protege ${count(pages, "página")}. Escribe la siguiente regla.`
    }),
    matchesNothing: "Todavía no coincide con nada en tu historial.",
    keepsPages: (n) => `Protege ${count(n, "página")} de tu historial.`,
    withWww: (n) => `Con www. protege ${count(n, "página")}:`,
    withoutWww: (n) => `Sin www. protege ${count(n, "página")}:`,
    useThis: "Usar esta",
    finish: "Listo",
    save: "Guardar",
    edit: "Editar",
    remove: "Quitar",
    removeTitle: "¿Quitar esta regla?",
    removeNone: "Ahora mismo no protege ninguna página de tu historial.",
    removeDetail: (n) =>
      `${count(n, "página dejará de estar protegida", "páginas dejarán de estar protegidas")}. Tu historial no cambia.`,
    empty: "Todavía no hay reglas. Ninguna página está protegida.",
    emptyType: "No hay reglas de este tipo.",
    errors: {
      empty: "Escribe lo que quieres proteger.",
      site: "Un sitio es un nombre como example.com.",
      address: "Usa una dirección completa que empiece por https://",
      regex: (reason) => `Regex no válida: ${reason}`
    }
  },

  debug: {
    panel: "Panel de depuración",
    panelDetail:
      "Herramientas para ajustar el aspecto y probar funciones en las páginas reales. Las versiones publicadas no lo incluyen.",
    close: "Cerrar",
    reset: "Restablecer",
    copy: "Copiar valores",
    copied: "Copiado",
    glass: "Cristal",
    glassNote: "La barra flotante y sus paneles. Activa Flotante para verlo.",
    presets: { thin: "Fino", middle: "Medio", thick: "Grueso" },
    glassValues: {
      fillLight: "Relleno, claro",
      fillDark: "Relleno, oscuro",
      blur: "Desenfoque",
      saturate: "Saturación",
      bend: "Curvatura del borde",
      rimLight: "Borde, claro",
      rimDark: "Borde, oscuro",
      controlLight: "Botones, claro",
      controlDark: "Botones, oscuro",
      shadow: "Sombra",
      gap: "Espacio hasta los paneles",
      reach: "Desenfoque más allá del borde"
    },
    lowestContrast: (light: string, dark: string) =>
      `Contraste de texto más bajo: ${light} en claro, ${dark} en oscuro`
  },

  settings: {
    title: "Configuración",
    system: "Sistema",
    systemIs: (example) => `Automático (${example})`,
    savedAt: (time) => `Guardado: ${time}`,
    cleanupRunning: "Ejecutando la limpieza",
    cleanupFinished: "Limpieza terminada",
    cleanupFailed: "La limpieza falló",

    deleting: "Al borrar",
    ask: "Preguntar antes de borrar dos o más páginas",
    askDetail: "Al borrar solo una, nunca se pregunta.",
    cascade: "Borrar también las redirecciones de la página",
    cascadeDetail: "Al borrar una página, también se borran las redirecciones que llevaron a ella.",

    appearance: "Apariencia",
    theme: "Tema",
    light: "Claro",
    dark: "Oscuro",
    density: "Densidad",
    densityDetail: '"Compacta" reduce el texto y los espacios en todas partes.',
    normal: "Normal",
    compact: "Compacta",
    actionBar: "Barra de acciones",
    actionBarDetail: "Dónde se colocan Buscar, Filtrar y Borrar en cada lista.",
    top: "Arriba",
    bottom: "Abajo",
    barStyle: "Estilo de la barra de acciones",
    barStyleDetail: "Con Flotante, la lista se desplaza bajo una barra de cristal.",
    fixed: "Fija",
    floating: "Flotante",
    reduceTransparency: "Reducir transparencia",
    reduceTransparencyDetail:
      "Barra y menús opacos en lugar de cristal. También sigue el ajuste del sistema.",

    debug: "Opciones de prueba",
    darkWeight: "Grosor del texto en modo oscuro",
    darkWeightDetail:
      '"Más fino" compensa que el texto claro se vea más grueso sobre un fondo oscuro.',
    lighter: "Más fino",
    regular: "Normal",

    region: "Idioma, fecha y hora",
    language: "Idioma",
    languageDetail: '"Automático" usa el idioma del navegador.',
    dateFormat: "Formato de fecha",
    dateFormatDetail:
      '"Automático" usa el formato del idioma de la extensión. Los títulos de los días siempre muestran el día de la semana.',
    timeFormat: "Formato de hora",
    hour24: (example) => `24 horas (${example})`,
    hour12: (example) => `12 horas (${example})`,
    weekStart: "Primer día de la semana",
    weekStartDetail: "Se usa en el calendario.",

    cleanup: "Limpieza automática",
    cleanupAbout:
      "Una redirección se borra solo si se cumplen estas condiciones: todas sus visitas son más antiguas de lo que indica su regla, no está entre tus páginas protegidas y tu historial normal no muestra visitas a ella. La limpieza se ejecuta cada 15 minutos y solo afecta a las redirecciones registradas desde que instalaste la extensión.",
    cleanupAboutLabel: "Cuándo se borra automáticamente una redirección",
    cleanupOn: "Borrar las redirecciones después de un tiempo",
    cleanupOnDetail:
      "Desactivado de forma predeterminada. La limpieza automática nunca borra las páginas que visitaste.",
    cleanupRules: "Reglas de limpieza",
    cleanupRulesDetail:
      "Una por línea: el sitio de la redirección, o * para todas, y después un tiempo en m (minutos), h (horas) o d (días). Si coinciden varias reglas, se aplica la del sitio más específico.",
    saveRules: "Guardar reglas de limpieza",
    saveAndRun: "Guardar y limpiar ahora",
    ruleError: (line, message) => `Línea ${String(line)}: ${message}`,
    ruleFormat: 'Se esperaba "<sitio o *> <número><m|h|d>"',
    ruleDuplicate: (site) => `"${site}" ya tiene una regla`,

    log: "Limpiezas recientes",
    logEmpty: "Todavía no se ha limpiado nada.",
    logShowAll: (n) => `Mostrar las ${String(n)}`,
    logShowFewer: "Mostrar menos",
    logAutomatic: "Limpieza automática",
    logPage: "Al borrar una página",
    logKept: {
      "keep-list": (url) => `No se borró ${url}: es una página protegida`,
      "has-visible-visits": (url) => `No se borró ${url}: sigue en tu historial normal`,
      "final-of-other-chain": (url) => `No se borró ${url}: es una página que visitaste`,
      "recent-visit": (url) => `No se borró ${url}: se visitó hace poco`,
      "not-a-url": (url) => `No se borró ${url}: no es una dirección web`
    }
  }
};

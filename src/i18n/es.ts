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
    "keep-list": "Lista de conservación",
    settings: "Configuración",
    toLight: "Cambiar al modo claro",
    toDark: "Cambiar al modo oscuro",
    loadingHistory: "Cargando el historial"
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
    olderThan: "Anterior a",
    olderThanDate: "Anterior a una fecha",
    months: (n) => count(n, "mes", "meses"),
    reset: "Quitar",
    ordinary: "Normales",
    hops: "Redirecciones",
    trackers: "Rastreo",
    embedded: "Incrustadas"
  },

  matching: {
    search: "Coincide con la búsqueda",
    filters: "Coincide con los filtros",
    both: "Coincide con búsqueda y filtros"
  },

  bar: {
    clear: "Deseleccionar",
    delete: "Borrar",
    deleting: "Borrando",
    pagesSelected: (n) => count(n, "página seleccionada", "páginas seleccionadas"),
    sitesSelected: (n) => count(n, "sitio seleccionado", "sitios seleccionados"),
    sessionsSelected: (n) => count(n, "sesión seleccionada", "sesiones seleccionadas"),
    hiddenSelected: (n) =>
      count(n, "entrada oculta seleccionada", "entradas ocultas seleccionadas"),
    onDays: (n) => `en ${count(n, "día")}`,
    plusRedirects: (n) => `más ${count(n, "redirección", "redirecciones")}`,
    keptSkipped: (n) => count(n, "página conservada omitida", "páginas conservadas omitidas"),
    facts: (parts) => {
      const text = parts.join(", ");
      return text.charAt(0).toUpperCase() + text.slice(1);
    }
  },

  confirm: {
    deletePages: (pages, redirects) =>
      redirects > 0
        ? `¿Borrar ${count(pages, "página")} y ${count(redirects, "redirección", "redirecciones")}?`
        : `¿Borrar ${count(pages, "página")}?`,
    deleteHidden: (n) => `¿Borrar ${count(n, "entrada oculta", "entradas ocultas")}?`,
    keptPages: (n) => count(n, "es una página conservada", "son páginas conservadas"),
    keptPagesWithTrackers: (n) =>
      `${count(n, "es una página conservada", "son páginas conservadas")} con rastreadores`,
    onKeepList: (n) => `${count(n, "está", "están")} en tu lista de conservación`,
    alsoFromHistory: (n) => `${count(n, "también sale", "también salen")} de tu historial`,
    final: "Esta acción no se puede deshacer"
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
    selectIn: (day) => `Seleccionar en ${day}`,
    selectMatches: (n) =>
      n === 1 ? "Seleccionar 1 coincidencia" : `Seleccionar las ${String(n)} coincidencias`,
    allPages: "Todas las páginas",
    ordinary: "Páginas normales",
    hops: "Páginas con redirecciones",
    trackers: "Páginas con rastreadores",
    noMatch: "Ninguna página coincide.",
    empty: "Todavía no hay historial.",
    kept: "Conservada",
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
    sessionsAbout:
      "Las páginas de un mismo sitio visitadas con menos de 30 minutos de diferencia forman una sesión.",
    lastVisit: (when) => `Última visita: ${when}`,
    selectGroup: (title) => `Seleccionar ${title}`,
    openAll: (n) => `Abrir las ${String(n)} páginas en Historial`,
    open: "Abrir en Historial",
    empty: "Todavía no hay nada en tu historial."
  },

  hidden: {
    title: "Entradas ocultas",
    about:
      "El navegador no muestra las redirecciones ni las páginas incrustadas en su lista del historial. Esta página las encuentra en una copia del archivo History; el borrado se hace siempre a través del navegador.",
    aboutLabel: "Acerca de las entradas ocultas",
    choose: "Elige tu archivo History",
    chooseDetail: "Se lee en este dispositivo y nunca se modifica.",
    chooseFile: "Elegir archivo",
    chooseAnother: "Elegir otro archivo",
    reading: "Leyendo",
    loadedAt: (time) => `Cargado: ${time}`,
    drop: "Suelta tu archivo History",
    dropDetail: "Puedes soltarlo en cualquier parte de esta página",
    notHistoryFile: "Este no es un archivo History de un navegador.",
    readFailed: (reason) => `No se pudo leer el archivo: ${reason}`,
    where: "¿Dónde está el archivo History?",
    whereHelp:
      "Pega la ruta en el cuadro de nombre del selector de archivos. Si no se puede leer mientras el navegador está abierto, copia el archivo a otro lugar y elige la copia.",
    whereProfiles: "Los demás perfiles usan el nombre de su carpeta en lugar de Default.",
    allShown: "Todas las mostradas",
    entries: (n) => count(n, "entrada"),
    entriesMatching: {
      search: (n) => `${count(n, "entrada coincide", "entradas coinciden")} con la búsqueda`,
      filters: (n) => `${count(n, "entrada coincide", "entradas coinciden")} con los filtros`,
      both: (n) => `${count(n, "entrada coincide", "entradas coinciden")} con búsqueda y filtros`
    },
    found: (n) => count(n, "encontrada"),
    deleted: (n) => count(n, "borrada"),
    noneLeft: "No queda nada oculto en este archivo.",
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
        label: "Palabra clave",
        about: "Escrita en la barra de direcciones como búsqueda en un sitio."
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
        about: "También está en tu historial normal. Seleccionar todo la omite."
      },
      kept: {
        label: "Conservada",
        about: "Coincide con tu lista de conservación. Seleccionar todo la omite."
      }
    }
  },

  keepList: {
    title: "Lista de conservación",
    about:
      "Al seleccionar un día, una hora, un sitio o una sesión completos se omiten estas páginas, y la limpieza automática nunca las borra. Aun así, puedes borrar una si la seleccionas tú.",
    types: {
      site: { label: "Sitio", explains: "Todas las páginas del sitio y de sus subdominios." },
      "starts-with": { label: "Empieza por", explains: "Direcciones que empiezan por esto." },
      exact: { label: "Exacta", explains: "Solo esta dirección, carácter por carácter." },
      pattern: {
        label: "Regex",
        explains: "Direcciones que coinciden con una regex de JavaScript."
      }
    },
    showType: "Mostrar reglas de tipo",
    all: "Todas",
    addRule: "Añadir regla",
    ruleType: "Tipo de regla",
    rule: "Regla",
    keeps: "Conserva",
    skips: "Omite",
    scheme: "Esquema",
    valueLabel: "Valor de la regla",
    added: (pages) => ({
      before: "Se añadió ",
      after: `, que conserva ${count(pages, "página")}. Escribe la siguiente.`
    }),
    matchesNothing: "Todavía no coincide con nada en tu historial.",
    keepsPages: (n) => `Conserva ${count(n, "página")} de tu historial.`,
    withWww: (n) => `Con www. conserva ${count(n, "página")}:`,
    withoutWww: (n) => `Sin www. conserva ${count(n, "página")}:`,
    useThis: "Usar esta",
    finish: "Listo",
    save: "Guardar",
    edit: "Editar",
    remove: "Quitar",
    removeTitle: "¿Quitar esta regla?",
    removeNone: "Ahora mismo no conserva ninguna página de tu historial.",
    removeDetail: (n) =>
      `${count(n, "página dejará", "páginas dejarán")} de conservarse. Tu historial no cambia.`,
    empty: "Todavía no hay reglas. No se conserva nada.",
    emptyType: "No hay reglas de este tipo.",
    errors: {
      empty: "Escribe lo que quieres conservar.",
      site: "Un sitio es un nombre como example.com.",
      address: "Usa una dirección completa que empiece por https://",
      regex: (reason) => `Regex no válida: ${reason}`
    }
  },

  settings: {
    title: "Configuración",
    system: "Sistema",
    systemIs: (example) => `Sistema (${example})`,
    savedAt: (time) => `Guardado: ${time}`,
    cleanupRunning: "Ejecutando la limpieza",
    cleanupFinished: "Limpieza terminada",
    cleanupFailed: "La limpieza falló",

    deleting: "Borrado",
    ask: "Preguntar antes de borrar dos o más páginas",
    askDetail: "Al borrar solo una, nunca se pregunta.",
    cascade: "Borrar también las redirecciones de la página",
    cascadeDetail: "Al borrar una página, también se borran las redirecciones que llevaron a ella.",

    appearance: "Apariencia",
    theme: "Tema",
    light: "Claro",
    dark: "Oscuro",
    density: "Densidad",
    densityDetail: "Compacta reduce el texto y los espacios en todas partes.",
    normal: "Normal",
    compact: "Compacta",
    actionBar: "Barra de acciones",
    actionBarDetail: "Dónde se colocan Buscar, Filtrar y Borrar en cada lista.",
    top: "Arriba",
    bottom: "Abajo",

    debug: "Depuración",
    darkWeight: "Grosor del texto en modo oscuro",
    darkWeightDetail: "Más fino compensa que el texto claro se vea más grueso sobre fondo oscuro.",
    lighter: "Más fino",
    regular: "Normal",

    region: "Idioma, fecha y hora",
    language: "Idioma",
    languageDetail: "Sistema usa el idioma del navegador.",
    dateFormat: "Formato de fecha",
    dateFormatDetail:
      "Sistema sigue el idioma. Los títulos de los días mantienen el día de la semana.",
    timeFormat: "Formato de hora",
    hour24: (example) => `24 horas (${example})`,
    hour12: (example) => `12 horas (${example})`,
    weekStart: "La semana empieza el",
    weekStartDetail: "Para el calendario.",

    cleanup: "Limpieza automática",
    cleanupAbout:
      "Una redirección se borra solo si todas sus visitas son más antiguas que lo que indica su regla, no está en la lista de conservación y tu historial normal no muestra visitas a ella. Se ejecuta cada 15 minutos, para las redirecciones registradas desde la instalación.",
    cleanupAboutLabel: "Cuándo se borra automáticamente una redirección",
    cleanupOn: "Borrar las redirecciones después de un tiempo",
    cleanupOnDetail:
      "Desactivado de forma predeterminada. Las páginas que visitaste nunca se tocan.",
    cleanupRules: "Reglas de limpieza",
    cleanupRulesDetail:
      "Una por línea: un sitio, o * para todas las redirecciones, y después un tiempo en m (minutos), h (horas) o d (días). Gana el sitio más específico.",
    saveRules: "Guardar reglas de limpieza",
    saveAndRun: "Guardar y ejecutar ahora",
    ruleError: (line, message) => `Línea ${String(line)}: ${message}`,
    ruleFormat: 'Se esperaba "<sitio o *> <número><m|h|d>"',
    ruleDuplicate: (site) => `"${site}" ya tiene una regla`,

    log: "Limpiezas recientes",
    logEmpty: "Todavía no se ha limpiado nada.",
    logAutomatic: "Limpieza automática",
    logPage: "Página borrada",
    logKept: {
      "keep-list": (url) => `Se conservó ${url}: está en la lista de conservación`,
      "has-visible-visits": (url) => `Se conservó ${url}: sigue en tu historial`,
      "final-of-other-chain": (url) => `Se conservó ${url}: es una página que visitaste`,
      "recent-visit": (url) => `Se conservó ${url}: visitada hace poco`,
      "not-a-url": (url) => `Se conservó ${url}: no es una dirección web`
    }
  }
};

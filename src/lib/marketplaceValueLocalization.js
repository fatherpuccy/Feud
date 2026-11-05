const LANGUAGE_TO_LOCALE = {
  en: "en",
  fr: "fr",
  es: "es",
  pt: "pt",
  de: "de",
  it: "it",
  zh: "zh-CN",
  ja: "ja",
  ar: "ar",
};

const CATEGORY_TRANSLATIONS = {
  fr: {
    electronics: "Electronique",
    gaming: "Jeux video",
    "fashion & sneakers": "Mode et sneakers",
    luxury: "Luxe",
    vehicles: "Vehicules",
    "home & living": "Maison et interieur",
    tools: "Outils",
    collectibles: "Objets de collection",
  },
  es: {
    electronics: "Electronica",
    gaming: "Videojuegos",
    "fashion & sneakers": "Moda y sneakers",
    luxury: "Lujo",
    vehicles: "Vehiculos",
    "home & living": "Hogar y decoracion",
    tools: "Herramientas",
    collectibles: "Coleccionables",
  },
  pt: {
    electronics: "Eletronicos",
    gaming: "Games",
    "fashion & sneakers": "Moda e sneakers",
    luxury: "Luxo",
    vehicles: "Veiculos",
    "home & living": "Casa e decoracao",
    tools: "Ferramentas",
    collectibles: "Colecionaveis",
  },
  de: {
    electronics: "Elektronik",
    gaming: "Gaming",
    "fashion & sneakers": "Mode & Sneaker",
    luxury: "Luxus",
    vehicles: "Fahrzeuge",
    "home & living": "Wohnen & Haushalt",
    tools: "Werkzeuge",
    collectibles: "Sammlerstucke",
  },
  it: {
    electronics: "Elettronica",
    gaming: "Gaming",
    "fashion & sneakers": "Moda e sneakers",
    luxury: "Lusso",
    vehicles: "Veicoli",
    "home & living": "Casa e arredo",
    tools: "Strumenti",
    collectibles: "Collezionabili",
  },
  zh: {
    electronics: "电子产品",
    gaming: "游戏",
    "fashion & sneakers": "时尚与球鞋",
    luxury: "奢侈品",
    vehicles: "车辆",
    "home & living": "家居生活",
    tools: "工具",
    collectibles: "收藏品",
  },
  ja: {
    electronics: "電子機器",
    gaming: "ゲーミング",
    "fashion & sneakers": "ファッションとスニーカー",
    luxury: "ラグジュアリー",
    vehicles: "乗り物",
    "home & living": "ホーム＆リビング",
    tools: "ツール",
    collectibles: "コレクティブル",
  },
  ar: {
    electronics: "إلكترونيات",
    gaming: "ألعاب الفيديو",
    "fashion & sneakers": "أزياء وأحذية رياضية",
    luxury: "منتجات فاخرة",
    vehicles: "مركبات",
    "home & living": "المنزل والمعيشة",
    tools: "أدوات",
    collectibles: "مقتنيات",
  },
};

const CONDITION_TRANSLATIONS = {
  fr: {
    new: "Neuf",
    "like new": "Comme neuf",
    used: "Occasion",
  },
  es: {
    new: "Nuevo",
    "like new": "Como nuevo",
    used: "Usado",
  },
  pt: {
    new: "Novo",
    "like new": "Como novo",
    used: "Usado",
  },
  de: {
    new: "Neu",
    "like new": "Wie neu",
    used: "Gebraucht",
  },
  it: {
    new: "Nuovo",
    "like new": "Come nuovo",
    used: "Usato",
  },
  zh: {
    new: "全新",
    "like new": "几乎全新",
    used: "二手",
  },
  ja: {
    new: "新品",
    "like new": "新品同様",
    used: "中古",
  },
  ar: {
    new: "جديد",
    "like new": "كالجديد",
    used: "مستعمل",
  },
};

const SPEC_LABEL_TRANSLATIONS = {
  fr: {
    category: "Categorie",
    condition: "Etat",
    shipsFrom: "Expedie depuis",
  },
  es: {
    category: "Categoria",
    condition: "Condicion",
    shipsFrom: "Se envia desde",
  },
  pt: {
    category: "Categoria",
    condition: "Condicao",
    shipsFrom: "Enviado de",
  },
  de: {
    category: "Kategorie",
    condition: "Zustand",
    shipsFrom: "Versand aus",
  },
  it: {
    category: "Categoria",
    condition: "Condizione",
    shipsFrom: "Spedito da",
  },
  zh: {
    category: "类别",
    condition: "成色",
    shipsFrom: "发货地",
  },
  ja: {
    category: "カテゴリ",
    condition: "状態",
    shipsFrom: "発送元",
  },
  ar: {
    category: "الفئة",
    condition: "الحالة",
    shipsFrom: "تُشحن من",
  },
};

const COUNTRY_CODES = {
  "united states": "US",
  ecuador: "EC",
  "el salvador": "SV",
  panama: "PA",
  canada: "CA",
  austria: "AT",
  belgium: "BE",
  croatia: "HR",
  cyprus: "CY",
  estonia: "EE",
  finland: "FI",
  france: "FR",
  germany: "DE",
  greece: "GR",
  ireland: "IE",
  italy: "IT",
  latvia: "LV",
  lithuania: "LT",
  luxembourg: "LU",
  malta: "MT",
  netherlands: "NL",
  portugal: "PT",
  slovakia: "SK",
  slovenia: "SI",
  spain: "ES",
  andorra: "AD",
  monaco: "MC",
  "san marino": "SM",
  "vatican city": "VA",
  montenegro: "ME",
  kosovo: "XK",
  "united kingdom": "GB",
  "isle of man": "IM",
  jersey: "JE",
  guernsey: "GG",
  gibraltar: "GI",
  australia: "AU",
  kiribati: "KI",
  nauru: "NR",
  tuvalu: "TV",
  china: "CN",
  japan: "JP",
  qatar: "QA",
  "saudi arabia": "SA",
  "united arab emirates": "AE",
  kuwait: "KW",
  bahrain: "BH",
  oman: "OM",
};

const SPEC_LABEL_ALIASES = {
  category: "category",
  "item category": "category",
  condition: "condition",
  "item condition": "condition",
  "ships from": "shipsFrom",
  "ships from country": "shipsFrom",
  "shipping country": "shipsFrom",
  "shipping from": "shipsFrom",
};

const countryDisplayNamesCache = new Map();

const normalizeKey = (value) => String(value ?? "").trim().toLowerCase();

const getLanguageMapValue = (dictionary, value, language) => {
  if (!value || language === "en") return value;
  const translations = dictionary[language];
  if (!translations) return value;
  return translations[normalizeKey(value)] || value;
};

const getCountryDisplayNames = (language) => {
  const locale = LANGUAGE_TO_LOCALE[language] || LANGUAGE_TO_LOCALE.en;
  if (!countryDisplayNamesCache.has(locale)) {
    try {
      countryDisplayNamesCache.set(locale, new Intl.DisplayNames([locale], { type: "region" }));
    } catch (_) {
      countryDisplayNamesCache.set(locale, null);
    }
  }
  return countryDisplayNamesCache.get(locale);
};

export const localizeCategory = (value, language = "en") => getLanguageMapValue(CATEGORY_TRANSLATIONS, value, language);

export const localizeCondition = (value, language = "en") => getLanguageMapValue(CONDITION_TRANSLATIONS, value, language);

export const localizeCountry = (value, language = "en") => {
  if (!value || language === "en") return value;
  const code = COUNTRY_CODES[normalizeKey(value)];
  if (!code) return value;
  const displayNames = getCountryDisplayNames(language);
  return displayNames?.of(code) || value;
};

export const localizeKnownMarketplaceValue = (value, language = "en") => {
  if (value == null) return value;
  const text = String(value);
  const categoryValue = localizeCategory(text, language);
  if (categoryValue !== text) return categoryValue;
  const conditionValue = localizeCondition(text, language);
  if (conditionValue !== text) return conditionValue;
  const countryValue = localizeCountry(text, language);
  if (countryValue !== text) return countryValue;
  return text;
};

export const localizeMarketplaceSpecLabel = (label, language = "en") => {
  if (!label || language === "en") return label;
  const alias = SPEC_LABEL_ALIASES[normalizeKey(label)];
  if (!alias) return label;
  return SPEC_LABEL_TRANSLATIONS[language]?.[alias] || label;
};
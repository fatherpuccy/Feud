import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Flame,
  Globe2,
  MapPin,
  Heart,
  Loader2,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Star,
  User,
  X,
} from "lucide-react";
import { ErrorAlert } from "../components/ErrorAlert";
import { Footer } from "../components/Footer";
import { SearchBar } from "../components/SearchBar";
import TextType from "../components/TextType";
import Login from "./Auth/Login";
import Signup from "./Auth/Signup";
import {
  feudGetList,
  feudMarketplaceGet,
  feudMarketplaceGetSections,
} from "../api/feudMarketplaceService";
import { Button } from "../components/ui/button";
import resolveImageUrl from "../lib/resolveImageUrl";
import { getStoredAppLanguage, setStoredAppLanguage } from "../lib/appLanguage";
import { formatMoney } from "../lib/money";
import {
  localizeCategory,
  localizeCondition,
  localizeCountry,
} from "../lib/marketplaceValueLocalization";
import { cn } from "../lib/utils";
import { useAuth } from "../hooks/useAuth";
import { SHIPS_FROM_COUNTRIES } from "../constants/shipsFromCountries";
import { ITEM_CONDITIONS } from "../constants/itemConditions";
import { ITEM_CATEGORIES } from "../constants/itemCategories";

const PAGE_SIZE = 24;
const TRENDING_WINDOW_MS = 7 * 24 * 60 * 60 * 1000;
const TRENDING_MAX_ITEMS = 10;
const TRENDING_ITEMS_PER_SLIDE = 3;
const HERO_AUTOSLIDE_ENABLED = false;
const HERO_BANNERS = [
  {
    image: "/images/CF1.PNG",
    // Removing orange classes and using neutral/dark base for glow
    baseClass: "", // Using orange-50 from parent container
    overlayClass: "from-transparent via-transparent to-transparent", // Removed overlay
    verticalOverlayClass: "from-transparent to-transparent",
    blank: false,
  },
];
// eslint-disable-next-line
const HERO_PRODUCT_SHOWCASE = [
  {
    src: "https://images.pexels.com/photos/3184463/pexels-photo-3184463.jpeg?auto=compress&cs=tinysrgb&w=1200",
    alt: "Laptop workspace product photo",
    cardClass: "left-0 top-6 h-[120px] w-[190px] -rotate-[8deg] z-[12]",
    delay: 0.05,
  },
  {
    src: "https://images.pexels.com/photos/10292806/pexels-photo-10292806.jpeg?auto=compress&cs=tinysrgb&w=1200",
    alt: "Wireless headphones product photo",
    cardClass: "right-2 top-1 h-[118px] w-[184px] rotate-[6deg] z-[13]",
    delay: 0.12,
  },
  {
    src: "https://images.pexels.com/photos/4271583/pexels-photo-4271583.jpeg?auto=compress&cs=tinysrgb&w=1200",
    alt: "Sneakers product photo",
    cardClass: "left-[200px] top-[14px] h-[104px] w-[104px] -rotate-[2deg] z-[24]",
    delay: 0.18,
  },
  {
    src: "https://images.pexels.com/photos/19961769/pexels-photo-19961769.jpeg?auto=compress&cs=tinysrgb&w=1200",
    alt: "Smartwatch product photo",
    cardClass: "left-[128px] top-[90px] h-[130px] w-[206px] -rotate-[5deg] z-[26]",
    delay: 0.24,
  },
  {
    src: "https://images.pexels.com/photos/32129263/pexels-photo-32129263.jpeg?auto=compress&cs=tinysrgb&w=1200",
    alt: "Mirrorless camera product photo",
    cardClass: "right-[118px] top-[92px] h-[132px] w-[206px] rotate-[4deg] z-[22]",
    delay: 0.3,
  },
  {
    src: "https://images.pexels.com/photos/19297708/pexels-photo-19297708.jpeg?auto=compress&cs=tinysrgb&w=1200",
    alt: "Action camera product photo",
    cardClass: "left-[44px] bottom-[16px] h-[116px] w-[188px] rotate-[4deg] z-[18]",
    delay: 0.34,
  },
  {
    src: "https://images.pexels.com/photos/10677429/pexels-photo-10677429.jpeg?auto=compress&cs=tinysrgb&w=1200",
    alt: "Instant camera product photo",
    cardClass: "left-[232px] bottom-[4px] h-[114px] w-[182px] -rotate-[6deg] z-[16]",
    delay: 0.4,
  },
  {
    src: "https://images.pexels.com/photos/35500160/pexels-photo-35500160.jpeg?auto=compress&cs=tinysrgb&w=1200",
    alt: "Smartwatch lineup product photo",
    cardClass: "right-0 bottom-[18px] h-[116px] w-[186px] rotate-[7deg] z-[14]",
    delay: 0.46,
  },
  {
    src: "https://images.pexels.com/photos/4158/apple-iphone-smartphone-desk.jpg?auto=compress&cs=tinysrgb&w=800",
    alt: "Apple workspace setup",
    cardClass: "",
    delay: 0,
  },
  {
    src: "https://images.pexels.com/photos/34153/pexels-photo.jpg?auto=compress&cs=tinysrgb&w=800",
    alt: "Mechanical keyboard",
    cardClass: "",
    delay: 0,
  },
  {
    src: "https://images.pexels.com/photos/3584930/pexels-photo-3584930.jpeg?auto=compress&cs=tinysrgb&w=800",
    alt: "DSLR Camera",
    cardClass: "",
    delay: 0,
  },
  {
    src: "https://images.pexels.com/photos/788946/pexels-photo-788946.jpeg?auto=compress&cs=tinysrgb&w=800",
    alt: "iPhone and AirPods",
    cardClass: "",
    delay: 0,
  },
  {
    src: "https://images.pexels.com/photos/18105/pexels-photo.jpg?auto=compress&cs=tinysrgb&w=800",
    alt: "Minimalist Apple desk",
    cardClass: "",
    delay: 0,
  },
  {
    src: "https://images.pexels.com/photos/267394/pexels-photo-267394.jpeg?auto=compress&cs=tinysrgb&w=800",
    alt: "White smartwatch",
    cardClass: "",
    delay: 0,
  },
  {
    src: "https://images.pexels.com/photos/257904/pexels-photo-257904.jpeg?auto=compress&cs=tinysrgb&w=800",
    alt: "Audio equipment",
    cardClass: "",
    delay: 0,
  },
  {
    src: "https://images.pexels.com/photos/1117132/pexels-photo-1117132.jpeg?auto=compress&cs=tinysrgb&w=800",
    alt: "Clapperboard film set",
    cardClass: "",
    delay: 0,
  },
  {
    src: "https://images.pexels.com/photos/6791447/pexels-photo-6791447.jpeg?auto=compress&cs=tinysrgb&w=800",
    alt: "Red iPhone",
    cardClass: "",
    delay: 0,
  },
  {
    src: "https://images.pexels.com/photos/934062/pexels-photo-934062.jpeg?auto=compress&cs=tinysrgb&w=800",
    alt: "Notebook and phone",
    cardClass: "",
    delay: 0,
  },
];
const MARKETPLACE_SECOND_BANNER_ITEMS = [
  {
    src: "https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80",
    alt: "Phone product photo",
    label: "Phone",
  },
  {
    src: "https://images.unsplash.com/photo-1552346154-21d32810aba3?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80",
    alt: "Sneakers product photo",
    label: "Sneakers",
  },
  {
    src: "https://images.unsplash.com/photo-1546435770-a3e426bf472b?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80",
    alt: "Headphones product photo",
    label: "Headphones",
  },
];
const SORTS = [
  ["ending_soon", "sortEndingSoon"],
  ["most_players", "sortMostPlayers"],
  ["highest_value", "sortHighestItemValue"],
  ["lowest_price", "sortLowestBuyAttemptPrice"],
  ["newest", "sortNewest"],
  ["trending", "sortTrending"],
];
const LANGUAGE_OPTIONS = [
  { value: "en", label: "English" },
  { value: "fr", label: "Français" },
  { value: "es", label: "Español" },
  { value: "pt", label: "Português" },
  { value: "de", label: "Deutsch" },
  { value: "it", label: "Italiano" },
  { value: "zh", label: "中文" },
  { value: "ja", label: "日本語" },
];
const DESKTOP_LANGUAGE_LABELS = {
  en: "EN",
  fr: "FR",
  es: "ES",
  pt: "PT",
  de: "DE",
  it: "IT",
  zh: "ZH",
  ja: "JP",
};
const MARKETPLACE_TEXT = {
  en: {
    headerWords: ["Register", "compete", "win"],
    languageAria: "Choose language",
    searchPlaceholder: "Search for an item to compete for...",
    searchButton: "Search",
    heroTitle: "Play Fast. Win Big.",
    heroSubtitle: "Compete in simple games to earn items !",
    browseFeuds: "Enter Feud",
    createFeud: "Create a Feud",
    trendingWeekTitle: "Trending this week",
    trendingWeekSubtitle: "Top 10 FEUD listings by registrations this week.",
    trendingWeekTracked: "{count} tracked this week",
    trendingWeekEmpty: "No trending feuds yet this week.",
    trendingRegistrations: "Registrations",
    howFeudWorksTitle: "How Feud Works",
    howFeudWorksSubtitle: "Every result is based on skill and valid completion time.",
    stepBuyAttempt: "Buy an attempt",
    stepCompeteSkill: "Compete in a skill-based game",
    stepBestTimeWins: "Best valid completion time wins the item",
    snapshotTitle: "Your Marketplace Snapshot",
    walletBalance: "Wallet Balance",
    attemptsAvailable: "Attempts Available",
    ongoingFeuds: "Ongoing Feuds",
    watchlist: "Watchlist",
    loadingSections: "Loading marketplace sections...",
    sectionEndingSoon: "Ending Soon",
    sectionNewlyCreated: "Newly Created",
    sectionMostCompetitive: "Most Competitive",
    sectionHighValueItems: "High Value Items",
    sectionLowBuyAttemptCost: "Low Buy Attempt Cost",
    sectionByGameType: "By Game Type: {game}",
    sectionShipsFromCountry: "Ships From Your Country",
    skillGame: "Skill Game",
    sortEndingSoon: "Ending Soon",
    sortMostPlayers: "Most Players",
    sortHighestItemValue: "Highest Item Value",
    sortLowestBuyAttemptPrice: "Lowest Buy Attempt Price",
    sortNewest: "Newest",
    sortTrending: "Trending",
    filters: "Filters",
    reset: "Reset",
    category: "Category",
    minBuyAttempt: "Min Buy Attempt",
    maxBuyAttempt: "Max Buy Attempt",
    timeLeft: "Time left",
    under1Hour: "Under 1 hour",
    under24Hours: "Under 24 hours",
    sellerRating: "Seller rating",
    minPlayers: "Min players",
    maxPlayers: "Max players",
    minItemValue: "Min item value",
    maxItemValue: "Max item value",
    shipsFromCountry: "Ships-from country",
    condition: "Condition",
    gameType: "Game type",
    loading: "Loading...",
    results: "{count} results",
    sort: "Sort",
    noFeudsMatch: "No feuds match these filters.",
    noFeudsHint: "Try a broader search or reset filters to explore more active FEUD listings.",
    prev: "Prev",
    next: "Next",
    pageOf: "Page {page} of {total}",
    untitledItem: "Untitled item",
    sellerFallback: "seller",
    noImage: "No image",
    statusActive: "Active",
    statusLive: "Live",
    statusCancelled: "Cancelled",
    statusEnded: "Ended",
    hot: "Hot",
    buyAttempt: "Entry Fee",
    estimatedItemValue: "Estimated Item Value",
    bestCompletionTime: "Best Time",
    players: "Players",
    verifiedSeller: "Verified seller",
    shipsFrom: "Ships from",
    notAvailable: "N/A",
    conditionNA: "Condition N/A",
    shippingNote: "FEUD facilitates play. Seller handles shipping.",
    newBestTime: "New best time achieved!",
    newBestTimeForItem: "{title}: New best time achieved!",
    footerTerms: "Terms & Conditions",
    footerCopyright: "© {year} FEUD. All rights reserved.",
    footerTagline: "The competitive gaming marketplace. Play to win exclusive items with the best time.",
  },
  fr: {
    headerWords: ["S'inscrire", "Concourir", "Gagner"],
    languageAria: "Choisir la langue",
    searchPlaceholder: "Rechercher un article pour concourir...",
    searchButton: "Rechercher",
    heroTitle: "Jouez vite. Gagnez gros.",
    heroSubtitle: "Le meilleur temps remporte le prix.",
    browseFeuds: "Entrer en Feud",
    createFeud: "Créer un Feud",
    trendingWeekTitle: "Tendance cette semaine",
    trendingWeekSubtitle: "Top 10 des feuds par inscriptions cette semaine.",
    trendingWeekTracked: "{count} suivis cette semaine",
    trendingWeekEmpty: "Aucun feud en tendance pour cette semaine.",
    trendingRegistrations: "Inscriptions",
    howFeudWorksTitle: "Comment Feud fonctionne",
    howFeudWorksSubtitle: "Chaque résultat dépend de la compétence et d'un temps valide.",
    stepBuyAttempt: "Achetez une tentative",
    stepCompeteSkill: "Participez à un jeu basé sur la compétence",
    stepBestTimeWins: "Le meilleur temps valide gagne l'article",
    snapshotTitle: "Votre résumé Marketplace",
    walletBalance: "Solde du portefeuille",
    attemptsAvailable: "Tentatives disponibles",
    ongoingFeuds: "Feuds en cours",
    watchlist: "Liste de suivi",
    loadingSections: "Chargement des sections marketplace...",
    sectionEndingSoon: "Se termine bientôt",
    sectionNewlyCreated: "Nouveaux",
    sectionMostCompetitive: "Plus compétitif",
    sectionHighValueItems: "Articles de grande valeur",
    sectionLowBuyAttemptCost: "Tentatives au plus bas coût",
    sectionByGameType: "Par type de jeu : {game}",
    sectionShipsFromCountry: "Expédié depuis votre pays",
    skillGame: "Jeu de compétence",
    sortEndingSoon: "Se termine bientôt",
    sortMostPlayers: "Plus de joueurs",
    sortHighestItemValue: "Valeur la plus élevée",
    sortLowestBuyAttemptPrice: "Tentative la moins chère",
    sortNewest: "Plus récent",
    sortTrending: "Tendance",
    filters: "Filtres",
    reset: "Réinitialiser",
    category: "Catégorie",
    minBuyAttempt: "Tentative min.",
    maxBuyAttempt: "Tentative max.",
    timeLeft: "Temps restant",
    under1Hour: "Moins de 1 heure",
    under24Hours: "Moins de 24 heures",
    sellerRating: "Note du vendeur",
    minPlayers: "Min. joueurs",
    maxPlayers: "Max. joueurs",
    minItemValue: "Valeur min.",
    maxItemValue: "Valeur max.",
    shipsFromCountry: "Pays d'expédition",
    condition: "État",
    gameType: "Type de jeu",
    loading: "Chargement...",
    results: "{count} résultats",
    sort: "Tri",
    noFeudsMatch: "Aucun feud ne correspond à ces filtres.",
    noFeudsHint: "Essayez une recherche plus large ou réinitialisez les filtres.",
    prev: "Préc.",
    next: "Suiv.",
    pageOf: "Page {page} sur {total}",
    untitledItem: "Article sans titre",
    sellerFallback: "vendeur",
    noImage: "Pas d'image",
    statusActive: "Actif",
    statusLive: "Live",
    statusCancelled: "Annulé",
    statusEnded: "Terminé",
    hot: "Hot",
    buyAttempt: "Tentative",
    estimatedItemValue: "Valeur estimée",
    bestCompletionTime: "Meilleur temps",
    players: "Joueurs",
    verifiedSeller: "Vendeur vérifié",
    shipsFrom: "Expédié de",
    notAvailable: "N/A",
    conditionNA: "État N/A",
    shippingNote: "FEUD facilite le jeu. Le vendeur gère l'expédition.",
    newBestTime: "Nouveau meilleur temps !",
    newBestTimeForItem: "{title} : Nouveau meilleur temps !",
    footerTerms: "Conditions d'utilisation",
    footerCopyright: "© {year} FEUD. Tous droits réservés.",
    footerTagline: "Le marché du jeu compétitif. Jouez pour gagner des objets exclusifs avec le meilleur temps.",
  },
  es: {
    headerWords: ["Regístrate", "Compite", "Gana"],
    languageAria: "Elegir idioma",
    searchPlaceholder: "Busca un artículo para competir...",
    searchButton: "Buscar",
    heroTitle: "Juega rápido. Gana en grande.",
    heroSubtitle: "El tiempo más rápido gana el premio.",
    browseFeuds: "Entrar al Feud",
    createFeud: "Crear Feud",
    trendingWeekTitle: "Tendencia de la semana",
    trendingWeekSubtitle: "Top 10 feuds por registros esta semana.",
    trendingWeekTracked: "{count} en seguimiento esta semana",
    trendingWeekEmpty: "Todavía no hay feuds en tendencia esta semana.",
    trendingRegistrations: "Registros",
    howFeudWorksTitle: "¿Cómo funciona Feud?",
    howFeudWorksSubtitle: "Cada resultado depende de habilidad y tiempo válido.",
    stepBuyAttempt: "Compra un intento",
    stepCompeteSkill: "Compite en un juego basado en habilidad",
    stepBestTimeWins: "El mejor tiempo válido gana el artículo",
    snapshotTitle: "Tu resumen del Marketplace",
    walletBalance: "Saldo de cartera",
    attemptsAvailable: "Intentos disponibles",
    ongoingFeuds: "Feuds en curso",
    watchlist: "Lista de seguimiento",
    loadingSections: "Cargando secciones del marketplace...",
    sectionEndingSoon: "Termina pronto",
    sectionNewlyCreated: "Recién creados",
    sectionMostCompetitive: "Más competitivo",
    sectionHighValueItems: "Artículos de alto valor",
    sectionLowBuyAttemptCost: "Bajo costo por intento",
    sectionByGameType: "Por tipo de juego: {game}",
    sectionShipsFromCountry: "Envía desde tu país",
    skillGame: "Juego de habilidad",
    sortEndingSoon: "Termina pronto",
    sortMostPlayers: "Más jugadores",
    sortHighestItemValue: "Mayor valor del artículo",
    sortLowestBuyAttemptPrice: "Menor precio de intento",
    sortNewest: "Más reciente",
    sortTrending: "Tendencia",
    filters: "Filtros",
    reset: "Reiniciar",
    category: "Categoría",
    minBuyAttempt: "Intento mínimo",
    maxBuyAttempt: "Intento máximo",
    timeLeft: "Tiempo restante",
    under1Hour: "Menos de 1 hora",
    under24Hours: "Menos de 24 horas",
    sellerRating: "Calificación del vendedor",
    minPlayers: "Mín. jugadores",
    maxPlayers: "Máx. jugadores",
    minItemValue: "Valor mínimo",
    maxItemValue: "Valor máximo",
    shipsFromCountry: "Envía desde país",
    condition: "Condición",
    gameType: "Tipo de juego",
    loading: "Cargando...",
    results: "{count} resultados",
    sort: "Ordenar",
    noFeudsMatch: "No hay feuds que coincidan con estos filtros.",
    noFeudsHint: "Prueba una búsqueda más amplia o reinicia los filtros.",
    prev: "Ant.",
    next: "Sig.",
    pageOf: "Página {page} de {total}",
    untitledItem: "Artículo sin título",
    sellerFallback: "vendedor",
    noImage: "Sin imagen",
    statusActive: "Activo",
    statusLive: "En vivo",
    statusCancelled: "Cancelado",
    statusEnded: "Finalizado",
    hot: "Hot",
    buyAttempt: "Comprar intento",
    estimatedItemValue: "Valor estimado",
    bestCompletionTime: "Mejor tiempo",
    players: "Jugadores",
    verifiedSeller: "Vendedor verificado",
    shipsFrom: "Envía desde",
    notAvailable: "N/D",
    conditionNA: "Condición N/D",
    shippingNote: "FEUD facilita el juego. El vendedor gestiona el envío.",
    newBestTime: "¡Nuevo mejor tiempo!",
    newBestTimeForItem: "{title}: ¡Nuevo mejor tiempo!",
    footerTerms: "Términos y condiciones",
    footerCopyright: "© {year} FEUD. Todos los derechos reservados.",
    footerTagline: "El mercado del juego competitivo. Juega para ganar artículos exclusivos con el mejor tiempo.",
  },
  pt: {
    headerWords: ["Cadastre-se", "Compita", "Ganhe"],
    languageAria: "Escolher idioma",
    searchPlaceholder: "Busque um item para competir...",
    searchButton: "Buscar",
    heroTitle: "Jogue rápido. Ganhe muito.",
    heroSubtitle: "O melhor tempo leva o prêmio.",
    browseFeuds: "Entrar no Feud",
    createFeud: "Criar um Feud",
    trendingWeekTitle: "Em alta esta semana",
    trendingWeekSubtitle: "Top 10 feuds por inscrições esta semana.",
    trendingWeekTracked: "{count} monitorados esta semana",
    trendingWeekEmpty: "Nenhum feud em alta esta semana.",
    trendingRegistrations: "Inscrições",
    howFeudWorksTitle: "Como o Feud funciona",
    howFeudWorksSubtitle: "Cada resultado depende de habilidade e tempo válido.",
    stepBuyAttempt: "Compre uma tentativa",
    stepCompeteSkill: "Compita em um jogo baseado em habilidade",
    stepBestTimeWins: "O melhor tempo válido ganha o item",
    snapshotTitle: "Seu resumo do Marketplace",
    walletBalance: "Saldo da carteira",
    attemptsAvailable: "Tentativas disponíveis",
    ongoingFeuds: "Feuds em andamento",
    watchlist: "Lista de observação",
    loadingSections: "Carregando seções do marketplace...",
    sectionEndingSoon: "Encerrando em breve",
    sectionNewlyCreated: "Recém-criados",
    sectionMostCompetitive: "Mais competitivos",
    sectionHighValueItems: "Itens de alto valor",
    sectionLowBuyAttemptCost: "Baixo custo de tentativa",
    sectionByGameType: "Por tipo de jogo: {game}",
    sectionShipsFromCountry: "Enviado do seu país",
    skillGame: "Jogo de habilidade",
    sortEndingSoon: "Encerrando em breve",
    sortMostPlayers: "Mais jogadores",
    sortHighestItemValue: "Maior valor do item",
    sortLowestBuyAttemptPrice: "Menor preço de tentativa",
    sortNewest: "Mais recente",
    sortTrending: "Em alta",
    filters: "Filtros",
    reset: "Redefinir",
    category: "Categoria",
    minBuyAttempt: "Tentativa mín.",
    maxBuyAttempt: "Tentativa máx.",
    timeLeft: "Tempo restante",
    under1Hour: "Menos de 1 hora",
    under24Hours: "Menos de 24 horas",
    sellerRating: "Avaliação do vendedor",
    minPlayers: "Mín. jogadores",
    maxPlayers: "Máx. jogadores",
    minItemValue: "Valor mínimo",
    maxItemValue: "Valor máximo",
    shipsFromCountry: "Enviado de",
    condition: "Condição",
    gameType: "Tipo de jogo",
    loading: "Carregando...",
    results: "{count} resultados",
    sort: "Ordenar",
    noFeudsMatch: "Nenhum feud corresponde a estes filtros.",
    noFeudsHint: "Tente uma busca mais ampla ou redefina os filtros.",
    prev: "Ant.",
    next: "Próx.",
    pageOf: "Página {page} de {total}",
    untitledItem: "Item sem título",
    sellerFallback: "vendedor",
    noImage: "Sem imagem",
    statusActive: "Ativo",
    statusLive: "Ao vivo",
    statusCancelled: "Cancelado",
    statusEnded: "Encerrado",
    hot: "Hot",
    buyAttempt: "Comprar tentativa",
    estimatedItemValue: "Valor estimado",
    bestCompletionTime: "Melhor tempo",
    players: "Jogadores",
    verifiedSeller: "Vendedor verificado",
    shipsFrom: "Enviado de",
    notAvailable: "N/D",
    conditionNA: "Condição N/D",
    shippingNote: "O FEUD facilita o jogo. O vendedor cuida do envio.",
    newBestTime: "Novo melhor tempo!",
    newBestTimeForItem: "{title}: Novo melhor tempo!",
    footerTerms: "Termos e condições",
    footerCopyright: "© {year} FEUD. Todos os direitos reservados.",
    footerTagline: "O mercado do jogo competitivo. Jogue para ganhar itens exclusivos com o melhor tempo.",
  },
  de: {
    headerWords: ["Registrieren", "Antreten", "Gewinnen"],
    languageAria: "Sprache wählen",
    searchPlaceholder: "Artikel zum Mitspielen suchen...",
    searchButton: "Suchen",
    heroTitle: "Schnell spielen. Groß gewinnen.",
    heroSubtitle: "Die beste Zeit gewinnt den Preis.",
    browseFeuds: "Feud betreten",
    createFeud: "Feud erstellen",
    trendingWeekTitle: "Diese Woche im Trend",
    trendingWeekSubtitle: "Top 10 Feuds nach Anmeldungen diese Woche.",
    trendingWeekTracked: "{count} diese Woche verfolgt",
    trendingWeekEmpty: "Noch keine Trends diese Woche.",
    trendingRegistrations: "Anmeldungen",
    howFeudWorksTitle: "Wie Feud funktioniert",
    howFeudWorksSubtitle: "Jedes Ergebnis basiert auf Fähigkeiten und gültiger Zeit.",
    stepBuyAttempt: "Versuch kaufen",
    stepCompeteSkill: "In einem fähigkeitsbasierten Spiel antreten",
    stepBestTimeWins: "Die beste gültige Zeit gewinnt den Artikel",
    snapshotTitle: "Ihre Marktplatz-Übersicht",
    walletBalance: "Kontostand",
    attemptsAvailable: "Verfügbare Versuche",
    ongoingFeuds: "Laufende Feuds",
    watchlist: "Beobachtungsliste",
    loadingSections: "Marktplatz-Bereiche werden geladen...",
    sectionEndingSoon: "Endet bald",
    sectionNewlyCreated: "Neu erstellt",
    sectionMostCompetitive: "Am wettbewerbsfähigsten",
    sectionHighValueItems: "Hochwertige Artikel",
    sectionLowBuyAttemptCost: "Günstige Versuche",
    sectionByGameType: "Nach Spieltyp: {game}",
    sectionShipsFromCountry: "Versand aus Ihrem Land",
    skillGame: "Geschicklichkeitsspiel",
    sortEndingSoon: "Endet bald",
    sortMostPlayers: "Meiste Spieler",
    sortHighestItemValue: "Höchster Artikelwert",
    sortLowestBuyAttemptPrice: "Günstigster Versuchspreis",
    sortNewest: "Neueste",
    sortTrending: "Im Trend",
    filters: "Filter",
    reset: "Zurücksetzen",
    category: "Kategorie",
    minBuyAttempt: "Min. Versuch",
    maxBuyAttempt: "Max. Versuch",
    timeLeft: "Verbleibende Zeit",
    under1Hour: "Unter 1 Stunde",
    under24Hours: "Unter 24 Stunden",
    sellerRating: "Verkäuferbewertung",
    minPlayers: "Min. Spieler",
    maxPlayers: "Max. Spieler",
    minItemValue: "Min. Artikelwert",
    maxItemValue: "Max. Artikelwert",
    shipsFromCountry: "Versandland",
    condition: "Zustand",
    gameType: "Spieltyp",
    loading: "Wird geladen...",
    results: "{count} Ergebnisse",
    sort: "Sortieren",
    noFeudsMatch: "Keine Feuds entsprechen diesen Filtern.",
    noFeudsHint: "Versuche eine breitere Suche oder setze die Filter zurück.",
    prev: "Zurück",
    next: "Weiter",
    pageOf: "Seite {page} von {total}",
    untitledItem: "Artikel ohne Titel",
    sellerFallback: "Verkäufer",
    noImage: "Kein Bild",
    statusActive: "Aktiv",
    statusLive: "Live",
    statusCancelled: "Abgebrochen",
    statusEnded: "Beendet",
    hot: "Hot",
    buyAttempt: "Versuch kaufen",
    estimatedItemValue: "Geschätzter Wert",
    bestCompletionTime: "Beste Zeit",
    players: "Spieler",
    verifiedSeller: "Verifizierter Verkäufer",
    shipsFrom: "Versand aus",
    notAvailable: "N/V",
    conditionNA: "Zustand N/V",
    shippingNote: "FEUD ermöglicht das Spiel. Der Verkäufer übernimmt den Versand.",
    newBestTime: "Neue Bestzeit!",
    newBestTimeForItem: "{title}: Neue Bestzeit!",
    footerTerms: "Nutzungsbedingungen",
    footerCopyright: "© {year} FEUD. Alle Rechte vorbehalten.",
    footerTagline: "Der Marktplatz für kompetitives Gaming. Spiele, um exklusive Artikel mit der besten Zeit zu gewinnen.",
  },
  it: {
    headerWords: ["Registrati", "Gareggia", "Vinci"],
    languageAria: "Scegli la lingua",
    searchPlaceholder: "Cerca un articolo per gareggiare...",
    searchButton: "Cerca",
    heroTitle: "Gioca veloce. Vinci in grande.",
    heroSubtitle: "Il tempo migliore vince il premio.",
    browseFeuds: "Entra nel Feud",
    createFeud: "Crea un Feud",
    trendingWeekTitle: "In tendenza questa settimana",
    trendingWeekSubtitle: "Top 10 feuds per iscrizioni questa settimana.",
    trendingWeekTracked: "{count} monitorati questa settimana",
    trendingWeekEmpty: "Nessun feud in tendenza questa settimana.",
    trendingRegistrations: "Iscrizioni",
    howFeudWorksTitle: "Come funziona Feud",
    howFeudWorksSubtitle: "Ogni risultato si basa su abilità e tempo valido.",
    stepBuyAttempt: "Acquista un tentativo",
    stepCompeteSkill: "Gareggia in un gioco basato sull'abilità",
    stepBestTimeWins: "Il miglior tempo valido vince l'articolo",
    snapshotTitle: "Il tuo riepilogo del Marketplace",
    walletBalance: "Saldo portafoglio",
    attemptsAvailable: "Tentativi disponibili",
    ongoingFeuds: "Feuds in corso",
    watchlist: "Lista d'osservazione",
    loadingSections: "Caricamento sezioni marketplace...",
    sectionEndingSoon: "In scadenza",
    sectionNewlyCreated: "Appena creati",
    sectionMostCompetitive: "Più competitivi",
    sectionHighValueItems: "Articoli di alto valore",
    sectionLowBuyAttemptCost: "Basso costo per tentativo",
    sectionByGameType: "Per tipo di gioco: {game}",
    sectionShipsFromCountry: "Spedito dal tuo paese",
    skillGame: "Gioco di abilità",
    sortEndingSoon: "In scadenza",
    sortMostPlayers: "Più giocatori",
    sortHighestItemValue: "Valore più alto",
    sortLowestBuyAttemptPrice: "Prezzo tentativo più basso",
    sortNewest: "Più recenti",
    sortTrending: "In tendenza",
    filters: "Filtri",
    reset: "Reimposta",
    category: "Categoria",
    minBuyAttempt: "Tentativo min.",
    maxBuyAttempt: "Tentativo max.",
    timeLeft: "Tempo rimasto",
    under1Hour: "Meno di 1 ora",
    under24Hours: "Meno di 24 ore",
    sellerRating: "Valutazione venditore",
    minPlayers: "Min. giocatori",
    maxPlayers: "Max. giocatori",
    minItemValue: "Valore minimo",
    maxItemValue: "Valore massimo",
    shipsFromCountry: "Spedito da paese",
    condition: "Condizione",
    gameType: "Tipo di gioco",
    loading: "Caricamento...",
    results: "{count} risultati",
    sort: "Ordina",
    noFeudsMatch: "Nessun feud corrisponde a questi filtri.",
    noFeudsHint: "Prova una ricerca più ampia o reimposta i filtri.",
    prev: "Prec.",
    next: "Succ.",
    pageOf: "Pagina {page} di {total}",
    untitledItem: "Articolo senza titolo",
    sellerFallback: "venditore",
    noImage: "Nessuna immagine",
    statusActive: "Attivo",
    statusLive: "Live",
    statusCancelled: "Annullato",
    statusEnded: "Terminato",
    hot: "Hot",
    buyAttempt: "Acquista tentativo",
    estimatedItemValue: "Valore stimato",
    bestCompletionTime: "Tempo migliore",
    players: "Giocatori",
    verifiedSeller: "Venditore verificato",
    shipsFrom: "Spedito da",
    notAvailable: "N/D",
    conditionNA: "Condizione N/D",
    shippingNote: "FEUD facilita il gioco. Il venditore gestisce la spedizione.",
    newBestTime: "Nuovo record!",
    newBestTimeForItem: "{title}: Nuovo record!",
    footerTerms: "Termini e condizioni",
    footerCopyright: "© {year} FEUD. Tutti i diritti riservati.",
    footerTagline: "Il mercato del gaming competitivo. Gioca per vincere articoli esclusivi con il miglior tempo.",
  },
  zh: {
    headerWords: ["注册", "竞争", "赢取"],
    languageAria: "选择语言",
    searchPlaceholder: "搜索你想竞争赢取的物品...",
    searchButton: "搜索",
    heroTitle: "快速游戏，赢取大奖。",
    heroSubtitle: "通过简单游戏竞争赢取奖品！",
    browseFeuds: "进入 Feud",
    createFeud: "创建 Feud",
    trendingWeekTitle: "本周热门",
    trendingWeekSubtitle: "本周按报名数排名前 10 的 FEUD 列表。",
    trendingWeekTracked: "本周已追踪 {count} 个",
    trendingWeekEmpty: "本周暂时没有热门 feud。",
    trendingRegistrations: "报名数",
    howFeudWorksTitle: "Feud 如何运作",
    howFeudWorksSubtitle: "所有结果都取决于技巧和有效完成时间。",
    stepBuyAttempt: "购买一次尝试",
    stepCompeteSkill: "参加技巧型游戏",
    stepBestTimeWins: "有效最快时间赢得物品",
    snapshotTitle: "你的市场概览",
    walletBalance: "钱包余额",
    attemptsAvailable: "可用尝试次数",
    ongoingFeuds: "进行中的 Feud",
    watchlist: "关注列表",
    loadingSections: "正在加载市场版块...",
    sectionEndingSoon: "即将结束",
    sectionNewlyCreated: "最新创建",
    sectionMostCompetitive: "竞争最激烈",
    sectionHighValueItems: "高价值物品",
    sectionLowBuyAttemptCost: "低尝试成本",
    sectionByGameType: "按游戏类型: {game}",
    sectionShipsFromCountry: "从你的国家发货",
    skillGame: "技巧游戏",
    sortEndingSoon: "即将结束",
    sortMostPlayers: "玩家最多",
    sortHighestItemValue: "物品价值最高",
    sortLowestBuyAttemptPrice: "尝试价格最低",
    sortNewest: "最新",
    sortTrending: "热门",
    filters: "筛选",
    reset: "重置",
    category: "分类",
    minBuyAttempt: "最低尝试价格",
    maxBuyAttempt: "最高尝试价格",
    timeLeft: "剩余时间",
    under1Hour: "1 小时内",
    under24Hours: "24 小时内",
    sellerRating: "卖家评分",
    minPlayers: "最少玩家",
    maxPlayers: "最多玩家",
    minItemValue: "最低物品价值",
    maxItemValue: "最高物品价值",
    shipsFromCountry: "发货国家",
    condition: "成色",
    gameType: "游戏类型",
    loading: "加载中...",
    results: "{count} 个结果",
    sort: "排序",
    noFeudsMatch: "没有符合这些筛选条件的 feud。",
    noFeudsHint: "尝试更宽泛的搜索，或重置筛选条件查看更多活跃 FEUD。",
    prev: "上一页",
    next: "下一页",
    pageOf: "第 {page} 页，共 {total} 页",
    untitledItem: "未命名物品",
    sellerFallback: "卖家",
    noImage: "暂无图片",
    statusActive: "活跃",
    statusLive: "进行中",
    statusCancelled: "已取消",
    statusEnded: "已结束",
    hot: "热门",
    buyAttempt: "参与费",
    estimatedItemValue: "预估物品价值",
    bestCompletionTime: "最佳时间",
    players: "玩家",
    verifiedSeller: "已验证卖家",
    shipsFrom: "发货地",
    notAvailable: "暂无",
    conditionNA: "成色暂无",
    shippingNote: "FEUD 提供比赛平台，发货由卖家负责。",
    newBestTime: "出现新的最佳时间！",
    newBestTimeForItem: "{title}: 出现新的最佳时间！",
    footerTerms: "条款与条件",
    footerCopyright: "© {year} FEUD. 保留所有权利。",
    footerTagline: "竞技游戏平台市场。以最佳时间赢取独家物品。",
  },
  ja: {
    headerWords: ["登録する", "競争する", "勝つ"],
    languageAria: "言語を選択",
    searchPlaceholder: "競争するアイテムを検索...",
    searchButton: "検索",
    heroTitle: "素早くプレイ。大きく勝つ。",
    heroSubtitle: "最速のタイムが賞品を獲得します。",
    browseFeuds: "Feudに参加",
    createFeud: "Feudを作成",
    trendingWeekTitle: "今週のトレンド",
    trendingWeekSubtitle: "今週の登録数トップ10 Feudリスト。",
    trendingWeekTracked: "今週{count}件追跡中",
    trendingWeekEmpty: "今週のトレンドはまだありません。",
    trendingRegistrations: "登録数",
    howFeudWorksTitle: "Feudの仕組み",
    howFeudWorksSubtitle: "すべての結果はスキルと有効な完了時間に基づきます。",
    stepBuyAttempt: "挑戦を購入する",
    stepCompeteSkill: "スキルベースのゲームで競争する",
    stepBestTimeWins: "最速の有効タイムがアイテムを獲得",
    snapshotTitle: "マーケットプレイスの概要",
    walletBalance: "ウォレット残高",
    attemptsAvailable: "利用可能な挑戦数",
    ongoingFeuds: "進行中のFeud",
    watchlist: "ウォッチリスト",
    loadingSections: "セクションを読み込み中...",
    sectionEndingSoon: "もうすぐ終了",
    sectionNewlyCreated: "新着",
    sectionMostCompetitive: "最も競争が激しい",
    sectionHighValueItems: "高価値アイテム",
    sectionLowBuyAttemptCost: "低コスト挑戦",
    sectionByGameType: "ゲームタイプ別: {game}",
    sectionShipsFromCountry: "あなたの国から発送",
    skillGame: "スキルゲーム",
    sortEndingSoon: "もうすぐ終了",
    sortMostPlayers: "参加者数",
    sortHighestItemValue: "アイテム価値（高順）",
    sortLowestBuyAttemptPrice: "挑戦価格（安順）",
    sortNewest: "新着順",
    sortTrending: "トレンド",
    filters: "フィルター",
    reset: "リセット",
    category: "カテゴリ",
    minBuyAttempt: "最低挑戦価格",
    maxBuyAttempt: "最高挑戦価格",
    timeLeft: "残り時間",
    under1Hour: "1時間未満",
    under24Hours: "24時間未満",
    sellerRating: "販売者評価",
    minPlayers: "最小参加者数",
    maxPlayers: "最大参加者数",
    minItemValue: "最低アイテム価値",
    maxItemValue: "最高アイテム価値",
    shipsFromCountry: "発送元の国",
    condition: "状態",
    gameType: "ゲームタイプ",
    loading: "読み込み中...",
    results: "{count}件の結果",
    sort: "並び替え",
    noFeudsMatch: "条件に一致するFeudがありません。",
    noFeudsHint: "検索範囲を広げるか、フィルターをリセットしてください。",
    prev: "前へ",
    next: "次へ",
    pageOf: "{page} / {total} ページ",
    untitledItem: "タイトルなし",
    sellerFallback: "販売者",
    noImage: "画像なし",
    statusActive: "アクティブ",
    statusLive: "ライブ",
    statusCancelled: "キャンセル済み",
    statusEnded: "終了",
    hot: "Hot",
    buyAttempt: "挑戦を購入",
    estimatedItemValue: "推定価値",
    bestCompletionTime: "最速タイム",
    players: "プレイヤー",
    verifiedSeller: "認証済み販売者",
    shipsFrom: "発送元",
    notAvailable: "N/A",
    conditionNA: "状態 N/A",
    shippingNote: "FEUDはゲームを仲介します。発送は販売者が行います。",
    newBestTime: "新記録達成！",
    newBestTimeForItem: "{title}：新記録達成！",
    footerTerms: "利用規約",
    footerCopyright: "© {year} FEUD. 無断転載を禁じます。",
    footerTagline: "競技ゲームのマーケットプレイス。最速タイムで限定アイテムを手に入れよう。",
  },
};
const DEFAULT_FILTERS = {
  category: "",
  min_price: "",
  max_price: "",
  min_players: "",
  max_players: "",
  country: "",
  condition: "",
  status: "active",
};

const MARKETPLACE_CHROME_TEXT = {
  en: {
    statusFilter: "Status",
    statusDeleted: "Deleted",
    dashboard: "Dashboard",
    logOut: "Log Out",
    login: "Login",
    signUp: "Sign up",
    openSearch: "Open search",
    closeSearch: "Close search",
    openHeaderMenu: "Open header menu",
    closeHeaderMenu: "Close header menu",
    openProfileMenu: "Open profile menu",
    openAuthenticationMenu: "Open authentication menu",
    openDashboard: "Open dashboard",
    goToLogin: "Go to login",
    profileAlt: "Profile",
  },
  fr: {
    statusFilter: "Statut",
    statusDeleted: "Supprime",
    dashboard: "Tableau de bord",
    logOut: "Deconnexion",
    login: "Connexion",
    signUp: "S'inscrire",
    openSearch: "Ouvrir la recherche",
    closeSearch: "Fermer la recherche",
    openHeaderMenu: "Ouvrir le menu",
    closeHeaderMenu: "Fermer le menu",
    openProfileMenu: "Ouvrir le menu du profil",
    openAuthenticationMenu: "Ouvrir le menu d'authentification",
    openDashboard: "Ouvrir le tableau de bord",
    goToLogin: "Aller a la connexion",
    profileAlt: "Profil",
  },
  es: {
    statusFilter: "Estado",
    statusDeleted: "Eliminado",
    dashboard: "Panel",
    logOut: "Cerrar sesion",
    login: "Iniciar sesion",
    signUp: "Registrarse",
    openSearch: "Abrir busqueda",
    closeSearch: "Cerrar busqueda",
    openHeaderMenu: "Abrir menu",
    closeHeaderMenu: "Cerrar menu",
    openProfileMenu: "Abrir menu de perfil",
    openAuthenticationMenu: "Abrir menu de autenticacion",
    openDashboard: "Abrir panel",
    goToLogin: "Ir a iniciar sesion",
    profileAlt: "Perfil",
  },
  pt: {
    statusFilter: "Status",
    statusDeleted: "Excluido",
    dashboard: "Painel",
    logOut: "Sair",
    login: "Entrar",
    signUp: "Cadastrar-se",
    openSearch: "Abrir busca",
    closeSearch: "Fechar busca",
    openHeaderMenu: "Abrir menu",
    closeHeaderMenu: "Fechar menu",
    openProfileMenu: "Abrir menu de perfil",
    openAuthenticationMenu: "Abrir menu de autenticacao",
    openDashboard: "Abrir painel",
    goToLogin: "Ir para entrar",
    profileAlt: "Perfil",
  },
  de: {
    statusFilter: "Status",
    statusDeleted: "Geloscht",
    dashboard: "Dashboard",
    logOut: "Abmelden",
    login: "Anmelden",
    signUp: "Registrieren",
    openSearch: "Suche offnen",
    closeSearch: "Suche schliessen",
    openHeaderMenu: "Menue offnen",
    closeHeaderMenu: "Menue schliessen",
    openProfileMenu: "Profilmenue offnen",
    openAuthenticationMenu: "Authentifizierungsmenue offnen",
    openDashboard: "Dashboard offnen",
    goToLogin: "Zur Anmeldung gehen",
    profileAlt: "Profil",
  },
  it: {
    statusFilter: "Stato",
    statusDeleted: "Eliminato",
    dashboard: "Dashboard",
    logOut: "Esci",
    login: "Accedi",
    signUp: "Registrati",
    openSearch: "Apri ricerca",
    closeSearch: "Chiudi ricerca",
    openHeaderMenu: "Apri menu",
    closeHeaderMenu: "Chiudi menu",
    openProfileMenu: "Apri menu profilo",
    openAuthenticationMenu: "Apri menu autenticazione",
    openDashboard: "Apri dashboard",
    goToLogin: "Vai al login",
    profileAlt: "Profilo",
  },
  zh: {
    statusFilter: "状态",
    statusDeleted: "已删除",
    dashboard: "控制台",
    logOut: "退出登录",
    login: "登录",
    signUp: "注册",
    openSearch: "打开搜索",
    closeSearch: "关闭搜索",
    openHeaderMenu: "打开页眉菜单",
    closeHeaderMenu: "关闭页眉菜单",
    openProfileMenu: "打开个人资料菜单",
    openAuthenticationMenu: "打开登录菜单",
    openDashboard: "打开控制台",
    goToLogin: "前往登录",
    profileAlt: "个人资料",
  },
  ja: {
    statusFilter: "ステータス",
    statusDeleted: "削除済み",
    dashboard: "ダッシュボード",
    logOut: "ログアウト",
    login: "ログイン",
    signUp: "登録",
    openSearch: "検索を開く",
    closeSearch: "検索を閉じる",
    openHeaderMenu: "ヘッダーメニューを開く",
    closeHeaderMenu: "ヘッダーメニューを閉じる",
    openProfileMenu: "プロフィールメニューを開く",
    openAuthenticationMenu: "認証メニューを開く",
    openDashboard: "ダッシュボードを開く",
    goToLogin: "ログインへ移動",
    profileAlt: "プロフィール",
  },
};
const EMPTY_SECTIONS = {
  ending_soon: [],
  newly_created: [],
  most_competitive: [],
  high_value: [],
  low_buy_attempt_cost: [],
  by_game_type: [],
  ships_from_user_country: [],
  by_category: [],
};
const SEARCH_POOL_STATUSES = ["active", "live", "ended", "completed", "cancelled", "closed", "deleted", "expired", "finished"];

const num = (v, d = 0) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : d;
};
const txt = (v) => String(v ?? "").trim();
const fillTemplate = (template, vars = {}) => {
  let out = String(template ?? "");
  Object.entries(vars).forEach(([key, value]) => {
    out = out.split(`{${key}}`).join(String(value));
  });
  return out;
};
const tsMs = (v) => {
  if (v == null) return null;
  if (typeof v === "number") return v >= 1e12 ? Math.round(v) : Math.round(v * 1000);
  const n = Number(v);
  if (Number.isFinite(n) && n > 0) return tsMs(n);
  const d = new Date(v).getTime();
  return Number.isFinite(d) ? d : null;
};
const normalizeStatusFilterValue = (value) => {
  const normalized = txt(value).toLowerCase();
  if (!normalized) return "";
  if (normalized === "live") return "active";
  if (normalized === "deleted" || normalized === "closed") return "ended";
  if (normalized === "active" || normalized === "ended" || normalized === "cancelled") return normalized;
  return "";
};
const stateOf = (status, endTime, now) => {
  const s = txt(status).toLowerCase();
  if (s === "cancelled") return "cancelled";
  if (s === "completed" || s === "ended") return "ended";
  const end = tsMs(endTime);
  return end != null && end <= now ? "ended" : "live";
};
const left = (endTime, status, now) => {
  if (stateOf(status, endTime, now) !== "live") return 0;
  const end = tsMs(endTime);
  return end == null ? 0 : Math.max(0, end - now);
};
const clock = (endTime, status, now, endedLabel = "Ended") => {
  const t = left(endTime, status, now);
  if (t <= 0) return endedLabel;
  const d = Math.floor(t / 86400000);
  const h = Math.floor((t / 3600000) % 24);
  const m = Math.floor((t / 60000) % 60);
  const s = Math.floor((t / 1000) % 60);
  if (d > 0) return `${d}d ${String(h).padStart(2, "0")}h`;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
};
const bestTime = (v) => {
  const n = num(v, 0);
  return n > 0 ? `${(n / 1000).toFixed(3)}s` : "--";
};

const normalizeCategoryValue = (value) => txt(value)
  .toLowerCase()
  .replace(/&/g, " and ")
  .replace(/[^a-z0-9]+/g, " ")
  .replace(/\s+/g, " ")
  .trim();

const CATEGORY_ALIASES = {
  [normalizeCategoryValue("Electronics")]: ["electronics", "electronic"],
  [normalizeCategoryValue("Gaming")]: ["gaming", "game", "video game"],
  [normalizeCategoryValue("Fashion & Sneakers")]: ["fashion sneakers", "fashion and sneakers", "sneakers", "fashion"],
  [normalizeCategoryValue("Luxury")]: ["luxury", "luxury item", "luxury items"],
  [normalizeCategoryValue("Vehicles")]: ["vehicles", "vehicle", "car", "cars", "motorcycle", "bike"],
  [normalizeCategoryValue("Home & Living")]: ["home living", "home and living", "home", "living"],
  [normalizeCategoryValue("Tools")]: ["tools", "tool"],
  [normalizeCategoryValue("Collectibles")]: ["collectibles", "collectible", "memorabilia", "trading cards"],
};

const matchesMarketplaceCategory = (item, category) => {
  const normalizedCategory = normalizeCategoryValue(category);
  const aliases = CATEGORY_ALIASES[normalizedCategory] || [normalizedCategory];
  const categoryValue = normalizeCategoryValue(item?.category);
  const tagsValue = normalizeCategoryValue(item?.tags);
  const searchable = `${categoryValue} ${tagsValue}`.trim();

  if (!searchable) return false;
  return aliases.some((alias) => searchable.includes(normalizeCategoryValue(alias)));
};

const buildCategoryGroups = (items = []) => {
  return ITEM_CATEGORIES.map((category) => {
    const categoryItems = items.filter((item) => matchesMarketplaceCategory(item, category));
    return { category, items: categoryItems.slice(0, 20) };
  }).filter((group) => group.items.length > 0);
};

const slugifySectionValue = (value) => txt(value).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

const MARKETPLACE_SECTION_DEFINITIONS = [
  { id: "section-ending-soon", slug: "ending-soon", labelKey: "sectionEndingSoon", sectionKey: "ending_soon" },
  { id: "section-newly-created", slug: "newly-created", labelKey: "sectionNewlyCreated", sectionKey: "newly_created" },
  { id: "section-competitive", slug: "most-competitive", labelKey: "sectionMostCompetitive", sectionKey: "most_competitive" },
  { id: "section-high-value", slug: "high-value", labelKey: "sectionHighValueItems", sectionKey: "high_value" },
  { id: "section-low-cost", slug: "low-buy-attempt-cost", labelKey: "sectionLowBuyAttemptCost", sectionKey: "low_buy_attempt_cost" },
  { id: "section-ships-country", slug: "ships-from-country", labelKey: "sectionShipsFromCountry", sectionKey: "ships_from_user_country" },
];

const getCategorySectionId = (category) => `section-category-${slugifySectionValue(category)}`;
const getCategorySectionSlug = (category) => `category-${slugifySectionValue(category)}`;
const getMarketplaceSectionPath = (sectionSlug) => `/marketplace/section/${encodeURIComponent(sectionSlug)}`;

const readMarketplaceSearch = (search) => new URLSearchParams(search || "").get("q") || "";

const readMarketplaceFilters = (search) => {
  const params = new URLSearchParams(search || "");
  return {
    category: params.get("category") || "",
    min_price: params.get("min_price") || "",
    max_price: params.get("max_price") || "",
    min_players: params.get("min_players") || "",
    max_players: params.get("max_players") || "",
    country: params.get("country") || "",
    condition: params.get("condition") || "",
    status: normalizeStatusFilterValue(params.get("status")) || "active",
  };
};

const readMarketplaceSort = (search) => new URLSearchParams(search || "").get("sort") || "ending_soon";
const readMarketplacePage = (search) => Math.max(1, num(new URLSearchParams(search || "").get("page"), 1));

const matchesStatusFilter = (item, filterValue, now) => {
  const filter = normalizeStatusFilterValue(filterValue);
  if (!filter) return true;

  const itemState = stateOf(item?.status, item?.endTime, now);
  if (filter === "active") return itemState === "live";
  if (filter === "ended") return itemState === "ended";
  if (filter === "cancelled") return itemState === "cancelled";
  return true;
};

function specVal(specs, keys) {
  if (!Array.isArray(specs)) return "";
  for (const s of specs) {
    const label = txt(s?.label || s?.name || s?.key).toLowerCase();
    if (keys.some((k) => label.includes(k))) return txt(s?.value || s?.val || s?.content);
  }
  return "";
}

function toItem(raw) {
  if (!raw || typeof raw !== "object") return null;
  const specs = Array.isArray(raw.item_specifics) ? raw.item_specifics : [];
  const valueRaw = txt(raw.estimated_item_value || specVal(specs, ["estimated", "value", "retail", "msrp"]));
  const valueNum = Number(valueRaw.replace(/[^0-9.,-]/g, "").replace(/,/g, ""));
  // Build a tags string from item_specifics labels + values so brand/model names are searchable
  const tags = specs
    .map((s) => {
      const label = txt(s?.label || "");
      const value = typeof s?.value === "string" ? txt(s.value) : txt(JSON.stringify(s?.value ?? ""));
      return `${label} ${value}`.trim();
    })
    .filter(Boolean)
    .join(" ");
  return {
    id: raw.id,
    slug: raw.slug || raw.ref || raw.id,
    title: txt(raw.title),
    description: txt(raw.description),
    tags,
    image: resolveImageUrl(raw.primary_image || raw.item_media || raw.image) || "",
    game: txt(raw.game_type || raw?.game_library?.title || ""),
    buy: num(raw.buy_attempt_price ?? raw.entry_fee_amount, 0),
    currency: txt(raw.buy_attempt_currency || raw.entry_fee_currency || "usd").toLowerCase(),
    value: Number.isFinite(valueNum) && valueNum > 0 ? valueNum : null,
    endTime: raw.end_time,
    createdAt: raw.created_at || raw.start_time || raw.updated_at,
    best: num(raw.best_completion_time ?? raw.best_time_ms ?? raw.score_time_ms, 0) || null,
    players: Math.max(0, num(raw.players_count ?? raw.participants_count, 0)),
    seller: txt(raw.seller_name || raw?.seller?.username || raw?.user?.username),
    sellerAvatar: resolveImageUrl(raw.seller_profile_picture || raw?.seller?.profile_picture || raw?.user?.profile_picture) || "",
    verified: Boolean(raw.seller_verified || raw?.seller?.verified || raw?.seller?.is_verified),
    ships: txt(raw.ships_from_country || specVal(specs, ["ship", "country"]) || raw.country_of_residence),
    status: txt(raw.status || "active").toLowerCase(),
    condition: txt(raw.condition || specVal(specs, ["condition"])),
    category: txt(raw.category || specVal(specs, ["category", "type"])),
    rating: raw.seller_rating == null ? null : num(raw.seller_rating, null),
    hot: Boolean(raw.is_hot) || num(raw.players_count, 0) >= 20,
  };
}

function Card({ item, now, compact = false, copy }) {
  const text = copy || MARKETPLACE_TEXT.en;
  const s = stateOf(item.status, item.endTime, now);
  const endingSoon = s === "live" && left(item.endTime, item.status, now) <= 3600000 && left(item.endTime, item.status, now) > 0;
  return (
    <Link to={`/feud/${encodeURIComponent(item.slug || item.id)}`} className="group block focus:outline-none">
      <motion.article
        initial={{ opacity: 0, scale: 0.98 }}
        whileInView={{ opacity: 1, scale: 1 }}
        viewport={{ once: true, margin: "-40px" }}
        whileHover={{ y: -5, scale: 1.02 }}
        transition={{ type: "spring", stiffness: 300, damping: 20 }}
        className="relative flex flex-col overflow-hidden rounded-2xl bg-white border border-neutral-200 shadow-lg group-focus-visible:ring-2 group-focus-visible:ring-orange-500"
      >
        {/* Image section with gradient overlay and title */}
        <div className={`relative w-full overflow-hidden bg-neutral-50 ${compact ? "h-44 sm:h-52" : "h-60"}`}>
          {item.image ? (
            <img src={item.image} alt={item.title} className="h-full w-full object-cover" />
          ) : (
            <div className="flex h-full items-center justify-center text-[10px] font-bold uppercase tracking-widest text-neutral-400">{text.noImage}</div>
          )}

          <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/30 to-transparent" />

          {/* Badges top-left */}
          <div className="absolute left-3 top-3 flex flex-wrap items-center gap-2 pr-3">
            <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-widest backdrop-blur-md border shadow-sm ${s === "live" ? "bg-emerald-500/90 text-white border-emerald-400/30" : s === "cancelled" ? "bg-red-500/90 text-white border-red-400/30" : "bg-black/60 text-white border-white/10"}`}>
              {s === "live" ? text.statusLive : s === "cancelled" ? text.statusCancelled : text.statusEnded}
            </span>
            {item.hot && (
              <span className="inline-flex items-center gap-1 rounded-full bg-orange-500/95 px-2.5 py-1 text-[10px] font-bold uppercase tracking-widest text-white backdrop-blur-md border border-orange-400/30 shadow-sm">
                <Flame className="h-3 w-3" />
                {text.hot}
              </span>
            )}
            {endingSoon && (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-400/95 px-2.5 py-1 text-[10px] font-bold uppercase tracking-widest text-black backdrop-blur-md border border-amber-300/30 shadow-sm">
                <Clock3 className="h-3 w-3" />
                {text.sectionEndingSoon}
              </span>
            )}
          </div>

          {/* Title overlay at bottom of image */}
          <div className="absolute bottom-0 left-0 w-full p-4">
            <h3 className="line-clamp-2 text-[16px] font-bold leading-snug text-white drop-shadow">
              {item.title || text.untitledItem}
            </h3>
            <p className="text-[11px] text-white/80 mt-0.5">
              {clock(item.endTime, item.status, now, text.statusEnded)}
            </p>
          </div>
        </div>

        {/* Details section */}
        <div className="p-4">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              {item.sellerAvatar ? (
                <img src={item.sellerAvatar} alt={item.seller} className="h-6 w-6 rounded-full object-cover border border-neutral-200" />
              ) : (
                <div className="flex h-6 w-6 items-center justify-center rounded-full bg-neutral-100 text-[10px] font-medium text-neutral-500 border border-neutral-200">
                  {(item.seller || text.sellerFallback).charAt(0).toUpperCase()}
                </div>
              )}
              <div className="flex flex-col">
                <span className="text-[11px] font-medium text-neutral-700 truncate max-w-[100px]">@{item.seller || text.sellerFallback}</span>
                {item.verified && <span className="text-[9px] font-bold uppercase tracking-widest text-emerald-600 flex items-center gap-0.5"><ShieldCheck className="h-2.5 w-2.5" /> Verified</span>}
              </div>
            </div>
          </div>

          <div className="my-3 h-px w-full bg-neutral-100" />

          <div className="flex justify-between">
            <div className="flex flex-col">
              <span className="text-[15px] font-semibold text-gray-900">{formatMoney(item.buy, item.currency)}</span>
              <span className="text-[9px] font-semibold uppercase tracking-wider text-neutral-500">{text.buyAttempt}</span>
            </div>
            <div className="flex flex-col items-end">
              <span className="text-[15px] font-semibold text-gray-900">{bestTime(item.best)}</span>
              <span className="text-[9px] font-semibold uppercase tracking-wider text-neutral-500 flex items-center gap-1"><Clock3 className="h-2.5 w-2.5" /> Best Time</span>
            </div>
          </div>
        </div>
      </motion.article>
    </Link>
  );
}

function SearchResultCard({ item, now, copy }) {
  const text = copy || MARKETPLACE_TEXT.en;
  const [isWishlisted, setIsWishlisted] = useState(false);
  const sellerRating = item.rating == null ? null : Math.max(0, Math.min(5, num(item.rating, 0)));
  const ratingsCount = Math.max(0, num(item.players, 0));
  const bestTimeLabel = bestTime(item.best);
  const originalPrice = item.value && item.value > item.buy ? item.value : null;
  const discount = originalPrice ? Math.max(0, Math.round(((originalPrice - item.buy) / originalPrice) * 100)) : null;
  const detailBullets = [
    item.game ? `${text.skillGame}: ${item.game}` : null,
    item.category ? `${text.category || "Category"}: ${item.category}` : null,
    item.condition ? `${text.condition || "Condition"}: ${item.condition}` : text.conditionNA,
    item.ships ? `${text.shipsFrom} ${item.ships}` : null,
    `${text.bestCompletionTime}: ${bestTimeLabel}`,
  ].filter(Boolean);
  const statusLabel = stateOf(item.status, item.endTime, now) === "live"
    ? clock(item.endTime, item.status, now, text.statusEnded)
    : text.statusEnded;

  return (
    <motion.article
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: "easeOut" }}
      whileHover={{ y: -4, boxShadow: "0px 20px 45px -24px rgba(15, 23, 42, 0.28)" }}
      className="overflow-hidden rounded-xl border border-neutral-200 bg-white p-4 shadow-[0_18px_50px_-32px_rgba(15,23,42,0.35)] md:p-6"
    >
      <div className="grid grid-cols-1 gap-6 md:grid-cols-[minmax(190px,0.9fr)_minmax(0,1.7fr)_minmax(220px,0.9fr)] md:items-start">
        <div className="flex flex-col items-center">
          <Link to={`/feud/${encodeURIComponent(item.slug || item.id)}`} className="group relative block aspect-square w-full max-w-[220px] overflow-hidden rounded-lg bg-neutral-100 ring-1 ring-black/5">
            {item.image ? (
              <img
                src={item.image}
                alt={item.title || text.untitledItem}
                className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]"
              />
            ) : (
              <div className="flex h-full items-center justify-center bg-neutral-100 px-6 text-center text-xs font-semibold uppercase tracking-[0.25em] text-neutral-400">
                {text.noImage}
              </div>
            )}
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/30 to-transparent" />
            <div className="absolute left-3 top-3 flex flex-wrap items-center gap-2 pr-14">
              <span className={cn(
                "inline-flex items-center rounded-full px-3 py-1 text-[11px] font-bold uppercase tracking-[0.24em] shadow-sm backdrop-blur-md",
                stateOf(item.status, item.endTime, now) === "live" ? "bg-emerald-500/90 text-white" : "bg-black/65 text-white"
              )}>
                {stateOf(item.status, item.endTime, now) === "live" ? text.statusLive : text.statusEnded}
              </span>
              {item.hot && (
                <span className="inline-flex items-center gap-1 rounded-full bg-orange-500/95 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.24em] text-white shadow-sm backdrop-blur-md">
                  <Flame className="h-3.5 w-3.5" />
                  {text.hot}
                </span>
              )}
            </div>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="absolute right-3 top-3 h-10 w-10 rounded-full border border-white/80 bg-white/90 text-neutral-700 shadow-sm backdrop-blur hover:bg-white"
              onClick={(event) => {
                event.preventDefault();
                setIsWishlisted((value) => !value);
              }}
              aria-pressed={isWishlisted}
              aria-label="Toggle wishlist"
            >
              <Heart className={cn("h-5 w-5 transition-colors", isWishlisted && "fill-red-500 text-red-500")} />
            </Button>
          </Link>
        </div>

        <div className="flex min-w-0 flex-col gap-3 pt-1">
          <Link to={`/feud/${encodeURIComponent(item.slug || item.id)}`} className="min-w-0">
            <h2 className="text-xl font-semibold leading-tight text-neutral-950 transition hover:text-orange-600 md:text-2xl">
              {item.title || text.untitledItem}
            </h2>
          </Link>

          <div className="flex flex-wrap items-center gap-3 text-sm text-neutral-500">
            {sellerRating != null && (
              <div className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2 py-1 font-semibold text-white">
                <span>{sellerRating.toFixed(1)}</span>
                <Star className="h-3.5 w-3.5 fill-white" />
              </div>
            )}
            <span>
              {ratingsCount.toLocaleString()} {text.players.toLowerCase()}
              {item.seller ? ` • @${item.seller}` : ""}
            </span>
          </div>

          <ul className="space-y-2 pt-1 text-sm leading-6 text-neutral-600">
            {detailBullets.map((spec) => (
              <li key={spec} className="flex gap-2">
                <span className="mt-[10px] h-1.5 w-1.5 shrink-0 rounded-full bg-orange-500" />
                <span>{spec}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="flex flex-col gap-3 pt-1">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="text-[1.5rem] font-semibold tracking-tight text-neutral-950 md:text-[1.75rem]">{formatMoney(item.buy, item.currency)}</div>
            </div>
            {item.verified && <ShieldCheck className="mt-1 h-6 w-6 text-orange-500" strokeWidth={1.8} />}
          </div>

          {(originalPrice || discount != null) && (
            <div className="flex flex-wrap items-center gap-3 text-sm">
              {originalPrice && <span className="text-neutral-400 line-through">{formatMoney(originalPrice, item.currency)}</span>}
              {discount != null && discount > 0 && <span className="font-semibold text-emerald-600">{discount}% off value</span>}
            </div>
          )}

          <div className="space-y-2 text-sm font-medium text-neutral-700">
            <p>{text.players}: {ratingsCount.toLocaleString()}</p>
            <p>{text.bestCompletionTime}: {bestTimeLabel}</p>
            <p className="text-emerald-600">{text.shipsFrom} {item.ships || text.notAvailable}</p>
            <p className="text-neutral-500">{statusLabel}</p>
          </div>

          <div className="mt-2 flex flex-col gap-2">
            <Button asChild className="w-full rounded-full text-sm font-bold uppercase tracking-[0.18em]">
              <Link to={`/feud/${encodeURIComponent(item.slug || item.id)}`}>{text.browseFeuds || "Enter Feud"}</Link>
            </Button>
          </div>
        </div>
      </div>
    </motion.article>
  );
}

function applyLocal(items, params) {
  const q = txt(params.q).toLowerCase();
  const feudIdQuery = extractFeudIdQuery(q);
  const statusFilter = txt(params.status).toLowerCase();
  const minP = params.min_price == null || params.min_price === "" ? null : num(params.min_price, 0);
  const maxP = params.max_price == null || params.max_price === "" ? null : num(params.max_price, 0);
  const minPlayers = params.min_players == null || params.min_players === "" ? null : num(params.min_players, 0);
  const maxPlayers = params.max_players == null || params.max_players === "" ? null : num(params.max_players, 0);
  // Split query into individual words so "Tesla model" matches titles containing both words
  const queryWords = q ? q.split(/\s+/).filter(Boolean) : [];
  const now = Date.now();
  let rows = items.filter((i) => {
    if (feudIdQuery) {
      const matchesFeudId = String(i.id ?? "") === feudIdQuery || String(i.slug ?? "") === feudIdQuery;
      if (!matchesFeudId) return false;
    }
    if (queryWords.length > 0) {
      const searchable = `${i.id ?? ""} ${i.slug ?? ""} ${i.title} ${i.description} ${i.category} ${i.tags || ""} ${i.game} ${i.seller}`.toLowerCase();
      if (!queryWords.every((w) => searchable.includes(w))) return false;
    }
    if (txt(params.category) && i.category.toLowerCase() !== params.category.toLowerCase()) return false;
    if (minP != null && i.buy < minP) return false;
    if (maxP != null && i.buy > maxP) return false;
    if (minPlayers != null && i.players < minPlayers) return false;
    if (maxPlayers != null && i.players > maxPlayers) return false;
    if (txt(params.condition) && i.condition.toLowerCase() !== params.condition.toLowerCase()) return false;
    if (txt(params.country) && i.ships.toLowerCase() !== params.country.toLowerCase()) return false;
    if (statusFilter && !matchesStatusFilter(i, statusFilter, now)) return false;
    return true;
  });
  // When a query is present, sort by title relevance (title match first, then others)
  if (queryWords.length > 0) {
    rows.sort((a, b) => {
      const aTitle = a.title.toLowerCase();
      const bTitle = b.title.toLowerCase();
      const aInTitle = queryWords.every((w) => aTitle.includes(w));
      const bInTitle = queryWords.every((w) => bTitle.includes(w));
      const aIsLive = stateOf(a.status, a.endTime, now) === "live";
      const bIsLive = stateOf(b.status, b.endTime, now) === "live";
      if (aIsLive && !bIsLive) return -1;
      if (!aIsLive && bIsLive) return 1;
      if (aInTitle && !bInTitle) return -1;
      if (!aInTitle && bInTitle) return 1;
      return left(a.endTime, a.status, now) - left(b.endTime, b.status, now);
    });
  } else {
    rows.sort((a, b) => {
      if (params.sort === "most_players") return b.players - a.players;
      if (params.sort === "highest_value") return (b.value || 0) - (a.value || 0);
      if (params.sort === "lowest_price") return a.buy - b.buy;
      if (params.sort === "newest") return (tsMs(b.createdAt) || 0) - (tsMs(a.createdAt) || 0);
      if (params.sort === "trending") {
        const an = (a.players * 6) + (24 / Math.max(1, (now - (tsMs(a.createdAt) || now)) / 3600000));
        const bn = (b.players * 6) + (24 / Math.max(1, (now - (tsMs(b.createdAt) || now)) / 3600000));
        return bn - an;
      }
      const aIsLive = stateOf(a.status, a.endTime, now) === "live";
      const bIsLive = stateOf(b.status, b.endTime, now) === "live";
      if (aIsLive && !bIsLive) return -1;
      if (!aIsLive && bIsLive) return 1;
      return left(a.endTime, a.status, now) - left(b.endTime, b.status, now);
    });
  }
  const page = Math.max(1, num(params.page, 1));
  const size = Math.max(1, num(params.page_size, PAGE_SIZE));
  const start = (page - 1) * size;
  const end = start + size;
  return { items: rows.slice(start, end), pagination: { page, page_size: size, total: rows.length, has_more: end < rows.length } };
}

function sectionData(items, country) {
  const now = Date.now();
  const live = items.filter((i) => stateOf(i.status, i.endTime, now) === "live");
  const ending = [...live].sort((a, b) => left(a.endTime, a.status, now) - left(b.endTime, b.status, now));
  const newest = [...live].sort((a, b) => (tsMs(b.createdAt) || 0) - (tsMs(a.createdAt) || 0));
  const players = [...live].sort((a, b) => b.players - a.players);
  const value = [...live].sort((a, b) => (b.value || 0) - (a.value || 0));
  const cost = [...live].sort((a, b) => a.buy - b.buy);
  const byGame = {};
  newest.forEach((i) => {
    if (!byGame[i.game]) byGame[i.game] = [];
    if (byGame[i.game].length < 10) byGame[i.game].push(i);
  });
  const byCategory = buildCategoryGroups(newest);
  return {
    ending_soon: ending.slice(0, 20),
    newly_created: newest.slice(0, 20),
    most_competitive: players.slice(0, 20),
    high_value: value.slice(0, 20),
    low_buy_attempt_cost: cost.slice(0, 20),
    by_game_type: Object.entries(byGame).slice(0, 5).map(([game_type, items]) => ({ game_type, items })),
    ships_from_user_country: country ? ending.filter((i) => i.ships.toLowerCase().includes(country.toLowerCase())).slice(0, 20) : [],
    by_category: byCategory,
  };
}

function SectionRow({ id, title, items, now, copy, href, showWhenEmpty = false, emptyMessage = "No active FEUDs in this category yet." }) {
  const scrollRef = useRef(null);

  const scroll = (direction) => {
    if (scrollRef.current) {
      const { current } = scrollRef;
      const scrollAmount = direction === "left" ? -current.offsetWidth / 2 : current.offsetWidth / 2;
      current.scrollBy({ left: scrollAmount, behavior: "smooth" });
    }
  };

  if (!items?.length && !showWhenEmpty) return null;
  return (
    <section id={id} className="space-y-4 scroll-mt-[56px]">
      <div className="flex items-center justify-between">
        <h2 className="text-xl md:text-2xl font-bold tracking-tight text-gray-900">
          {href ? (
            <Link to={href} className="inline-flex items-center gap-1.5 transition-colors hover:text-orange-500">
              <span>{title}</span>
              <ChevronRight className="h-4 w-4" />
            </Link>
          ) : title}
        </h2>
        <div className="hidden items-center gap-2 sm:flex">
          <button type="button" onClick={() => scroll("left")} aria-label="Scroll left" className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-black/5 bg-white shadow-sm transition-all hover:border-orange-200 hover:bg-orange-50 hover:text-orange-500 hover:scale-105 active:scale-95">
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button type="button" onClick={() => scroll("right")} aria-label="Scroll right" className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-black/5 bg-white shadow-sm transition-all hover:border-orange-200 hover:bg-orange-50 hover:text-orange-500 hover:scale-105 active:scale-95">
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>
      {items?.length ? (
        <div ref={scrollRef} className="overflow-x-auto pb-6 pt-2 px-2 -mx-2 no-scrollbar scroll-smooth">
          <div className="flex min-w-max gap-5">
            {items.map((i) => <div key={`${title}-${i.id}`} className="w-[78vw] max-w-[280px] shrink-0 sm:w-[320px]"><Card item={i} now={now} compact copy={copy} /></div>)}
          </div>
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed border-neutral-200 bg-neutral-50 px-6 py-10 text-sm text-neutral-500">
          {emptyMessage}
        </div>
      )}
    </section>
  );
}

const TRENDING_CARD_COLORS = [
  "bg-red-500/90 text-white",
  "bg-blue-600/90 text-white",
  "bg-violet-600/90 text-white",
  "bg-emerald-600/90 text-white",
  "bg-orange-500/90 text-white",
  "bg-sky-600/90 text-white",
  "bg-rose-600/90 text-white",
  "bg-teal-600/90 text-white",
  "bg-amber-500/90 text-white",
  "bg-indigo-600/90 text-white",
];

function TrendingMiniCard({ item, rank, now, copy }) {
  const text = copy || MARKETPLACE_TEXT.en;
  const colorClass = TRENDING_CARD_COLORS[(rank - 1) % TRENDING_CARD_COLORS.length];

  const imageAnimation = {
    hover: {
      scale: 1.1,
      rotate: 3,
      x: 10,
      transition: { duration: 0.4, ease: "easeInOut" },
    },
  };

  const arrowAnimation = {
    hover: {
      x: 5,
      transition: { duration: 0.3, ease: "easeInOut", repeat: Infinity, repeatType: "reverse" },
    },
  };

  return (
    <Link to={`/feud/${encodeURIComponent(item.slug || item.id)}`} className="group block focus:outline-none">
      <motion.article
        initial={{ opacity: 0, scale: 0.98 }}
        whileInView={{ opacity: 1, scale: 1 }}
        viewport={{ once: true }}
        whileHover="hover"
        variants={{ hover: { scale: 1.02, transition: { duration: 0.3 } } }}
        className={`relative flex flex-col justify-between w-full p-5 overflow-hidden rounded-2xl shadow-sm hover:shadow-lg transition-shadow duration-300 group-focus-visible:ring-2 group-focus-visible:ring-orange-500 ${colorClass}`}
        style={{ minHeight: "140px" }}
      >
        {/* Rank badge */}
        <div className="absolute top-3 right-3 flex h-7 w-7 items-center justify-center rounded-full bg-white/20 backdrop-blur-sm">
          <span className="text-[11px] font-bold leading-none">#{rank}</span>
        </div>

        {/* Text content */}
        <div className="relative z-10 flex flex-col h-full">
          <h3 className="text-[15px] font-bold tracking-tight leading-snug pr-8 line-clamp-2">
            {item.title || text.untitledItem}
          </h3>
          <div className="mt-1.5 flex items-center gap-3">
            <div className="flex flex-col">
              <span className="text-[10px] font-semibold uppercase tracking-wider opacity-70">{text.trendingRegistrations || text.players}</span>
              <span className="text-[14px] font-bold">{Math.max(0, num(item.players, 0))}</span>
            </div>
            <div className="flex flex-col">
              <span className="text-[10px] font-semibold uppercase tracking-wider opacity-70">Left</span>
              <span className="text-[13px] font-semibold font-mono">{clock(item.endTime, item.status, now, text.statusEnded)}</span>
            </div>
          </div>
          <div className="mt-auto pt-3 flex items-center text-[11px] font-bold uppercase tracking-widest group-hover:underline">
            Enter Feud
            <motion.span variants={arrowAnimation} className="ml-1.5 inline-flex">
              <ChevronRight className="h-3.5 w-3.5" />
            </motion.span>
          </div>
        </div>

        {/* Decorative image bottom-right */}
        {item.image && (
          <motion.img
            src={item.image}
            alt={item.title}
            className="absolute -right-6 -bottom-6 w-32 h-32 object-cover rounded-xl"
            variants={imageAnimation}
          />
        )}
      </motion.article>
    </Link>
  );
}

const SEARCH_SUGGESTIONS = [
  { label: "Search by Feud ID, e.g. 12345...", value: "" },
  { label: "Search for a handbag to compete for...", value: "handbag" },
  { label: "Search for electronics to win...", value: "electronics" },
  { label: "Search for sneakers to compete for...", value: "sneakers" },
  { label: "Search for a car to win...", value: "car" },
  { label: "Search for luxury items...", value: "luxury" },
  { label: "Search for gaming gear to compete for...", value: "gaming gear" },
];
const SEARCH_SUGGESTION_LIMIT = 8;
const MARKETPLACE_BANNER_TEXT = {
  en: {
    primaryTitle: "Discover a blend of excitement and innovation all in one marketplace",
    primaryBody: "Feud is a platform where players compete in skill-based games to win items of their choice. Multiple items, fun and easy games await. Shop and have fun!",
    referralTitle: "Our Dynamic Referral System",
    referralBody: "Invite friends and earn retries. Every time someone registers with your referral code and buys their first attempt at a Feud, you earn one free retry. Share your code, earn retries, and keep playing!",
    referralLearnMore: "Learn more",
    thirdTitle: "Skill Meets Reward",
    thirdBody: "Every game on Feud is designed to test your skills. Prove yourself, beat the competition, and walk away with the prize. No luck involved — just pure skill.",
  },
  fr: {
    primaryTitle: "Découvrez un mélange d'excitation et d'innovation dans une seule marketplace",
    primaryBody: "Feud est une plateforme où les joueurs s'affrontent dans des jeux basés sur la compétence pour gagner les objets de leur choix. De nombreux articles et des jeux simples et amusants vous attendent.",
    referralTitle: "Notre système de parrainage dynamique",
    referralBody: "Invitez des amis et gagnez des nouvelles tentatives. Chaque fois qu'une personne s'inscrit avec votre code de parrainage et achète sa première tentative sur un Feud, vous gagnez une tentative gratuite.",
    thirdTitle: "La compétence rencontre la récompense",
    thirdBody: "Chaque jeu sur Feud est conçu pour tester vos compétences. Prouvez votre valeur, battez la concurrence et repartez avec le prix. Pas de chance — juste du talent pur.",
  },
  es: {
    primaryTitle: "Descubre una mezcla de emoción e innovación en un solo marketplace",
    primaryBody: "Feud es una plataforma donde los jugadores compiten en juegos basados en habilidad para ganar los artículos que elijan. Te esperan múltiples artículos y juegos fáciles y divertidos.",
    referralTitle: "Nuestro sistema dinámico de referidos",
    referralBody: "Invita a tus amigos y gana reintentos. Cada vez que alguien se registra con tu código de referido y compra su primer intento en un Feud, ganas un reintento gratis.",
    thirdTitle: "La habilidad encuentra su recompensa",
    thirdBody: "Cada juego en Feud está diseñado para poner a prueba tus habilidades. Demuestra tu valía, vence a la competencia y llévate el premio. Sin suerte — solo habilidad pura.",
  },
  pt: {
    primaryTitle: "Descubra uma mistura de emoção e inovação em um só marketplace",
    primaryBody: "Feud é uma plataforma onde jogadores competem em jogos baseados em habilidade para ganhar os itens que escolherem. Vários itens e jogos fáceis e divertidos esperam por você.",
    referralTitle: "Nosso sistema dinâmico de indicação",
    referralBody: "Convide amigos e ganhe novas tentativas. Toda vez que alguém se cadastra com o seu código de indicação e compra a primeira tentativa em um Feud, você ganha uma tentativa grátis.",
    thirdTitle: "Habilidade encontra recompensa",
    thirdBody: "Cada jogo no Feud é projetado para testar suas habilidades. Prove seu valor, vença a concorrência e saia com o prêmio. Sem sorte — apenas habilidade pura.",
  },
  de: {
    primaryTitle: "Entdecke Spannung und Innovation in einem einzigen Marktplatz",
    primaryBody: "Feud ist eine Plattform, auf der Spieler in geschicklichkeitsbasierten Spielen antreten, um Gegenstände ihrer Wahl zu gewinnen. Viele Artikel sowie einfache und unterhaltsame Spiele warten auf dich.",
    referralTitle: "Unser dynamisches Empfehlungssystem",
    referralBody: "Lade Freunde ein und verdiene neue Versuche. Jedes Mal, wenn sich jemand mit deinem Empfehlungscode registriert und seinen ersten Versuch in einem Feud kauft, erhältst du einen kostenlosen weiteren Versuch.",
    thirdTitle: "Können trifft Belohnung",
    thirdBody: "Jedes Spiel auf Feud ist darauf ausgelegt, deine Fähigkeiten zu testen. Beweise dich, schlage die Konkurrenz und gewinne den Preis. Kein Glück — nur reines Können.",
  },
  it: {
    primaryTitle: "Scopri un mix di emozione e innovazione in un unico marketplace",
    primaryBody: "Feud è una piattaforma in cui i giocatori competono in giochi basati sull'abilità per vincere gli articoli che desiderano. Ti aspettano tanti articoli e giochi semplici e divertenti.",
    referralTitle: "Il nostro sistema referral dinamico",
    referralBody: "Invita i tuoi amici e ottieni nuovi tentativi. Ogni volta che qualcuno si registra con il tuo codice referral e acquista il suo primo tentativo in un Feud, guadagni un tentativo gratuito.",
    thirdTitle: "L'abilità incontra la ricompensa",
    thirdBody: "Ogni gioco su Feud è progettato per mettere alla prova le tue abilità. Dimostra il tuo valore, batti la concorrenza e porta a casa il premio. Nessuna fortuna — solo pura abilità.",
  },
  zh: {
    primaryTitle: "在一个市场中发现激情与创新的结合",
    primaryBody: "Feud 是一个让玩家通过技巧型游戏竞争并赢取心仪物品的平台。多种商品和轻松有趣的游戏等你来体验。",
    referralTitle: "我们的动态邀请系统",
    referralBody: "邀请好友并获得额外重试机会。每当有人使用你的邀请码注册并购买第一次 Feud 尝试时，你都会获得一次免费重试。",
    thirdTitle: "技能与奖励的碰撞",
    thirdBody: "Feud 上的每一款游戏都旨在测试你的技能。证明自己，击败对手，赢取奖品。不靠运气——只凭实力。",
  },
  ja: {
    primaryTitle: "ひとつのマーケットプレイスで興奮と革新を体験しよう",
    primaryBody: "Feud は、プレイヤーがスキルベースのゲームで競い合い、欲しいアイテムを勝ち取れるプラットフォームです。さまざまな商品と、簡単で楽しいゲームが待っています。",
    referralTitle: "ダイナミックな紹介システム",
    referralBody: "友だちを招待して再挑戦を獲得しましょう。あなたの紹介コードで誰かが登録し、Feud で最初の挑戦を購入すると、無料の再挑戦を 1 回獲得できます。",
    thirdTitle: "スキルが報酬と出会う",
    thirdBody: "Feud のすべてのゲームはあなたのスキルを試すために設計されています。自分を証明し、競争に勝ち、賞品を手に入れましょう。運ではなく、純粋なスキルだけ。",
  },
};

const REFERRAL_MODAL_COPY = {
  title: "HOW OUR REFERRAL SYSTEM WORKS",
  intro: "Our referral system rewards both you and your friends for joining the Feud community. Here's how it works:",
  steps: [
    {
      title: "1. Share Your Referral Code",
      body: "Once registered, you receive a unique referral code displayed in your player profile. Share this code with your friends so they can use it during registration.",
    },
    {
      title: "2. They Register with Your Code",
      body: 'Your friends enter your referral code in the "Are you being referred?" field when creating their account.',
    },
    {
      title: "3. They Buy Their First Attempt",
      body: "After registration, they need to purchase their first attempt to trigger the referral reward. This is the key step that activates the reward system.",
    },
  ],
};

const extractFeudIdQuery = (value) => {
  const raw = String(value ?? "").trim();
  if (!raw) return null;
  if (/^\d+$/.test(raw)) return raw;
  const match = raw.match(/(?:feud\s*id|feud|id)\s*[:#-]?\s*(\d+)/i);
  return match?.[1] || null;
};

export default function FeudMarketplace() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const { sectionSlug } = useParams();
  const handleAuthSuccess = useCallback(() => {
    setAuthView(null);

    if (typeof window !== "undefined" && window.matchMedia?.("(max-width: 767px)").matches) {
      navigate("/mobile-desktop", { replace: true });
      return;
    }

    navigate("/profile", { replace: true });
  }, [navigate]);
  const [language, setLanguage] = useState(() => {
    const supported = new Set(LANGUAGE_OPTIONS.map((option) => option.value));
    const stored = getStoredAppLanguage("en");
    if (stored && supported.has(stored)) return stored;
    if (typeof window === "undefined") return "en";
    const browserLanguage = String(window.navigator?.language || "").slice(0, 2).toLowerCase();
    return supported.has(browserLanguage) ? browserLanguage : "en";
  });
  const [search, setSearch] = useState(() => {
    return readMarketplaceSearch(location.search);
  });
  const [headerWordIndex, setHeaderWordIndex] = useState(0);
  const [heroSlideIndex, setHeroSlideIndex] = useState(0);
  const [heroBannerIndex, setHeroBannerIndex] = useState(0);
  const [trendingSlideIndex, setTrendingSlideIndex] = useState(0);
  const [debouncedSearch, setDebouncedSearch] = useState(() => {
    return readMarketplaceSearch(location.search);
  });
  const [filters, setFilters] = useState(() => {
    return readMarketplaceFilters(location.search);
  });
  const [debouncedFilters, setDebouncedFilters] = useState(() => {
    return readMarketplaceFilters(location.search);
  });
  const [sort, setSort] = useState(() => {
    return readMarketplaceSort(location.search);
  });
  const [page, setPage] = useState(() => readMarketplacePage(location.search));
  const [items, setItems] = useState([]);
  const [pool, setPool] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, page_size: PAGE_SIZE, total: 0, has_more: false });
  const [sections, setSections] = useState(EMPTY_SECTIONS);
  const [loading, setLoading] = useState(true);
  const [sectionsLoading, setSectionsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [referralButtonStatus, setReferralButtonStatus] = useState("idle");
  const [referralButtonSparkle, setReferralButtonSparkle] = useState(false);
  const [referralModalOpen, setReferralModalOpen] = useState(false);
  // inline auth view: null = marketplace, "login" = login form, "signup" = signup form
  const [authView, setAuthView] = useState(null);
  const [mobileHeaderMenuOpen, setMobileHeaderMenuOpen] = useState(false);
  const [mobileHeaderSearchOpen, setMobileHeaderSearchOpen] = useState(false);
  const [mobileSearchDropdownStyle, setMobileSearchDropdownStyle] = useState(null);
  const sectionNavScrollRef = useRef(null);
  const filterDropdownOpenRef = useRef(false);
  const profileMenuRef = useRef(null);
  const mobileHeaderMenuRef = useRef(null);
  const mobileHeaderSearchRef = useRef(null);
  const mobileHeaderSearchDropdownRef = useRef(null);
  const mobileHeaderLayoutRef = useRef(null);
  const mobileLogoRef = useRef(null);
  const mobileMenuButtonRef = useRef(null);
  const referralButtonOpenTimeoutRef = useRef(null);
  const referralButtonResetTimeoutRef = useRef(null);
  const [now, setNow] = useState(Date.now());
  const [activity, setActivity] = useState("");
  const [visitorCountry, setVisitorCountry] = useState(null);
  const bestRef = useRef({});
  const resultsRef = useRef(null);
  const copy = useMemo(() => MARKETPLACE_TEXT[language] || MARKETPLACE_TEXT.en, [language]);
  const bannerCopy = useMemo(() => MARKETPLACE_BANNER_TEXT[language] || MARKETPLACE_BANNER_TEXT.en, [language]);
  const t = useCallback((key, vars = {}) => {
    const template = copy[key] ?? MARKETPLACE_CHROME_TEXT[language]?.[key] ?? MARKETPLACE_TEXT.en[key] ?? MARKETPLACE_CHROME_TEXT.en[key] ?? key;
    if (typeof template !== "string") return template;
    return fillTemplate(template, vars);
  }, [copy, language]);
  const headerWords = useMemo(() => (Array.isArray(copy.headerWords) ? copy.headerWords : MARKETPLACE_TEXT.en.headerWords), [copy]);
  const cardCopy = useMemo(() => ({
    noImage: t("noImage"),
    statusLive: t("statusLive"),
    statusCancelled: t("statusCancelled"),
    statusEnded: t("statusEnded"),
    hot: t("hot"),
    category: t("category"),
    condition: t("condition"),
    skillGame: t("skillGame"),
    untitledItem: t("untitledItem"),
    sellerFallback: t("sellerFallback"),
    sectionEndingSoon: t("sectionEndingSoon"),
    buyAttempt: t("buyAttempt"),
    estimatedItemValue: t("estimatedItemValue"),
    bestCompletionTime: t("bestCompletionTime"),
    players: t("players"),
    verifiedSeller: t("verifiedSeller"),
    shipsFrom: t("shipsFrom"),
    notAvailable: t("notAvailable"),
    conditionNA: t("conditionNA"),
    shippingNote: t("shippingNote"),
    browseFeuds: t("browseFeuds"),
  }), [t]);
  const heroBannerCount = HERO_BANNERS.length;
  const activeHeroBanner = HERO_BANNERS[heroSlideIndex] || HERO_BANNERS[0];
  // eslint-disable-next-line
  const isBlankHeroSlide = Boolean(activeHeroBanner?.blank);
  
  // Fetch visitor's country based on IP geolocation
  useEffect(() => {
    const fetchVisitorCountry = async () => {
      try {
        const response = await fetch("https://ipapi.co/json/");
        const data = await response.json();
        if (data.country_name) {
          setVisitorCountry(data.country_name);
        }
      } catch (err) {
        console.warn("Failed to fetch visitor country:", err);
        // Fallback to default if geolocation fails
        setVisitorCountry("Your Region");
      }
    };
    fetchVisitorCountry();
  }, []);
  
  useEffect(() => {
    const id = setInterval(() => {
      if (!filterDropdownOpenRef.current) setNow(Date.now());
    }, 1000);
    return () => clearInterval(id);
  }, []);
  useEffect(() => {
    const id = setTimeout(() => {
      setDebouncedFilters(filters);
    }, 250);

    return () => clearTimeout(id);
  }, [filters]);
  useEffect(() => {
    setStoredAppLanguage(language);
  }, [language]);
  useEffect(() => {
    setHeaderWordIndex(0);
  }, [language]);
  useEffect(() => {
    const safeLength = Math.max(1, headerWords.length);
    const id = setInterval(() => {
      if (!filterDropdownOpenRef.current) {
        setHeaderWordIndex((i) => (i + 1) % safeLength);
      }
    }, 3000);
    return () => clearInterval(id);
  }, [headerWords.length]);
  useEffect(() => {
    const safeLength = Math.max(1, heroBannerCount);
    if (!HERO_AUTOSLIDE_ENABLED || safeLength <= 1) return undefined;
    const id = setInterval(() => {
      if (!filterDropdownOpenRef.current) {
        setHeroSlideIndex((i) => (i + 1) % safeLength);
      }
    }, 4000);
    return () => clearInterval(id);
  }, [heroBannerCount]);
  useEffect(() => {
    const id = setInterval(() => {
      setHeroBannerIndex((i) => (i + 1) % 3);
    }, 10000);
    return () => clearInterval(id);
  }, []);
  useEffect(() => {
    if (!profileMenuOpen) return undefined;
    const onPointerDown = (event) => {
      if (profileMenuRef.current && !profileMenuRef.current.contains(event.target)) {
        setProfileMenuOpen(false);
      }
    };
    const onEscape = (event) => {
      if (event.key === "Escape") setProfileMenuOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("touchstart", onPointerDown);
    document.addEventListener("keydown", onEscape);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("touchstart", onPointerDown);
      document.removeEventListener("keydown", onEscape);
    };
  }, [profileMenuOpen]);
  useEffect(() => {
    if (!mobileHeaderMenuOpen) return undefined;
    const onPointerDown = (event) => {
      if (mobileHeaderMenuRef.current && !mobileHeaderMenuRef.current.contains(event.target)) {
        setMobileHeaderMenuOpen(false);
      }
    };
    const onEscape = (event) => {
      if (event.key === "Escape") setMobileHeaderMenuOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("touchstart", onPointerDown);
    document.addEventListener("keydown", onEscape);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("touchstart", onPointerDown);
      document.removeEventListener("keydown", onEscape);
    };
  }, [mobileHeaderMenuOpen]);
  useEffect(() => {
    if (!mobileHeaderSearchOpen) return undefined;
    const onPointerDown = (event) => {
      const inToggle = mobileHeaderSearchRef.current?.contains(event.target);
      const inDropdown = mobileHeaderSearchDropdownRef.current?.contains(event.target);
      if (!inToggle && !inDropdown) {
        setMobileHeaderSearchOpen(false);
      }
    };
    const onEscape = (event) => {
      if (event.key === "Escape") setMobileHeaderSearchOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("touchstart", onPointerDown);
    document.addEventListener("keydown", onEscape);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("touchstart", onPointerDown);
      document.removeEventListener("keydown", onEscape);
    };
  }, [mobileHeaderSearchOpen]);
  useEffect(() => {
    if (!referralModalOpen) return undefined;
    const originalOverflow = document.body.style.overflow;
    const onEscape = (event) => {
      if (event.key === "Escape") setReferralModalOpen(false);
    };

    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", onEscape);

    return () => {
      document.body.style.overflow = originalOverflow;
      document.removeEventListener("keydown", onEscape);
    };
  }, [referralModalOpen]);
  useEffect(() => {
    return () => {
      if (referralButtonOpenTimeoutRef.current) clearTimeout(referralButtonOpenTimeoutRef.current);
      if (referralButtonResetTimeoutRef.current) clearTimeout(referralButtonResetTimeoutRef.current);
    };
  }, []);
  useEffect(() => { if (!activity) return; const id = setTimeout(() => setActivity(""), 4200); return () => clearTimeout(id); }, [activity]);

  const handleReferralLearnMore = useCallback(() => {
    if (referralButtonStatus !== "idle") return;

    setReferralButtonStatus("saving");

    if (referralButtonOpenTimeoutRef.current) clearTimeout(referralButtonOpenTimeoutRef.current);
    if (referralButtonResetTimeoutRef.current) clearTimeout(referralButtonResetTimeoutRef.current);

    referralButtonOpenTimeoutRef.current = setTimeout(() => {
      setReferralModalOpen(true);
      setReferralButtonStatus("saved");
      setReferralButtonSparkle(true);

      referralButtonResetTimeoutRef.current = setTimeout(() => {
        setReferralButtonStatus("idle");
        setReferralButtonSparkle(false);
      }, 1800);
    }, 280);
  }, [referralButtonStatus]);

  const referralButtonVariants = useMemo(() => ({
    idle: {
      backgroundColor: "rgb(243, 244, 246)",
      color: "rgb(17, 24, 39)",
      scale: 1,
    },
    saving: {
      backgroundColor: "rgb(249, 115, 22)",
      color: "rgb(255, 255, 255)",
      scale: 1,
    },
    saved: {
      backgroundColor: "rgb(34, 197, 94)",
      color: "rgb(255, 255, 255)",
      scale: [1, 1.08, 1],
      transition: {
        duration: 0.22,
        times: [0, 0.5, 1],
      },
    },
  }), []);

  const referralSparkleVariants = useMemo(() => ({
    initial: { opacity: 0, scale: 0.5, rotate: -18 },
    animate: { opacity: 1, scale: 1, rotate: 0 },
    exit: { opacity: 0, scale: 0.5, rotate: 18 },
  }), []);

  const loadPool = useCallback(async () => {
    const perPage = 100;
    const map = new Map();
    const addBatch = (batch) => {
      for (const raw of (batch || [])) {
        const item = toItem(raw);
        if (item?.id && !map.has(item.id)) map.set(item.id, item);
      }
    };

    const fetchPaged = async (baseParams = {}) => {
      let currentPage = 1;
      while (true) {
        const res = await feudGetList({ ...baseParams, page: currentPage, per_page: perPage });
        const batch = Array.isArray(res) ? res : res?.items ?? [];
        addBatch(batch);
        if (batch.length < perPage) break;
        currentPage += 1;
      }
    };

    const fetchMarketplacePaged = async () => {
      let currentPage = 1;
      while (true) {
        const res = await feudMarketplaceGet({ page: currentPage, page_size: perPage });
        const batch = Array.isArray(res) ? res : res?.items ?? [];
        addBatch(batch);
        if (batch.length < perPage) break;
        currentPage += 1;
      }
    };

    // Start with the marketplace endpoint because it exposes normalized category/condition fields.
    try {
      await fetchMarketplacePaged();
    } catch (_) { /* no-op */ }

    // Then merge the broader feud listing variants for search coverage across statuses.
    try {
      await fetchPaged({});
    } catch (_) { /* no-op */ }

    for (const status of SEARCH_POOL_STATUSES) {
      try {
        await fetchPaged({ status });
      } catch (_) { /* continue with other statuses */ }
    }

    return Array.from(map.values());
  }, []);

  // Helper: collect unique items from the sections object that is already loaded
  const collectSectionItems = useCallback(() => {
    const map = new Map();
    const add = (arr) => { for (const it of arr) if (it?.id && !map.has(it.id)) map.set(it.id, it); };
    add(sections.ending_soon);
    add(sections.newly_created);
    add(sections.most_competitive);
    add(sections.high_value);
    add(sections.low_buy_attempt_cost);
    for (const g of sections.by_game_type) add(g.items || []);
    add(sections.ships_from_user_country);
    return Array.from(map.values());
  }, [sections]);

  // Eagerly pre-load the full pool on mount so search is instantly available
  useEffect(() => {
    let stop = false;
    (async () => {
      try {
        const source = await loadPool();
        if (!stop && source.length) setPool(source);
      } catch (_) { /* silent — fallback handled below */ }
    })();
    return () => { stop = true; };
  }, [loadPool]);

  // Fallback: if pool is still empty after sections loaded, seed it from sections data
  useEffect(() => {
    if (pool.length > 0 || sectionsLoading) return;
    const merged = collectSectionItems();
    if (merged.length > 0) setPool(merged);
  }, [pool.length, sectionsLoading, collectSectionItems]);

  const isSectionMode = Boolean(sectionSlug);
  const sectionBrowsePath = isSectionMode ? getMarketplaceSectionPath(sectionSlug) : "/marketplace";
  const selectedSectionMeta = useMemo(() => {
    if (!sectionSlug) return null;

    const definition = MARKETPLACE_SECTION_DEFINITIONS.find((item) => item.slug === sectionSlug);
    if (definition) {
      return {
        slug: definition.slug,
        title: t(definition.labelKey),
        items: sections[definition.sectionKey] || [],
      };
    }

    const categoryGroups = buildCategoryGroups(pool.length > 0 ? pool : collectSectionItems());
    const categoryGroup = categoryGroups.find((group) => getCategorySectionSlug(group.category) === sectionSlug);
    if (categoryGroup) {
      return {
        slug: sectionSlug,
        title: localizeCategory(categoryGroup.category, language),
        items: categoryGroup.items || [],
      };
    }

    return {
      slug: sectionSlug,
      title: txt(sectionSlug).split("-").filter(Boolean).map((part) => part.charAt(0).toUpperCase() + part.slice(1)).join(" "),
      items: [],
      notFound: true,
    };
  }, [collectSectionItems, language, pool, sectionSlug, sections, t]);

  const normalizedFilters = useMemo(() => {
    const next = { ...debouncedFilters };
    const minPrice = next.min_price === "" ? null : num(next.min_price, 0);
    const maxPrice = next.max_price === "" ? null : num(next.max_price, 0);
    const minPlayers = next.min_players === "" ? null : num(next.min_players, 0);
    const maxPlayers = next.max_players === "" ? null : num(next.max_players, 0);

    if (minPrice != null && maxPrice != null && minPrice > maxPrice) {
      next.min_price = String(maxPrice);
      next.max_price = String(minPrice);
    }

    if (minPlayers != null && maxPlayers != null && minPlayers > maxPlayers) {
      next.min_players = String(maxPlayers);
      next.max_players = String(minPlayers);
    }

    return next;
  }, [debouncedFilters]);

  const params = useMemo(() => ({
    q: debouncedSearch || undefined,
    category: normalizedFilters.category || undefined,
    min_price: normalizedFilters.min_price === "" ? undefined : normalizedFilters.min_price,
    max_price: normalizedFilters.max_price === "" ? undefined : normalizedFilters.max_price,
    min_players: normalizedFilters.min_players === "" ? undefined : normalizedFilters.min_players,
    max_players: normalizedFilters.max_players === "" ? undefined : normalizedFilters.max_players,
    country: normalizedFilters.country || undefined,
    condition: normalizedFilters.condition || undefined,
    status: normalizedFilters.status || undefined,
    sort,
    page,
    page_size: PAGE_SIZE,
  }), [debouncedSearch, normalizedFilters, sort, page]);

  const apiParams = useMemo(() => ({
    q: params.q,
    category: params.category,
    min_price: params.min_price,
    max_price: params.max_price,
    min_players: params.min_players,
    max_players: params.max_players,
    country: params.country,
    condition: params.condition,
    sort: params.sort,
    page: params.page,
    page_size: params.page_size,
  }), [params]);

  useEffect(() => {
    let stop = false;
    (async () => {
      if (isSectionMode) {
        if (sectionsLoading) {
          if (!stop) {
            setLoading(true);
            setError(null);
          }
          return;
        }

        const local = applyLocal(selectedSectionMeta?.items || [], params);
        if (!stop) {
          setItems(local.items);
          setPagination(local.pagination);
          setError(null);
          setLoading(false);
        }
        return;
      }

      setLoading(true); setError(null);
      try {
        const res = await feudMarketplaceGet(apiParams);
        const apiRows = (res?.items ?? []).map(toItem).filter(Boolean);

        if (params.q || params.status) {
          let poolSource = pool.length ? pool : null;
          if (!poolSource || poolSource.length === 0) {
            try { poolSource = await loadPool(); } catch (_) { /* silent */ }
          }
          const sectionRows = collectSectionItems();
          const merged = new Map();
          const add = (arr) => { for (const item of (arr || [])) if (item?.id && !merged.has(item.id)) merged.set(item.id, item); };
          add(apiRows);
          add(poolSource);
          add(sectionRows);
          const source = Array.from(merged.values());

          if (!stop && poolSource && poolSource.length > 0 && !pool.length) {
            setPool(poolSource);
          }

          if (source.length > 0) {
            const local = applyLocal(source, params);
            // Use local results whenever available for query mode (it searches tags/item_specifics).
            if (!stop && (local.pagination.total > 0 || apiRows.length === 0)) {
              setItems(local.items);
              setPagination(local.pagination);
              return;
            }
          }
        }

        if (!stop) {
          setItems(apiRows);
          setPagination({ page: Math.max(1, num(res?.pagination?.page, page)), page_size: Math.max(1, num(res?.pagination?.page_size, PAGE_SIZE)), total: Math.max(0, num(res?.pagination?.total, apiRows.length)), has_more: Boolean(res?.pagination?.has_more) });
        }
      } catch (e) {
        // If no search query, don't show anything — let the sections browsing UI take over.
        if (!params.q && !params.status) {
          if (!stop) { setItems([]); setPagination({ page, page_size: PAGE_SIZE, total: 0, has_more: false }); setError(null); }
        } else {
          try {
            let poolSource = pool.length ? pool : null;
            if (!poolSource) {
              try { poolSource = await loadPool(); } catch (_) { /* loadPool failed */ }
            }
            const sectionSource = collectSectionItems();
            const merged = new Map();
            const add = (arr) => { for (const item of (arr || [])) if (item?.id && !merged.has(item.id)) merged.set(item.id, item); };
            add(poolSource);
            add(sectionSource);
            const source = Array.from(merged.values());

            const local = applyLocal(source, params);
            if (!stop) {
              if (!pool.length && poolSource && poolSource.length) setPool(poolSource);
              setItems(local.items);
              setPagination(local.pagination);
              setError(null);
            }
          } catch (_) {
            if (!stop) { setItems([]); setError(e); setPagination({ page, page_size: PAGE_SIZE, total: 0, has_more: false }); }
          }
        }
      } finally { if (!stop) setLoading(false); }
    })();
    return () => { stop = true; };
  }, [apiParams, collectSectionItems, isSectionMode, loadPool, page, params, pool, sectionsLoading, selectedSectionMeta]);

  useEffect(() => {
    let stop = false;
    (async () => {
      setSectionsLoading(true);
      try {
        const res = await feudMarketplaceGetSections({ country: user?.country_of_residence || undefined });
        const byGame = Array.isArray(res?.by_game_type)
          ? (res.by_game_type[0]?.items ? res.by_game_type.map((g) => ({ game_type: txt(g.game_type || t("skillGame")), items: (g.items || []).map(toItem).filter(Boolean) })) : [{ game_type: t("skillGame"), items: res.by_game_type.map(toItem).filter(Boolean) }])
          : [];
        const endingSoon = (res?.ending_soon || []).map(toItem).filter(Boolean);
        const newlyCreated = (res?.newly_created || []).map(toItem).filter(Boolean);
        const mostCompetitive = (res?.most_competitive || []).map(toItem).filter(Boolean);
        const highValue = (res?.high_value || []).map(toItem).filter(Boolean);
        const lowBuyAttemptCost = (res?.low_buy_attempt_cost || []).map(toItem).filter(Boolean);
        const shipsFromUserCountry = (res?.ships_from_user_country || []).map(toItem).filter(Boolean);
        const fullSource = pool.length ? pool : await loadPool().catch(() => []);
        const categorySourceMap = new Map();

        [fullSource, endingSoon, newlyCreated, mostCompetitive, highValue, lowBuyAttemptCost, shipsFromUserCountry].forEach((group) => {
          (group || []).forEach((item) => {
            if (item?.id && !categorySourceMap.has(item.id)) categorySourceMap.set(item.id, item);
          });
        });

        byGame.forEach((group) => {
          (group.items || []).forEach((item) => {
            if (item?.id && !categorySourceMap.has(item.id)) categorySourceMap.set(item.id, item);
          });
        });

        const categorySource = Array.from(categorySourceMap.values()).filter((item) => stateOf(item.status, item.endTime, Date.now()) === "live");

        if (!stop) {
          if (!pool.length && fullSource.length) setPool(fullSource);
          setSections({
            ending_soon: endingSoon,
            newly_created: newlyCreated,
            most_competitive: mostCompetitive,
            high_value: highValue,
            low_buy_attempt_cost: lowBuyAttemptCost,
            by_game_type: byGame,
            ships_from_user_country: shipsFromUserCountry,
            by_category: buildCategoryGroups(categorySource),
          });
        }
      } catch (_) {
        const source = pool.length ? pool : await loadPool().catch(() => []);
        if (!stop) { if (!pool.length && source.length) setPool(source); setSections(sectionData(source, user?.country_of_residence)); }
      } finally { if (!stop) setSectionsLoading(false); }
    })();
    return () => { stop = true; };
  }, [loadPool, pool, t, user?.country_of_residence]);

  useEffect(() => {
    const prev = { ...bestRef.current };
    let msg = "";
    for (const i of items) {
      if (!i?.id || !i.best) continue;
      if (Number.isFinite(prev[i.id]) && i.best < prev[i.id]) { msg = t("newBestTimeForItem", { title: i.title }); break; }
      prev[i.id] = i.best;
    }
    bestRef.current = prev;
    if (msg) setActivity(msg);
  }, [items, t]);

  const trendingFeuds = useMemo(() => {
    const byId = new Map();
    const push = (list = []) => {
      if (!Array.isArray(list)) return;
      list.forEach((item) => {
        if (!item?.id || byId.has(item.id)) return;
        byId.set(item.id, item);
      });
    };
    push(sections?.most_competitive);
    push(sections?.newly_created);
    push(pool);
    push(items);
    const allLive = Array.from(byId.values()).filter((item) => stateOf(item.status, item.endTime, now) === "live");
    const cutoff = now - TRENDING_WINDOW_MS;
    const sortByMomentum = (a, b) => {
      if (b.players !== a.players) return b.players - a.players;
      const bc = tsMs(b.createdAt) || 0;
      const ac = tsMs(a.createdAt) || 0;
      if (bc !== ac) return bc - ac;
      return left(a.endTime, a.status, now) - left(b.endTime, b.status, now);
    };
    const weekTop = allLive
      .filter((item) => {
        const created = tsMs(item.createdAt);
        return created != null && created >= cutoff;
      })
      .sort(sortByMomentum)
      .slice(0, TRENDING_MAX_ITEMS);
    if (weekTop.length >= TRENDING_MAX_ITEMS) return weekTop;
    const used = new Set(weekTop.map((item) => item.id));
    const fallback = allLive
      .filter((item) => !used.has(item.id))
      .sort(sortByMomentum);
    return [...weekTop, ...fallback].slice(0, TRENDING_MAX_ITEMS);
  }, [items, now, pool, sections]);

  const trendingSlides = useMemo(() => {
    if (!trendingFeuds.length) return [];
    const slideCount = Math.max(1, Math.ceil(trendingFeuds.length / TRENDING_ITEMS_PER_SLIDE));
    return Array.from({ length: slideCount }, (_, slideIndex) =>
      Array.from({ length: Math.min(TRENDING_ITEMS_PER_SLIDE, trendingFeuds.length) }, (_, itemIndex) =>
        trendingFeuds[(slideIndex * TRENDING_ITEMS_PER_SLIDE + itemIndex) % trendingFeuds.length]
      )
    );
  }, [trendingFeuds]);

  const trendingRankById = useMemo(() => {
    const ranks = new Map();
    trendingFeuds.forEach((item, index) => {
      if (!ranks.has(item.id)) ranks.set(item.id, index + 1);
    });
    return ranks;
  }, [trendingFeuds]);
  const activeTrendingSlide = trendingSlides[trendingSlideIndex] || trendingSlides[0] || [];

  useEffect(() => {
    setTrendingSlideIndex(0);
  }, [trendingSlides.length]);

  useEffect(() => {
    if (trendingSlides.length <= 1) return undefined;
    const id = setInterval(() => {
      if (!filterDropdownOpenRef.current) {
        setTrendingSlideIndex((value) => (value + 1) % trendingSlides.length);
      }
    }, 5000);
    return () => clearInterval(id);
  }, [trendingSlides.length]);

  const personalCards = useMemo(() => {
    if (!user) return [];
    const cards = [];
    const wallet = user.wallet_balance ?? user.balance;
    if (wallet != null) {
      cards.push({ key: "wallet", label: t("walletBalance"), value: formatMoney(num(wallet, 0), txt(user.wallet_currency || "usd").toLowerCase()) });
    }
    if (user.attempts_available != null) {
      cards.push({ key: "attempts", label: t("attemptsAvailable"), value: String(Math.max(0, num(user.attempts_available, 0))) });
    }
    const ongoing = user.ongoing_feuds ?? user.active_feuds_count;
    if (ongoing != null) {
      cards.push({ key: "ongoing", label: t("ongoingFeuds"), value: String(Math.max(0, num(ongoing, 0))) });
    }
    if (user.watchlist_count != null) {
      cards.push({ key: "watchlist", label: t("watchlist"), value: String(Math.max(0, num(user.watchlist_count, 0))) });
    }
    return cards;
  }, [t, user]);
  const liveSearchSuggestions = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return SEARCH_SUGGESTIONS;

    const merged = new Map();
    const addItems = (list = []) => {
      list.forEach((item) => {
        if (!item?.id || merged.has(item.id)) return;
        merged.set(item.id, item);
      });
    };

    addItems(pool);
    addItems(items);
    addItems(sections.ending_soon);
    addItems(sections.newly_created);
    addItems(sections.most_competitive);
    addItems(sections.high_value);
    addItems(sections.low_buy_attempt_cost);
    addItems(sections.ships_from_user_country);
    sections.by_game_type.forEach((group) => addItems(group.items || []));

    const queryWords = query.split(/\s+/).filter(Boolean);
    const matches = Array.from(merged.values())
      .filter((item) => {
        const searchable = `${item.id ?? ""} ${item.slug ?? ""} ${item.title} ${item.description} ${item.category} ${item.tags || ""} ${item.game} ${item.seller}`.toLowerCase();
        return queryWords.every((word) => searchable.includes(word));
      })
      .sort((a, b) => {
        const aId = String(a.id ?? "");
        const bId = String(b.id ?? "");
        const aExactId = aId === query;
        const bExactId = bId === query;
        if (aExactId && !bExactId) return -1;
        if (!aExactId && bExactId) return 1;

        const aStartsWithTitle = String(a.title || "").toLowerCase().startsWith(query);
        const bStartsWithTitle = String(b.title || "").toLowerCase().startsWith(query);
        if (aStartsWithTitle && !bStartsWithTitle) return -1;
        if (!aStartsWithTitle && bStartsWithTitle) return 1;

        return (b.players || 0) - (a.players || 0);
      })
      .slice(0, SEARCH_SUGGESTION_LIMIT)
      .map((item) => ({
        label: item.title || t("untitledItem"),
        meta: `#${item.id}`,
        value: String(item.id ?? ""),
      }));

    return matches.length > 0
      ? matches
      : SEARCH_SUGGESTIONS.filter((suggestion) => suggestion.label.toLowerCase().includes(query)).slice(0, SEARCH_SUGGESTION_LIMIT);
  }, [items, pool, sections, search, t]);
  const headerAvatar = useMemo(() => resolveImageUrl(user?.profile_picture) || "", [user?.profile_picture]);
  const handleLogout = useCallback(() => {
    logout();
    setProfileMenuOpen(false);
    setMobileHeaderMenuOpen(false);
  }, [logout]);
  const updateMobileSearchDropdownStyle = useCallback(() => {
    if (!mobileHeaderLayoutRef.current) return;
    setMobileSearchDropdownStyle({ left: "0px", right: "0px" });
  }, []);
  useEffect(() => {
    if (!mobileHeaderSearchOpen) return undefined;
    updateMobileSearchDropdownStyle();
    const onViewportChange = () => updateMobileSearchDropdownStyle();
    window.addEventListener("resize", onViewportChange);
    window.addEventListener("orientationchange", onViewportChange);
    return () => {
      window.removeEventListener("resize", onViewportChange);
      window.removeEventListener("orientationchange", onViewportChange);
    };
  }, [mobileHeaderSearchOpen, updateMobileSearchDropdownStyle]);
  const totalPages = Math.max(1, Math.ceil(Math.max(0, num(pagination.total, 0)) / Math.max(1, num(pagination.page_size, PAGE_SIZE))));
  const categorySectionGroups = useMemo(() => {
    const existingGroups = Array.isArray(sections.by_category) && sections.by_category.length > 0
      ? sections.by_category
      : buildCategoryGroups(pool.length > 0 ? pool : collectSectionItems());
    const groupMap = new Map(existingGroups.map((group) => [group.category, group.items || []]));

    return ITEM_CATEGORIES.map((category) => ({
      category,
      items: groupMap.get(category) || [],
    }));
  }, [collectSectionItems, pool, sections.by_category]);

  const sectionNavItems = useMemo(() => {
    const baseItems = MARKETPLACE_SECTION_DEFINITIONS.map((item) => ({
      id: item.id,
      label: t(item.labelKey),
      hasItems: (sections[item.sectionKey] || []).length > 0,
    }));

    const categoryItems = categorySectionGroups.map((group) => ({
      id: getCategorySectionId(group.category),
      label: localizeCategory(group.category, language),
      hasItems: true,
    }));

    return [...baseItems, ...categoryItems].filter((item) => item.hasItems);
  }, [categorySectionGroups, language, sections, t]);

  const scrollSectionNav = useCallback((direction) => {
    if (!sectionNavScrollRef.current) return;

    const amount = direction === "left" ? -320 : 320;
    sectionNavScrollRef.current.scrollBy({ left: amount, behavior: "smooth" });
  }, []);

  // eslint-disable-next-line
  const scrollToResults = useCallback((behavior = "smooth") => {
    const el = resultsRef.current;
    if (!el || typeof window === "undefined") return;
    const headerOffset = 96;
    const top = el.getBoundingClientRect().top + window.scrollY - headerOffset;
    window.scrollTo({ top: Math.max(0, top), behavior });
  }, []);

  const buildSearchURL = useCallback((q, f, s, nextPage = 1) => {
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (f.category) params.set("category", f.category);
    if (f.min_price) params.set("min_price", String(f.min_price));
    if (f.max_price) params.set("max_price", String(f.max_price));
    if (f.min_players) params.set("min_players", String(f.min_players));
    if (f.max_players) params.set("max_players", String(f.max_players));
    if (f.country) params.set("country", f.country);
    if (f.condition) params.set("condition", f.condition);
    if (f.status) params.set("status", f.status);
    if (s && s !== "ending_soon") params.set("sort", s);
    if (nextPage > 1) params.set("page", String(nextPage));
    return `${sectionBrowsePath}${params.toString() ? `?${params.toString()}` : ""}`;
  }, [sectionBrowsePath]);

  const runSearch = useCallback(async (valueOverride) => {
    const q = String(valueOverride ?? search).trim();
    setDebouncedSearch(q);
    setPage(1);
    navigate(buildSearchURL(q, filters, sort));
    setTimeout(() => window.scrollTo({ top: 0, behavior: "smooth" }), 60);
  }, [search, filters, sort, navigate, buildSearchURL]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const nextUrl = buildSearchURL(debouncedSearch, normalizedFilters, sort, page);
    const currentUrl = `${location.pathname}${location.search}`;
    if (currentUrl !== nextUrl) {
      navigate(nextUrl, { replace: true });
    }
  }, [buildSearchURL, debouncedSearch, location.pathname, location.search, navigate, normalizedFilters, page, sort]);

  const setFilter = (k, v) => { setFilters((f) => ({ ...f, [k]: v })); setPage(1); };
  const clear = () => {
    setFilters({ ...DEFAULT_FILTERS });
    setDebouncedFilters({ ...DEFAULT_FILTERS });
    setSearch("");
    setDebouncedSearch("");
    setSort("ending_soon");
    setPage(1);
    navigate(sectionBrowsePath);
  };

  const handleMarketplaceLogoClick = useCallback(() => {
    setFilters({ ...DEFAULT_FILTERS });
    setDebouncedFilters({ ...DEFAULT_FILTERS });
    setSearch("");
    setDebouncedSearch("");
    setSort("ending_soon");
    setPage(1);
    setMobileHeaderMenuOpen(false);
    setMobileHeaderSearchOpen(false);
    navigate("/marketplace");
  }, [navigate]);

  const isSearchMode = !!debouncedSearch || Object.entries(filters).some(([k, v]) => v !== "" && v !== DEFAULT_FILTERS[k]);
  const isResultsMode = isSearchMode || isSectionMode;

  const filterInteractionProps = {
    onFocus: () => { filterDropdownOpenRef.current = true; },
    onBlur: () => { filterDropdownOpenRef.current = false; },
  };

  const renderFilters = (onClose = null) => (
    <div className="rounded-2xl bg-white p-5 shadow-sm backdrop-blur-sm">
      <div className="mb-4 flex items-center justify-between border-b border-black/5 pb-3">
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="h-4 w-4 text-neutral-700" />
          <span className="text-xs font-bold uppercase tracking-widest text-neutral-700">{t("filters")}</span>
        </div>
        <div className="flex items-center gap-2">
          <button type="button" onClick={clear} className="text-[10px] font-bold uppercase tracking-widest text-neutral-500 hover:text-orange-500">
            {t("reset")}
          </button>
          {onClose && (
            <button type="button" onClick={onClose} className="rounded-full border-none bg-white p-1 text-neutral-500 hover:text-orange-500">
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>
      <div className="space-y-3 text-sm">
        <select
          value={filters.category}
          onChange={(e) => { setFilter("category", e.target.value); filterDropdownOpenRef.current = false; }}
          className="w-full rounded-xl shadow-sm bg-white/70 backdrop-blur-md px-3 py-2"
          {...filterInteractionProps}
        >
          <option value="">{t("category")}</option>
          {ITEM_CATEGORIES.map((category) => <option key={category} value={category}>{localizeCategory(category, language)}</option>)}
        </select>
        <div className="grid grid-cols-2 gap-2">
          <input type="number" min="0" placeholder={t("minBuyAttempt")} value={filters.min_price} onChange={(e) => setFilter("min_price", e.target.value)} className="rounded-xl shadow-sm bg-white/70 backdrop-blur-md px-3 py-2" {...filterInteractionProps} />
          <input type="number" min="0" placeholder={t("maxBuyAttempt")} value={filters.max_price} onChange={(e) => setFilter("max_price", e.target.value)} className="rounded-xl shadow-sm bg-white/70 backdrop-blur-md px-3 py-2" {...filterInteractionProps} />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <input type="number" min="0" placeholder={t("minPlayers")} value={filters.min_players} onChange={(e) => setFilter("min_players", e.target.value)} className="rounded-xl shadow-sm bg-white/70 backdrop-blur-md px-3 py-2" {...filterInteractionProps} />
          <input type="number" min="0" placeholder={t("maxPlayers")} value={filters.max_players} onChange={(e) => setFilter("max_players", e.target.value)} className="rounded-xl shadow-sm bg-white/70 backdrop-blur-md px-3 py-2" {...filterInteractionProps} />
        </div>
        <select
          value={filters.country}
          onChange={(e) => { setFilter("country", e.target.value); filterDropdownOpenRef.current = false; }}
          className="w-full rounded-xl shadow-sm bg-white/70 backdrop-blur-md px-3 py-2"
          {...filterInteractionProps}
        >
          <option value="">{t("shipsFromCountry")}</option>
          {SHIPS_FROM_COUNTRIES.map((country) => <option key={country} value={country}>{localizeCountry(country, language)}</option>)}
        </select>
        <select
          value={filters.condition}
          onChange={(e) => { setFilter("condition", e.target.value); filterDropdownOpenRef.current = false; }}
          className="w-full rounded-xl shadow-sm bg-white/70 backdrop-blur-md px-3 py-2"
          {...filterInteractionProps}
        >
          <option value="">{t("condition")}</option>
          {ITEM_CONDITIONS.map((condition) => <option key={condition} value={condition}>{localizeCondition(condition, language)}</option>)}
        </select>
        <select
          value={filters.status}
          onChange={(e) => { setFilter("status", e.target.value); filterDropdownOpenRef.current = false; }}
          className="w-full rounded-xl shadow-sm bg-white/70 backdrop-blur-md px-3 py-2"
          {...filterInteractionProps}
        >
          <option value="">{t("statusFilter")}</option>
          <option value="active">{t("statusActive")}</option>
          <option value="ended">{t("statusEnded")}</option>
          <option value="cancelled">{t("statusCancelled")}</option>
        </select>
      </div>
    </div>
  );

  return (
    <div className="feud-marketplace-page relative min-h-screen bg-white text-neutral-900 antialiased flex flex-col overflow-x-hidden">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Poppins:ital,wght@0,100;0,200;0,300;0,400;0,500;0,600;0,700;0,800;0,900;1,100;1,200;1,300;1,400;1,500;1,600;1,700;1,800;1,900&display=swap');

        .feud-marketplace-page {
          font-family: 'Poppins', sans-serif;
        }
      `}</style>
      <header className="sticky top-0 z-50 w-full bg-white/80 backdrop-blur-md border-b border-neutral-100">
        <div
          className="relative grid h-[4.5rem] w-full grid-cols-[auto,1fr] items-center gap-3 px-3 sm:h-[5.4rem] sm:px-6 lg:h-[5.832rem] lg:px-8 md:grid-cols-[auto,1fr,auto] md:gap-4 max-w-[1440px] mx-auto"
          ref={mobileHeaderLayoutRef}
        >
          <div className="flex items-center gap-4" ref={mobileLogoRef}>
            <Link to="/marketplace" onClick={handleMarketplaceLogoClick}>
              <img src="/feud-logo.png" alt="FEUD" className="h-[4.5rem] w-auto opacity-90 transition-opacity hover:opacity-100 sm:h-[5.4rem] lg:h-[5.832rem]" />
            </Link>
            <div className="hidden sm:flex flex-col items-start">
              <div className="flex items-center gap-1">
                <MapPin className="w-4 h-4 text-neutral-500" />
                <span className="text-xs text-neutral-600">Deliver to</span>
              </div>
              <span className="text-sm font-medium text-neutral-900">{visitorCountry || "Loading..."}</span>
            </div>
          </div>
          <div className="hidden justify-center md:flex">
            <div className="flex w-full max-w-[720px] items-center gap-3">
              <div className="relative min-w-0 flex-1">
                <SearchBar
                  value={search}
                  onChange={setSearch}
                  onSearch={runSearch}
                  placeholder={t("searchPlaceholder")}
                  searchButtonLabel={t("searchButton")}
                  suggestions={liveSearchSuggestions}
                />
              </div>
              <div className="hidden md:block shrink-0">
                <div className="relative h-10 w-[120px] overflow-hidden ml-2">
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.div
                      key={headerWordIndex}
                      initial={{ y: 15, opacity: 0 }}
                      animate={{ y: 0, opacity: 1 }}
                      exit={{ y: -15, opacity: 0 }}
                      transition={{ duration: 0.4, ease: "easeOut" }}
                      className="absolute inset-0 flex items-center justify-start text-[11px] font-medium tracking-widest text-neutral-500 uppercase"
                    >
                      {headerWords[headerWordIndex]}
                    </motion.div>
                  </AnimatePresence>
                </div>
              </div>
            </div>
          </div>
          <div className="invisible hidden items-center md:flex pr-2">
            <div className="h-9 w-16" />
          </div>
            <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 md:hidden" ref={mobileHeaderSearchRef}>
              <button
                type="button"
                onClick={() => {
                  setMobileHeaderSearchOpen((open) => {
                    const next = !open;
                    if (next) requestAnimationFrame(updateMobileSearchDropdownStyle);
                    return next;
                  });
                  setMobileHeaderMenuOpen(false);
                }}
                aria-label={mobileHeaderSearchOpen ? t("closeSearch") : t("openSearch")}
                aria-expanded={mobileHeaderSearchOpen}
                className="inline-flex h-10 min-w-[10.2rem] items-center justify-center rounded-full bg-neutral-100 px-3 text-neutral-700 shadow-sm"
              >
                {mobileHeaderSearchOpen ? <X className="h-4 w-4" /> : <Search className="h-4 w-4" />}
              </button>
            </div>
            <div className="absolute right-4 top-1/2 -translate-y-1/2 md:hidden" ref={mobileHeaderMenuRef}>
              <button
                type="button"
                onClick={() => {
                  setMobileHeaderMenuOpen((open) => !open);
                  setMobileHeaderSearchOpen(false);
                }}
                aria-label={mobileHeaderMenuOpen ? t("closeHeaderMenu") : t("openHeaderMenu")}
                aria-expanded={mobileHeaderMenuOpen}
                className="relative inline-flex h-9 w-9 items-center justify-center rounded-full bg-neutral-100 text-neutral-700 shadow-sm"
                ref={mobileMenuButtonRef}
              >
                <span
                  className={`absolute h-0.5 w-4 rounded-full bg-current transition-all duration-200 ${mobileHeaderMenuOpen ? "rotate-45" : "-translate-y-1.5"}`}
                />
                <span
                  className={`absolute h-0.5 w-4 rounded-full bg-current transition-all duration-200 ${mobileHeaderMenuOpen ? "opacity-0" : "opacity-100"}`}
                />
                <span
                  className={`absolute h-0.5 w-4 rounded-full bg-current transition-all duration-200 ${mobileHeaderMenuOpen ? "-rotate-45" : "translate-y-1.5"}`}
                />
              </button>
              <AnimatePresence>
                {mobileHeaderMenuOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: -8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.18, ease: "easeOut" }}
                    className="absolute right-0 top-full z-[75] mt-2 w-56 rounded-2xl bg-white p-2 shadow-md border border-neutral-100"
                  >
                    <div className="flex flex-col gap-2">
                      {user ? (
                        <>
                          <Link
                            to="/profile"
                            onClick={() => setMobileHeaderMenuOpen(false)}
                            aria-label={t("openDashboard")}
                            className="inline-flex h-9 w-full items-center gap-2 rounded-full bg-neutral-100 px-2 text-neutral-700 shadow-sm transition hover:bg-neutral-200 hover:text-orange-500"
                          >
                            <span className="inline-flex h-6 w-6 items-center justify-center overflow-hidden rounded-full bg-white">
                              {headerAvatar ? (
                                <img src={headerAvatar} alt={t("profileAlt")} className="h-full w-full object-cover" />
                              ) : (
                                <User className="h-3.5 w-3.5" />
                              )}
                            </span>
                            <span className="text-[11px] font-bold uppercase tracking-[0.12em]">{t("dashboard")}</span>
                          </Link>
                          <button
                            type="button"
                            onClick={handleLogout}
                            aria-label={t("logOut")}
                            className="inline-flex h-9 w-full items-center justify-center rounded-full bg-neutral-100 px-2 text-[11px] font-bold uppercase tracking-[0.12em] text-neutral-700 shadow-sm transition hover:bg-neutral-200 hover:text-orange-500"
                          >
                            {t("logOut")}
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          onClick={() => { setMobileHeaderMenuOpen(false); setAuthView("login"); }}
                          aria-label={t("goToLogin")}
                          className="inline-flex h-9 w-full items-center gap-2 rounded-full bg-white/20 px-2 text-neutral-700 shadow-sm transition hover:bg-white hover:text-orange-500"
                        >
                          <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-white">
                            <User className="h-3.5 w-3.5" />
                          </span>
                          <span className="text-[11px] font-bold uppercase tracking-[0.12em]">{t("login")}</span>
                        </button>
                      )}
                      <div className="relative w-full">
                        <Globe2 className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-neutral-700" />
                        <select
                          value={language}
                          onChange={(e) => setLanguage(e.target.value)}
                          aria-label={t("languageAria")}
                          className="h-9 w-full appearance-none rounded-full bg-neutral-100 pl-8 pr-8 text-[10px] font-bold uppercase tracking-[0.14em] text-neutral-700 shadow-sm focus:outline-none"
                        >
                          {LANGUAGE_OPTIONS.map((option) => (
                            <option key={option.value} value={option.value}>{option.label}</option>
                          ))}
                        </select>
                        <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-neutral-700" />
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
            <AnimatePresence>
              {mobileHeaderSearchOpen && (
                <motion.div
                  ref={mobileHeaderSearchDropdownRef}
                  initial={{ opacity: 0, y: -8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.18, ease: "easeOut" }}
                  className="absolute top-full z-[76] mt-2 rounded-2xl bg-white p-2 shadow-md border border-neutral-100 md:hidden"
                  style={mobileSearchDropdownStyle || { left: "0px", right: "0px" }}
                >
                  <div className="relative overflow-hidden rounded-full bg-white/90 shadow-sm focus-within:border-orange-500">
                    <input
                      type="search"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          runSearch();
                        }
                      }}
                      placeholder={t("searchPlaceholder")}
                      className="w-full bg-transparent py-3 pl-4 pr-14 text-sm text-gray-900 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        runSearch();
                        setMobileHeaderSearchOpen(false);
                      }}
                      aria-label={t("searchButton")}
                      className="absolute inset-y-0 right-0 inline-flex w-11 items-center justify-center border-l border-black/5 bg-white/70 text-neutral-700 transition hover:bg-white/90"
                    >
                      <Search className="h-4 w-4" />
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <div className="absolute right-4 top-1/2 hidden -translate-y-1/2 items-center gap-2 sm:right-6 lg:right-8 md:flex">
              <div className="relative">
                <Globe2 className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-neutral-700" />
                <select
                  value={language}
                  onChange={(e) => setLanguage(e.target.value)}
                  aria-label={t("languageAria")}
                  className="h-9 appearance-none rounded-full bg-neutral-100 pl-8 pr-8 text-[10px] font-bold uppercase tracking-[0.14em] text-neutral-700 shadow-sm focus:outline-none"
                >
                  {LANGUAGE_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {DESKTOP_LANGUAGE_LABELS[option.value] || option.label}
                    </option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-neutral-700" />
              </div>
              <div className="relative" ref={profileMenuRef}>
                {user ? (
                  <>
                    <button
                      type="button"
                      onClick={() => setProfileMenuOpen((open) => !open)}
                      aria-haspopup="menu"
                      aria-expanded={profileMenuOpen}
                      aria-label={t("openProfileMenu")}
                      className="inline-flex h-9 w-9 items-center justify-center overflow-hidden rounded-full bg-neutral-100 text-neutral-700 shadow-sm transition hover:bg-neutral-200 hover:text-orange-500"
                    >
                      {headerAvatar ? (
                        <img src={headerAvatar} alt={t("profileAlt")} className="h-full w-full object-cover" />
                      ) : (
                        <User className="h-4 w-4" />
                      )}
                    </button>
                    <AnimatePresence>
                      {profileMenuOpen && (
                        <motion.div
                          initial={{ opacity: 0, y: -6 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -6 }}
                          transition={{ duration: 0.16, ease: "easeOut" }}
                          className="absolute right-0 top-full z-[70] mt-2 w-44 rounded-2xl bg-white p-1.5 shadow-md border border-neutral-100"
                          role="menu"
                        >
                          <Link
                            to="/profile"
                            onClick={() => setProfileMenuOpen(false)}
                            className="block rounded-xl px-3 py-2 transition-all text-sm font-medium text-neutral-800 hover:bg-orange-600/5"
                            role="menuitem"
                          >
                            {t("dashboard")}
                          </Link>
                          <button
                            type="button"
                            onClick={handleLogout}
                            className="block w-full rounded-xl px-3 py-2 transition-all text-left text-sm font-medium text-neutral-800 hover:bg-orange-600/5"
                            role="menuitem"
                          >
                            {t("logOut")}
                          </button>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => setProfileMenuOpen((open) => !open)}
                      aria-haspopup="menu"
                      aria-expanded={profileMenuOpen}
                      aria-label={t("openAuthenticationMenu")}
                      className="inline-flex h-9 w-9 items-center justify-center overflow-hidden rounded-full bg-neutral-100 text-neutral-700 shadow-sm transition hover:bg-neutral-200 hover:text-orange-500"
                    >
                      <User className="h-4 w-4" />
                    </button>
                    <AnimatePresence>
                      {profileMenuOpen && (
                        <motion.div
                          initial={{ opacity: 0, y: -6 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -6 }}
                          transition={{ duration: 0.16, ease: "easeOut" }}
                          className="absolute right-0 top-full z-[70] mt-2 w-44 rounded-2xl bg-white p-1.5 shadow-md border border-neutral-100"
                          role="menu"
                        >
                          <button
                            type="button"
                            onClick={() => { setProfileMenuOpen(false); setAuthView("login"); }}
                            className="block w-full text-left rounded-xl px-3 py-2 transition-all text-sm font-medium text-neutral-800 hover:bg-orange-600/5"
                            role="menuitem"
                          >
                            {t("login")}
                          </button>
                          <button
                            type="button"
                            onClick={() => { setProfileMenuOpen(false); setAuthView("signup"); }}
                            className="block w-full text-left rounded-xl px-3 py-2 transition-all text-sm font-medium text-neutral-800 hover:bg-orange-600/5"
                            role="menuitem"
                          >
                            {t("signUp")}
                          </button>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </>
                )}
              </div>
            </div>
          </div>
        </header>

        <main className={cn("flex-1 flex flex-col relative w-full", authView ? "pt-4" : "pt-0")}>
          {authView ? (
            <div className="flex-1">
              {authView === "signup" ? (
                <Signup
                  onSwitchToLogin={() => setAuthView("login")}
                  onSuccess={handleAuthSuccess}
                />
              ) : (
                <Login
                  onSwitchToSignup={() => setAuthView("signup")}
                  onSuccess={handleAuthSuccess}
                />
              )}
            </div>
          ) : (
          <div>
            {/* Section nav strip */}
        {!isResultsMode && (
          <div className="w-full mb-0">
            <div className="flex h-14 items-center gap-2 border-b border-neutral-200 px-2 sm:px-4 lg:px-6">
              <button
                type="button"
                onClick={() => scrollSectionNav("left")}
                aria-label="Scroll category navigation left"
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center bg-transparent text-neutral-700 transition-colors hover:text-orange-500"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <div ref={sectionNavScrollRef} className="w-full overflow-x-auto no-scrollbar">
                <div className="mx-auto flex h-14 w-max min-w-full items-center justify-start gap-6 px-4 sm:gap-10 sm:px-6 lg:justify-center lg:gap-14 lg:px-8">
                  {sectionNavItems.map(({ id, label }) => (
                    <button
                      key={id}
                      type="button"
                      onClick={(e) => {
                        e.preventDefault();
                        const el = document.getElementById(id);
                        if (el) {
                          el.scrollIntoView({ behavior: "smooth", block: "start" });
                        }
                      }}
                      className="inline-flex h-full shrink-0 items-center whitespace-nowrap text-[11px] font-medium uppercase tracking-widest text-neutral-500 transition-colors hover:text-gray-900"
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
              <button
                type="button"
                onClick={() => scrollSectionNav("right")}
                aria-label="Scroll category navigation right"
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center bg-transparent text-neutral-700 transition-colors hover:text-orange-500"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

            {/* Custom banner under nav bar */}
            <div className="relative w-full overflow-hidden mb-8 bg-[#0a0a1a]" style={{ display: isResultsMode ? 'none' : undefined, minHeight: '340px' }}>
              <AnimatePresence mode="sync" initial={false}>
                {heroBannerIndex === 0 ? (
                  <motion.section
                    key="banner-liquid"
                    initial={{ x: '100%' }}
                    animate={{ x: 0 }}
                    exit={{ x: '-100%' }}
                    transition={{ duration: 0.6, ease: 'easeInOut' }}
                    className="absolute inset-0 overflow-hidden"
                  >
                    <div className="absolute inset-0">
                      <div className="absolute inset-0 bg-red-950" />
                      <div className="absolute inset-0 bg-black/30" />
                    </div>
                    
                    <div className="relative z-10 flex h-full w-full flex-col justify-center px-6 md:flex-row md:items-center md:justify-between md:px-16 lg:px-24">
                      <div className="flex flex-col items-start text-left md:max-w-xl">
                        <TextType
                          as="h1"
                          text="Shop, Compete, Win"
                          typingSpeed={38}
                          deletingSpeed={26}
                          initialDelay={120}
                          loop={false}
                          showCursor={false}
                          className="text-2xl md:text-3xl font-medium text-white max-w-2xl"
                        />
                        <div className="h-[3px] w-32 my-1 bg-gradient-to-r from-white to-transparent"></div>
                        <p className="max-w-xl text-sm md:text-base text-white/90 leading-relaxed">
                          New Feuds are created every week. Browse through the vast diversity of winnable items. Train yourself at the game upon registration to a Feud. Check the leaderboard frequently. <span className="font-bold text-orange-400">Beat the champion, be the champion !</span>
                        </p>
                      </div>

                      <div className="mt-8 flex md:mt-0 pb-4 md:pb-0 items-center justify-center">
                        <motion.div
                          initial={{ opacity: 0, y: 15 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ duration: 0.5, delay: 0.2, ease: 'easeOut' }}
                          className="relative overflow-hidden rounded-2xl border border-white/10 shadow-xl w-[260px] h-[160px] sm:w-[320px] sm:h-[200px] md:w-[380px] md:h-[240px] lg:w-[440px] lg:h-[280px]"
                        >
                          <img
                            src="https://images.pexels.com/photos/5632402/pexels-photo-5632402.jpeg?auto=compress&cs=tinysrgb&w=1200"
                            alt=""
                            className="h-full w-full object-cover"
                          />
                          <div className="absolute inset-0 bg-black/10"></div>
                        </motion.div>
                      </div>
                    </div>
                  </motion.section>
                ) : heroBannerIndex === 1 ? (
                  <motion.section
                    key="banner-image"
                    initial={{ x: '100%' }}
                    animate={{ x: 0 }}
                    exit={{ x: '-100%' }}
                    transition={{ duration: 0.6, ease: 'easeInOut' }}
                    className="absolute inset-0 overflow-hidden bg-[url('https://raw.githubusercontent.com/prebuiltui/prebuiltui/main/assets/banners/image-2.png')] bg-cover bg-center bg-no-repeat"
                  >
                    <div className="absolute inset-0 bg-black/40" />
                    <div className="relative z-10 flex h-full w-full flex-col justify-center px-6 md:flex-row md:items-center md:justify-between md:px-16 lg:px-24">
                      
                      {/* Left Side: Original Text & Effects */}
                      <div className="flex flex-col items-start text-left md:max-w-xl">
                        <TextType
                          as="h1"
                          text={bannerCopy.primaryTitle}
                          typingSpeed={38}
                          deletingSpeed={26}
                          initialDelay={120}
                          loop={false}
                          showCursor={false}
                          className="text-2xl md:text-3xl font-medium text-white max-w-2xl"
                        />
                        <div className="h-[3px] w-32 my-1 bg-gradient-to-r from-white to-transparent"></div>
                        <p className="text-sm md:text-base text-white max-w-xl">
                          {bannerCopy.primaryBody}
                        </p>
                      </div>

                      {/* Right Side: Well Organized Pictures */}
                      <div className="mt-8 flex flex-row items-center justify-center gap-4 md:mt-0 pb-4 md:pb-0">
                        {MARKETPLACE_SECOND_BANNER_ITEMS.map((item, index) => (
                          <motion.div
                            key={item.label}
                            initial={{ opacity: 0, y: 15 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.5, delay: 0.2 + index * 0.1, ease: 'easeOut' }}
                            className="relative overflow-hidden rounded-2xl border border-white/10 shadow-xl w-[100px] h-[140px] sm:w-[130px] sm:h-[180px] md:w-[160px] md:h-[220px]"
                          >
                            <img
                              src={item.src}
                              alt=""
                              className="h-full w-full object-cover"
                            />
                            {/* Empty overlay to retain a slight premium darkened aesthetic, no text */}
                            <div className="absolute inset-0 bg-black/10"></div>
                          </motion.div>
                        ))}
                      </div>

                    </div>
                  </motion.section>
                ) : (
                  <motion.section
                    key="banner-welcome"
                    initial={{ x: '100%' }}
                    animate={{ x: 0 }}
                    exit={{ x: '-100%' }}
                    transition={{ duration: 0.6, ease: 'easeInOut' }}
                    className="absolute inset-0 overflow-hidden"
                    style={{ backgroundColor: '#ffefe8' }}
                  >
                    <div className="absolute inset-0 z-0 pointer-events-none overflow-hidden flex justify-end">
                      <img 
                        src="/images/hero-products/pexels-kevin-malik-8762737.jpg" 
                        alt="Referral banner" 
                        className="h-full w-[130%] max-w-none sm:w-full md:w-[80%] lg:w-[65%] object-cover object-[80%_center] sm:object-[center_35%]"
                        style={{
                          WebkitMaskImage: 'linear-gradient(to right, transparent 0%, transparent 20%, rgba(0,0,0,1) 50%)',
                          maskImage: 'linear-gradient(to right, transparent 0%, transparent 20%, rgba(0,0,0,1) 50%)'
                        }}
                      />
                    </div>
                    
                    <div className="relative z-10 w-full h-full flex items-center px-5 sm:px-8 md:px-16 lg:px-24">
                      <div className="w-full sm:w-[90%] md:w-[70%] lg:w-[50%] h-full flex flex-col justify-center items-start">
                        <div className="flex flex-col items-start text-left md:max-w-xl">
                          <TextType
                            as="h1"
                            text={bannerCopy.referralTitle}
                            typingSpeed={38}
                            deletingSpeed={26}
                            initialDelay={120}
                            loop={false}
                            showCursor={false}
                            className="text-[28px] sm:text-3xl md:text-4xl font-medium text-gray-900 max-w-2xl leading-tight"
                          />
                          <div className="h-[3px] w-24 sm:w-32 my-2 bg-gradient-to-r from-orange-500 to-transparent"></div>
                          <p className="max-w-xl text-sm md:text-base text-gray-700">
                            {bannerCopy.referralBody}
                          </p>
                          <div className="relative mt-5">
                            <motion.button
                              type="button"
                              onClick={handleReferralLearnMore}
                              animate={referralButtonStatus}
                              variants={referralButtonVariants}
                              className={cn(
                                "group relative grid min-w-[168px] overflow-hidden rounded-full px-6 py-2.5 transition-shadow duration-200",
                                referralButtonStatus === "idle"
                                  ? "shadow-[0_1000px_0_0_rgba(243,244,246,1)_inset,0_10px_30px_rgba(15,23,42,0.08)]"
                                  : "shadow-[0_18px_36px_rgba(15,23,42,0.16)]"
                              )}
                              whileHover={referralButtonStatus === "idle" ? { scale: 1.05 } : {}}
                              whileTap={referralButtonStatus === "idle" ? { scale: 0.96 } : {}}
                              aria-label={bannerCopy.referralLearnMore || MARKETPLACE_BANNER_TEXT.en.referralLearnMore}
                            >
                              <AnimatePresence>
                                {referralButtonStatus === "idle" && (
                                  <motion.span
                                    initial={{ opacity: 0.4, x: "-135%" }}
                                    animate={{ opacity: [0.25, 0.6, 0.25], x: ["-135%", "135%"] }}
                                    exit={{ opacity: 0 }}
                                    transition={{ duration: 1.9, repeat: Number.POSITIVE_INFINITY, ease: "linear" }}
                                    className="pointer-events-none absolute inset-y-0 left-0 w-1/2 -skew-x-12 bg-gradient-to-r from-transparent via-white/80 to-transparent"
                                  />
                                )}
                              </AnimatePresence>
                              <span
                                className={cn(
                                  "absolute inset-px rounded-full transition-colors duration-200",
                                  referralButtonStatus === "idle" ? "bg-neutral-100 group-hover:bg-neutral-200" : "bg-transparent"
                                )}
                              />
                              <span className="relative z-10 flex items-center justify-center gap-2 text-sm font-semibold uppercase tracking-[0.18em]">
                                <AnimatePresence mode="wait">
                                  {referralButtonStatus === "saving" && (
                                    <motion.span
                                      key="saving-icon"
                                      initial={{ opacity: 0, rotate: 0 }}
                                      animate={{ opacity: 1, rotate: 360 }}
                                      exit={{ opacity: 0 }}
                                      transition={{
                                        duration: 0.3,
                                        rotate: { repeat: Number.POSITIVE_INFINITY, duration: 0.9, ease: "linear" },
                                      }}
                                    >
                                      <Loader2 className="h-4 w-4" />
                                    </motion.span>
                                  )}
                                  {referralButtonStatus === "saved" && (
                                    <motion.span
                                      key="saved-icon"
                                      initial={{ opacity: 0, scale: 0.5 }}
                                      animate={{ opacity: 1, scale: 1 }}
                                      exit={{ opacity: 0 }}
                                    >
                                      <Check className="h-4 w-4" />
                                    </motion.span>
                                  )}
                                </AnimatePresence>
                                <AnimatePresence mode="wait" initial={false}>
                                  <motion.span
                                    key={referralButtonStatus}
                                    initial={{ opacity: 0, y: 8 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0, y: -8 }}
                                    transition={{ duration: 0.18 }}
                                  >
                                    {referralButtonStatus === "idle"
                                      ? (bannerCopy.referralLearnMore || MARKETPLACE_BANNER_TEXT.en.referralLearnMore)
                                      : referralButtonStatus === "saving"
                                        ? "Opening..."
                                        : "Opened"}
                                  </motion.span>
                                </AnimatePresence>
                              </span>
                            </motion.button>
                            <AnimatePresence>
                              {referralButtonSparkle && (
                                <motion.div
                                  className="absolute -right-2 -top-2"
                                  initial="initial"
                                  animate="animate"
                                  exit="exit"
                                  variants={referralSparkleVariants}
                                >
                                  <Sparkles className="h-6 w-6 text-amber-400" />
                                </motion.div>
                              )}
                            </AnimatePresence>
                          </div>
                        </div>
                      </div>
                    </div>
                  </motion.section>
                )}
              </AnimatePresence>

              {/* Banner Details Navigation Controls */}
              <div className="absolute bottom-2 left-1/2 z-20 flex -translate-x-1/2 items-center gap-1.5 sm:bottom-5 sm:gap-3">
                <button 
                  onClick={() => setHeroBannerIndex((prev) => prev === 0 ? 2 : prev - 1)}
                  className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-white/10 bg-black/10 text-white/90 opacity-80 transition-all hover:bg-black/30 hover:opacity-100 group sm:h-9 sm:w-9"
                  aria-label="Previous banner"
                >
                  <ChevronLeft className="h-3.5 w-3.5 transition-transform group-hover:-translate-x-0.5 sm:h-4 sm:w-4 md:h-5 md:w-5" />
                </button>
                
                <div className="flex items-center gap-1 rounded-full bg-black/10 px-1.5 py-1 backdrop-blur-sm sm:gap-2 sm:border sm:border-white/10 sm:bg-black/15 sm:px-2">
                  {[0, 1, 2].map((idx) => (
                    <button
                      key={idx}
                      onClick={() => setHeroBannerIndex(idx)}
                      aria-label={`Go to banner ${idx + 1}`}
                      className={`rounded-full transition-all duration-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/70 focus-visible:ring-offset-0 ${
                        heroBannerIndex === idx 
                          ? "h-1 w-3 bg-white/90 shadow-[0_0_4px_rgba(255,255,255,0.28)] sm:h-1.5 sm:w-6" 
                          : "h-1 w-1 bg-white/45 hover:bg-white/70 sm:h-1.5 sm:w-1.5"
                      }`}
                    />
                  ))}
                </div>

                <button 
                  onClick={() => setHeroBannerIndex((prev) => (prev + 1) % 3)}
                  className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-white/10 bg-black/10 text-white/90 opacity-80 transition-all hover:bg-black/30 hover:opacity-100 group sm:h-9 sm:w-9"
                  aria-label="Next banner"
                >
                  <ChevronRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 sm:h-4 sm:w-4 md:h-5 md:w-5" />
                </button>
              </div>
            </div>



          <div className="w-full flex-1">
            {isResultsMode ? (
              <div className="mx-auto w-full max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8">
                <nav className="mb-4 flex items-center gap-1.5 text-sm text-neutral-500">
                  <button type="button" onClick={handleMarketplaceLogoClick} className="hover:text-orange-500 transition-colors">Home</button>
                  <ChevronRight className="h-3.5 w-3.5 shrink-0" />
                  {isSectionMode ? (
                    <><span>Section</span><ChevronRight className="h-3.5 w-3.5 shrink-0 mx-0.5" /><span className="truncate font-medium text-gray-900 max-w-[280px]">{selectedSectionMeta?.title || "Section"}</span></>
                  ) : debouncedSearch ? (
                    <><span>Search</span><ChevronRight className="h-3.5 w-3.5 shrink-0 mx-0.5" /><span className="truncate font-medium text-gray-900 max-w-[280px]">&ldquo;{debouncedSearch}&rdquo;</span></>
                  ) : (
                    <span className="font-medium text-gray-900">Browse</span>
                  )}
                </nav>
                <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
                  <div>
                    <h1 className="text-3xl font-bold tracking-tight text-gray-900">
                      {isSectionMode
                        ? <>{selectedSectionMeta?.title || "Section"}</>
                        : debouncedSearch
                          ? <>Results for <span className="text-orange-500">&ldquo;{debouncedSearch}&rdquo;</span></>
                          : "All Listings"}
                    </h1>
                    <p className="mt-1.5 text-sm text-neutral-500">
                      {loading ? "Searching…" : `${pagination.total.toLocaleString()} listing${pagination.total !== 1 ? "s" : ""} found`}
                    </p>
                  </div>
                  <button type="button" onClick={isSectionMode ? handleMarketplaceLogoClick : clear} className="inline-flex items-center gap-1.5 rounded-full bg-neutral-100 px-4 py-2 text-sm font-medium text-neutral-600 transition-all hover:bg-neutral-200 hover:text-orange-500">
                    <X className="h-3.5 w-3.5" /> {isSectionMode ? "Back to marketplace" : "Clear search"}
                  </button>
                </div>
                <div className="grid gap-6 lg:grid-cols-[280px_1fr]">
                  <aside className="hidden lg:block">
                    <div className="sticky top-24">{renderFilters()}</div>
                  </aside>
                  <div className="space-y-5">
                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-neutral-50 border border-neutral-100 p-4">
                      <div className="flex flex-wrap items-center gap-2">
                        <button type="button" onClick={() => setMobileFiltersOpen(true)} className="inline-flex items-center gap-2 rounded-full border-none bg-white px-3 py-2 text-[11px] font-bold uppercase tracking-widest text-neutral-700 lg:hidden"><SlidersHorizontal className="h-3.5 w-3.5" />{t("filters")}</button>
                        {Object.entries(filters).filter(([, v]) => v !== "").map(([k, v]) => (
                          <span key={k} className="inline-flex items-center gap-1 rounded-full bg-orange-50 px-2.5 py-1 text-[11px] font-medium text-orange-700">
                            {v}<button type="button" onClick={() => setFilter(k, "")} className="ml-0.5 rounded-full hover:bg-orange-100 p-0.5"><X className="h-3 w-3" /></button>
                          </span>
                        ))}
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] uppercase tracking-widest text-neutral-500">{t("sort")}</span>
                        <select value={sort} onChange={(e) => { setSort(e.target.value); setPage(1); }} className="rounded-lg border border-neutral-200 bg-white px-3 py-2 text-sm text-neutral-900 focus:outline-none">{SORTS.map(([v, l]) => <option key={v} value={v}>{t(l)}</option>)}</select>
                      </div>
                    </div>
                    {error && !loading && <ErrorAlert error={error} />}
                    {loading ? (
                      <div className={cn("grid gap-5", debouncedSearch ? "grid-cols-1" : "grid-cols-1 sm:grid-cols-2 xl:grid-cols-3") }>
                        {Array.from({ length: 12 }).map((_, i) => (
                          <div key={`sk-${i}`} className="overflow-hidden rounded-xl border border-neutral-100 bg-white">
                            <div className="aspect-[4/3] animate-pulse bg-neutral-200" />
                            <div className="space-y-3 p-4"><div className="h-4 w-2/5 animate-pulse rounded bg-neutral-200" /><div className="h-5 w-4/5 animate-pulse rounded bg-neutral-200" /><div className="h-20 animate-pulse rounded bg-neutral-200" /></div>
                          </div>
                        ))}
                      </div>
                    ) : items.length === 0 ? (
                      <div className="rounded-xl border border-neutral-100 bg-white px-6 py-24 text-center">
                        <Search className="mx-auto mb-4 h-10 w-10 text-neutral-300" />
                        <div className="text-xl font-light text-gray-900">{t("noFeudsMatch")}</div>
                        <p className="mx-auto mt-2 max-w-xl text-sm text-neutral-600">{t("noFeudsHint")}</p>
                        <button type="button" onClick={isSectionMode ? clear : handleMarketplaceLogoClick} className="mt-6 inline-flex items-center gap-1.5 rounded-full bg-orange-500 px-6 py-2.5 text-sm font-bold uppercase tracking-widest text-white hover:bg-orange-600 transition-colors">Back to marketplace</button>
                      </div>
                    ) : debouncedSearch ? (
                      <div className="space-y-4">
                        {items.map((i) => <SearchResultCard key={i.id} item={i} now={now} copy={cardCopy} />)}
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
                        {items.map((i) => <Card key={i.id} item={i} now={now} copy={cardCopy} />)}
                      </div>
                    )}
                    {pagination.total > pagination.page_size && (
                      <div className="flex items-center justify-between rounded-xl border border-neutral-100 bg-white px-4 py-3">
                        <button type="button" disabled={page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))} className="inline-flex items-center gap-2 rounded-full border-none bg-white px-3 py-1.5 text-[11px] font-bold uppercase tracking-widest text-neutral-700 disabled:opacity-50"><ChevronLeft className="h-3.5 w-3.5" />{t("prev")}</button>
                        <div className="text-xs font-bold uppercase tracking-widest text-neutral-600">{t("pageOf", { page, total: totalPages })}</div>
                        <button type="button" disabled={page >= totalPages} onClick={() => setPage((p) => Math.min(totalPages, p + 1))} className="inline-flex items-center gap-2 rounded-full border-none bg-white px-3 py-1.5 text-[11px] font-bold uppercase tracking-widest text-neutral-700 disabled:opacity-50">{t("next")}<ChevronRight className="h-3.5 w-3.5" /></button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <>
              <section className="w-full px-4 sm:px-6 lg:px-8 max-w-[1440px] mx-auto">
  
                <div className="mt-8 rounded-2xl bg-white border border-neutral-100 p-5 sm:p-6">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h2 className="text-xl font-medium text-gray-900">{t("trendingWeekTitle")}</h2>
                      <p className="mt-1 text-sm text-neutral-600">{t("trendingWeekSubtitle")}</p>
                    </div>
                    <div className="rounded-full bg-neutral-100 px-3 py-1 text-[10px] font-medium uppercase tracking-widest text-neutral-600">
                      {t("trendingWeekTracked", { count: trendingFeuds.length })}
                    </div>
                  </div>
                  {trendingSlides.length === 0 ? (
                      <div className="mt-5 rounded-xl bg-neutral-50 px-4 py-8 text-center text-sm text-neutral-500">
                      {t("trendingWeekEmpty")}
                    </div>
                  ) : (
                    <div className="mt-5 space-y-3">
                      <AnimatePresence mode="wait" initial={false}>
                        <motion.div
                          key={`trending-slide-${trendingSlideIndex}`}
                          initial={{ opacity: 0, x: 24 }}
                          animate={{ opacity: 1, x: 0 }}
                          exit={{ opacity: 0, x: -24 }}
                          transition={{ duration: 0.45, ease: "easeInOut" }}
                          className="grid gap-3 md:grid-cols-3"
                        >
                          {activeTrendingSlide.map((item, slot) => (
                            <TrendingMiniCard
                              key={`trend-slide-${trendingSlideIndex}-${slot}-${item.id}`}
                              item={item}
                              rank={trendingRankById.get(item.id) || (slot + 1)}
                              now={now}
                              copy={cardCopy}
                            />
                          ))}
                        </motion.div>
                      </AnimatePresence>
                      {trendingSlides.length > 1 && (
                        <div className="flex items-center justify-center gap-1.5 pt-1">
                          {trendingSlides.map((_, idx) => (
                            <button
                              key={`trend-dot-${idx}`}
                              type="button"
                              onClick={() => setTrendingSlideIndex(idx)}
                              className="group flex items-center justify-center focus:outline-none"
                              aria-label={`Go to trending slide ${idx + 1}`}
                            >
                              <span className={`block h-1.5 rounded-full transition-all ${idx === trendingSlideIndex ? "w-6 bg-orange-500" : "w-2 bg-neutral-300 group-hover:bg-neutral-500"}`} />
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
                {personalCards.length > 0 && (
                  <div className="mt-8 rounded-2xl bg-white border border-neutral-100 p-5">
                    <div className="mb-4 text-xs font-bold uppercase tracking-widest text-neutral-600">{t("snapshotTitle")}</div>
                    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                      {personalCards.map((c) => (
                        <div key={c.key} className="rounded-xl bg-neutral-50 border border-neutral-100 px-4 py-3">
                          <div className="text-[10px] uppercase tracking-widest text-neutral-500">{c.label}</div>
                          <div className="mt-1 text-xl font-medium text-gray-900">{c.value}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </section>
  
              <section className="w-full space-y-12 px-4 pb-12 sm:px-6 lg:px-8 max-w-[1440px] mx-auto mt-6">
                {sectionsLoading ? <div className="py-12 text-center text-sm uppercase tracking-widest text-neutral-400">{t("loadingSections")}</div> : <>
                  <SectionRow id="section-ending-soon"    title={t("sectionEndingSoon")}        items={sections.ending_soon}              now={now} copy={cardCopy} href={getMarketplaceSectionPath("ending-soon")} />
                  <SectionRow id="section-newly-created"  title={t("sectionNewlyCreated")}      items={sections.newly_created}            now={now} copy={cardCopy} href={getMarketplaceSectionPath("newly-created")} />
                  <SectionRow id="section-competitive"    title={t("sectionMostCompetitive")}   items={sections.most_competitive}         now={now} copy={cardCopy} href={getMarketplaceSectionPath("most-competitive")} />
                  <SectionRow id="section-high-value"     title={t("sectionHighValueItems")}    items={sections.high_value}               now={now} copy={cardCopy} href={getMarketplaceSectionPath("high-value")} />
                  <SectionRow id="section-low-cost"       title={t("sectionLowBuyAttemptCost")} items={sections.low_buy_attempt_cost}     now={now} copy={cardCopy} href={getMarketplaceSectionPath("low-buy-attempt-cost")} />
                  <SectionRow id="section-ships-country"  title={t("sectionShipsFromCountry")} items={sections.ships_from_user_country} now={now} copy={cardCopy} href={getMarketplaceSectionPath("ships-from-country")} />
                  {categorySectionGroups.map((group) => (
                    <SectionRow
                      key={group.category}
                      id={getCategorySectionId(group.category)}
                      title={localizeCategory(group.category, language)}
                      items={group.items}
                      now={now}
                      copy={cardCopy}
                      href={getMarketplaceSectionPath(getCategorySectionSlug(group.category))}
                      showWhenEmpty
                    />
                  ))}
                </>
                }
              </section>
            </>
            )}
          </div>
  
          <AnimatePresence>{mobileFiltersOpen && <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[90] bg-black/50 backdrop-blur-sm lg:hidden" onClick={() => setMobileFiltersOpen(false)}><motion.div initial={{ x: "100%" }} animate={{ x: 0 }} exit={{ x: "100%" }} transition={{ type: "spring", stiffness: 280, damping: 28 }} className="absolute right-0 top-0 h-full w-[92%] max-w-sm overflow-y-auto border-l border-black/10 bg-[#f7f8fa] p-4" onClick={(e) => e.stopPropagation()}>{renderFilters(() => setMobileFiltersOpen(false))}</motion.div></motion.div>}</AnimatePresence>
            <AnimatePresence>
              {referralModalOpen && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="fixed inset-0 z-[100] bg-black/80 p-4 backdrop-blur-sm"
                  onClick={() => setReferralModalOpen(false)}
                >
                  <motion.div
                    initial={{ opacity: 0, y: 24, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 16, scale: 0.98 }}
                    transition={{ duration: 0.2, ease: "easeOut" }}
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="referral-modal-title"
                    className="mx-auto mt-10 w-full max-w-2xl rounded-[28px] bg-white shadow-[0_30px_80px_rgba(0,0,0,0.35)] sm:mt-16"
                    onClick={(event) => event.stopPropagation()}
                  >
                    <div className="flex items-start justify-between gap-4 px-6 pb-3 pt-6 sm:px-12 sm:pb-4 sm:pt-10">
                      <div>
                        <h2 id="referral-modal-title" className="text-2xl font-medium uppercase tracking-[0.08em] text-neutral-800 sm:text-[2rem]">
                          {REFERRAL_MODAL_COPY.title}
                        </h2>
                      </div>
                      <button
                        type="button"
                        onClick={() => setReferralModalOpen(false)}
                        className="inline-flex h-10 w-10 items-center justify-center rounded-full text-neutral-500 transition-colors hover:bg-neutral-100 hover:text-neutral-800"
                        aria-label="Close referral details"
                      >
                        <X className="h-6 w-6" />
                      </button>
                    </div>

                    <div className="max-h-[70vh] overflow-y-auto px-6 pb-8 sm:px-12 sm:pb-10">
                      <p className="max-w-[42rem] text-lg leading-8 text-neutral-600">
                        {REFERRAL_MODAL_COPY.intro}
                      </p>

                      <div className="mt-8 space-y-7">
                        {REFERRAL_MODAL_COPY.steps.map((step) => (
                          <div key={step.title} className="border-l-2 border-orange-500 pl-4 sm:pl-5">
                            <h3 className="text-xl font-semibold text-neutral-900">{step.title}</h3>
                            <p className="mt-2 text-lg leading-8 text-neutral-600">{step.body}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  </motion.div>
                </motion.div>
              )}
            </AnimatePresence>
          <AnimatePresence>{activity && <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 12 }} className="fixed bottom-5 right-5 z-[95] max-w-sm rounded-2xl bg-white/95 px-4 py-3 shadow-sm backdrop-blur-sm"><div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-widest text-neutral-700"><Sparkles className="h-3.5 w-3.5 text-emerald-600" />{t("newBestTime")}</div><div className="mt-1 text-sm text-neutral-800">{activity}</div></motion.div>}</AnimatePresence>
          </div>
          )}
        </main>
        
        {/* Footer */}
        <Footer
          logo={<img src="/favicon.ico" alt="FEUD" className="h-8 w-auto opacity-90" />}
          brandName=""
          socialLinks={[]}
          mainLinks={[
            { href: "/create-feud", label: t("createFeud") },
          ]}
          legalLinks={[
            { href: "/disclaimer", label: t("footerTerms") },
          ]}
          copyright={{
            text: t("footerCopyright", { year: new Date().getFullYear() }),
            license: t("footerTagline"),
          }}
        />

      </div>
  );
}

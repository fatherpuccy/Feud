import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ChevronDown, ChevronRight, Globe2, MapPin, User } from "lucide-react";
import { SearchBar } from "../components/SearchBar";
import { useAuth } from "../hooks/useAuth";
import { getStoredAppLanguage, languageDirection, setStoredAppLanguage } from "../lib/appLanguage";

const LANGUAGE_OPTIONS = [
  { value: "en", label: "EN" },
  { value: "fr", label: "FR" },
  { value: "es", label: "ES" },
  { value: "pt", label: "PT" },
  { value: "de", label: "DE" },
  { value: "it", label: "IT" },
  { value: "zh", label: "ZH" },
  { value: "ja", label: "JP" },
  { value: "ar", label: "AR" },
];

const REFERRAL_TEXT = {
  en: {
    deliverTo: "Deliver to",
    compete: "Compete",
    searchPlaceholder: "Search for a prize to compete for...",
    searchBtn: "Search",
    home: "Home",
    referral: "Referral",
    learnMore: "Learn more",
    title: "How Our Referral System Works",
    steps: [
      { title: "1. Share Your Referral Code", body: "Once registered, you receive a unique referral code displayed in your player profile. Share this code with your friends so they can use it during registration." },
      { title: "2. They Register with Your Code", body: "Your friends enter your referral code in the \"Are you being referred?\" field when creating their account." },
      { title: "3. They Buy Their First Attempt", body: "After registration, they need to purchase their first attempt to trigger the referral reward. This is the key step that activates the reward system." },
      { title: "4. You Get Rewarded", body: "You (the referrer) automatically receive 1 free attempt as a token of our appreciation for bringing new players into the community." },
    ],
    noteLabel: "Important Note:",
    noteBody: "This way, everyone wins. You help grow the community while earning rewards, and your friends get bonus attempts to enjoy the Feud experience. The free attempt is only released after the referred player buys their first attempt.",
  },
  fr: {
    deliverTo: "Livrer au",
    compete: "Participer",
    searchPlaceholder: "Rechercher un lot pour lequel participer...",
    searchBtn: "Rechercher",
    home: "Accueil",
    referral: "Parrainage",
    learnMore: "En savoir plus",
    title: "Comment fonctionne notre systeme de parrainage",
    steps: [
      { title: "1. Partagez votre code de parrainage", body: "Une fois inscrit, vous recevez un code de parrainage unique affiche dans votre profil. Partagez ce code avec vos amis pour qu'ils l'utilisent lors de leur inscription." },
      { title: "2. Ils s'inscrivent avec votre code", body: "Vos amis saisissent votre code de parrainage dans le champ \"Etes-vous parraine ?\" lors de la creation de leur compte." },
      { title: "3. Ils achevent leur premiere tentative", body: "Apres l'inscription, ils doivent acheter leur premiere tentative pour declencher la recompense. C'est l'etape cle qui active le systeme de recompense." },
      { title: "4. Vous etes recompense", body: "Vous recevez automatiquement 1 tentative gratuite en remerciement pour avoir fait grandir la communaute." },
    ],
    noteLabel: "Remarque importante :",
    noteBody: "Ainsi, tout le monde y gagne. Vous aidez a faire grandir la communaute tout en gagnant des recompenses, et vos amis obtiennent des tentatives bonus pour profiter de l'experience Feud.",
  },
  es: {
    deliverTo: "Entregar a",
    compete: "Competir",
    searchPlaceholder: "Busca un premio para competir...",
    searchBtn: "Buscar",
    home: "Inicio",
    referral: "Referidos",
    learnMore: "Mas informacion",
    title: "Como funciona nuestro sistema de referidos",
    steps: [
      { title: "1. Comparte tu codigo", body: "Una vez registrado, recibiras un codigo de referido unico en tu perfil. Compartelo con tus amigos para que lo usen al registrarse." },
      { title: "2. Se registran con tu codigo", body: "Tus amigos introducen tu codigo en el campo \"Te ha referido alguien?\" al crear su cuenta." },
      { title: "3. Compran su primer intento", body: "Despues del registro, deben comprar su primer intento para activar el sistema de recompensas." },
      { title: "4. Recibes tu recompensa", body: "Recibes automaticamente 1 intento gratis como muestra de nuestro agradecimiento por hacer crecer la comunidad." },
    ],
    noteLabel: "Nota importante:",
    noteBody: "De esta manera, todos ganan. Ayudas a hacer crecer la comunidad mientras obtienes recompensas, y tus amigos reciben intentos extra para disfrutar de la experiencia Feud.",
  },
  pt: {
    deliverTo: "Entregar em",
    compete: "Competir",
    searchPlaceholder: "Pesquise um prêmio para competir...",
    searchBtn: "Pesquisar",
    home: "Inicio",
    referral: "Indicacao",
    learnMore: "Saiba mais",
    title: "Como funciona nosso sistema de indicacao",
    steps: [
      { title: "1. Compartilhe seu codigo", body: "Apos o registro, voce recebe um codigo de indicacao unico exibido em seu perfil." },
      { title: "2. Eles se registram com seu codigo", body: "Seus amigos inserem seu codigo no campo \"Foi indicado?\" ao criar a conta." },
      { title: "3. Eles compram sua primeira tentativa", body: "Apos o registro, eles precisam comprar a primeira tentativa para acionar a recompensa de indicacao." },
      { title: "4. Voce e recompensado", body: "Voce recebe automaticamente 1 tentativa gratis como agradecimento por trazer novos jogadores para a comunidade." },
    ],
    noteLabel: "Aviso importante:",
    noteBody: "Dessa forma, todos ganham. Voce ajuda a expandir a comunidade enquanto ganha recompensas, e seus amigos recebem tentativas bonus para aproveitar a experiencia Feud.",
  },
  de: {
    deliverTo: "Liefern nach",
    compete: "Antreten",
    searchPlaceholder: "Suche nach einem Preis zum Antreten...",
    searchBtn: "Suche",
    home: "Startseite",
    referral: "Empfehlung",
    learnMore: "Mehr erfahren",
    title: "Wie unser Empfehlungssystem funktioniert",
    steps: [
      { title: "1. Teilen Sie Ihren Empfehlungscode", body: "Nach der Registrierung erhalten Sie einen einzigartigen Empfehlungscode. Teilen Sie diesen Code mit Ihren Freunden." },
      { title: "2. Sie registrieren sich mit Ihrem Code", body: "Ihre Freunde geben Ihren Code bei der Registrierung in das Feld \"Wurden Sie geworben?\" ein." },
      { title: "3. Sie kaufen ihren ersten Versuch", body: "Nach der Registrierung mussen sie ihren ersten Versuch kaufen, um die Belohnung auszulosen." },
      { title: "4. Sie werden belohnt", body: "Sie erhalten automatisch 1 kostenlosen Versuch als Dankeschon fur die Erweiterung der Community." },
    ],
    noteLabel: "Wichtiger Hinweis:",
    noteBody: "So gewinnen alle. Sie helfen beim Aufbau der Community und verdienen Belohnungen, und Ihre Freunde erhalten Bonusversuche fur das Feud-Erlebnis.",
  },
  it: {
    deliverTo: "Spedisci in",
    compete: "Competi",
    searchPlaceholder: "Cerca un premio per cui competere...",
    searchBtn: "Cerca",
    home: "Home",
    referral: "Invita amici",
    learnMore: "Scopri di piu",
    title: "Come funziona il nostro sistema di inviti",
    steps: [
      { title: "1. Condividi il tuo codice", body: "Una volta registrato, riceverai un codice unico visibile nel tuo profilo. Condividilo con i tuoi amici." },
      { title: "2. Si registrano con il tuo codice", body: "I tuoi amici inseriscono il tuo codice di invito nel campo \"Sei stato invitato?\" durante la creazione dell'account." },
      { title: "3. Comprano il loro primo tentativo", body: "Dopo la registrazione, devono acquistare il loro primo tentativo per attivare il sistema di ricompense." },
      { title: "4. Ricevi la ricompensa", body: "Ricevi automaticamente 1 tentativo gratuito per ringraziarti di aver fatto crescere la community." },
    ],
    noteLabel: "Nota importante:",
    noteBody: "In questo modo, vincono tutti. Aiuti a far crescere la community guadagnando ricompense, e i tuoi amici ottengono tentativi bonus per l'esperienza Feud.",
  },
  zh: {
    deliverTo: "\u9001\u81f3",
    compete: "\u7ade\u4e89",
    searchPlaceholder: "\u641c\u7d22\u8981\u7ade\u4e89\u7684\u5956\u54c1...",
    searchBtn: "\u641c\u7d22",
    home: "\u9996\u9875",
    referral: "\u63a8\u8350",
    learnMore: "\u4e86\u89e3\u66f4\u591a",
    title: "\u6211\u4eec\u7684\u63a8\u8350\u7cfb\u7edf\u5982\u4f55\u8fd0\u4f5c",
    steps: [
      { title: "1. \u5206\u4eab\u60a8\u7684\u63a8\u8350\u7801", body: "\u6ce8\u518c\u540e\uff0c\u60a8\u7684\u73a9\u5bb6\u4e3b\u9875\u4e2d\u4f1a\u663e\u793a\u552f\u4e00\u7684\u63a8\u8350\u7801\u3002\u5c06\u6b64\u4ee3\u7801\u4e0e\u670b\u53cb\u5206\u4eab\uff0c\u4ee5\u4f7f\u4ed6\u4eec\u5728\u6ce8\u518c\u65f6\u4f7f\u7528\u3002" },
      { title: "2. \u4ed6\u4eec\u4f7f\u7528\u60a8\u7684\u4ee3\u7801\u6ce8\u518c", body: "\u60a8\u7684\u670b\u53cb\u5728\u521b\u5efa\u5e10\u6237\u65f6\u5728\u201c\u662f\u5426\u88ab\u63a8\u8350\uff1f\u201d\u5b57\u6bb5\u4e2d\u8f93\u5165\u60a8\u7684\u63a8\u8350\u7801\u3002" },
      { title: "3. \u4ed6\u4eec\u8d2d\u4e70\u7b2c\u4e00\u6b21\u5c1d\u8bd5", body: "\u6ce8\u518c\u540e\uff0c\u4ed6\u4eec\u9700\u8981\u8d2d\u4e70\u7b2c\u4e00\u6b21\u5c1d\u8bd5\u6765\u89e6\u53d1\u63a8\u8350\u5956\u52b1\u3002\u8fd9\u662f\u6fc0\u6d3b\u5956\u52b1\u7cfb\u7edf\u7684\u5173\u952e\u6b65\u9aa4\u3002" },
      { title: "4. \u60a8\u83b7\u5f97\u5956\u52b1", body: "\u60a8\uff08\u63a8\u8350\u4eba\uff09\u5c06\u81ea\u52a8\u83b7\u5f97 1 \u6b21\u514d\u8d39\u5c1d\u8bd5\uff0c\u4ee5\u611f\u8c22\u60a8\u4e3a\u793e\u533a\u5f15\u5165\u65b0\u73a9\u5bb6\u3002" },
    ],
    noteLabel: "\u91cd\u8981\u63d0\u793a\uff1a",
    noteBody: "\u8fd9\u6837\u5927\u5bb6\u53cc\u8d62\u3002\u60a8\u5728\u8d5a\u53d6\u5956\u52b1\u7684\u540c\u65f6\u5e2e\u52a9\u58ee\u5927\u793e\u533a\uff0c\u800c\u60a8\u7684\u670b\u53cb\u83b7\u5f97\u989d\u5916\u5c1d\u8bd5\u6b21\u6570\u4ee5\u4eab\u53d7 Feud \u4f53\u9a8c\u3002",
  },
  ja: {
    deliverTo: "\u304a\u5c4a\u3051\u5148",
    compete: "\u7af6\u3046",
    searchPlaceholder: "\u7af6\u3044\u5408\u3046\u8cde\u54c1\u3092\u691c\u7d22...",
    searchBtn: "\u691c\u7d22",
    home: "\u30db\u30fc\u30e0",
    referral: "\u7d39\u4ecb",
    learnMore: "\u8a73\u7d30\u3092\u898b\u308b",
    title: "\u7d39\u4ecb\u30b7\u30b9\u30c6\u30e0\u306e\u4ed5\u7d44\u307f",
    steps: [
      { title: "1. \u7d39\u4ecb\u30b3\u30fc\u30c9\u3092\u30b7\u30a7\u30a2", body: "\u767b\u9332\u3059\u308b\u3068\u3001\u30d7\u30ed\u30d5\u30a3\u30fc\u30eb\u306b\u56fa\u6709\u306e\u7d39\u4ecb\u30b3\u30fc\u30c9\u304c\u8868\u793a\u3055\u308c\u307e\u3059\u3002\u767b\u9332\u6642\u306b\u4f7f\u7528\u3067\u304d\u308b\u3088\u3046\u3001\u53cb\u4eba\u306b\u30b7\u30a7\u30a2\u3057\u3066\u304f\u3060\u3055\u3044\u3002" },
      { title: "2. \u30b3\u30fc\u30c9\u3092\u4f7f\u3063\u3066\u767b\u9332", body: "\u53cb\u4eba\u306f\u30a2\u30ab\u30a6\u30f3\u30c8\u4f5c\u6210\u6642\u306b\u300c\u7d39\u4ecb\u3055\u308c\u307e\u3057\u305f\u304b\uff1f\u300d\u30d5\u30a3\u30fc\u30eb\u30c9\u306b\u3042\u306a\u305f\u306e\u7d39\u4ecb\u30b3\u30fc\u30c9\u3092\u5165\u529b\u3057\u307e\u3059\u3002" },
      { title: "3. \u521d\u56de\u8a66\u884c\u3092\u8cfc\u5165", body: "\u767b\u9332\u5f8c\u3001\u521d\u56de\u8a66\u884c\u3092\u8cfc\u5165\u3059\u308b\u5fc5\u8981\u304c\u3042\u308a\u307e\u3059\u3002\u3053\u308c\u304c\u7d39\u4ecb\u5831\u916c\u3092\u767a\u52d5\u3059\u308b\u91cd\u8981\u306a\u30b9\u30c6\u30c3\u30d7\u3067\u3059\u3002" },
      { title: "4. \u5831\u916c\u306e\u7372\u5f97", body: "\u3042\u306a\u305f\uff08\u7d39\u4ecb\u8005\uff09\u306f\u3001\u65b0\u3057\u3044\u30d7\u30ec\u30a4\u30e4\u30fc\u3092\u30b3\u30df\u30e5\u30cb\u30c6\u30a3\u306b\u62db\u5f85\u3057\u305f\u304a\u793c\u3068\u3057\u3066\u3001\u81ea\u52d5\u7684\u306b 1 \u56de\u306e\u7121\u6599\u8a66\u884c\u3092\u7372\u5f97\u3057\u307e\u3059\u3002" },
    ],
    noteLabel: "\u91cd\u8981\u306a\u6ce8\u610f\u4e8b\u9805\uff1a",
    noteBody: "\u3053\u306e\u3088\u3046\u306b\u3057\u3066\u3001\u5168\u54e1\u304c\u30e1\u30ea\u30c3\u30c8\u3092\u5f97\u3089\u308c\u307e\u3059\u3002\u3042\u306a\u305f\u306f\u5831\u916c\u3092\u7372\u3066\u306a\u304c\u3089\u30b3\u30df\u30e5\u30cb\u30c6\u30a3\u306e\u6210\u9577\u3092\u52a9\u3051\u3001\u53cb\u4eba\u306f Feud \u4f53\u9a13\u3092\u697d\u3057\u3080\u305f\u3081\u306e\u30dc\u30fc\u30ca\u30b9\u8a66\u884c\u3092\u7372\u5f97\u3057\u307e\u3059\u3002",
  },
  ar: {
    deliverTo: "التوصيل إلى",
    compete: "نافس",
    searchPlaceholder: "ابحث عن جائزة لتنافس عليها...",
    searchBtn: "بحث",
    home: "الرئيسية",
    referral: "الإحالة",
    learnMore: "اعرف المزيد",
    title: "كيف يعمل نظام الإحالة لدينا",
    steps: [
      { title: "1. شارك رمز الإحالة الخاص بك", body: "بعد التسجيل، تحصل على رمز إحالة فريد يظهر في ملفك الشخصي كلاعب. شارك هذا الرمز مع أصدقائك ليستخدموه أثناء التسجيل." },
      { title: "2. يسجّلون باستخدام رمزك", body: "يُدخل أصدقاؤك رمز الإحالة الخاص بك في حقل \"هل تمت إحالتك؟\" عند إنشاء حساباتهم." },
      { title: "3. يشترون محاولتهم الأولى", body: "بعد التسجيل، عليهم شراء محاولتهم الأولى لتفعيل مكافأة الإحالة. هذه هي الخطوة الأساسية التي تُفعّل نظام المكافآت." },
      { title: "4. تحصل على مكافأتك", body: "تحصل أنت (صاحب الإحالة) تلقائيًا على محاولة مجانية واحدة تقديرًا منا لجلبك لاعبين جددًا إلى المجتمع." },
    ],
    noteLabel: "ملاحظة مهمة:",
    noteBody: "بهذه الطريقة يربح الجميع. تساعد في نمو المجتمع وتكسب المكافآت، ويحصل أصدقاؤك على محاولات إضافية للاستمتاع بتجربة Feud. لا تُمنح المحاولة المجانية إلا بعد أن يشتري اللاعب المُحال محاولته الأولى.",
  },
};

export default function ReferralInfo() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const [language, setLanguage] = useState(() => getStoredAppLanguage("en"));

  const t = REFERRAL_TEXT[language] || REFERRAL_TEXT.en;

  const handleLanguageChange = (event) => {
    const nextLanguage = setStoredAppLanguage(event.target.value);
    setLanguage(nextLanguage);
  };

  const handleSearch = (value) => {
    const query = String(value || search || "").trim();
    if (!query) {
      navigate("/");
      return;
    }
    navigate(`/marketplace?q=${encodeURIComponent(query)}`);
  };

  return (
    <div
      className="min-h-screen bg-[#f7f8fa] text-neutral-900 selection:bg-orange-200 selection:text-orange-900"
      dir={languageDirection(language)}
      lang={language}
    >
      <header className="sticky top-0 z-50 w-full border-b border-neutral-200 bg-white/95 backdrop-blur-md">
        <div className="mx-auto grid h-[4.5rem] w-full max-w-[1440px] grid-cols-[auto,1fr,auto] items-center gap-3 px-3 sm:h-[5.4rem] sm:px-6 lg:h-[5.832rem] lg:px-8 md:gap-4">
          <div className="flex items-center gap-4">
            <Link to="/">
              <img src="/feud-logo.png" alt="FEUD" className="h-[4.5rem] w-auto opacity-90 transition-opacity hover:opacity-100 sm:h-[5.4rem] lg:h-[5.832rem]" />
            </Link>
            <div className="hidden flex-col items-start sm:flex">
              <div className="flex items-center gap-1">
                <MapPin className="h-4 w-4 text-neutral-500" />
                <span className="text-xs text-neutral-600">{t.deliverTo}</span>
              </div>
              <span className="text-sm font-medium text-neutral-900">Canada</span>
            </div>
          </div>

          <div className="hidden justify-center md:flex">
            <div className="flex w-full max-w-[720px] items-center gap-3">
              <div className="relative min-w-0 flex-1">
                <SearchBar
                  value={search}
                  onChange={setSearch}
                  onSearch={handleSearch}
                  placeholder={t.searchPlaceholder}
                  searchButtonLabel={t.searchBtn}
                  suggestions={[]}
                />
              </div>
              <div className="hidden shrink-0 md:block">
                <div className="relative ml-2 h-10 w-[120px] overflow-hidden">
                  <div className="absolute inset-0 flex items-center justify-start text-[11px] font-medium uppercase tracking-widest text-neutral-500">
                    {t.compete}
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pr-2">
            <div className="relative hidden md:block">
              <Globe2 className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-neutral-700" />
              <select
                value={language}
                onChange={handleLanguageChange}
                aria-label="Language"
                className="h-9 appearance-none rounded-full bg-neutral-100 pl-8 pr-8 text-[10px] font-bold uppercase tracking-[0.14em] text-neutral-700 shadow-sm transition-colors hover:bg-neutral-200 focus:outline-none"
              >
                {LANGUAGE_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>{option.label}</option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-neutral-700" />
            </div>
            <button
              type="button"
              onClick={() => navigate(user ? "/profile" : "/login")}
              aria-label={user ? "Open profile" : "Open login"}
              className="inline-flex h-9 w-9 items-center justify-center overflow-hidden rounded-full bg-neutral-100 text-neutral-700 shadow-sm transition-colors hover:bg-neutral-200 hover:text-orange-500"
            >
              <User className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[1024px] px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
        <nav className="mb-8 flex items-center gap-2 text-sm text-neutral-500">
          <button type="button" onClick={() => navigate("/")} className="transition-colors hover:text-neutral-900">
            {t.home}
          </button>
          <ChevronRight className="h-4 w-4 shrink-0 opacity-50" />
          <span>{t.referral}</span>
          <ChevronRight className="h-4 w-4 shrink-0 opacity-50" />
          <span className="font-medium text-neutral-900">{t.learnMore}</span>
        </nav>

        <div className="bg-white rounded-2xl border border-neutral-200 shadow-sm overflow-hidden">
          <div className="p-6 sm:p-8 border-b border-neutral-200">
            <h1 className="text-2xl font-bold text-neutral-900 sm:text-3xl">
              {t.title}
            </h1>
          </div>

          <div className="p-6 sm:p-8">
            <ul className="space-y-6">
              {t.steps.map((step) => (
                <li key={step.title} className="text-neutral-700">
                  <span className="font-bold text-neutral-900 mr-2">{step.title}:</span>
                  <span>{step.body}</span>
                </li>
              ))}
            </ul>

            <div className="mt-8 pt-6 border-t border-neutral-100">
              <p className="text-sm text-neutral-600">
                <strong>{t.noteLabel}</strong> {t.noteBody}
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
// International dialing codes offered in the player registration phone selector,
// and the lookup the admin analytics uses to turn a stored phone number back into
// a country. Registration stores phone as "+" followed by digits only (see
// register_player_POST.xs), so a dial code is recovered by longest-prefix match,
// never by splitting on a separator.
//
// A dial code is not always one country: +1 is US/Canada and +7 is Russia/Kazakhstan.
// The stored number cannot distinguish them, so those report as a shared label.
export const PHONE_COUNTRY_CODES = [
  { iso: "CA", code: "+1" },
  { iso: "US", code: "+1" },
  { iso: "EG", code: "+20" },
  { iso: "ZA", code: "+27" },
  { iso: "GR", code: "+30" },
  { iso: "NL", code: "+31" },
  { iso: "BE", code: "+32" },
  { iso: "FR", code: "+33" },
  { iso: "ES", code: "+34" },
  { iso: "HU", code: "+36" },
  { iso: "IT", code: "+39" },
  { iso: "RO", code: "+40" },
  { iso: "CH", code: "+41" },
  { iso: "AT", code: "+43" },
  { iso: "GB", code: "+44" },
  { iso: "DK", code: "+45" },
  { iso: "SE", code: "+46" },
  { iso: "NO", code: "+47" },
  { iso: "PL", code: "+48" },
  { iso: "DE", code: "+49" },
  { iso: "PE", code: "+51" },
  { iso: "MX", code: "+52" },
  { iso: "CU", code: "+53" },
  { iso: "AR", code: "+54" },
  { iso: "BR", code: "+55" },
  { iso: "CL", code: "+56" },
  { iso: "CO", code: "+57" },
  { iso: "VE", code: "+58" },
  { iso: "MY", code: "+60" },
  { iso: "AU", code: "+61" },
  { iso: "ID", code: "+62" },
  { iso: "PH", code: "+63" },
  { iso: "NZ", code: "+64" },
  { iso: "SG", code: "+65" },
  { iso: "TH", code: "+66" },
  { iso: "JP", code: "+81" },
  { iso: "KR", code: "+82" },
  { iso: "VN", code: "+84" },
  { iso: "CN", code: "+86" },
  { iso: "TR", code: "+90" },
  { iso: "IN", code: "+91" },
  { iso: "PK", code: "+92" },
  { iso: "AF", code: "+93" },
  { iso: "LK", code: "+94" },
  { iso: "MM", code: "+95" },
  { iso: "IR", code: "+98" },
  { iso: "RU", code: "+7" },
  { iso: "KZ", code: "+7" },
  { iso: "MA", code: "+212" },
  { iso: "DZ", code: "+213" },
  { iso: "TN", code: "+216" },
  { iso: "LY", code: "+218" },
  { iso: "GM", code: "+220" },
  { iso: "SN", code: "+221" },
  { iso: "MR", code: "+222" },
  { iso: "ML", code: "+223" },
  { iso: "GN", code: "+224" },
  { iso: "CI", code: "+225" },
  { iso: "BF", code: "+226" },
  { iso: "NE", code: "+227" },
  { iso: "TG", code: "+228" },
  { iso: "BJ", code: "+229" },
  { iso: "MU", code: "+230" },
  { iso: "LR", code: "+231" },
  { iso: "SL", code: "+232" },
  { iso: "GH", code: "+233" },
  { iso: "NG", code: "+234" },
  { iso: "TD", code: "+235" },
  { iso: "CF", code: "+236" },
  { iso: "CM", code: "+237" },
  { iso: "CV", code: "+238" },
  { iso: "CG", code: "+242" },
  { iso: "CD", code: "+243" },
  { iso: "AO", code: "+244" },
  { iso: "GW", code: "+245" },
  { iso: "SC", code: "+248" },
  { iso: "SD", code: "+249" },
  { iso: "RW", code: "+250" },
  { iso: "ET", code: "+251" },
  { iso: "SO", code: "+252" },
  { iso: "KE", code: "+254" },
  { iso: "TZ", code: "+255" },
  { iso: "UG", code: "+256" },
  { iso: "BI", code: "+257" },
  { iso: "MZ", code: "+258" },
  { iso: "ZM", code: "+260" },
  { iso: "MG", code: "+261" },
  { iso: "ZW", code: "+263" },
  { iso: "NA", code: "+264" },
  { iso: "MW", code: "+265" },
  { iso: "BW", code: "+267" },
  { iso: "GA", code: "+241" },
  { iso: "PT", code: "+351" },
  { iso: "LU", code: "+352" },
  { iso: "IE", code: "+353" },
  { iso: "IS", code: "+354" },
  { iso: "FI", code: "+358" },
  { iso: "BG", code: "+359" },
  { iso: "LT", code: "+370" },
  { iso: "LV", code: "+371" },
  { iso: "EE", code: "+372" },
  { iso: "UA", code: "+380" },
  { iso: "RS", code: "+381" },
  { iso: "HR", code: "+385" },
  { iso: "SI", code: "+386" },
  { iso: "CZ", code: "+420" },
  { iso: "SK", code: "+421" },
  { iso: "LI", code: "+423" },
  { iso: "GL", code: "+299" },
  { iso: "FO", code: "+298" },
  { iso: "BZ", code: "+501" },
  { iso: "GT", code: "+502" },
  { iso: "SV", code: "+503" },
  { iso: "HN", code: "+504" },
  { iso: "NI", code: "+505" },
  { iso: "CR", code: "+506" },
  { iso: "PA", code: "+507" },
  { iso: "BO", code: "+591" },
  { iso: "EC", code: "+593" },
  { iso: "PY", code: "+595" },
  { iso: "UY", code: "+598" },
  { iso: "HK", code: "+852" },
  { iso: "MO", code: "+853" },
  { iso: "KH", code: "+855" },
  { iso: "LA", code: "+856" },
  { iso: "BD", code: "+880" },
  { iso: "TW", code: "+886" },
  { iso: "MV", code: "+960" },
  { iso: "LB", code: "+961" },
  { iso: "JO", code: "+962" },
  { iso: "SY", code: "+963" },
  { iso: "IQ", code: "+964" },
  { iso: "KW", code: "+965" },
  { iso: "SA", code: "+966" },
  { iso: "YE", code: "+967" },
  { iso: "OM", code: "+968" },
  { iso: "PS", code: "+970" },
  { iso: "AE", code: "+971" },
  { iso: "IL", code: "+972" },
  { iso: "BH", code: "+973" },
  { iso: "QA", code: "+974" },
  { iso: "BT", code: "+975" },
  { iso: "MN", code: "+976" },
  { iso: "NP", code: "+977" },
  { iso: "TJ", code: "+992" },
  { iso: "TM", code: "+993" },
  { iso: "AZ", code: "+994" },
  { iso: "GE", code: "+995" },
  { iso: "KG", code: "+996" },
  { iso: "UZ", code: "+998" },
];

// Longest dial code is 3 digits, so prefix matching tries 3 -> 2 -> 1.
export const MAX_DIAL_CODE_DIGITS = 3;

const regionNames =
  typeof Intl !== "undefined" && typeof Intl.DisplayNames === "function"
    ? new Intl.DisplayNames(["en"], { type: "region" })
    : null;

function regionName(iso) {
  try {
    return regionNames?.of(iso) || iso;
  } catch (_) {
    return iso;
  }
}

// dial code -> every ISO country that uses it, in the order the selector lists them.
const ISOS_BY_DIAL_CODE = PHONE_COUNTRY_CODES.reduce((acc, entry) => {
  (acc[entry.code] ||= []).push(entry.iso);
  return acc;
}, {});

export function isosForDialCode(code) {
  return ISOS_BY_DIAL_CODE[code] || [];
}

// "+33" -> "France"; "+1" -> "United States / Canada"; unknown -> the code itself.
export function dialCodeLabel(code) {
  const isos = isosForDialCode(code);
  if (isos.length === 0) return code || "Unknown";
  return isos.map(regionName).join(" / ");
}

// Regional-indicator flag, but only when the code maps to exactly one country --
// a shared code has no single flag to show.
export function dialCodeFlag(code) {
  const isos = isosForDialCode(code);
  if (isos.length !== 1) return "";
  return isos[0]
    .toUpperCase()
    .replace(/./g, (ch) => String.fromCodePoint(127397 + ch.charCodeAt(0)));
}

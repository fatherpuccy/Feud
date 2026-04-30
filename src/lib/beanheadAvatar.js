/**
 * Deterministic BeanHead avatar generator.
 * Given a stable seed string (user ID or username), returns the same
 * set of BeanHead props every time so a user's avatar never changes.
 */

const ACCESSORY = ["none", "roundGlasses", "tinyGlasses", "shades"];
const BODY = ["chest", "breasts"];
const CLOTHING = ["shirt", "dressShirt", "vneck", "tankTop", "dress"];
const CLOTHING_COLOR = ["white", "blue", "black", "green", "red"];
const EYEBROWS = ["raised", "leftLowered", "serious", "angry", "concerned"];
const EYES = ["normal", "leftTwitch", "happy", "content", "squint", "simple", "wink"];
const FACIAL_HAIR = ["none", "none2", "none3", "stubble", "mediumBeard"];
const GRAPHIC = ["none", "redwood", "gatsby", "vue", "react", "graphQL"];
const HAIR = ["none", "long", "bun", "short", "pixie", "balding", "buzz", "afro", "bob"];
const HAIR_COLOR = ["blonde", "orange", "black", "white", "brown", "blue", "pink"];
const HAT = ["none", "none2", "none3", "beanie", "turban"];
const HAT_COLOR = ["white", "blue", "black", "green", "red"];
const LIP_COLOR = ["red", "purple", "pink", "turqoise", "green"];
const MOUTH = ["grin", "sad", "openSmile", "lips", "open", "serious", "tongue"];
const SKIN_TONE = ["light", "yellow", "brown", "dark", "red", "black"];

/**
 * Fast integer hash from a string.
 * Returns a non-negative 32-bit integer.
 */
function hashString(str) {
  let h = 2166136261 >>> 0; // FNV-1a offset basis
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h;
}

/**
 * Linear-congruential PRNG seeded from a single integer.
 * Returns a function that produces the next value in [0, max).
 */
function makePrng(seed) {
  let state = seed >>> 0;
  return function pick(arr) {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    return arr[state % arr.length];
  };
}

/**
 * Generate deterministic BeanHead props from a stable seed string.
 * @param {string} seed - typically the player ID or username
 * @returns {object} BeanHead props (spread directly onto <BeanHead />)
 */
export function generateBeanheadProps(seed) {
  const hash = hashString(String(seed || "anonymous"));
  const pick = makePrng(hash);

  return {
    accessory: pick(ACCESSORY),
    body: pick(BODY),
    circleColor: "blue",
    clothing: pick(CLOTHING),
    clothingColor: pick(CLOTHING_COLOR),
    eyebrows: pick(EYEBROWS),
    eyes: pick(EYES),
    facialHair: pick(FACIAL_HAIR),
    graphic: pick(GRAPHIC),
    hair: pick(HAIR),
    hairColor: pick(HAIR_COLOR),
    hat: pick(HAT),
    hatColor: pick(HAT_COLOR),
    lashes: pick(["true", "false"]),
    lipColor: pick(LIP_COLOR),
    mask: true,
    faceMask: false,
    mouth: pick(MOUTH),
    skinTone: pick(SKIN_TONE),
  };
}

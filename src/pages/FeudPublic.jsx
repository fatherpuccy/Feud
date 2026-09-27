// ...existing code...
import { Fragment, lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
// Infinity is aliased: lucide exports an icon by that name, and importing it
// unaliased would shadow the JS global inside this module.
import { X, Trophy, Gamepad2, Play, Lock, ChevronLeft, ChevronRight, ChevronDown, Check, RotateCcw, BadgeCheck, Lightbulb, BookOpen, Star, Zap, Snowflake, Ghost, Infinity as InfinityIcon } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { ErrorAlert } from "../components/ErrorAlert";
import { Loading } from "../components/Loading";
import FeudComments from "../components/FeudComments";
import { ConfettiZone } from "../components/ConfettiButton";
import { BeanheadAvatar } from "../components/BeanheadAvatar";
import LiveCommentator from "../components/LiveCommentator";
import {
  feudGetByRef,
  feudGetById,
  feudGetList,
  feudGetTopPlayers,
  feudTrackImpression,
  gameLibraryGetById,
} from "../api/feudMarketplaceService";
import {
  feudGamingPlatformCheckUsernamePOST,
  feudGamingPlatformFeudFeudIdRegisterPlayerPOST,
  feudGamingPlatformFeudFeudIdPlayerLoginPOST,
  feudGamingPlatformFeudFeudIdPlayerGooglePOST,
  feudGamingPlatformFeudFeudIdPlayerPlayerIdGET,
  feudGamingPlatformFeudFeudIdPlayerPlayerIdAttemptPOST,
  feudGamingPlatformFeudFeudIdPlayerPlayerIdAttemptStartPOST,
  feudGamingPlatformFeudFeudIdPlayerPlayerIdVerifySessionPOST,
} from "../api/feudgamingplatformService";
import {
  boostActivate,
  boostConfirmCheckout,
  boostCreateCheckout,
  boostCreateComboCheckout,
  boostCreateUnlimitedCheckout,
  boostGetBalance,
  boostGetLeaderboardFlags,
} from "../api/boostService";
import resolveImageUrl from "../lib/resolveImageUrl";
import GoogleAuthButton from "../components/auth/GoogleAuthButton";
import { APP_LANGUAGE_EVENT, getStoredAppLanguage } from "../lib/appLanguage";
import { PHONE_COUNTRY_CODES } from "../constants/phoneCountryCodes";
import { useAuth } from "../hooks/useAuth";
import { useDominantColor } from "../hooks/useDominantColor";
import { getGameSlug, getPlayUrl } from "../lib/gamePlayUrl";
import { isGameDocumentLoaded } from "../lib/gameFrameReady";
import {
  localizeKnownMarketplaceValue,
  localizeMarketplaceSpecLabel,
} from "../lib/marketplaceValueLocalization";

// Lazy-load the marketplace module: it is only needed when rendering the
// "Similar feuds" carousel near the bottom of the page. Importing it eagerly
// pulls the entire 150KB+ FeudMarketplace page into this chunk and slows
// down every public-feud page load.
const SimilarFeudsCarousel = lazy(() => import("../components/SimilarFeudsCarousel"));

// Kept in step with RAIL_BLEED in that module. It is duplicated rather than
// imported because importing a value from the lazy chunk would load it eagerly
// and undo the code split above.
const RAIL_BLEED = "max(calc(50% - 50vw), -1.5rem)";
const railBleedStyle = { marginLeft: RAIL_BLEED, marginRight: RAIL_BLEED };

// Boost presentation, keyed by the boost_key the server sends. Unknown keys
// fall back to the star, so adding a boost to the catalogue never breaks the
// page — it just looks generic until it gets an entry here.
// Rainbow Racers uses `nitro` rather than Astray's `speed`: its S key is the
// brake, so that boost's S shortcut would fire a boost every time a player
// slowed down. Its second boost reuses `freeze`, which already has the
// snowflake and the F shortcut from Road Hopper's retired freeze.
const BOOST_ICONS = { transparent: Ghost, jetpack: Zap, freeze: Snowflake, ghost: Ghost, speed: Zap, nitro: Zap };
const BOOST_SHORTCUTS = { transparent: " ", jetpack: "j", freeze: "f", ghost: " ", speed: "s", nitro: "n" };
const BOOST_SHORTCUT_LABELS = { transparent: "SPC", jetpack: "J", freeze: "F", ghost: "SPC", speed: "S", nitro: "N" };

// Icons drawn as outlines rather than filled shapes. Filling these turns them
// into unreadable blobs at leaderboard size.
const BOOST_OUTLINE_ICONS = new Set(["freeze", "ghost", "transparent"]);

// Pre-game countdown, in seconds.
const GAME_COUNTDOWN_SECONDS = 3;
// The 3-2-1 is armed only once the game frame reports it finished loading. A
// same-origin iframe shares this page's main thread, so a game booting behind
// the scrim (parsing its engine, building its scene, compiling shaders) blocks
// the parent too: the count visibly sticks on its first digit and the page
// stops responding until the boot ends. Waiting for the frame turns that stall
// into an honest loading state and gives the player a real, unblocked 3-2-1.
const COUNTDOWN_TICK_MS = 200;
// A gap between ticks far longer than the tick itself means the main thread was
// blocked rather than that time simply passed. Those milliseconds were never
// visible to the player, so they are handed back instead of being counted.
const COUNTDOWN_STALL_MS = 700;
// A game that never fires load (a blocked CDN script, an error mid-boot) must
// not strand the player on the scrim, so the count starts anyway after this.
// Stays clear of the 15s safety release in public/games/_feud/hold.js.
const GAME_LOAD_MAX_WAIT_MS = 10000;

const fillTemplate = (template, vars = {}) => {
  let out = String(template ?? "");
  Object.entries(vars).forEach(([key, value]) => {
    out = out.split(`{${key}}`).join(String(value));
  });
  return out;
};


const FEUD_PUBLIC_TEXT = {
  en: {
    ended: "Ended",
    endsIn: "Ends In:",
    officialEvent: "Official Event",
    publicEvent: "Public",
    privateEvent: "Private",
    live: "Live",
    noVisuals: "No visuals",
    host: "Host",
    seeMore: "See more",
    verifiedSeller: "Verified",
    theEvent: "The Event",
    feudId: "Feud ID",
    readFullDetails: "Read full details",
    next: "Next",
    itemFallback: "Item",
    itemSpecWinnersLabel: "Winners",
    winningPositionTooltip: "Currently in a winning position",
    enterCompetition: "Enter Competition",
    secureEntryHint: "Secure entry \u2022 Instant access",
    activeChallenge: "Active Challenge",
    gameCredit: "By {name}",
    challengeFallback: "The Challenge",
    challengeDescriptionFallback: "Push your limits. Beat the clock. Win the prize.",
    startAttempt: "Start Attempt",
    registrationRequired: "Registration Required",
    howToPlay: "How to Play",
    howItWorksTitle: "How it works",
    howItWorksBody1: "Register below for this Feud, then play the game as many times as you want before the countdown ends \u2014 it is completely free, and every completed run counts: your most recent time is your leaderboard time, so a slower run can move you down. Some games offer Boosts, temporary in-game advantages you get for free on a 72-hour refill cycle, or can buy instantly instead of waiting \u2014 but a Boost never posts a time for you, so you still have to make the run yourself. When the timer reaches zero, the player holding the fastest leaderboard time wins the item. There is no entry fee and no random draw: the winner is simply the most skilled player.",
    howItWorksBody2: "If you hold the fastest leaderboard time when the feud ends, your registration details are shared with the host so they can get in touch with you and arrange delivery of the prize. The host is the only person who receives this information, and only if you win.",
    howItWorksBody3: "Your personal information is kept only for as long as it is needed to run this Feud and arrange delivery, and is automatically deleted afterwards. See our {privacyLink} for full details on how your data is handled.",
    privacyPolicyLinkLabel: "Privacy Policy",
    registrationIntro: "Secure your spot in the competition. All entries are verified and monitored for fair play.",
    benefits: [
      { title: "Fair Play Verified", desc: "Anti-cheat monitoring active" },
      { title: "Global Ranking", desc: "Real-time leaderboard updates" },
      { title: "Free Registration", desc: "Sign up instantly with no fees or hidden costs" },
      { title: "Unlimited Free Game Trials", desc: "Practice as many times as you want in free trial mode" },
    ],
    status: "Status",
    playerDetails: "Player Details",
    active: "Active",
    stepOneOfTwo: "Step 1 of 2",
    registerNewPlayer: "Register New Player",
    alreadyRegistered: "Already Registered?",
    orDivider: "or",
    googleCompleteTitle: "Complete Your Registration",
    googleSignedInAs: "Signed in with Google as {email}",
    googleCompleteIntro: "Choose a username and enter your phone number to finish registering. You'll only be asked for this once.",
    completeRegistration: "Complete Registration",
    errorEnterUsername: "Please choose a username.",
    errorEnterPhone: "Please enter your phone number.",
    errorGoogleFailed: "Google sign-in failed. Please try again.",
    yourEmail: "Your Email",
    password: "Password",
    accessEntry: "Access Entry",
    checking: "Checking...",
    forgotPassword: "Forgot Password?",
    fullName: "Full Name",
    email: "Email",
    username: "Username",
    address: "Address",
    addressHelp: "Address is required for delivery.",
    code: "Code",
    phone: "Phone",
    processing: "Processing...",
    register: "Register",
    youAreRegistered: "You are registered",
    welcomeUser: "Welcome, {username}.",
    yourBestScore: "Your leaderboard time",
    logOut: "Log Out",
    leaderboard: "Leaderboard",
    totalEntries: "Total Entries",
    loadingData: "Loading Data...",
    noEntriesRecorded: "No entries recorded",
    rank: "Rank",
    playerName: "Player Name",
    time: "Time",
    anonymous: "Anonymous",
    copyright: "\u00A9 2026 Feud Platform. All rights reserved.",
    aboutHost: "About {host}",
    instructions: "Instructions",
    gameFallback: "Game",
    gameLoading: "Loading game...",
    noInstructions: "No instructions are available for this game yet.",
    important: "Important",
    warningBody: "Do not close the game window until you finish the game fully or else you will lose your attempt.",
    warningBodyBoosts: "You can only use one boost of each kind per attempt.",
    understandStartAttempt: "I Understand, Start Attempt",
    restart: "Restart",
    exitGame: "Exit Game",
    exitGameQuestion: "Exit Game?",
    boostLabel: "Boost",
    boostSectionTitle: "Boosts",
    boostComingSoonTitle: "Boosts are coming soon",
    boostComingSoonBody: "Boosts aren't available yet, so nobody can buy or use one. Every attempt in this feud is decided on skill alone.",
    boostComingSoonCta: "Coming soon",
    boostGetCta: "Get {count} Now — {price}",
    boostComboGetCta: "Get {count} of Each — {price}",
    boostComboFallbackName: "Boost Combo",
    boostUnlimitedFallbackName: "Unlimited Boost Pass",
    boostUnlimitedGetCta: "Go Unlimited for {hours}h — {price}",
    boostUnlimitedPitch: "Every Boost, uncapped, for {hours} hours straight. One Boost of each kind per attempt still applies.",
    boostUnlimitedActiveTitle: "Unlimited Boost Pass active",
    boostUnlimitedActiveBody: "Your Boosts are uncapped for the next {time}. One of each kind per attempt, as always.",
    boostUnlimitedReady: "Use {name} — unlimited",
    boostUnlimitedBadge: "∞",
    boostRenewsInDaysNote: "Free refill in 72 hours — buy a pack now to skip the wait.",
    boostInfoToggle: "What does this Boost do?",
    boostPanelHint: "A temporary advantage lasting {seconds} seconds during your run. Sold in packs of {bundle}.",
    boostPanelHintInstant: "A one-shot advantage you fire once during your run. Sold in packs of {bundle}.",
    boostNotPayToWinTitle: "Boosts are not pay-to-win.",
    boostNotPayToWinBody: "One Boost per attempt, no matter how many you hold, and none can be bought once a run has started. A Boost never posts a time for you — it buys you a few seconds of relief in a run you still have to make. Any leaderboard time set with one is marked on the leaderboard for everyone to see.",
    boostWelcomeGrantNote: "You get 2 free Boosts of each kind when you register, topping back up every 72 hours — or buy a pack any time to skip the wait.",
    boostReadMore: "How Boosts work, and why they can't buy a feud",
    boostOptionalNote: "Every feud is free to play. Fire a Boost from the strip at the top of the game.",
    boostReady: "Use {name} — {count} left",
    boostBuyHint: "{name}: {bundle} for {price}",
    boostRunning: "Boost active",
    boostSpaceHint: "Space, J or S fires a Boost",
    boostOnePerAttempt: "Boost already used this attempt",
    boostNeedSession: "Sign in to this feud before using a Boost.",
    boostCheckoutFailed: "Could not open checkout. Please try again.",
    boostActivateFailed: "Could not activate your Boost. Please try again.",
    boostActivateFailedNetwork: "Could not activate your Boost — this usually means a weak connection. Check your signal and try again.",
    boostPurchaseComplete: "Boosts added. Fire one from the strip during your run.",
    boostUnlimitedPurchaseComplete: "Unlimited Boost Pass active. Every Boost is uncapped until it ends — still one of each kind per attempt.",
    boostedRunTooltip: "Leaderboard time set on a boosted run",
    boostedRunWith: "Leaderboard time set using {boost}",
    exitTestBody: "You are in Try for Free practice mode. Exit now and start a recorded attempt when you're ready to post an official score. Every attempt is free.",
    exitRecordedBody: "Are you sure you want to exit? You may lose your attempt if you leave before finishing the game.",
    yesExit: "Yes, Exit",
    cancel: "Cancel",
    runCompleted: "Run Completed",
    testRunOnly: "Test run only - score not recorded",
    runNotRecorded: "Run completed - score not recorded",
    runNotRecordedNetwork: "Run completed, but your score couldn't reach our servers — this usually means a weak or dropped connection. It was not recorded; please try again with a stronger signal.",
    newBestTime: "Faster than your last run!",
    firstRankedRun: "Attempt recorded",
    yourBest: "Slower than your last run ({time}) — this run now counts",
    rankLabel: "Rank #{rank}",
    scoreToBeat: "The score to beat:",
    restartFreeTrial: "Restart Free Trial",
    newAttempt: "Try Again",
    exit: "Exit",
    ok: "OK",
    resetPassword: "Reset Password",
    resetSubtitle: "We'll send you a reset link",
    resetSuccess: "Check your email for a password reset link.",
    done: "Done",
    emailAddress: "Email Address",
    emailPlaceholder: "your@email.com",
    sendResetLink: "Send Reset Link",
    sending: "Sending...",
    landingNotice: "Your latest run is your leaderboard time — the fastest when the feud ends wins the item. Register now!",
    spamNotice: "Check your spam folder for future communications from the host. You may be the winner.",
    closeNotice: "Close Notice",
    close: "Close",
    previous: "Previous",
    nextMedia: "Next",
    goToMedia: "Go to media {index}",
    thumbnail: "Thumbnail {index}",
    closedCancelledTitle: "This Feud Was Cancelled",
    closedEndedTitle: "This Feud Has Ended",
    closedCancelledBody: "This event was cancelled by the host and is no longer accepting participants.",
    closedEndedBody: "This event has ended and is no longer accepting participants.",
    startFeudCta: "Want to start a Feud?",
    noticeRegisterBeforePlay: "Please register below to take part in this Feud before playing.",
    noticeMissingUrl: "Game is missing a playable URL. Please contact support.",
    errorPlayerSession: "Player session not found. Please register first.",
    errorRequiredFields: "Please fill all required fields before continuing.",
    errorUsernameTaken: "Username already taken. Please choose another.",
    errorRegistrationFailed: "Registration failed. Please try again.",
    errorEnterEmail: "Please enter your email.",
    errorEnterPassword: "Please enter your password.",
    errorAccessFailed: "Access failed",
    errorResetFailed: "Failed to send reset email. Please try again.",
    errorEmailNotFound: "No account found with this email.",
    sessionExpired: "Session expired. Please log out and log back in to continue playing.",
    sessionExpiredShort: "Session expired",
    askHostTitle: "Ask the host",
    commentsTitle: "Comments",
    commentsSortLabel: "Sort comments",
    commentsSortTop: "Top",
    commentsSortNew: "New",
    commentsCount: "{n} comments",
    commentsCountOne: "1 comment",
    commentsPlaceholder: "Add a comment",
    commentsReplyPlaceholder: "Write a reply",
    commentsPost: "Comment",
    commentsReply: "Reply",
    commentsReplyToFeudTeam: "Reply to the Feud team",
    commentsDelete: "Delete",
    commentsDeleteConfirm: "Delete this comment?",
    commentsDeleted: "This comment was deleted.",
    commentsDeletedAuthor: "[deleted]",
    commentsLike: "Like",
    commentsLikedBy: "Liked by {names}",
    commentsEmpty: "No comments yet. Start the conversation!",
    commentsRegisterNotice: "Register as a player on this Feud to comment, reply and like.",
    commentsClosedNotice: "Comments are closed because this Feud is no longer active.",
    commentsMentionNotice: "Type @Feud anywhere in a comment to send it straight to the platform's moderators.",
    commentsMentionModerators: "moderators",
    commentsAddImage: "Image",
    commentsAddGif: "GIF",
    commentsGifSearch: "Search GIFs",
    commentsGifPowered: "Powered by GIPHY",
    commentsGifUnavailable: "GIF search is unavailable right now.",
    commentsImageTooLarge: "Images must be 5 MB or smaller.",
    commentsImageType: "Only JPEG, PNG, WebP or GIF images.",
    commentsRemoveAttachment: "Remove",
    commentsContinueThread: "Continue this thread ({n})",
    commentsCollapse: "Collapse replies",
    commentsExpand: "Show {n} more replies",
    commentsHostBadge: "Host",
    commentsLoadError: "Unable to load comments.",
    commentsPostError: "Unable to post your comment.",
    commentsLikeError: "Unable to update your like.",
    commentsDeleteError: "Unable to delete the comment.",
    commentsMediaAlt: "Attached image",
    askHostSubtitle: "Public questions and replies are visible to everyone viewing this Feud.",
    askHostPlaceholder: "Ask a question",
    askHostPlaceholderDisabled: "Register to ask a public question",
    askHostMentionNotice: "Type @Feud anywhere in your question to send it straight to the platform's moderators.",
    askHostSending: "Sending...",
    askHostSubmit: "Ask Question",
    askHostReplyPlaceholder: "Write a public reply",
    askHostCancel: "Cancel",
    askHostReplying: "Replying...",
    askHostReply: "Reply",
    askHostRegisterNotice: "Register as a player on this Feud to post a public question to the host.",
    askHostEmpty: "No public questions yet. Be the first registered player to ask the host something.",
    askHostShowMore: "Show more ({count} of {remaining} remaining)",
    askHostReplyCount: "reply",
    askHostRepliesCount: "replies",
    askHostJustNow: "Just now",
    askHostMinAgo: "{n} min ago",
    askHostHrAgo: "{n} hr ago",
    askHostDayAgo: "{n} day ago",
    askHostDaysAgo: "{n} days ago",
    askHostMoAgo: "{n} mo ago",
    askHostYrAgo: "{n} yr ago",
    askHostAnonymous: "Anonymous",
    askHostPlayer: "Player",
  },
  fr: {
    ended: "Termin\u00e9",
    endsIn: "Se termine dans :",
    officialEvent: "\u00c9v\u00e9nement officiel",
    publicEvent: "Public",
    privateEvent: "Priv\u00e9",
    live: "Live",
    noVisuals: "Aucun visuel",
    host: "H\u00f4te",
    seeMore: "Voir plus",
    verifiedSeller: "Vendeur v\u00e9rifi\u00e9",
    theEvent: "L'\u00e9v\u00e9nement",
    feudId: "ID du Feud",
    readFullDetails: "Lire tous les d\u00e9tails",
    next: "Suivant",
    itemFallback: "Article",
    enterCompetition: "Entrer dans la comp\u00e9tition",
    secureEntryHint: "Entr\u00e9e s\u00e9curis\u00e9e \u2022 Acc\u00e8s instantan\u00e9",
    activeChallenge: "D\u00e9fi actif",
    gameCredit: "Par {name}",
    challengeFallback: "Le d\u00e9fi",
    challengeDescriptionFallback: "Repoussez vos limites. Battez le chrono. Gagnez le prix.",
    startAttempt: "Commencer la tentative",
    registrationRequired: "Inscription requise",
    howToPlay: "Comment jouer",
    registration: "Inscription",
    registrationIntro: "R\u00e9servez votre place dans la comp\u00e9tition. Toutes les inscriptions sont v\u00e9rifi\u00e9es et surveill\u00e9es pour garantir l'\u00e9quit\u00e9.",
    benefits: [
      { title: "Fair-play v\u00e9rifi\u00e9", desc: "Surveillance anti-triche active" },
      { title: "Classement mondial", desc: "Classement en temps r\u00e9el" },
      { title: "Inscription gratuite", desc: "Inscrivez-vous instantan\u00e9ment sans frais cach\u00e9s" },
      { title: "Essais gratuits illimit\u00e9s", desc: "Entra\u00eenez-vous autant que vous voulez en mode essai gratuit" },
    ],
    status: "Statut",
    playerDetails: "D\u00e9tails du joueur",
    active: "Actif",
    stepOneOfTwo: "\u00c9tape 1 sur 2",
    registerNewPlayer: "Inscrire un nouveau joueur",
    alreadyRegistered: "D\u00e9j\u00e0 inscrit ?",
    orDivider: "ou",
    googleCompleteTitle: "Terminez votre inscription",
    googleSignedInAs: "Connect\u00e9 avec Google en tant que {email}",
    googleCompleteIntro: "Choisissez un nom d'utilisateur et entrez votre num\u00e9ro de t\u00e9l\u00e9phone pour terminer l'inscription. Cela ne vous sera demand\u00e9 qu'une seule fois.",
    completeRegistration: "Terminer l'inscription",
    errorEnterUsername: "Veuillez choisir un nom d'utilisateur.",
    errorEnterPhone: "Veuillez entrer votre num\u00e9ro de t\u00e9l\u00e9phone.",
    errorGoogleFailed: "\u00c9chec de la connexion Google. Veuillez r\u00e9essayer.",
    yourEmail: "Votre e-mail",
    password: "Mot de passe",
    accessEntry: "Acc\u00e9der \u00e0 l'entr\u00e9e",
    checking: "V\u00e9rification...",
    forgotPassword: "Mot de passe oubli\u00e9 ?",
    fullName: "Nom complet",
    email: "E-mail",
    username: "Nom d'utilisateur",
    address: "Adresse",
    addressHelp: "L'adresse est requise pour la livraison.",
    code: "Code",
    phone: "T\u00e9l\u00e9phone",
    processing: "Traitement...",
    register: "S'inscrire",
    youAreRegistered: "Vous \u00eates inscrit",
    welcomeUser: "Bienvenue, {username}.",
    yourBestScore: "Votre temps au classement",
    logOut: "Se d\u00e9connecter",
    leaderboard: "Classement",
    totalEntries: "Total des entr\u00e9es",
    loadingData: "Chargement des donn\u00e9es...",
    noEntriesRecorded: "Aucune entr\u00e9e enregistr\u00e9e",
    rank: "Rang",
    playerName: "Nom du joueur",
    time: "Temps",
    anonymous: "Anonyme",
    copyright: "\u00a9 2026 Plateforme Feud. Tous droits r\u00e9serv\u00e9s.",
    aboutHost: "\u00c0 propos de {host}",
    instructions: "Instructions",
    gameFallback: "Jeu",
    gameLoading: "Chargement du jeu...",
    noInstructions: "Aucune instruction n'est encore disponible pour ce jeu.",
    important: "Important",
    warningBody: "Ne fermez pas la fen\u00eatre du jeu avant d'avoir termin\u00e9, sinon vous perdrez votre tentative.",
    understandStartAttempt: "J'ai compris, commencer",
    restart: "Red\u00e9marrer",
    exitGame: "Quitter le jeu",
    exitGameQuestion: "Quitter le jeu ?",
    exitTestBody: "Vous \u00eates en mode entra\u00eenement gratuit. Quittez maintenant et lancez une tentative enregistr\u00e9e quand vous serez pr\u00eat \u00e0 enregistrer un score officiel. Chaque tentative est gratuite.",
    exitRecordedBody: "Voulez-vous vraiment quitter ? Vous pouvez perdre votre tentative si vous partez avant la fin.",
    yesExit: "Oui, quitter",
    cancel: "Annuler",
    runCompleted: "Partie termin\u00e9e",
    testRunOnly: "Essai uniquement - score non enregistr\u00e9",
    runNotRecorded: "Partie termin\u00e9e - score non enregistr\u00e9",
    newBestTime: "Plus rapide que votre dernière partie !",
    firstRankedRun: "Tentative enregistrée",
    yourBest: "Plus lent que votre dernière partie ({time}) — cette partie compte désormais",
    rankLabel: "Rang #{rank}",
    scoreToBeat: "Le score \u00e0 battre :",
    restartFreeTrial: "Recommencer l'essai gratuit",
    newAttempt: "Nouvelle tentative",
    exit: "Quitter",
    ok: "OK",
    resetPassword: "R\u00e9initialiser le mot de passe",
    resetSubtitle: "Nous vous enverrons un lien de r\u00e9initialisation",
    resetSuccess: "V\u00e9rifiez votre e-mail pour le lien de r\u00e9initialisation.",
    done: "Termin\u00e9",
    emailAddress: "Adresse e-mail",
    emailPlaceholder: "votre@email.com",
    sendResetLink: "Envoyer le lien",
    sending: "Envoi...",
    landingNotice: "Votre dernière partie est votre temps au classement — le plus rapide à la fin du feud remporte l'objet. Inscrivez-vous maintenant !",
    spamNotice: "V\u00e9rifiez votre dossier spam pour les futures communications de l'h\u00f4te. Vous pourriez \u00eatre le gagnant.",
    closeNotice: "Fermer l'avis",
    close: "Fermer",
    previous: "Pr\u00e9c\u00e9dent",
    nextMedia: "Suivant",
    goToMedia: "Aller au m\u00e9dia {index}",
    thumbnail: "Miniature {index}",
    closedCancelledTitle: "Ce Feud a \u00e9t\u00e9 annul\u00e9",
    closedEndedTitle: "Ce Feud est termin\u00e9",
    closedCancelledBody: "Cet \u00e9v\u00e9nement a \u00e9t\u00e9 annul\u00e9 par l'h\u00f4te et n'accepte plus de participants.",
    closedEndedBody: "Cet \u00e9v\u00e9nement est termin\u00e9 et n'accepte plus de participants.",
    startFeudCta: "Envie de lancer un Feud ?",
    noticeRegisterBeforePlay: "Veuillez vous inscrire ci-dessous pour participer \u00e0 ce Feud avant de jouer.",
    noticeMissingUrl: "Le jeu n'a pas d'URL jouable. Veuillez contacter le support.",
    errorPlayerSession: "Session joueur introuvable. Veuillez d'abord vous inscrire.",
    errorRequiredFields: "Veuillez remplir tous les champs requis avant de continuer.",
    errorUsernameTaken: "Nom d'utilisateur d\u00e9j\u00e0 pris. Veuillez en choisir un autre.",
    errorRegistrationFailed: "\u00c9chec de l'inscription. Veuillez r\u00e9essayer.",
    errorEnterEmail: "Veuillez entrer votre e-mail.",
    errorEnterPassword: "Veuillez entrer votre mot de passe.",
    errorAccessFailed: "Acc\u00e8s refus\u00e9",
    errorResetFailed: "Impossible d'envoyer l'e-mail de r\u00e9initialisation. Veuillez r\u00e9essayer.",
    errorEmailNotFound: "Aucun compte trouv\u00e9 avec cet e-mail.",
    sessionExpired: "Session expir\u00e9e. Veuillez vous d\u00e9connecter et vous reconnecter pour continuer \u00e0 jouer.",
    sessionExpiredShort: "Session expir\u00e9e",
    askHostTitle: "Poser une question",
    commentsTitle: "Commentaires",
    commentsSortLabel: "Trier les commentaires",
    commentsSortTop: "Populaires",
    commentsSortNew: "Récents",
    commentsCount: "{n} commentaires",
    commentsCountOne: "1 commentaire",
    commentsPlaceholder: "Ajouter un commentaire",
    commentsReplyPlaceholder: "Écrire une réponse",
    commentsPost: "Commenter",
    commentsReply: "Répondre",
    commentsReplyToFeudTeam: "Répondre à l'équipe Feud",
    commentsDelete: "Supprimer",
    commentsDeleteConfirm: "Supprimer ce commentaire ?",
    commentsDeleted: "Ce commentaire a été supprimé.",
    commentsDeletedAuthor: "[supprimé]",
    commentsLike: "J'aime",
    commentsLikedBy: "Aimé par {names}",
    commentsEmpty: "Aucun commentaire pour le moment. Lancez la conversation !",
    commentsRegisterNotice: "Inscrivez-vous comme joueur sur ce Feud pour commenter, répondre et aimer.",
    commentsClosedNotice: "Les commentaires sont fermés car ce Feud n'est plus actif.",
    commentsMentionNotice: "Tapez @Feud n'importe où dans un commentaire pour l'envoyer directement aux modérateurs de la plateforme.",
    commentsMentionModerators: "modérateurs",
    commentsAddImage: "Image",
    commentsAddGif: "GIF",
    commentsGifSearch: "Rechercher des GIF",
    commentsGifPowered: "Powered by GIPHY",
    commentsGifUnavailable: "La recherche de GIF est indisponible pour le moment.",
    commentsImageTooLarge: "Les images doivent faire 5 Mo maximum.",
    commentsImageType: "Images JPEG, PNG, WebP ou GIF uniquement.",
    commentsRemoveAttachment: "Retirer",
    commentsContinueThread: "Continuer ce fil ({n})",
    commentsCollapse: "Masquer les réponses",
    commentsExpand: "Afficher {n} réponses de plus",
    commentsHostBadge: "Hôte",
    commentsLoadError: "Impossible de charger les commentaires.",
    commentsPostError: "Impossible de publier votre commentaire.",
    commentsLikeError: "Impossible de mettre à jour votre j'aime.",
    commentsDeleteError: "Impossible de supprimer le commentaire.",
    commentsMediaAlt: "Image jointe",
    askHostSubtitle: "Les questions et r\u00e9ponses publiques sont visibles par tous ceux qui consultent ce Feud.",
    askHostPlaceholder: "Poser une question",
    askHostPlaceholderDisabled: "Inscrivez-vous pour poser une question publique",
    askHostSending: "Envoi...",
    askHostSubmit: "Envoyer la question",
    askHostReplyPlaceholder: "\u00c9crire une r\u00e9ponse publique",
    askHostCancel: "Annuler",
    askHostReplying: "R\u00e9ponse...",
    askHostReply: "R\u00e9pondre",
    askHostRegisterNotice: "Inscrivez-vous en tant que joueur pour poser une question publique \u00e0 l'h\u00f4te.",
    askHostEmpty: "Aucune question pour le moment. Soyez le premier joueur inscrit \u00e0 poser une question.",
    askHostShowMore: "Afficher plus ({count} sur {remaining} restants)",
    askHostReplyCount: "r\u00e9ponse",
    askHostRepliesCount: "r\u00e9ponses",
    askHostJustNow: "\u00c0 l'instant",
    askHostMinAgo: "Il y a {n} min",
    askHostHrAgo: "Il y a {n} h",
    askHostDayAgo: "Il y a {n} jour",
    askHostDaysAgo: "Il y a {n} jours",
    askHostMoAgo: "Il y a {n} mois",
    askHostYrAgo: "Il y a {n} an",
    askHostAnonymous: "Anonyme",
    askHostPlayer: "Joueur",
  },
  es: {
    ended: "Finalizado",
    endsIn: "Termina en:",
    officialEvent: "Evento oficial",
    publicEvent: "P\u00fablico",
    privateEvent: "Privado",
    live: "En vivo",
    noVisuals: "Sin visuales",
    host: "Anfitri\u00f3n",
    seeMore: "Ver m\u00e1s",
    verifiedSeller: "Vendedor verificado",
    theEvent: "El evento",
    feudId: "ID del Feud",
    readFullDetails: "Leer todos los detalles",
    next: "Siguiente",
    itemFallback: "Art\u00edculo",
    enterCompetition: "Entrar a la competencia",
    secureEntryHint: "Entrada segura \u2022 Acceso instant\u00e1neo",
    activeChallenge: "Desaf\u00edo activo",
    gameCredit: "Por {name}",
    challengeFallback: "El desaf\u00edo",
    challengeDescriptionFallback: "Supera tus l\u00edmites. Vence al reloj. Gana el premio.",
    startAttempt: "Comenzar intento",
    registrationRequired: "Registro requerido",
    howToPlay: "C\u00f3mo jugar",
    registration: "Registro",
    registrationIntro: "Asegura tu lugar en la competencia. Todas las entradas se verifican y supervisan para un juego limpio.",
    benefits: [
      { title: "Juego limpio verificado", desc: "Monitoreo antitrampas activo" },
      { title: "Ranking global", desc: "Clasificaci\u00f3n en tiempo real" },
      { title: "Registro gratuito", desc: "Reg\u00edstrate al instante sin costos ocultos" },
      { title: "Pruebas gratuitas ilimitadas", desc: "Practica todo lo que quieras en modo gratuito" },
    ],
    status: "Estado",
    playerDetails: "Datos del jugador",
    active: "Activo",
    stepOneOfTwo: "Paso 1 de 2",
    registerNewPlayer: "Registrar nuevo jugador",
    alreadyRegistered: "\u00bfYa est\u00e1s registrado?",
    orDivider: "o",
    googleCompleteTitle: "Completa tu registro",
    googleSignedInAs: "Sesi\u00f3n iniciada con Google como {email}",
    googleCompleteIntro: "Elige un nombre de usuario e introduce tu n\u00famero de tel\u00e9fono para terminar el registro. Solo se te pedir\u00e1 una vez.",
    completeRegistration: "Completar registro",
    errorEnterUsername: "Elige un nombre de usuario.",
    errorEnterPhone: "Introduce tu n\u00famero de tel\u00e9fono.",
    errorGoogleFailed: "Error al iniciar sesi\u00f3n con Google. Int\u00e9ntalo de nuevo.",
    yourEmail: "Tu correo",
    password: "Contrase\u00f1a",
    accessEntry: "Acceder",
    checking: "Verificando...",
    forgotPassword: "\u00bfOlvidaste tu contrase\u00f1a?",
    fullName: "Nombre completo",
    email: "Correo",
    username: "Usuario",
    address: "Direcci\u00f3n",
    addressHelp: "La direcci\u00f3n es necesaria para la entrega.",
    code: "C\u00f3digo",
    phone: "Tel\u00e9fono",
    processing: "Procesando...",
    register: "Registrarse",
    youAreRegistered: "Ya est\u00e1s registrado",
    welcomeUser: "Bienvenido, {username}.",
    yourBestScore: "Tu tiempo en la clasificaci\u00f3n",
    logOut: "Cerrar sesi\u00f3n",
    leaderboard: "Clasificaci\u00f3n",
    totalEntries: "Entradas totales",
    loadingData: "Cargando datos...",
    noEntriesRecorded: "No hay entradas registradas",
    rank: "Posici\u00f3n",
    playerName: "Nombre del jugador",
    time: "Tiempo",
    anonymous: "An\u00f3nimo",
    copyright: "\u00a9 2026 Plataforma Feud. Todos los derechos reservados.",
    aboutHost: "Acerca de {host}",
    instructions: "Instrucciones",
    gameFallback: "Juego",
    gameLoading: "Cargando el juego...",
    noInstructions: "A\u00fan no hay instrucciones disponibles para este juego.",
    important: "Importante",
    warningBody: "No cierres la ventana del juego hasta terminar por completo o perder\u00e1s tu intento.",
    understandStartAttempt: "Entiendo, comenzar intento",
    restart: "Reiniciar",
    exitGame: "Salir del juego",
    exitGameQuestion: "\u00bfSalir del juego?",
    exitTestBody: "Est\u00e1s en modo de pr\u00e1ctica gratis. Sal ahora e inicia un intento registrado cuando quieras registrar una puntuaci\u00f3n oficial. Cada intento es gratis.",
    exitRecordedBody: "\u00bfSeguro que quieres salir? Puedes perder tu intento si abandonas antes de terminar.",
    yesExit: "S\u00ed, salir",
    cancel: "Cancelar",
    runCompleted: "Partida completada",
    testRunOnly: "Solo prueba - puntuaci\u00f3n no registrada",
    runNotRecorded: "Partida completada - puntuaci\u00f3n no registrada",
    newBestTime: "\u00a1M\u00e1s r\u00e1pido que tu \u00faltima partida!",
    firstRankedRun: "Intento registrado",
    yourBest: "M\u00e1s lento que tu \u00faltima partida ({time}) \u2014 esta partida cuenta ahora",
    rankLabel: "Puesto #{rank}",
    scoreToBeat: "Marca a batir:",
    restartFreeTrial: "Reiniciar prueba gratis",
    newAttempt: "Nuevo intento",
    exit: "Salir",
    ok: "OK",
    resetPassword: "Restablecer contrase\u00f1a",
    resetSubtitle: "Te enviaremos un enlace de restablecimiento",
    resetSuccess: "Revisa tu correo para el enlace de restablecimiento.",
    done: "Listo",
    emailAddress: "Direcci\u00f3n de correo",
    emailPlaceholder: "tu@email.com",
    sendResetLink: "Enviar enlace",
    sending: "Enviando...",
    landingNotice: "Tu \u00faltima partida es tu tiempo en la clasificaci\u00f3n \u2014 el m\u00e1s r\u00e1pido al terminar el feud gana el art\u00edculo. \u00a1Reg\u00edstrate ahora!",
    spamNotice: "Revisa tu carpeta de spam para futuras comunicaciones del anfitri\u00f3n. Podr\u00edas ser el ganador.",
    closeNotice: "Cerrar aviso",
    close: "Cerrar",
    previous: "Anterior",
    nextMedia: "Siguiente",
    goToMedia: "Ir al medio {index}",
    thumbnail: "Miniatura {index}",
    closedCancelledTitle: "Este Feud fue cancelado",
    closedEndedTitle: "Este Feud ha finalizado",
    closedCancelledBody: "Este evento fue cancelado por el anfitri\u00f3n y ya no acepta participantes.",
    closedEndedBody: "Este evento ha finalizado y ya no acepta participantes.",
    startFeudCta: "\u00bfQuieres iniciar un Feud?",
    noticeRegisterBeforePlay: "Reg\u00edstrate abajo para participar en este Feud antes de jugar.",
    noticeMissingUrl: "Falta la URL jugable del juego. Contacta con soporte.",
    errorPlayerSession: "Sesi\u00f3n de jugador no encontrada. Reg\u00edstrate primero.",
    errorRequiredFields: "Completa todos los campos obligatorios antes de continuar.",
    errorUsernameTaken: "El nombre de usuario ya est\u00e1 en uso. Elige otro.",
    errorRegistrationFailed: "Error en el registro. Int\u00e9ntalo de nuevo.",
    errorEnterEmail: "Introduce tu correo.",
    errorEnterPassword: "Introduce tu contrase\u00f1a.",
    errorAccessFailed: "Acceso fallido",
    errorResetFailed: "No se pudo enviar el correo de restablecimiento. Int\u00e9ntalo de nuevo.",
    errorEmailNotFound: "No se encontr\u00f3 ninguna cuenta con este correo.",
    sessionExpired: "Sesi\u00f3n expirada. Cierra sesi\u00f3n y vuelve a iniciar sesi\u00f3n para seguir jugando.",
    sessionExpiredShort: "Sesi\u00f3n expirada",
    askHostTitle: "Preguntar al anfitri\u00f3n",
    commentsTitle: "Comentarios",
    commentsSortLabel: "Ordenar comentarios",
    commentsSortTop: "Destacados",
    commentsSortNew: "Recientes",
    commentsCount: "{n} comentarios",
    commentsCountOne: "1 comentario",
    commentsPlaceholder: "Añade un comentario",
    commentsReplyPlaceholder: "Escribe una respuesta",
    commentsPost: "Comentar",
    commentsReply: "Responder",
    commentsReplyToFeudTeam: "Responder al equipo de Feud",
    commentsDelete: "Eliminar",
    commentsDeleteConfirm: "¿Eliminar este comentario?",
    commentsDeleted: "Este comentario fue eliminado.",
    commentsDeletedAuthor: "[eliminado]",
    commentsLike: "Me gusta",
    commentsLikedBy: "Les gusta a {names}",
    commentsEmpty: "Aún no hay comentarios. ¡Empieza la conversación!",
    commentsRegisterNotice: "Regístrate como jugador en este Feud para comentar, responder y dar me gusta.",
    commentsClosedNotice: "Los comentarios están cerrados porque este Feud ya no está activo.",
    commentsMentionNotice: "Escribe @Feud en cualquier parte de un comentario para enviarlo directamente a los moderadores de la plataforma.",
    commentsMentionModerators: "moderadores",
    commentsAddImage: "Imagen",
    commentsAddGif: "GIF",
    commentsGifSearch: "Buscar GIF",
    commentsGifPowered: "Powered by GIPHY",
    commentsGifUnavailable: "La búsqueda de GIF no está disponible ahora.",
    commentsImageTooLarge: "Las imágenes deben pesar 5 MB o menos.",
    commentsImageType: "Solo imágenes JPEG, PNG, WebP o GIF.",
    commentsRemoveAttachment: "Quitar",
    commentsContinueThread: "Continuar este hilo ({n})",
    commentsCollapse: "Ocultar respuestas",
    commentsExpand: "Mostrar {n} respuestas más",
    commentsHostBadge: "Anfitrión",
    commentsLoadError: "No se pudieron cargar los comentarios.",
    commentsPostError: "No se pudo publicar tu comentario.",
    commentsLikeError: "No se pudo actualizar tu me gusta.",
    commentsDeleteError: "No se pudo eliminar el comentario.",
    commentsMediaAlt: "Imagen adjunta",
    askHostSubtitle: "Las preguntas y respuestas p\u00fablicas son visibles para todos los que ven este Feud.",
    askHostPlaceholder: "Hacer una pregunta",
    askHostPlaceholderDisabled: "Reg\u00edstrate para hacer una pregunta p\u00fablica",
    askHostSending: "Enviando...",
    askHostSubmit: "Enviar pregunta",
    askHostReplyPlaceholder: "Escribir una respuesta p\u00fablica",
    askHostCancel: "Cancelar",
    askHostReplying: "Respondiendo...",
    askHostReply: "Responder",
    askHostRegisterNotice: "Reg\u00edstrate como jugador en este Feud para publicar una pregunta al anfitri\u00f3n.",
    askHostEmpty: "A\u00fan no hay preguntas. S\u00e9 el primer jugador registrado en preguntar algo.",
    askHostShowMore: "Mostrar m\u00e1s ({count} de {remaining} restantes)",
    askHostReplyCount: "respuesta",
    askHostRepliesCount: "respuestas",
    askHostJustNow: "Ahora mismo",
    askHostMinAgo: "Hace {n} min",
    askHostHrAgo: "Hace {n} h",
    askHostDayAgo: "Hace {n} d\u00eda",
    askHostDaysAgo: "Hace {n} d\u00edas",
    askHostMoAgo: "Hace {n} mes",
    askHostYrAgo: "Hace {n} a\u00f1o",
    askHostAnonymous: "An\u00f3nimo",
    askHostPlayer: "Jugador",
  },
  pt: {
    ended: "Encerrado",
    endsIn: "Termina em:",
    officialEvent: "Evento oficial",
    publicEvent: "P\u00fablico",
    privateEvent: "Privado",
    live: "Ao vivo",
    noVisuals: "Sem imagens",
    host: "Anfitri\u00e3o",
    seeMore: "Ver mais",
    verifiedSeller: "Vendedor verificado",
    theEvent: "O evento",
    feudId: "ID do Feud",
    readFullDetails: "Ler todos os detalhes",
    next: "Pr\u00f3ximo",
    itemFallback: "Item",
    enterCompetition: "Entrar na competi\u00e7\u00e3o",
    secureEntryHint: "Entrada segura \u2022 Acesso instant\u00e2neo",
    activeChallenge: "Desafio ativo",
    gameCredit: "Por {name}",
    challengeFallback: "O desafio",
    challengeDescriptionFallback: "Supere seus limites. Ven\u00e7a o rel\u00f3gio. Conquiste o pr\u00eamio.",
    startAttempt: "Iniciar tentativa",
    registrationRequired: "Registro obrigat\u00f3rio",
    howToPlay: "Como jogar",
    registration: "Registro",
    registrationIntro: "Garanta sua vaga na competi\u00e7\u00e3o. Todas as inscri\u00e7\u00f5es s\u00e3o verificadas e monitoradas para jogo justo.",
    benefits: [
      { title: "Fair play verificado", desc: "Monitoramento anti-trapa\u00e7a ativo" },
      { title: "Ranking global", desc: "Placar em tempo real" },
      { title: "Registro gratuito", desc: "Cadastre-se instantaneamente sem taxas ocultas" },
      { title: "Testes gr\u00e1tis ilimitados", desc: "Pratique quantas vezes quiser no modo gratuito" },
      { title: "Recompensas por indica\u00e7\u00e3o", desc: "Indique amigos e ganhe uma tentativa gr\u00e1tis" },
      { title: "1 tentativa gr\u00e1tis", desc: "Para solicitar uma tentativa gr\u00e1tis, envie mensagem para support@feuds.ca. Resposta em 48 a 72 horas." },
    ],
    status: "Status",
    playerDetails: "Dados do jogador",
    active: "Ativo",
    stepOneOfTwo: "Etapa 1 de 2",
    registerNewPlayer: "Registrar novo jogador",
    alreadyRegistered: "J\u00e1 registrado?",
    orDivider: "ou",
    googleCompleteTitle: "Conclua seu registro",
    googleSignedInAs: "Conectado com o Google como {email}",
    googleCompleteIntro: "Escolha um nome de usu\u00e1rio e informe seu telefone para concluir o registro. Isso ser\u00e1 solicitado apenas uma vez.",
    completeRegistration: "Concluir registro",
    errorEnterUsername: "Escolha um nome de usu\u00e1rio.",
    errorEnterPhone: "Digite seu n\u00famero de telefone.",
    errorGoogleFailed: "Falha no login com o Google. Tente novamente.",
    yourEmail: "Seu e-mail",
    password: "Senha",
    accessEntry: "Acessar entrada",
    checking: "Verificando...",
    forgotPassword: "Esqueceu sua senha?",
    fullName: "Nome completo",
    email: "E-mail",
    username: "Nome de usu\u00e1rio",
    address: "Endere\u00e7o",
    addressHelp: "O endere\u00e7o \u00e9 obrigat\u00f3rio para entrega.",
    code: "C\u00f3digo",
    phone: "Telefone",
    processing: "Processando...",
    register: "Registrar",
    youAreRegistered: "Voc\u00ea est\u00e1 registrado",
    welcomeUser: "Bem-vindo, {username}.",
    yourBestScore: "Seu tempo no ranking",
    logOut: "Sair",
    leaderboard: "Classifica\u00e7\u00e3o",
    totalEntries: "Total de entradas",
    loadingData: "Carregando dados...",
    noEntriesRecorded: "Nenhuma entrada registrada",
    rank: "Posi\u00e7\u00e3o",
    playerName: "Nome do jogador",
    time: "Tempo",
    anonymous: "An\u00f4nimo",
    copyright: "\u00a9 2026 Plataforma Feud. Todos os direitos reservados.",
    aboutHost: "Sobre {host}",
    instructions: "Instru\u00e7\u00f5es",
    gameFallback: "Jogo",
    gameLoading: "Carregando o jogo...",
    noInstructions: "Ainda n\u00e3o h\u00e1 instru\u00e7\u00f5es dispon\u00edveis para este jogo.",
    important: "Importante",
    warningBody: "N\u00e3o feche a janela do jogo at\u00e9 terminar totalmente ou voc\u00ea perder\u00e1 sua tentativa.",
    understandStartAttempt: "Entendi, iniciar tentativa",
    restart: "Reiniciar",
    exitGame: "Sair do jogo",
    exitGameQuestion: "Sair do jogo?",
    exitTestBody: "Voc\u00ea est\u00e1 no modo de pr\u00e1tica gr\u00e1tis. Saia agora e inicie uma tentativa registrada quando quiser registrar uma pontua\u00e7\u00e3o oficial. Cada tentativa \u00e9 gr\u00e1tis.",
    exitRecordedBody: "Tem certeza de que deseja sair? Voc\u00ea pode perder sua tentativa se sair antes de terminar.",
    yesExit: "Sim, sair",
    cancel: "Cancelar",
    runCompleted: "Partida conclu\u00edda",
    testRunOnly: "Apenas teste - pontua\u00e7\u00e3o n\u00e3o registrada",
    runNotRecorded: "Partida conclu\u00edda - pontua\u00e7\u00e3o n\u00e3o registrada",
    newBestTime: "Mais rápido que sua última partida!",
    firstRankedRun: "Tentativa registrada",
    yourBest: "Mais lento que sua última partida ({time}) — esta partida agora conta",
    rankLabel: "Posi\u00e7\u00e3o #{rank}",
    scoreToBeat: "Marca a bater:",
    restartFreeTrial: "Reiniciar teste gr\u00e1tis",
    newAttempt: "Nova tentativa",
    exit: "Sair",
    ok: "OK",
    resetPassword: "Redefinir senha",
    resetSubtitle: "Enviaremos um link de redefini\u00e7\u00e3o",
    resetSuccess: "Verifique seu e-mail para o link de redefini\u00e7\u00e3o.",
    done: "Conclu\u00eddo",
    emailAddress: "Endere\u00e7o de e-mail",
    emailPlaceholder: "seu@email.com",
    sendResetLink: "Enviar link",
    sending: "Enviando...",
    landingNotice: "Sua última partida é seu tempo no ranking — o mais rápido ao fim do feud vence o item. Cadastre-se agora!",
    spamNotice: "Verifique sua pasta de spam para futuras comunica\u00e7\u00f5es do anfitri\u00e3o. Voc\u00ea pode ser o vencedor.",
    closeNotice: "Fechar aviso",
    close: "Fechar",
    previous: "Anterior",
    nextMedia: "Pr\u00f3ximo",
    goToMedia: "Ir para m\u00eddia {index}",
    thumbnail: "Miniatura {index}",
    closedCancelledTitle: "Este Feud foi cancelado",
    closedEndedTitle: "Este Feud terminou",
    closedCancelledBody: "Este evento foi cancelado pelo anfitri\u00e3o e n\u00e3o aceita mais participantes.",
    closedEndedBody: "Este evento terminou e n\u00e3o aceita mais participantes.",
    startFeudCta: "Quer iniciar um Feud?",
    noticeRegisterBeforePlay: "Registre-se abaixo para participar deste Feud antes de jogar.",
    noticeMissingUrl: "O jogo n\u00e3o possui URL jog\u00e1vel. Entre em contato com o suporte.",
    errorPlayerSession: "Sess\u00e3o do jogador n\u00e3o encontrada. Registre-se primeiro.",
    errorRequiredFields: "Preencha todos os campos obrigat\u00f3rios antes de continuar.",
    errorUsernameTaken: "Nome de usu\u00e1rio j\u00e1 em uso. Escolha outro.",
    errorRegistrationFailed: "Falha no registro. Tente novamente.",
    errorEnterEmail: "Digite seu e-mail.",
    errorEnterPassword: "Digite sua senha.",
    errorAccessFailed: "Falha no acesso",
    errorResetFailed: "Falha ao enviar o e-mail de redefini\u00e7\u00e3o. Tente novamente.",
    errorEmailNotFound: "Nenhuma conta encontrada com este e-mail.",
    sessionExpired: "Sess\u00e3o expirada. Saia e entre novamente para continuar jogando.",
    sessionExpiredShort: "Sess\u00e3o expirada",
    askHostTitle: "Perguntar ao anfitri\u00e3o",
    commentsTitle: "Comentários",
    commentsSortLabel: "Ordenar comentários",
    commentsSortTop: "Em alta",
    commentsSortNew: "Recentes",
    commentsCount: "{n} comentários",
    commentsCountOne: "1 comentário",
    commentsPlaceholder: "Adicionar um comentário",
    commentsReplyPlaceholder: "Escreva uma resposta",
    commentsPost: "Comentar",
    commentsReply: "Responder",
    commentsReplyToFeudTeam: "Responder à equipe Feud",
    commentsDelete: "Excluir",
    commentsDeleteConfirm: "Excluir este comentário?",
    commentsDeleted: "Este comentário foi excluído.",
    commentsDeletedAuthor: "[excluído]",
    commentsLike: "Curtir",
    commentsLikedBy: "Curtido por {names}",
    commentsEmpty: "Nenhum comentário ainda. Comece a conversa!",
    commentsRegisterNotice: "Registre-se como jogador neste Feud para comentar, responder e curtir.",
    commentsClosedNotice: "Os comentários estão fechados porque este Feud não está mais ativo.",
    commentsMentionNotice: "Digite @Feud em qualquer parte de um comentário para enviá-lo diretamente aos moderadores da plataforma.",
    commentsMentionModerators: "moderadores",
    commentsAddImage: "Imagem",
    commentsAddGif: "GIF",
    commentsGifSearch: "Buscar GIFs",
    commentsGifPowered: "Powered by GIPHY",
    commentsGifUnavailable: "A busca de GIFs está indisponível no momento.",
    commentsImageTooLarge: "As imagens devem ter no máximo 5 MB.",
    commentsImageType: "Apenas imagens JPEG, PNG, WebP ou GIF.",
    commentsRemoveAttachment: "Remover",
    commentsContinueThread: "Continuar esta conversa ({n})",
    commentsCollapse: "Recolher respostas",
    commentsExpand: "Mostrar mais {n} respostas",
    commentsHostBadge: "Anfitrião",
    commentsLoadError: "Não foi possível carregar os comentários.",
    commentsPostError: "Não foi possível publicar seu comentário.",
    commentsLikeError: "Não foi possível atualizar sua curtida.",
    commentsDeleteError: "Não foi possível excluir o comentário.",
    commentsMediaAlt: "Imagem anexada",
    askHostSubtitle: "Perguntas e respostas p\u00fablicas s\u00e3o vis\u00edveis para todos que visualizam este Feud.",
    askHostPlaceholder: "Fazer uma pergunta",
    askHostPlaceholderDisabled: "Registre-se para fazer uma pergunta p\u00fablica",
    askHostSending: "Enviando...",
    askHostSubmit: "Enviar pergunta",
    askHostReplyPlaceholder: "Escrever uma resposta p\u00fablica",
    askHostCancel: "Cancelar",
    askHostReplying: "Respondendo...",
    askHostReply: "Responder",
    askHostRegisterNotice: "Registre-se como jogador neste Feud para postar uma pergunta p\u00fablica ao anfitri\u00e3o.",
    askHostEmpty: "Nenhuma pergunta ainda. Seja o primeiro jogador registrado a perguntar algo.",
    askHostShowMore: "Mostrar mais ({count} de {remaining} restantes)",
    askHostReplyCount: "resposta",
    askHostRepliesCount: "respostas",
    askHostJustNow: "Agora mesmo",
    askHostMinAgo: "H\u00e1 {n} min",
    askHostHrAgo: "H\u00e1 {n} h",
    askHostDayAgo: "H\u00e1 {n} dia",
    askHostDaysAgo: "H\u00e1 {n} dias",
    askHostMoAgo: "H\u00e1 {n} m\u00eas",
    askHostYrAgo: "H\u00e1 {n} ano",
    askHostAnonymous: "An\u00f4nimo",
    askHostPlayer: "Jogador",
  },
  de: {
    ended: "Beendet",
    endsIn: "Endet in:",
    officialEvent: "Offizielles Event",
    publicEvent: "\u00d6ffentlich",
    privateEvent: "Privat",
    live: "Live",
    noVisuals: "Keine Medien",
    host: "Host",
    seeMore: "Mehr sehen",
    verifiedSeller: "Verifizierter Verk\u00e4ufer",
    theEvent: "Das Event",
    feudId: "Feud-ID",
    readFullDetails: "Alle Details lesen",
    next: "Weiter",
    itemFallback: "Artikel",
    enterCompetition: "Wettbewerb betreten",
    secureEntryHint: "Sicherer Einstieg \u2022 Sofortiger Zugang",
    activeChallenge: "Aktive Herausforderung",
    challengeFallback: "Die Herausforderung",
    challengeDescriptionFallback: "Gehe an deine Grenzen. Schlage die Zeit. Hol dir den Preis.",
    startAttempt: "Versuch starten",
    registrationRequired: "Registrierung erforderlich",
    howToPlay: "Spielanleitung",
    registration: "Registrierung",
    registrationIntro: "Sichere dir deinen Platz im Wettbewerb. Alle Eintr\u00e4ge werden gepr\u00fcft und fair \u00fcberwacht.",
    benefits: [
      { title: "Fair Play gepr\u00fcft", desc: "Anti-Cheat-\u00dcberwachung aktiv" },
      { title: "Globales Ranking", desc: "Echtzeit-Bestenliste" },
      { title: "Kostenlose Registrierung", desc: "Sofort anmelden ohne versteckte Geb\u00fchren" },
      { title: "Unbegrenzte Gratis-Testl\u00e4ufe", desc: "Beliebig oft im Gratis-Modus \u00fcben" },
    ],
    status: "Status",
    playerDetails: "Spielerdaten",
    active: "Aktiv",
    stepOneOfTwo: "Schritt 1 von 2",
    registerNewPlayer: "Neuen Spieler registrieren",
    alreadyRegistered: "Bereits registriert?",
    orDivider: "oder",
    googleCompleteTitle: "Registrierung abschließen",
    googleSignedInAs: "Mit Google angemeldet als {email}",
    googleCompleteIntro: "Wähle einen Benutzernamen und gib deine Telefonnummer ein, um die Registrierung abzuschließen. Du wirst nur einmal danach gefragt.",
    completeRegistration: "Registrierung abschließen",
    errorEnterUsername: "Bitte wähle einen Benutzernamen.",
    errorEnterPhone: "Bitte gib deine Telefonnummer ein.",
    errorGoogleFailed: "Google-Anmeldung fehlgeschlagen. Bitte versuche es erneut.",
    yourEmail: "Deine E-Mail",
    password: "Passwort",
    accessEntry: "Zugang \u00f6ffnen",
    checking: "Pr\u00fcfung...",
    forgotPassword: "Passwort vergessen?",
    fullName: "Vollst\u00e4ndiger Name",
    email: "E-Mail",
    username: "Benutzername",
    address: "Adresse",
    addressHelp: "Die Adresse ist f\u00fcr die Lieferung erforderlich.",
    code: "Vorwahl",
    phone: "Telefon",
    processing: "Verarbeitung...",
    register: "Registrieren",
    youAreRegistered: "Du bist registriert",
    welcomeUser: "Willkommen, {username}.",
    yourBestScore: "Deine Ranglistenzeit",
    logOut: "Abmelden",
    leaderboard: "Bestenliste",
    totalEntries: "Gesamteintr\u00e4ge",
    loadingData: "Daten werden geladen...",
    noEntriesRecorded: "Keine Eintr\u00e4ge vorhanden",
    rank: "Rang",
    playerName: "Spielername",
    time: "Zeit",
    anonymous: "Anonym",
    copyright: "\u00a9 2026 Feud-Plattform. Alle Rechte vorbehalten.",
    aboutHost: "\u00dcber {host}",
    instructions: "Anweisungen",
    gameFallback: "Spiel",
    gameLoading: "Spiel wird geladen...",
    noInstructions: "F\u00fcr dieses Spiel sind noch keine Anweisungen verf\u00fcgbar.",
    important: "Wichtig",
    warningBody: "Schlie\u00dfe das Spielfenster nicht, bevor du das Spiel vollst\u00e4ndig beendet hast, sonst verlierst du deinen Versuch.",
    understandStartAttempt: "Verstanden, Versuch starten",
    restart: "Neu starten",
    exitGame: "Spiel verlassen",
    exitGameQuestion: "Spiel verlassen?",
    exitTestBody: "Du bist im kostenlosen \u00dcbungsmodus. Beende ihn jetzt und starte einen gewerteten Versuch, wenn du einen offiziellen Score setzen willst. Jeder Versuch ist kostenlos.",
    exitRecordedBody: "M\u00f6chtest du wirklich beenden? Du k\u00f6nntest deinen Versuch verlieren, wenn du vor dem Abschluss gehst.",
    yesExit: "Ja, verlassen",
    cancel: "Abbrechen",
    runCompleted: "Lauf abgeschlossen",
    testRunOnly: "Nur Testlauf - Score nicht gespeichert",
    runNotRecorded: "Lauf abgeschlossen - Score nicht gespeichert",
    newBestTime: "Schneller als dein letzter Lauf!",
    firstRankedRun: "Versuch gespeichert",
    yourBest: "Langsamer als dein letzter Lauf ({time}) — dieser Lauf zählt jetzt",
    rankLabel: "Rang #{rank}",
    scoreToBeat: "Zu schlagende Zeit:",
    restartFreeTrial: "Gratis-Test neu starten",
    newAttempt: "Neuer Versuch",
    exit: "Beenden",
    ok: "OK",
    resetPassword: "Passwort zur\u00fccksetzen",
    resetSubtitle: "Wir senden dir einen Reset-Link",
    resetSuccess: "Pr\u00fcfe deine E-Mails f\u00fcr den Reset-Link.",
    done: "Fertig",
    emailAddress: "E-Mail-Adresse",
    emailPlaceholder: "dein@email.com",
    sendResetLink: "Link senden",
    sending: "Wird gesendet...",
    landingNotice: "Dein letzter Lauf ist deine Ranglistenzeit — die schnellste bei Feud-Ende gewinnt den Artikel. Jetzt registrieren!",
    spamNotice: "Pr\u00fcfe deinen Spam-Ordner auf k\u00fcnftige Nachrichten des Hosts. Vielleicht bist du der Gewinner.",
    closeNotice: "Hinweis schlie\u00dfen",
    close: "Schlie\u00dfen",
    previous: "Zur\u00fcck",
    nextMedia: "Weiter",
    goToMedia: "Zu Medium {index}",
    thumbnail: "Vorschaubild {index}",
    closedCancelledTitle: "Dieses Feud wurde abgebrochen",
    closedEndedTitle: "Dieses Feud ist beendet",
    closedCancelledBody: "Dieses Event wurde vom Host abgesagt und nimmt keine Teilnehmer mehr an.",
    closedEndedBody: "Dieses Event ist beendet und nimmt keine Teilnehmer mehr an.",
    startFeudCta: "M\u00f6chtest du ein Feud starten?",
    noticeRegisterBeforePlay: "Bitte registriere dich unten, bevor du an diesem Feud teilnimmst.",
    noticeMissingUrl: "F\u00fcr das Spiel fehlt eine spielbare URL. Bitte kontaktiere den Support.",
    errorPlayerSession: "Spielersitzung nicht gefunden. Bitte zuerst registrieren.",
    errorRequiredFields: "Bitte f\u00fclle alle Pflichtfelder aus, bevor du fortf\u00e4hrst.",
    errorUsernameTaken: "Benutzername bereits vergeben. Bitte w\u00e4hle einen anderen.",
    errorRegistrationFailed: "Registrierung fehlgeschlagen. Bitte versuche es erneut.",
    errorEnterEmail: "Bitte gib deine E-Mail ein.",
    errorEnterPassword: "Bitte gib dein Passwort ein.",
    errorAccessFailed: "Zugriff fehlgeschlagen",
    errorResetFailed: "E-Mail zum Zur\u00fccksetzen konnte nicht gesendet werden. Bitte versuche es erneut.",
    errorEmailNotFound: "Kein Konto mit dieser E-Mail gefunden.",
    sessionExpired: "Sitzung abgelaufen. Bitte abmelden und erneut anmelden, um weiterzuspielen.",
    sessionExpiredShort: "Sitzung abgelaufen",
    askHostTitle: "Frage an den Host",
    commentsTitle: "Kommentare",
    commentsSortLabel: "Kommentare sortieren",
    commentsSortTop: "Beliebt",
    commentsSortNew: "Neu",
    commentsCount: "{n} Kommentare",
    commentsCountOne: "1 Kommentar",
    commentsPlaceholder: "Kommentar schreiben",
    commentsReplyPlaceholder: "Antwort schreiben",
    commentsPost: "Kommentieren",
    commentsReply: "Antworten",
    commentsReplyToFeudTeam: "Dem Feud-Team antworten",
    commentsDelete: "Löschen",
    commentsDeleteConfirm: "Diesen Kommentar löschen?",
    commentsDeleted: "Dieser Kommentar wurde gelöscht.",
    commentsDeletedAuthor: "[gelöscht]",
    commentsLike: "Gefällt mir",
    commentsLikedBy: "Gefällt {names}",
    commentsEmpty: "Noch keine Kommentare. Starte das Gespräch!",
    commentsRegisterNotice: "Registriere dich als Spieler für dieses Feud, um zu kommentieren, zu antworten und zu liken.",
    commentsClosedNotice: "Die Kommentare sind geschlossen, weil dieses Feud nicht mehr aktiv ist.",
    commentsMentionNotice: "Schreibe @Feud irgendwo in einen Kommentar, um ihn direkt an die Moderatoren der Plattform zu senden.",
    commentsMentionModerators: "Moderatoren",
    commentsAddImage: "Bild",
    commentsAddGif: "GIF",
    commentsGifSearch: "GIFs suchen",
    commentsGifPowered: "Powered by GIPHY",
    commentsGifUnavailable: "Die GIF-Suche ist gerade nicht verfügbar.",
    commentsImageTooLarge: "Bilder dürfen höchstens 5 MB groß sein.",
    commentsImageType: "Nur JPEG-, PNG-, WebP- oder GIF-Bilder.",
    commentsRemoveAttachment: "Entfernen",
    commentsContinueThread: "Diesen Thread fortsetzen ({n})",
    commentsCollapse: "Antworten einklappen",
    commentsExpand: "{n} weitere Antworten anzeigen",
    commentsHostBadge: "Host",
    commentsLoadError: "Kommentare konnten nicht geladen werden.",
    commentsPostError: "Dein Kommentar konnte nicht gepostet werden.",
    commentsLikeError: "Dein Like konnte nicht aktualisiert werden.",
    commentsDeleteError: "Der Kommentar konnte nicht gelöscht werden.",
    commentsMediaAlt: "Angehängtes Bild",
    askHostSubtitle: "\u00d6ffentliche Fragen und Antworten sind f\u00fcr alle sichtbar, die dieses Feud ansehen.",
    askHostPlaceholder: "Eine Frage stellen",
    askHostPlaceholderDisabled: "Registriere dich, um eine \u00f6ffentliche Frage zu stellen",
    askHostSending: "Wird gesendet...",
    askHostSubmit: "Frage senden",
    askHostReplyPlaceholder: "\u00d6ffentliche Antwort schreiben",
    askHostCancel: "Abbrechen",
    askHostReplying: "Antworten...",
    askHostReply: "Antworten",
    askHostRegisterNotice: "Registriere dich als Spieler, um dem Host eine \u00f6ffentliche Frage zu stellen.",
    askHostEmpty: "Noch keine Fragen. Sei der erste registrierte Spieler, der etwas fragt.",
    askHostShowMore: "Mehr anzeigen ({count} von {remaining} verbleibend)",
    askHostReplyCount: "Antwort",
    askHostRepliesCount: "Antworten",
    askHostJustNow: "Gerade eben",
    askHostMinAgo: "Vor {n} Min.",
    askHostHrAgo: "Vor {n} Std.",
    askHostDayAgo: "Vor {n} Tag",
    askHostDaysAgo: "Vor {n} Tagen",
    askHostMoAgo: "Vor {n} Mon.",
    askHostYrAgo: "Vor {n} Jahr",
    askHostAnonymous: "Anonym",
    askHostPlayer: "Spieler",
  },
  it: {
    ended: "Terminato",
    endsIn: "Termina tra:",
    officialEvent: "Evento ufficiale",
    publicEvent: "Pubblico",
    privateEvent: "Privato",
    live: "Live",
    noVisuals: "Nessun contenuto visivo",
    host: "Host",
    seeMore: "Vedi di pi\u00f9",
    verifiedSeller: "Venditore verificato",
    theEvent: "L'evento",
    feudId: "ID Feud",
    readFullDetails: "Leggi tutti i dettagli",
    next: "Avanti",
    itemFallback: "Articolo",
    enterCompetition: "Entra nella competizione",
    secureEntryHint: "Ingresso sicuro \u2022 Accesso immediato",
    activeChallenge: "Sfida attiva",
    challengeFallback: "La sfida",
    challengeDescriptionFallback: "Supera i tuoi limiti. Batti il tempo. Vinci il premio.",
    startAttempt: "Avvia tentativo",
    registrationRequired: "Registrazione richiesta",
    howToPlay: "Come si gioca",
    registration: "Registrazione",
    registrationIntro: "Assicurati il tuo posto nella competizione. Tutte le iscrizioni sono verificate e monitorate per garantire correttezza.",
    benefits: [
      { title: "Fair play verificato", desc: "Monitoraggio anti-cheat attivo" },
      { title: "Classifica globale", desc: "Leaderboard in tempo reale" },
      { title: "Registrazione gratuita", desc: "Iscriviti subito senza costi nascosti" },
      { title: "Prove gratuite illimitate", desc: "Allenati tutte le volte che vuoi" },
    ],
    status: "Stato",
    playerDetails: "Dettagli giocatore",
    active: "Attivo",
    stepOneOfTwo: "Passo 1 di 2",
    registerNewPlayer: "Registra nuovo giocatore",
    alreadyRegistered: "Gi\u00e0 registrato?",
    orDivider: "oppure",
    googleCompleteTitle: "Completa la registrazione",
    googleSignedInAs: "Accesso effettuato con Google come {email}",
    googleCompleteIntro: "Scegli uno username e inserisci il tuo numero di telefono per completare la registrazione. Ti verr\u00e0 chiesto solo una volta.",
    completeRegistration: "Completa registrazione",
    errorEnterUsername: "Scegli uno username.",
    errorEnterPhone: "Inserisci il tuo numero di telefono.",
    errorGoogleFailed: "Accesso con Google non riuscito. Riprova.",
    yourEmail: "La tua email",
    password: "Password",
    accessEntry: "Accedi",
    checking: "Controllo...",
    forgotPassword: "Hai dimenticato la password?",
    fullName: "Nome completo",
    email: "Email",
    username: "Username",
    address: "Indirizzo",
    addressHelp: "L'indirizzo \u00e8 richiesto per la consegna.",
    code: "Codice",
    phone: "Telefono",
    processing: "Elaborazione...",
    register: "Registrati",
    youAreRegistered: "Sei registrato",
    welcomeUser: "Benvenuto, {username}.",
    yourBestScore: "Il tuo tempo in classifica",
    logOut: "Esci",
    leaderboard: "Classifica",
    totalEntries: "Totale iscrizioni",
    loadingData: "Caricamento dati...",
    noEntriesRecorded: "Nessun risultato registrato",
    rank: "Posizione",
    playerName: "Nome giocatore",
    time: "Tempo",
    anonymous: "Anonimo",
    copyright: "\u00a9 2026 Piattaforma Feud. Tutti i diritti riservati.",
    aboutHost: "Informazioni su {host}",
    instructions: "Istruzioni",
    gameFallback: "Gioco",
    gameLoading: "Caricamento del gioco...",
    noInstructions: "Nessuna istruzione disponibile per questo gioco.",
    important: "Importante",
    warningBody: "Non chiudere la finestra di gioco finch\u00e9 non hai finito completamente o perderai il tentativo.",
    understandStartAttempt: "Ho capito, avvia tentativo",
    restart: "Riavvia",
    exitGame: "Esci dal gioco",
    exitGameQuestion: "Uscire dal gioco?",
    exitTestBody: "Sei in modalit\u00e0 allenamento gratuita. Esci ora e avvia un tentativo registrato quando sarai pronto a registrare un punteggio ufficiale. Ogni tentativo \u00e8 gratuito.",
    exitRecordedBody: "Sei sicuro di voler uscire? Potresti perdere il tentativo se lasci prima di terminare.",
    yesExit: "S\u00ec, esci",
    cancel: "Annulla",
    runCompleted: "Partita completata",
    testRunOnly: "Solo prova - punteggio non registrato",
    runNotRecorded: "Partita completata - punteggio non registrato",
    newBestTime: "Più veloce della tua ultima partita!",
    firstRankedRun: "Tentativo registrato",
    yourBest: "Più lento della tua ultima partita ({time}) — ora conta questa partita",
    rankLabel: "Posizione #{rank}",
    scoreToBeat: "Tempo da battere:",
    restartFreeTrial: "Riavvia prova gratuita",
    newAttempt: "Nuovo tentativo",
    exit: "Esci",
    ok: "OK",
    resetPassword: "Reimposta password",
    resetSubtitle: "Ti invieremo un link di reset",
    resetSuccess: "Controlla la tua email per il link di reset.",
    done: "Fatto",
    emailAddress: "Indirizzo email",
    emailPlaceholder: "tu@email.com",
    sendResetLink: "Invia link",
    sending: "Invio...",
    landingNotice: "La tua ultima partita è il tuo tempo in classifica — il più veloce alla fine del feud vince l'articolo. Registrati ora!",
    spamNotice: "Controlla la cartella spam per future comunicazioni dell'host. Potresti essere il vincitore.",
    closeNotice: "Chiudi avviso",
    close: "Chiudi",
    previous: "Precedente",
    nextMedia: "Successivo",
    goToMedia: "Vai al media {index}",
    thumbnail: "Miniatura {index}",
    closedCancelledTitle: "Questo Feud \u00e8 stato annullato",
    closedEndedTitle: "Questo Feud \u00e8 terminato",
    closedCancelledBody: "Questo evento \u00e8 stato annullato dall'host e non accetta pi\u00f9 partecipanti.",
    closedEndedBody: "Questo evento \u00e8 terminato e non accetta pi\u00f9 partecipanti.",
    startFeudCta: "Vuoi iniziare un Feud?",
    noticeRegisterBeforePlay: "Registrati qui sotto per partecipare a questo Feud prima di giocare.",
    noticeMissingUrl: "Al gioco manca un URL giocabile. Contatta il supporto.",
    errorPlayerSession: "Sessione giocatore non trovata. Registrati prima.",
    errorRequiredFields: "Compila tutti i campi obbligatori prima di continuare.",
    errorUsernameTaken: "Username gi\u00e0 in uso. Scegline un altro.",
    errorRegistrationFailed: "Registrazione non riuscita. Riprova.",
    errorEnterEmail: "Inserisci la tua email.",
    errorEnterPassword: "Inserisci la tua password.",
    errorAccessFailed: "Accesso non riuscito",
    errorResetFailed: "Invio email di reset non riuscito. Riprova.",
    errorEmailNotFound: "Nessun account trovato con questa email.",
    sessionExpired: "Sessione scaduta. Effettua il logout e accedi di nuovo per continuare a giocare.",
    sessionExpiredShort: "Sessione scaduta",
    askHostTitle: "Chiedi all'host",
    commentsTitle: "Commenti",
    commentsSortLabel: "Ordina commenti",
    commentsSortTop: "Popolari",
    commentsSortNew: "Recenti",
    commentsCount: "{n} commenti",
    commentsCountOne: "1 commento",
    commentsPlaceholder: "Aggiungi un commento",
    commentsReplyPlaceholder: "Scrivi una risposta",
    commentsPost: "Commenta",
    commentsReply: "Rispondi",
    commentsReplyToFeudTeam: "Rispondi al team Feud",
    commentsDelete: "Elimina",
    commentsDeleteConfirm: "Eliminare questo commento?",
    commentsDeleted: "Questo commento è stato eliminato.",
    commentsDeletedAuthor: "[eliminato]",
    commentsLike: "Mi piace",
    commentsLikedBy: "Piace a {names}",
    commentsEmpty: "Ancora nessun commento. Inizia la conversazione!",
    commentsRegisterNotice: "Registrati come giocatore su questo Feud per commentare, rispondere e mettere mi piace.",
    commentsClosedNotice: "I commenti sono chiusi perché questo Feud non è più attivo.",
    commentsMentionNotice: "Scrivi @Feud in qualsiasi punto di un commento per inviarlo direttamente ai moderatori della piattaforma.",
    commentsMentionModerators: "moderatori",
    commentsAddImage: "Immagine",
    commentsAddGif: "GIF",
    commentsGifSearch: "Cerca GIF",
    commentsGifPowered: "Powered by GIPHY",
    commentsGifUnavailable: "La ricerca GIF non è disponibile al momento.",
    commentsImageTooLarge: "Le immagini devono pesare al massimo 5 MB.",
    commentsImageType: "Solo immagini JPEG, PNG, WebP o GIF.",
    commentsRemoveAttachment: "Rimuovi",
    commentsContinueThread: "Continua questa discussione ({n})",
    commentsCollapse: "Comprimi risposte",
    commentsExpand: "Mostra altre {n} risposte",
    commentsHostBadge: "Host",
    commentsLoadError: "Impossibile caricare i commenti.",
    commentsPostError: "Impossibile pubblicare il tuo commento.",
    commentsLikeError: "Impossibile aggiornare il tuo mi piace.",
    commentsDeleteError: "Impossibile eliminare il commento.",
    commentsMediaAlt: "Immagine allegata",
    askHostSubtitle: "Le domande e le risposte pubbliche sono visibili a tutti coloro che visualizzano questo Feud.",
    askHostPlaceholder: "Fai una domanda",
    askHostPlaceholderDisabled: "Registrati per fare una domanda pubblica",
    askHostSending: "Invio...",
    askHostSubmit: "Invia domanda",
    askHostReplyPlaceholder: "Scrivi una risposta pubblica",
    askHostCancel: "Annulla",
    askHostReplying: "Risposta...",
    askHostReply: "Rispondi",
    askHostRegisterNotice: "Registrati come giocatore in questo Feud per inviare una domanda pubblica all'host.",
    askHostEmpty: "Ancora nessuna domanda. Sii il primo giocatore registrato a chiedere qualcosa.",
    askHostShowMore: "Mostra di pi\u00f9 ({count} di {remaining} rimanenti)",
    askHostReplyCount: "risposta",
    askHostRepliesCount: "risposte",
    askHostJustNow: "Proprio ora",
    askHostMinAgo: "{n} min fa",
    askHostHrAgo: "{n} ore fa",
    askHostDayAgo: "{n} giorno fa",
    askHostDaysAgo: "{n} giorni fa",
    askHostMoAgo: "{n} mese fa",
    askHostYrAgo: "{n} anno fa",
    askHostAnonymous: "Anonimo",
    askHostPlayer: "Giocatore",
  },
  zh: {
    ended: "\u5df2\u7ed3\u675f",
    endsIn: "\u7ed3\u675f\u4e8e:",
    officialEvent: "\u5b98\u65b9\u6d3b\u52a8",
    publicEvent: "\u516c\u5f00",
    privateEvent: "\u79c1\u5bc6",
    live: "\u8fdb\u884c\u4e2d",
    noVisuals: "\u6682\u65e0\u56fe\u7247",
    host: "\u4e3b\u529e\u65b9",
    seeMore: "\u67e5\u770b\u66f4\u591a",
    verifiedSeller: "\u5df2\u9a8c\u8bc1\u5356\u5bb6",
    theEvent: "\u6d3b\u52a8",
    feudId: "Feud ID",
    readFullDetails: "\u67e5\u770b\u5b8c\u6574\u8be6\u60c5",
    next: "\u4e0b\u4e00\u6b65",
    itemFallback: "\u7269\u54c1",
    enterCompetition: "\u53c2\u52a0\u6bd4\u8d5b",
    secureEntryHint: "\u5b89\u5168\u53c2\u4e0e \u2022 \u5373\u65f6\u8bbf\u95ee",
    activeChallenge: "\u5f53\u524d\u6311\u6218",
    challengeFallback: "\u6311\u6218",
    challengeDescriptionFallback: "\u6311\u6218\u6781\u9650\uff0c\u51fb\u8d25\u65f6\u95f4\uff0c\u8d62\u5f97\u5956\u54c1\u3002",
    startAttempt: "\u5f00\u59cb\u5c1d\u8bd5",
    registrationRequired: "\u9700\u8981\u6ce8\u518c",
    howToPlay: "\u73a9\u6cd5\u8bf4\u660e",
    registration: "\u6ce8\u518c",
    registrationIntro: "\u786e\u4fdd\u4f60\u5728\u6bd4\u8d5b\u4e2d\u7684\u4f4d\u7f6e\u3002\u6240\u6709\u53c2\u8d5b\u4fe1\u606f\u90fd\u4f1a\u7ecf\u8fc7\u9a8c\u8bc1\u548c\u76d1\u63a7\uff0c\u4ee5\u4fdd\u8bc1\u516c\u5e73\u7ade\u4e89\u3002",
    benefits: [
      { title: "\u516c\u5e73\u7ade\u6280\u5df2\u9a8c\u8bc1", desc: "\u53cd\u4f5c\u5f0a\u76d1\u63a7\u5df2\u542f\u7528" },
      { title: "\u5168\u7403\u6392\u540d", desc: "\u5b9e\u65f6\u6392\u884c\u699c\u66f4\u65b0" },
      { title: "\u514d\u8d39\u6ce8\u518c", desc: "\u7acb\u5373\u6ce8\u518c\uff0c\u65e0\u9690\u85cf\u8d39\u7528" },
      { title: "\u65e0\u9650\u514d\u8d39\u8bd5\u73a9", desc: "\u53ef\u5728\u514d\u8d39\u8bd5\u73a9\u6a21\u5f0f\u4e0b\u65e0\u9650\u7ec3\u4e60" },
      { title: "\u63a8\u8350\u5956\u52b1", desc: "\u9080\u8bf7\u597d\u53cb\u5e76\u5728\u4ed6\u4eec\u9996\u6b21\u8d2d\u4e70\u5c1d\u8bd5\u540e\u83b7\u5f97\u4e00\u6b21\u514d\u8d39\u673a\u4f1a" },
    ],
    status: "\u72b6\u6001",
    playerDetails: "\u73a9\u5bb6\u4fe1\u606f",
    active: "\u6d3b\u8dc3",
    stepOneOfTwo: "\u7b2c 1 \u6b65\uff0c\u5171 2 \u6b65",
    registerNewPlayer: "\u6ce8\u518c\u65b0\u73a9\u5bb6",
    alreadyRegistered: "\u5df2\u7ecf\u6ce8\u518c\u8fc7\uff1f",
    orDivider: "\u6216",
    googleCompleteTitle: "\u5b8c\u6210\u6ce8\u518c",
    googleSignedInAs: "\u5df2\u901a\u8fc7 Google \u767b\u5f55\uff1a{email}",
    googleCompleteIntro: "\u8bf7\u9009\u62e9\u7528\u6237\u540d\u5e76\u8f93\u5165\u624b\u673a\u53f7\u7801\u4ee5\u5b8c\u6210\u6ce8\u518c\u3002\u53ea\u9700\u586b\u5199\u4e00\u6b21\u3002",
    completeRegistration: "\u5b8c\u6210\u6ce8\u518c",
    errorEnterUsername: "\u8bf7\u9009\u62e9\u7528\u6237\u540d\u3002",
    errorEnterPhone: "\u8bf7\u8f93\u5165\u624b\u673a\u53f7\u7801\u3002",
    errorGoogleFailed: "Google \u767b\u5f55\u5931\u8d25\uff0c\u8bf7\u91cd\u8bd5\u3002",
    yourEmail: "\u4f60\u7684\u90ae\u7bb1",
    password: "\u5bc6\u7801",
    accessEntry: "\u8fdb\u5165\u53c2\u8d5b\u4fe1\u606f",
    checking: "\u68c0\u67e5\u4e2d...",
    forgotPassword: "\u5fd8\u8bb0\u5bc6\u7801\uff1f",
    fullName: "\u59d3\u540d",
    email: "\u90ae\u7bb1",
    username: "\u7528\u6237\u540d",
    address: "\u5730\u5740",
    addressHelp: "\u4e3a\u4e86\u914d\u9001\uff0c\u9700\u8981\u586b\u5199\u5730\u5740\u3002",
    code: "\u533a\u53f7",
    phone: "\u7535\u8bdd",
    processing: "\u5904\u7406\u4e2d...",
    register: "\u6ce8\u518c",
    youAreRegistered: "\u4f60\u5df2\u6ce8\u518c",
    welcomeUser: "\u6b22\u8fce\uff0c{username}\u3002",
    yourBestScore: "\u4f60\u7684\u6392\u884c\u699c\u6210\u7ee9",
    logOut: "\u9000\u51fa\u767b\u5f55",
    leaderboard: "\u6392\u884c\u699c",
    totalEntries: "\u603b\u53c2\u8d5b\u6570",
    loadingData: "\u6b63\u5728\u52a0\u8f7d\u6570\u636e...",
    noEntriesRecorded: "\u6682\u65e0\u8bb0\u5f55",
    rank: "\u6392\u540d",
    playerName: "\u73a9\u5bb6\u540d",
    time: "\u65f6\u95f4",
    anonymous: "\u533f\u540d",
    copyright: "\u00a9 2026 Feud Platform. \u4fdd\u7559\u6240\u6709\u6743\u5229\u3002",
    aboutHost: "\u5173\u4e8e {host}",
    instructions: "\u8bf4\u660e",
    gameFallback: "\u6e38\u620f",
    gameLoading: "\u6b63\u5728\u52a0\u8f7d\u6e38\u620f...",
    noInstructions: "\u8be5\u6e38\u620f\u6682\u65f6\u6ca1\u6709\u8bf4\u660e\u3002",
    important: "\u91cd\u8981",
    warningBody: "\u5728\u5b8c\u6574\u7ed3\u675f\u6e38\u620f\u524d\u4e0d\u8981\u5173\u95ed\u7a97\u53e3\uff0c\u5426\u5219\u4f60\u53ef\u80fd\u4f1a\u5931\u53bb\u672c\u6b21\u5c1d\u8bd5\u3002",
    understandStartAttempt: "\u6211\u5df2\u4e86\u89e3\uff0c\u5f00\u59cb\u5c1d\u8bd5",
    restart: "\u91cd\u65b0\u5f00\u59cb",
    exitGame: "\u9000\u51fa\u6e38\u620f",
    exitGameQuestion: "\u8981\u9000\u51fa\u6e38\u620f\u5417\uff1f",
    exitTestBody: "\u4f60\u5f53\u524d\u5904\u4e8e\u514d\u8d39\u7ec3\u4e60\u6a21\u5f0f\u3002\u73b0\u5728\u9000\u51fa\uff0c\u51c6\u5907\u597d\u8bb0\u5f55\u6b63\u5f0f\u6210\u7ee9\u65f6\u518d\u5f00\u59cb\u4e00\u6b21\u8ba1\u5206\u5c1d\u8bd5\u3002\u6bcf\u6b21\u5c1d\u8bd5\u90fd\u662f\u514d\u8d39\u7684\u3002",
    exitRecordedBody: "\u786e\u5b9a\u8981\u9000\u51fa\u5417\uff1f\u5982\u679c\u5728\u5b8c\u6210\u524d\u79bb\u5f00\uff0c\u4f60\u53ef\u80fd\u4f1a\u5931\u53bb\u672c\u6b21\u5c1d\u8bd5\u3002",
    yesExit: "\u662f\uff0c\u9000\u51fa",
    cancel: "\u53d6\u6d88",
    runCompleted: "\u672c\u8f6e\u5df2\u5b8c\u6210",
    testRunOnly: "\u4ec5\u8bd5\u73a9 - \u6210\u7ee9\u4e0d\u4f1a\u8bb0\u5f55",
    runNotRecorded: "\u672c\u8f6e\u5df2\u5b8c\u6210 - \u6210\u7ee9\u4e0d\u4f1a\u8bb0\u5f55",
    newBestTime: "\u6bd4\u4e0a\u4e00\u5c40\u66f4\u5feb\uff01",
    firstRankedRun: "\u5c1d\u8bd5\u5df2\u8bb0\u5f55",
    yourBest: "\u6bd4\u4e0a\u4e00\u5c40\uff08{time}\uff09\u6162 \u2014\u2014 \u672c\u5c40\u6210\u7ee9\u73b0\u5df2\u8ba1\u5165",
    rankLabel: "\u6392\u540d #{rank}",
    scoreToBeat: "\u9700\u8981\u51fb\u8d25\u7684\u6210\u7ee9\uff1a",
    restartFreeTrial: "\u91cd\u65b0\u5f00\u59cb\u514d\u8d39\u8bd5\u73a9",
    newAttempt: "\u518d\u6311\u6218\u4e00\u6b21",
    exit: "\u9000\u51fa",
    ok: "\u786e\u5b9a",
    resetPassword: "\u91cd\u7f6e\u5bc6\u7801",
    resetSubtitle: "\u6211\u4eec\u4f1a\u5411\u4f60\u53d1\u9001\u91cd\u7f6e\u94fe\u63a5",
    resetSuccess: "\u8bf7\u68c0\u67e5\u4f60\u7684\u90ae\u7bb1\u4ee5\u83b7\u53d6\u5bc6\u7801\u91cd\u7f6e\u94fe\u63a5\u3002",
    done: "\u5b8c\u6210",
    emailAddress: "\u90ae\u7bb1\u5730\u5740",
    emailPlaceholder: "your@email.com",
    sendResetLink: "\u53d1\u9001\u91cd\u7f6e\u94fe\u63a5",
    sending: "\u53d1\u9001\u4e2d...",
    landingNotice: "\u4f60\u6700\u8fd1\u4e00\u5c40\u7684\u6210\u7ee9\u5373\u6392\u884c\u699c\u6210\u7ee9\u2014\u2014\u6d3b\u52a8\u7ed3\u675f\u65f6\u6700\u5feb\u7684\u73a9\u5bb6\u8d62\u5f97\u8be5\u7269\u54c1\u3002\u7acb\u5373\u6ce8\u518c\uff01",
    spamNotice: "\u8bf7\u68c0\u67e5\u5783\u573e\u90ae\u4ef6\u6587\u4ef6\u5939\uff0c\u4ee5\u514d\u9519\u8fc7\u4e3b\u529e\u65b9\u7684\u540e\u7eed\u901a\u77e5\u3002\u4f60\u53ef\u80fd\u5c31\u662f\u8d62\u5bb6\u3002",
    closeNotice: "\u5173\u95ed\u901a\u77e5",
    close: "\u5173\u95ed",
    previous: "\u4e0a\u4e00\u5f20",
    nextMedia: "\u4e0b\u4e00\u5f20",
    goToMedia: "\u8df3\u8f6c\u5230\u5a92\u4f53 {index}",
    thumbnail: "\u7f29\u7565\u56fe {index}",
    closedCancelledTitle: "\u8be5 Feud \u5df2\u53d6\u6d88",
    closedEndedTitle: "\u8be5 Feud \u5df2\u7ed3\u675f",
    closedCancelledBody: "\u8be5\u6d3b\u52a8\u5df2\u88ab\u4e3b\u529e\u65b9\u53d6\u6d88\uff0c\u4e0d\u518d\u63a5\u53d7\u53c2\u4e0e\u8005\u3002",
    closedEndedBody: "\u8be5\u6d3b\u52a8\u5df2\u7ed3\u675f\uff0c\u4e0d\u518d\u63a5\u53d7\u53c2\u4e0e\u8005\u3002",
    startFeudCta: "\u60f3\u521b\u5efa\u4e00\u4e2a Feud \u5417\uff1f",
    noticeRegisterBeforePlay: "\u8bf7\u5148\u5728\u4e0b\u65b9\u6ce8\u518c\uff0c\u7136\u540e\u518d\u53c2\u4e0e\u6b64 Feud\u3002",
    noticeMissingUrl: "\u8be5\u6e38\u620f\u7f3a\u5c11\u53ef\u6e38\u73a9\u7684\u94fe\u63a5\u3002\u8bf7\u8054\u7cfb\u652f\u6301\u3002",
    errorPlayerSession: "\u672a\u627e\u5230\u73a9\u5bb6\u4f1a\u8bdd\u3002\u8bf7\u5148\u6ce8\u518c\u3002",
    errorRequiredFields: "\u8bf7\u5148\u586b\u5199\u6240\u6709\u5fc5\u586b\u9879\u3002",
    errorUsernameTaken: "\u7528\u6237\u540d\u5df2\u88ab\u5360\u7528\uff0c\u8bf7\u66f4\u6362\u3002",
    errorRegistrationFailed: "\u6ce8\u518c\u5931\u8d25\uff0c\u8bf7\u91cd\u8bd5\u3002",
    errorEnterEmail: "\u8bf7\u8f93\u5165\u4f60\u7684\u90ae\u7bb1\u3002",
    errorEnterPassword: "\u8bf7\u8f93\u5165\u4f60\u7684\u5bc6\u7801\u3002",
    errorAccessFailed: "\u8bbf\u95ee\u5931\u8d25",
    errorResetFailed: "\u53d1\u9001\u91cd\u7f6e\u90ae\u4ef6\u5931\u8d25\uff0c\u8bf7\u91cd\u8bd5\u3002",
    errorEmailNotFound: "\u672a\u627e\u5230\u4f7f\u7528\u6b64\u90ae\u7bb1\u7684\u8d26\u6237\u3002",
    sessionExpired: "\u4f1a\u8bdd\u5df2\u8fc7\u671f\u3002\u8bf7\u9000\u51fa\u5e76\u91cd\u65b0\u767b\u5f55\u4ee5\u7ee7\u7eed\u6e38\u620f\u3002",
    sessionExpiredShort: "\u4f1a\u8bdd\u5df2\u8fc7\u671f",
    askHostTitle: "\u5411\u4e3b\u529e\u65b9\u63d0\u95ee",
    commentsTitle: "评论",
    commentsSortLabel: "评论排序",
    commentsSortTop: "热门",
    commentsSortNew: "最新",
    commentsCount: "{n} 条评论",
    commentsCountOne: "1 条评论",
    commentsPlaceholder: "发表评论",
    commentsReplyPlaceholder: "写下回复",
    commentsPost: "评论",
    commentsReply: "回复",
    commentsReplyToFeudTeam: "回复 Feud 团队",
    commentsDelete: "删除",
    commentsDeleteConfirm: "确定删除这条评论吗？",
    commentsDeleted: "这条评论已被删除。",
    commentsDeletedAuthor: "[已删除]",
    commentsLike: "点赞",
    commentsLikedBy: "{names} 赞了",
    commentsEmpty: "还没有评论，快来开启话题吧！",
    commentsRegisterNotice: "注册成为此 Feud 的玩家即可评论、回复和点赞。",
    commentsClosedNotice: "此 Feud 已结束，评论已关闭。",
    commentsMentionNotice: "在评论中任意位置输入 @Feud，即可直接发送给平台管理员。",
    commentsMentionModerators: "管理员",
    commentsAddImage: "图片",
    commentsAddGif: "GIF",
    commentsGifSearch: "搜索 GIF",
    commentsGifPowered: "Powered by GIPHY",
    commentsGifUnavailable: "GIF 搜索暂时不可用。",
    commentsImageTooLarge: "图片不能超过 5 MB。",
    commentsImageType: "仅支持 JPEG、PNG、WebP 或 GIF 图片。",
    commentsRemoveAttachment: "移除",
    commentsContinueThread: "继续查看此讨论（{n}）",
    commentsCollapse: "收起回复",
    commentsExpand: "显示另外 {n} 条回复",
    commentsHostBadge: "主办方",
    commentsLoadError: "无法加载评论。",
    commentsPostError: "无法发布你的评论。",
    commentsLikeError: "无法更新你的点赞。",
    commentsDeleteError: "无法删除这条评论。",
    commentsMediaAlt: "附加图片",
    askHostSubtitle: "\u516c\u5f00\u95ee\u9898\u548c\u56de\u590d\u5bf9\u6240\u6709\u67e5\u770b\u6b64 Feud \u7684\u4eba\u53ef\u89c1\u3002",
    askHostPlaceholder: "\u63d0\u4e00\u4e2a\u95ee\u9898",
    askHostPlaceholderDisabled: "\u6ce8\u518c\u540e\u53ef\u63d0\u95ee\u516c\u5f00\u95ee\u9898",
    askHostSending: "\u53d1\u9001\u4e2d...",
    askHostSubmit: "\u53d1\u9001\u95ee\u9898",
    askHostReplyPlaceholder: "\u5199\u4e00\u6761\u516c\u5f00\u56de\u590d",
    askHostCancel: "\u53d6\u6d88",
    askHostReplying: "\u56de\u590d\u4e2d...",
    askHostReply: "\u56de\u590d",
    askHostRegisterNotice: "\u6ce8\u518c\u4e3a\u6b64 Feud \u7684\u73a9\u5bb6\u540e\u53ef\u5411\u4e3b\u529e\u65b9\u53d1\u5e03\u516c\u5f00\u95ee\u9898\u3002",
    askHostEmpty: "\u6682\u65e0\u516c\u5f00\u95ee\u9898\u3002\u6210\u4e3a\u7b2c\u4e00\u4e2a\u63d0\u95ee\u7684\u6ce8\u518c\u73a9\u5bb6\u3002",
    askHostShowMore: "\u663e\u793a\u66f4\u591a\uff08{count}/{remaining} \u5269\u4f59\uff09",
    askHostReplyCount: "\u6761\u56de\u590d",
    askHostRepliesCount: "\u6761\u56de\u590d",
    askHostJustNow: "\u521a\u521a",
    askHostMinAgo: "{n} \u5206\u949f\u524d",
    askHostHrAgo: "{n} \u5c0f\u65f6\u524d",
    askHostDayAgo: "{n} \u5929\u524d",
    askHostDaysAgo: "{n} \u5929\u524d",
    askHostMoAgo: "{n} \u4e2a\u6708\u524d",
    askHostYrAgo: "{n} \u5e74\u524d",
    askHostAnonymous: "\u533f\u540d",
    askHostPlayer: "\u73a9\u5bb6",
  },
  ja: {
    ended: "\u7d42\u4e86",
    endsIn: "\u7d42\u4e86\u307e\u3067:",
    officialEvent: "\u516c\u5f0f\u30a4\u30d9\u30f3\u30c8",
    publicEvent: "\u516c\u958b",
    privateEvent: "\u975e\u516c\u958b",
    live: "\u30e9\u30a4\u30d6",
    noVisuals: "\u8868\u793a\u3067\u304d\u308b\u753b\u50cf\u304c\u3042\u308a\u307e\u305b\u3093",
    host: "\u30db\u30b9\u30c8",
    seeMore: "\u3082\u3063\u3068\u898b\u308b",
    verifiedSeller: "\u8a8d\u8a3c\u6e08\u307f\u8ca9\u58f2\u8005",
    theEvent: "\u30a4\u30d9\u30f3\u30c8",
    feudId: "Feud ID",
    readFullDetails: "\u8a73\u7d30\u3092\u8aad\u3080",
    next: "\u6b21\u3078",
    itemFallback: "\u5546\u54c1",
    enterCompetition: "\u7af6\u6280\u306b\u53c2\u52a0",
    secureEntryHint: "\u5b89\u5168\u306a\u53c2\u52a0 \u2022 \u5373\u6642\u30a2\u30af\u30bb\u30b9",
    activeChallenge: "\u9032\u884c\u4e2d\u306e\u30c1\u30e3\u30ec\u30f3\u30b8",
    challengeFallback: "\u30c1\u30e3\u30ec\u30f3\u30b8",
    challengeDescriptionFallback: "\u9650\u754c\u306b\u6311\u3081\u3002\u30bf\u30a4\u30e0\u3092\u7834\u308c\u3002\u8cde\u54c1\u3092\u3064\u304b\u3081\u3002",
    startAttempt: "\u6311\u6226\u3092\u958b\u59cb",
    registrationRequired: "\u767b\u9332\u304c\u5fc5\u8981\u3067\u3059",
    howToPlay: "\u904a\u3073\u65b9",
    registration: "\u767b\u9332",
    registrationIntro: "\u7af6\u6280\u3078\u306e\u53c2\u52a0\u67a0\u3092\u78ba\u4fdd\u3057\u307e\u3057\u3087\u3046\u3002\u3059\u3079\u3066\u306e\u53c2\u52a0\u306f\u516c\u5e73\u6027\u306e\u305f\u3081\u306b\u78ba\u8a8d\u30fb\u76e3\u8996\u3055\u308c\u3066\u3044\u307e\u3059\u3002",
    benefits: [
      { title: "\u516c\u5e73\u6027\u3092\u78ba\u8a8d", desc: "\u4e0d\u6b63\u9632\u6b62\u76e3\u8996\u304c\u6709\u52b9\u3067\u3059" },
      { title: "\u4e16\u754c\u30e9\u30f3\u30ad\u30f3\u30b0", desc: "\u30ea\u30a2\u30eb\u30bf\u30a4\u30e0\u306e\u30ea\u30fc\u30c0\u30fc\u30dc\u30fc\u30c9" },
      { title: "\u7121\u6599\u767b\u9332", desc: "\u96a0\u308c\u305f\u8cbb\u7528\u306a\u3057\u3067\u4eca\u3059\u3050\u767b\u9332" },
      { title: "\u7121\u5236\u9650\u306e\u7121\u6599\u8a66\u904a", desc: "\u7121\u6599\u30e2\u30fc\u30c9\u3067\u4f55\u5ea6\u3067\u3082\u7df4\u7fd2\u3067\u304d\u307e\u3059" },
    ],
    status: "\u30b9\u30c6\u30fc\u30bf\u30b9",
    playerDetails: "\u30d7\u30ec\u30a4\u30e4\u30fc\u60c5\u5831",
    active: "\u6709\u52b9",
    stepOneOfTwo: "\u30b9\u30c6\u30c3\u30d7 1 / 2",
    registerNewPlayer: "\u65b0\u3057\u3044\u30d7\u30ec\u30a4\u30e4\u30fc\u3092\u767b\u9332",
    alreadyRegistered: "\u3059\u3067\u306b\u767b\u9332\u6e08\u307f\u3067\u3059\u304b\uff1f",
    orDivider: "\u307e\u305f\u306f",
    googleCompleteTitle: "\u767b\u9332\u3092\u5b8c\u4e86\u3059\u308b",
    googleSignedInAs: "Google \u3067\u30ed\u30b0\u30a4\u30f3\u4e2d: {email}",
    googleCompleteIntro: "\u30e6\u30fc\u30b6\u30fc\u540d\u3092\u9078\u3073\u3001\u96fb\u8a71\u756a\u53f7\u3092\u5165\u529b\u3057\u3066\u767b\u9332\u3092\u5b8c\u4e86\u3057\u3066\u304f\u3060\u3055\u3044\u3002\u5165\u529b\u306f\u521d\u56de\u306e\u307f\u3067\u3059\u3002",
    completeRegistration: "\u767b\u9332\u3092\u5b8c\u4e86",
    errorEnterUsername: "\u30e6\u30fc\u30b6\u30fc\u540d\u3092\u5165\u529b\u3057\u3066\u304f\u3060\u3055\u3044\u3002",
    errorEnterPhone: "\u96fb\u8a71\u756a\u53f7\u3092\u5165\u529b\u3057\u3066\u304f\u3060\u3055\u3044\u3002",
    errorGoogleFailed: "Google \u30ed\u30b0\u30a4\u30f3\u306b\u5931\u6557\u3057\u307e\u3057\u305f\u3002\u3082\u3046\u4e00\u5ea6\u304a\u8a66\u3057\u304f\u3060\u3055\u3044\u3002",
    yourEmail: "\u30e1\u30fc\u30eb\u30a2\u30c9\u30ec\u30b9",
    password: "\u30d1\u30b9\u30ef\u30fc\u30c9",
    accessEntry: "\u53c2\u52a0\u60c5\u5831\u3078\u30a2\u30af\u30bb\u30b9",
    checking: "\u78ba\u8a8d\u4e2d...",
    forgotPassword: "\u30d1\u30b9\u30ef\u30fc\u30c9\u3092\u304a\u5fd8\u308c\u3067\u3059\u304b\uff1f",
    fullName: "\u6c0f\u540d",
    email: "\u30e1\u30fc\u30eb",
    username: "\u30e6\u30fc\u30b6\u30fc\u540d",
    address: "\u4f4f\u6240",
    addressHelp: "\u914d\u9001\u306e\u305f\u3081\u4f4f\u6240\u304c\u5fc5\u8981\u3067\u3059\u3002",
    code: "\u56fd\u756a\u53f7",
    phone: "\u96fb\u8a71\u756a\u53f7",
    processing: "\u51e6\u7406\u4e2d...",
    register: "\u767b\u9332\u3059\u308b",
    youAreRegistered: "\u767b\u9332\u6e08\u307f\u3067\u3059",
    welcomeUser: "\u3088\u3046\u3053\u305d\u3001{username} \u3055\u3093\u3002",
    yourBestScore: "\u30e9\u30f3\u30ad\u30f3\u30b0\u30bf\u30a4\u30e0",
    logOut: "\u30ed\u30b0\u30a2\u30a6\u30c8",
    leaderboard: "\u30ea\u30fc\u30c0\u30fc\u30dc\u30fc\u30c9",
    totalEntries: "\u53c2\u52a0\u7dcf\u6570",
    loadingData: "\u30c7\u30fc\u30bf\u3092\u8aad\u307f\u8fbc\u307f\u4e2d...",
    noEntriesRecorded: "\u307e\u3060\u8a18\u9332\u304c\u3042\u308a\u307e\u305b\u3093",
    rank: "\u9806\u4f4d",
    playerName: "\u30d7\u30ec\u30a4\u30e4\u30fc\u540d",
    time: "\u30bf\u30a4\u30e0",
    anonymous: "\u533f\u540d",
    copyright: "\u00a9 2026 Feud Platform. All rights reserved.",
    aboutHost: "{host} \u306b\u3064\u3044\u3066",
    instructions: "\u8aac\u660e",
    gameFallback: "\u30b2\u30fc\u30e0",
    gameLoading: "\u30b2\u30fc\u30e0\u3092\u8aad\u307f\u8fbc\u307f\u4e2d...",
    noInstructions: "\u3053\u306e\u30b2\u30fc\u30e0\u306e\u8aac\u660e\u306f\u307e\u3060\u3042\u308a\u307e\u305b\u3093\u3002",
    important: "\u91cd\u8981",
    warningBody: "\u30b2\u30fc\u30e0\u3092\u5b8c\u5168\u306b\u7d42\u3048\u308b\u307e\u3067\u30a6\u30a3\u30f3\u30c9\u30a6\u3092\u9589\u3058\u306a\u3044\u3067\u304f\u3060\u3055\u3044\u3002\u9589\u3058\u308b\u3068\u6311\u6226\u3092\u5931\u3046\u53ef\u80fd\u6027\u304c\u3042\u308a\u307e\u3059\u3002",
    understandStartAttempt: "\u7406\u89e3\u3057\u307e\u3057\u305f\u3002\u958b\u59cb\u3057\u307e\u3059",
    restart: "\u518d\u958b",
    exitGame: "\u30b2\u30fc\u30e0\u3092\u7d42\u4e86",
    exitGameQuestion: "\u30b2\u30fc\u30e0\u3092\u7d42\u4e86\u3057\u307e\u3059\u304b\uff1f",
    exitTestBody: "\u73fe\u5728\u306f\u7121\u6599\u306e\u7df4\u7fd2\u30e2\u30fc\u30c9\u3067\u3059\u3002\u516c\u5f0f\u30b9\u30b3\u30a2\u3092\u8a18\u9332\u3057\u305f\u3044\u3068\u304d\u306b\u9000\u51fa\u3057\u3066\u8a18\u9332\u3055\u308c\u308b\u6311\u6226\u3092\u958b\u59cb\u3057\u3066\u304f\u3060\u3055\u3044\u3002\u3059\u3079\u3066\u306e\u6311\u6226\u306f\u7121\u6599\u3067\u3059\u3002",
    exitRecordedBody: "\u672c\u5f53\u306b\u7d42\u4e86\u3057\u307e\u3059\u304b\uff1f\u6700\u5f8c\u307e\u3067\u5b8c\u4e86\u3057\u306a\u3044\u3068\u6311\u6226\u3092\u5931\u3046\u53ef\u80fd\u6027\u304c\u3042\u308a\u307e\u3059\u3002",
    yesExit: "\u306f\u3044\u3001\u7d42\u4e86",
    cancel: "\u30ad\u30e3\u30f3\u30bb\u30eb",
    runCompleted: "\u30d7\u30ec\u30a4\u5b8c\u4e86",
    testRunOnly: "\u30c6\u30b9\u30c8\u30d7\u30ec\u30a4\u306e\u307f - \u30b9\u30b3\u30a2\u306f\u8a18\u9332\u3055\u308c\u307e\u305b\u3093",
    runNotRecorded: "\u30d7\u30ec\u30a4\u5b8c\u4e86 - \u30b9\u30b3\u30a2\u306f\u8a18\u9332\u3055\u308c\u307e\u305b\u3093",
    newBestTime: "\u524d\u56de\u3088\u308a\u901f\u3044\uff01",
    firstRankedRun: "\u6311\u6226\u3092\u8a18\u9332\u3057\u307e\u3057\u305f",
    yourBest: "\u524d\u56de\uff08{time}\uff09\u3088\u308a\u9045\u3044\u30bf\u30a4\u30e0 \u2014 \u4eca\u56de\u306e\u8a18\u9332\u304c\u53cd\u6620\u3055\u308c\u307e\u3059",
    rankLabel: "\u9806\u4f4d #{rank}",
    scoreToBeat: "\u8d85\u3048\u308b\u3079\u304d\u30b9\u30b3\u30a2\uff1a",
    restartFreeTrial: "\u7121\u6599\u30c8\u30e9\u30a4\u30a2\u30eb\u3092\u518d\u958b",
    newAttempt: "\u3082\u3046\u4e00\u5ea6\u6311\u6226",
    exit: "\u7d42\u4e86",
    ok: "OK",
    resetPassword: "\u30d1\u30b9\u30ef\u30fc\u30c9\u3092\u30ea\u30bb\u30c3\u30c8",
    resetSubtitle: "\u30ea\u30bb\u30c3\u30c8\u30ea\u30f3\u30af\u3092\u9001\u4fe1\u3057\u307e\u3059",
    resetSuccess: "\u30d1\u30b9\u30ef\u30fc\u30c9\u30ea\u30bb\u30c3\u30c8\u7528\u30ea\u30f3\u30af\u3092\u30e1\u30fc\u30eb\u3067\u78ba\u8a8d\u3057\u3066\u304f\u3060\u3055\u3044\u3002",
    done: "\u5b8c\u4e86",
    emailAddress: "\u30e1\u30fc\u30eb\u30a2\u30c9\u30ec\u30b9",
    emailPlaceholder: "your@email.com",
    sendResetLink: "\u30ea\u30f3\u30af\u3092\u9001\u4fe1",
    sending: "\u9001\u4fe1\u4e2d...",
    landingNotice: "\u6700\u65b0\u306e\u30d7\u30ec\u30a4\u304c\u30e9\u30f3\u30ad\u30f3\u30b0\u30bf\u30a4\u30e0\u306b\u306a\u308a\u307e\u3059\u3002\u7d42\u4e86\u6642\u306b\u6700\u901f\u306e\u30d7\u30ec\u30a4\u30e4\u30fc\u304c\u5546\u54c1\u3092\u7372\u5f97\u3002\u4eca\u3059\u3050\u767b\u9332\u3057\u307e\u3057\u3087\u3046\uff01",
    spamNotice: "\u4eca\u5f8c\u306e\u9023\u7d61\u306e\u305f\u3081\u3001\u30db\u30b9\u30c8\u304b\u3089\u306e\u30e1\u30fc\u30eb\u304c\u8ff7\u60d1\u30e1\u30fc\u30eb\u30d5\u30a9\u30eb\u30c0\u306b\u5165\u3063\u3066\u3044\u306a\u3044\u304b\u78ba\u8a8d\u3057\u3066\u304f\u3060\u3055\u3044\u3002\u3042\u306a\u305f\u304c\u52dd\u8005\u304b\u3082\u3057\u308c\u307e\u305b\u3093\u3002",
    closeNotice: "\u901a\u77e5\u3092\u9589\u3058\u308b",
    close: "\u9589\u3058\u308b",
    previous: "\u524d\u3078",
    nextMedia: "\u6b21\u3078",
    goToMedia: "\u30e1\u30c7\u30a3\u30a2 {index} \u3078\u79fb\u52d5",
    thumbnail: "\u30b5\u30e0\u30cd\u30a4\u30eb {index}",
    closedCancelledTitle: "\u3053\u306e Feud \u306f\u30ad\u30e3\u30f3\u30bb\u30eb\u3055\u308c\u307e\u3057\u305f",
    closedEndedTitle: "\u3053\u306e Feud \u306f\u7d42\u4e86\u3057\u307e\u3057\u305f",
    closedCancelledBody: "\u3053\u306e\u30a4\u30d9\u30f3\u30c8\u306f\u30db\u30b9\u30c8\u306b\u3088\u308a\u30ad\u30e3\u30f3\u30bb\u30eb\u3055\u308c\u3001\u53c2\u52a0\u3092\u53d7\u3051\u4ed8\u3051\u3066\u3044\u307e\u305b\u3093\u3002",
    closedEndedBody: "\u3053\u306e\u30a4\u30d9\u30f3\u30c8\u306f\u7d42\u4e86\u3057\u3001\u53c2\u52a0\u3092\u53d7\u3051\u4ed8\u3051\u3066\u3044\u307e\u305b\u3093\u3002",
    startFeudCta: "Feud \u3092\u59cb\u3081\u307e\u3059\u304b\uff1f",
    noticeRegisterBeforePlay: "\u30d7\u30ec\u30a4\u3059\u308b\u524d\u306b\u3001\u4e0b\u306e\u30d5\u30a9\u30fc\u30e0\u304b\u3089\u3053\u306e Feud \u306b\u767b\u9332\u3057\u3066\u304f\u3060\u3055\u3044\u3002",
    noticeMissingUrl: "\u30b2\u30fc\u30e0\u306e\u30d7\u30ec\u30a4 URL \u304c\u3042\u308a\u307e\u305b\u3093\u3002\u30b5\u30dd\u30fc\u30c8\u306b\u9023\u7d61\u3057\u3066\u304f\u3060\u3055\u3044\u3002",
    errorPlayerSession: "\u30d7\u30ec\u30a4\u30e4\u30fc\u30bb\u30c3\u30b7\u30e7\u30f3\u304c\u898b\u3064\u304b\u308a\u307e\u305b\u3093\u3002\u5148\u306b\u767b\u9332\u3057\u3066\u304f\u3060\u3055\u3044\u3002",
    errorRequiredFields: "\u7d9a\u884c\u3059\u308b\u524d\u306b\u5fc5\u9808\u9805\u76ee\u3092\u3059\u3079\u3066\u5165\u529b\u3057\u3066\u304f\u3060\u3055\u3044\u3002",
    errorUsernameTaken: "\u305d\u306e\u30e6\u30fc\u30b6\u30fc\u540d\u306f\u3059\u3067\u306b\u4f7f\u7528\u3055\u308c\u3066\u3044\u307e\u3059\u3002\u5225\u306e\u540d\u524d\u3092\u9078\u3093\u3067\u304f\u3060\u3055\u3044\u3002",
    errorRegistrationFailed: "\u767b\u9332\u306b\u5931\u6557\u3057\u307e\u3057\u305f\u3002\u3082\u3046\u4e00\u5ea6\u304a\u8a66\u3057\u304f\u3060\u3055\u3044\u3002",
    errorEnterEmail: "\u30e1\u30fc\u30eb\u30a2\u30c9\u30ec\u30b9\u3092\u5165\u529b\u3057\u3066\u304f\u3060\u3055\u3044\u3002",
    errorEnterPassword: "\u30d1\u30b9\u30ef\u30fc\u30c9\u3092\u5165\u529b\u3057\u3066\u304f\u3060\u3055\u3044\u3002",
    errorAccessFailed: "\u30a2\u30af\u30bb\u30b9\u306b\u5931\u6557\u3057\u307e\u3057\u305f",
    errorResetFailed: "\u30ea\u30bb\u30c3\u30c8\u30e1\u30fc\u30eb\u3092\u9001\u4fe1\u3067\u304d\u307e\u305b\u3093\u3067\u3057\u305f\u3002\u3082\u3046\u4e00\u5ea6\u304a\u8a66\u3057\u304f\u3060\u3055\u3044\u3002",
    errorEmailNotFound: "\u3053\u306e\u30e1\u30fc\u30eb\u30a2\u30c9\u30ec\u30b9\u306e\u30a2\u30ab\u30a6\u30f3\u30c8\u304c\u898b\u3064\u304b\u308a\u307e\u305b\u3093\u3002",
    sessionExpired: "\u30bb\u30c3\u30b7\u30e7\u30f3\u304c\u671f\u9650\u5207\u308c\u3067\u3059\u3002\u30ed\u30b0\u30a2\u30a6\u30c8\u3057\u3066\u518d\u5ea6\u30ed\u30b0\u30a4\u30f3\u3057\u3066\u304f\u3060\u3055\u3044\u3002",
    sessionExpiredShort: "\u30bb\u30c3\u30b7\u30e7\u30f3\u671f\u9650\u5207\u308c",
    askHostTitle: "\u30db\u30b9\u30c8\u306b\u8cea\u554f",
    commentsTitle: "コメント",
    commentsSortLabel: "コメントの並び替え",
    commentsSortTop: "人気",
    commentsSortNew: "新着",
    commentsCount: "{n} 件のコメント",
    commentsCountOne: "1 件のコメント",
    commentsPlaceholder: "コメントを追加",
    commentsReplyPlaceholder: "返信を書く",
    commentsPost: "コメントする",
    commentsReply: "返信",
    commentsReplyToFeudTeam: "Feud チームに返信",
    commentsDelete: "削除",
    commentsDeleteConfirm: "このコメントを削除しますか？",
    commentsDeleted: "このコメントは削除されました。",
    commentsDeletedAuthor: "[削除済み]",
    commentsLike: "いいね",
    commentsLikedBy: "{names} がいいねしました",
    commentsEmpty: "まだコメントはありません。会話を始めましょう！",
    commentsRegisterNotice: "この Feud にプレイヤーとして登録すると、コメント・返信・いいねができます。",
    commentsClosedNotice: "この Feud は終了したため、コメントは締め切られました。",
    commentsMentionNotice: "コメントのどこかに @Feud と入力すると、プラットフォームのモデレーターに直接届きます。",
    commentsMentionModerators: "モデレーター",
    commentsAddImage: "画像",
    commentsAddGif: "GIF",
    commentsGifSearch: "GIF を検索",
    commentsGifPowered: "Powered by GIPHY",
    commentsGifUnavailable: "現在 GIF 検索は利用できません。",
    commentsImageTooLarge: "画像は 5 MB 以下にしてください。",
    commentsImageType: "JPEG、PNG、WebP、GIF 画像のみ対応しています。",
    commentsRemoveAttachment: "取り除く",
    commentsContinueThread: "このスレッドの続きを見る（{n}）",
    commentsCollapse: "返信を折りたたむ",
    commentsExpand: "さらに {n} 件の返信を表示",
    commentsHostBadge: "ホスト",
    commentsLoadError: "コメントを読み込めませんでした。",
    commentsPostError: "コメントを投稿できませんでした。",
    commentsLikeError: "いいねを更新できませんでした。",
    commentsDeleteError: "コメントを削除できませんでした。",
    commentsMediaAlt: "添付画像",
    askHostSubtitle: "\u516c\u958b\u306e\u8cea\u554f\u3068\u56de\u7b54\u306f\u3001\u3053\u306e Feud \u3092\u95b2\u89a7\u3057\u3066\u3044\u308b\u5168\u54e1\u306b\u8868\u793a\u3055\u308c\u307e\u3059\u3002",
    askHostPlaceholder: "\u8cea\u554f\u3059\u308b",
    askHostPlaceholderDisabled: "\u767b\u9332\u3057\u3066\u516c\u958b\u8cea\u554f\u3092\u6295\u7a3f",
    askHostSending: "\u9001\u4fe1\u4e2d...",
    askHostSubmit: "\u8cea\u554f\u3092\u9001\u4fe1",
    askHostReplyPlaceholder: "\u516c\u958b\u306e\u8fd4\u4fe1\u3092\u66f8\u304f",
    askHostCancel: "\u30ad\u30e3\u30f3\u30bb\u30eb",
    askHostReplying: "\u8fd4\u4fe1\u4e2d...",
    askHostReply: "\u8fd4\u4fe1",
    askHostRegisterNotice: "\u3053\u306e Feud \u306e\u30d7\u30ec\u30a4\u30e4\u30fc\u3068\u3057\u3066\u767b\u9332\u3057\u3001\u30db\u30b9\u30c8\u306b\u516c\u958b\u8cea\u554f\u3092\u6295\u7a3f\u3057\u307e\u3057\u3087\u3046\u3002",
    askHostEmpty: "\u307e\u3060\u516c\u958b\u8cea\u554f\u306f\u3042\u308a\u307e\u305b\u3093\u3002\u6700\u521d\u306e\u8cea\u554f\u8005\u306b\u306a\u308a\u307e\u3057\u3087\u3046\u3002",
    askHostShowMore: "\u3082\u3063\u3068\u8868\u793a ({count}/{remaining} \u6b8b\u308a)",
    askHostReplyCount: "\u4ef6\u306e\u8fd4\u4fe1",
    askHostRepliesCount: "\u4ef6\u306e\u8fd4\u4fe1",
    askHostJustNow: "\u305f\u3063\u305f\u4eca",
    askHostMinAgo: "{n} \u5206\u524d",
    askHostHrAgo: "{n} \u6642\u9593\u524d",
    askHostDayAgo: "{n} \u65e5\u524d",
    askHostDaysAgo: "{n} \u65e5\u524d",
    askHostMoAgo: "{n} \u304b\u6708\u524d",
    askHostYrAgo: "{n} \u5e74\u524d",
    askHostAnonymous: "\u533f\u540d",
    askHostPlayer: "\u30d7\u30ec\u30a4\u30e4\u30fc",
  },
};

const formatTimeMs = (value) => {
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0) return "--";
  const seconds = n / 1000;
  return `${seconds.toFixed(3)}s`;
};

const isVideoAttachment = (attachment) => {
  if (!attachment) return false;
  const t = attachment.type || attachment.mime || "";
  return t.startsWith("video/");
};

const resolveVideoUrl = (video) => {
  if (!video) return null;
  if (typeof video === "string") return resolveImageUrl(video);
  return resolveImageUrl(video?.url || video?.path);
};

const parseCompletionPayload = (payload) => {
  if (payload == null) return { isComplete: false, timeMs: null };

  if (typeof payload === "number") {
    return {
      isComplete: Number.isFinite(payload) && payload > 0,
      timeMs: Number.isFinite(payload) && payload > 0 ? payload : null,
    };
  }

  if (typeof payload === "string") {
    const lower = payload.toLowerCase();
    const hasCompleteSignal =
      lower.includes("complete") ||
      lower.includes("completed") ||
      lower.includes("finish") ||
      lower.includes("finished") ||
      lower.includes("done");
    const keyedTime = payload.match(/(?:time(?:_?ms)?|duration)\s*[:=]\s*([0-9]+(?:\.[0-9]+)?)/i);
    if (keyedTime) {
      const parsed = Number(keyedTime[1]);
      return { isComplete: Number.isFinite(parsed) && parsed > 0, timeMs: Number.isFinite(parsed) && parsed > 0 ? parsed : null };
    }
    const numeric = Number(payload);
    if (Number.isFinite(numeric) && numeric > 0) {
      return { isComplete: true, timeMs: numeric };
    }
    return { isComplete: hasCompleteSignal, timeMs: null };
  }

  if (typeof payload === "object") {
    const signal = String(payload.type || payload.event || payload.action || "").toLowerCase();
    const isCompleteSignal =
      signal.includes("complete") ||
      signal.includes("completed") ||
      signal.includes("finish") ||
      signal.includes("finished") ||
      signal.includes("done");

    const direct = [
      payload.timeMs,
      payload.time_ms,
      payload.duration,
      payload.elapsedMs,
      payload.elapsed_ms,
      payload.totalTime,
      payload.total_time,
      payload.totalTimeMs,
      payload.total_time_ms,
      payload.time,
      payload.score_time_ms,
    ];
    const nested = payload.data && typeof payload.data === "object"
      ? [
          payload.data.timeMs,
          payload.data.time_ms,
          payload.data.duration,
          payload.data.elapsedMs,
          payload.data.elapsed_ms,
          payload.data.totalTime,
          payload.data.total_time,
          payload.data.totalTimeMs,
          payload.data.total_time_ms,
          payload.data.time,
          payload.data.score_time_ms,
        ]
      : [];

    const numeric = [...direct, ...nested].map((v) => Number(v)).find((v) => Number.isFinite(v) && v > 0);
    return {
      isComplete: isCompleteSignal || Number.isFinite(numeric),
      timeMs: Number.isFinite(numeric) ? numeric : null,
    };
  }

  return { isComplete: false, timeMs: null };
};

const mixWithWhite = (channel, amount = 0.18) => {
  const c = Math.max(0, Math.min(255, Number(channel) || 0));
  return Math.round(255 - (255 - c) * amount);
};

function CountdownTimer({ endTime, status, endedLabel = "Ended", endsInLabel = "Ends in:" }) {
  const endMs = useMemo(() => parseTimestampMs(endTime), [endTime]);
  const [remaining, setRemaining] = useState(() => getTimeLeft(endMs, status));

  useEffect(() => {
    setRemaining(getTimeLeft(endMs, status));
    if (!isStatusActive(status) || endMs == null) return undefined;

    const interval = setInterval(() => {
      // Prevent upward jumps when client clock adjusts backward.
      setRemaining((previous) => {
        const next = getTimeLeft(endMs, status);
        return next.total > previous.total ? previous : next;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [endMs, status]);

  if (remaining.total <= 0) {
    return (
      <span className="px-3 py-1 rounded bg-red-700/80 text-white text-xs font-bold tracking-widest border border-red-300/30 ml-4">{endedLabel}</span>
    );
  }
  const isUrgent = remaining.days === 0 && remaining.total > 0;
  return (
    <span className={`px-3 py-1 rounded bg-white/85 text-xs font-bold tracking-widest border border-black/10 ml-4 flex items-center gap-1 shadow-sm ${isUrgent ? 'text-red-600' : 'text-neutral-900'}`}>
      <span className="hidden sm:inline">{endsInLabel}</span>
      {remaining.days > 0 && <span>{remaining.days}d</span>}
      <span>{String(remaining.hours).padStart(2, '0')}:</span>
      <span>{String(remaining.minutes).padStart(2, '0')}:</span>
      <span>{String(remaining.seconds).padStart(2, '0')}</span>
    </span>
  );
}

const ZERO_TIME_LEFT = { total: 0, days: 0, hours: 0, minutes: 0, seconds: 0 };

function isStatusActive(status) {
  if (status == null || status === "") return true;
  return String(status).trim().toLowerCase() === "active";
}

function normalizeEpochMs(value) {
  if (!Number.isFinite(value) || value <= 0) return null;
  const abs = Math.abs(value);

  // Handle epoch values in seconds, milliseconds, microseconds, or nanoseconds.
  if (abs >= 1e18) return Math.round(value / 1e6);
  if (abs >= 1e15) return Math.round(value / 1e3);
  if (abs >= 1e12) return Math.round(value);
  return Math.round(value * 1000);
}

function parseTimestampMs(value) {
  if (value == null) return null;
  if (value instanceof Date) {
    const asDateMs = value.getTime();
    return Number.isFinite(asDateMs) ? asDateMs : null;
  }

  if (typeof value === "number") {
    return normalizeEpochMs(value);
  }

  if (typeof value === "string") {
    const trimmed = value.trim();
    if (!trimmed) return null;

    const numericString = Number(trimmed);
    if (Number.isFinite(numericString) && numericString > 0) {
      return normalizeEpochMs(numericString);
    }

    const parsed = new Date(trimmed).getTime();
    return Number.isFinite(parsed) ? parsed : null;
  }

  const numeric = Number(value);
  if (Number.isFinite(numeric) && numeric > 0) {
    return normalizeEpochMs(numeric);
  }

  const parsed = new Date(value).getTime();
  return Number.isFinite(parsed) ? parsed : null;
}

function getTimeLeft(endMs, status) {
  if (!isStatusActive(status)) return ZERO_TIME_LEFT;
  if (endMs == null) return ZERO_TIME_LEFT;

  const total = Math.max(0, endMs - Date.now());
  const seconds = Math.floor((total / 1000) % 60);
  const minutes = Math.floor((total / 1000 / 60) % 60);
  const hours = Math.floor((total / (1000 * 60 * 60)) % 24);
  const days = Math.floor(total / (1000 * 60 * 60 * 24));
  return { total, days, hours, minutes, seconds };
}
export default function FeudPublic() {
  const { slug } = useParams();
  const location = useLocation();
  const { user } = useAuth();
  const [language, setLanguage] = useState(() => {
    return getStoredAppLanguage("en");
  });
  const [feud, setFeud] = useState(null);
  const [leaderboard, setLeaderboard] = useState([]);
  const prevLeaderboardRef = useRef([]);
  const leaderboardRef = useRef([]);
  const impressionTrackedRef = useRef(null);
  const [_leaderboardMeta, setLeaderboardMeta] = useState({ total: 0 }); // eslint-disable-line no-unused-vars
  const [loading, setLoading] = useState(true);
  const [leaderboardLoading, setLeaderboardLoading] = useState(true);
  const [error, setError] = useState(null);
  // Add state for exit confirmation modal (must be inside component)
  const [showExitConfirm, setShowExitConfirm] = useState(false);
  const [game, setGame] = useState(null);
  const [registration, setRegistration] = useState({
    name: "",
    email: "",
    phone: "",
    phone_country: "CA",
    username: "",
    password: "",
    referral_code: "",
  });
  const [registrationError, setRegistrationError] = useState(null);
  const [registrationSubmitting, setRegistrationSubmitting] = useState(false);
  const [registrationSummary, setRegistrationSummary] = useState(null);
  const [howItWorksOpen, setHowItWorksOpen] = useState(false);
  const [showReturningAccess, setShowReturningAccess] = useState(false);
  const [returningEmail, setReturningEmail] = useState("");
  const [returningPassword, setReturningPassword] = useState("");
  const [showReturningPassword, setShowReturningPassword] = useState(false);
  const [showRegPassword, setShowRegPassword] = useState(false);
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [returningLoading, setReturningLoading] = useState(false);
  // Google Sign-In for players: pending credential + completion step (first-time only)
  const [googleIdToken, setGoogleIdToken] = useState(null);
  const [googleProfile, setGoogleProfile] = useState(null);
  const [googleUsername, setGoogleUsername] = useState("");
  const [googlePhone, setGooglePhone] = useState("");
  const [googlePhoneCountry, setGooglePhoneCountry] = useState("CA");
  const [googleSubmitting, setGoogleSubmitting] = useState(false);
  const [googleError, setGoogleError] = useState(null);
  const [returningError, setReturningError] = useState(null);
  const [chatEmail, setChatEmail] = useState("");
  const [forgotPasswordOpen, setForgotPasswordOpen] = useState(false);
  const [forgotPasswordEmail, setForgotPasswordEmail] = useState("");
  const [forgotPasswordLoading, setForgotPasswordLoading] = useState(false);
  const [forgotPasswordSuccess, setForgotPasswordSuccess] = useState(false);
  const [forgotPasswordError, setForgotPasswordError] = useState(null);
  const registrationSectionRef = useRef(null);
  const [playNotice, setPlayNotice] = useState("");
  const registrationInputRefs = useRef({});
  const [playVisible, setPlayVisible] = useState(false);
  // 3-2-1 shown before every attempt. The game mounts and boots behind it; its
  // own clocks stay frozen by public/games/_feud/hold.js until the count ends,
  // so nothing of the attempt happens under the overlay.
  const [countdown, setCountdown] = useState(0);
  // The attempt whose frame has finished loading. Compared against gameKey
  // rather than held as a bare boolean so a load event from the previous
  // attempt can never mark a freshly restarted one ready.
  const [loadedGameKey, setLoadedGameKey] = useState(null);
  // Mirrored into a ref so the boost handler can read it without taking it as a
  // dependency and re-registering the keyboard listeners on every tick.
  const countdownRef = useRef(0);
  const prevCountdownRef = useRef(0);
  // True once this attempt's count has actually finished. Guards the iframe's
  // onLoad path, which must only release a game that loaded after the count.
  const countdownFinishedRef = useRef(false);
  const wasPlayVisibleRef = useRef(false);
  const [isTestPlay, setIsTestPlay] = useState(false);
  const [gameKey, setGameKey] = useState(0);
  const [instructionsOpen, setInstructionsOpen] = useState(false);
  const playUrl = useMemo(() => getPlayUrl(game), [game]);
  const [isMobilePortraitGame, setIsMobilePortraitGame] = useState(false);
  const [pendingPlayType, setPendingPlayType] = useState(null);
  const [gameResult, setGameResult] = useState(null);
  const [showGameResult, setShowGameResult] = useState(false);
  const [descriptionModalOpen, setDescriptionModalOpen] = useState(false);
  const [aboutModalOpen, setAboutModalOpen] = useState(false);
  const [registrationModalOpen, setRegistrationModalOpen] = useState(false);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [itemSpecificsPage, setItemSpecificsPage] = useState(0);
  const [fullscreenOpen, setFullscreenOpen] = useState(false);
  const fetchedPlayerRef = useRef(null);
  const loggedOutRef = useRef(false);
  const gameFrameRef = useRef(null);
  // Anti-bot: one-time server-issued nonce for the current recorded attempt.
  const attemptNonceRef = useRef(null);
  const galleryTouchStartRef = useRef({ x: 0, y: 0 });
  const suppressMediaClickRef = useRef(false);
  const suppressMediaClickTimerRef = useRef(null);
  const [showSpamNotice, setShowSpamNotice] = useState(false);
  const [showLandingNotice, setShowLandingNotice] = useState(false);
  const [bestTimeMs, setBestTimeMs] = useState(null);
  const [sessionExpired, setSessionExpired] = useState(false);
  const [similarFeuds, setSimilarFeuds] = useState([]);
  const [similarFeudsLoading, setSimilarFeudsLoading] = useState(false);
  const copy = FEUD_PUBLIC_TEXT[language] || FEUD_PUBLIC_TEXT.en;
  const t = useCallback((key, vars) => fillTemplate(copy?.[key] ?? FEUD_PUBLIC_TEXT.en?.[key] ?? key, vars), [copy]);
  const formatSpecLabel = useCallback(
    (label) => localizeMarketplaceSpecLabel(label, language),
    [language]
  );
  const formatSpecValue = useCallback(
    (value) => {
      if (value == null || value === "") return "--";
      return localizeKnownMarketplaceValue(String(value), language);
    },
    [language]
  );

  const storageKey = useMemo(() => {
    if (feud?.id) return `feud_player_session_${feud.id}`;
    if (slug) return `feud_player_session_${slug}`;
    return "";
  }, [feud?.id, slug]);

  /* ------------------------------------------------------------------ *
   * Boost — optional paid power-ups. Playing a feud stays free.
   *
   * The buttons below never decide anything on their own: they ask the server
   * to spend a boost, and only forward the effect to the game if the server
   * says the wallet was debited. The catalogue itself — which boosts exist,
   * what they cost, how long they last — is server-owned too, so adding a
   * boost to a game is a data change rather than a release.
   * ------------------------------------------------------------------ */
  const [boostCatalog, setBoostCatalog] = useState([]);
  const [boostCombo, setBoostCombo] = useState(null);

  // The Unlimited Boost Pass, split the way the server reports it: what the
  // game sells (catalogue copy and price) and whether this player currently
  // holds a live one. A pass lifts the balance cap on every boost at once, so
  // it is a property of the player rather than of any one wallet.
  const [boostPassOffer, setBoostPassOffer] = useState(null);
  const [boostPassExpiresAt, setBoostPassExpiresAt] = useState(null);

  // Boosts are temporarily unavailable platform-wide. They stay listed and
  // visible; buying and using are what's switched off. Defaults to locked so a
  // failed catalogue read never leaves the buttons live.
  const [boostsLocked, setBoostsLocked] = useState(true);

  // Which boost is mid-effect, and which one has a request in flight. Both
  // hold a boost_key rather than a flag, since three kinds share the strip.
  const [boostActiveKey, setBoostActiveKey] = useState(null);
  const [boostBusyKey, setBoostBusyKey] = useState(null);

  // One explainer open at a time; null means every description is folded.
  const [openBoostKey, setOpenBoostKey] = useState(null);

  // Which boost types have already been spent this attempt. One of each kind
  // is allowed per run, never two of the same. Mirrors the server rule so the
  // buttons grey out immediately instead of the player discovering the limit
  // via an error. Cleared whenever a new attempt nonce is issued.
  const [boostUsedKeys, setBoostUsedKeys] = useState(() => new Set());
  const [boostNotice, setBoostNotice] = useState("");
  const [boostedPlayerIds, setBoostedPlayerIds] = useState(() => new Set());

  // player_id -> boost_key of the boost used on their best run, so each
  // leaderboard row gets that boost's own icon.
  const [boostedPlayerKeys, setBoostedPlayerKeys] = useState(() => new Map());

  // "Has a mouse and a keyboard" — the signal for offering a space-bar
  // shortcut and the hint bubble that advertises it. A touch device has no
  // space bar, so both stay hidden there and the boost button is tapped instead.
  const [isDesktopPointer, setIsDesktopPointer] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const query = window.matchMedia("(hover: hover) and (pointer: fine)");
    const update = () => setIsDesktopPointer(query.matches);
    update();
    if (query.addEventListener) {
      query.addEventListener("change", update);
      return () => query.removeEventListener("change", update);
    }
    query.addListener(update);
    return () => query.removeListener(update);
  }, []);

  const gameSlug = useMemo(() => getGameSlug(game), [game]);

  // Boosts are designed per game, so everything about them comes from the
  // server rather than being hardcoded here. Only Road Hopper offers any
  // today. This gates the fetch; the panel itself waits for a non-empty
  // catalogue.
  const boostSupported = Boolean(game?.boost_enabled);

  const formatBoostPrice = useCallback((cents, currency) => {
    const amount = Number(cents);
    if (!Number.isFinite(amount) || amount <= 0) return "";
    try {
      return new Intl.NumberFormat(language === "en" ? "en-US" : language, {
        style: "currency",
        currency: String(currency || "usd").toUpperCase(),
      }).format(amount / 100);
    } catch (_) {
      return `$${(amount / 100).toFixed(2)}`;
    }
  }, [language]);

  // Host-written copy per boost, with generic wording as a fallback so an
  // unfilled catalogue column never leaves a card blank.
  const describeBoost = useCallback((boost) => {
    const written = String(boost?.description || "").trim();
    if (written) return written;
    const bundle = Number(boost?.bundle_size) || 4;
    const durationMs = Number(boost?.duration_ms) || 0;
    // Instant boosts carry a nominal duration only to satisfy the activation
    // row's min:1 filter, so quoting it back at the player would be a lie.
    if (durationMs < 1000) return t("boostPanelHintInstant", { bundle });
    return t("boostPanelHint", {
      seconds: Math.round(durationMs / 1000),
      bundle,
    });
  }, [t]);

  const boostPassExpiresMs = useMemo(
    () => parseTimestampMs(boostPassExpiresAt),
    [boostPassExpiresAt]
  );

  // The pass expires against wall-clock time, so the panel needs its own clock
  // to count down to it. Every 30s: the label is rendered in whole minutes, so
  // a faster tick would re-render the page for nothing — and this page is
  // mounted for the whole run.
  const [boostPassNowMs, setBoostPassNowMs] = useState(() => Date.now());
  useEffect(() => {
    if (boostPassExpiresMs == null) return undefined;
    setBoostPassNowMs(Date.now());
    const intervalId = setInterval(() => setBoostPassNowMs(Date.now()), 30000);
    return () => clearInterval(intervalId);
  }, [boostPassExpiresMs]);

  // A lapsed pass drops back to pack-by-pack within a tick of its deadline,
  // rather than waiting for the next catalogue refresh to notice. This is a
  // display decision only — the server re-checks the window on every
  // activation, so the worst a stale clock here can do is offer a button the
  // server then refuses.
  const boostUnlimited = boostPassExpiresMs != null && boostPassExpiresMs > boostPassNowMs;

  const boostPassTimeLeft = useMemo(() => {
    if (!boostUnlimited) return "";
    const totalMinutes = Math.max(0, Math.round((boostPassExpiresMs - boostPassNowMs) / 60000));
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;
    if (hours <= 0) return `${minutes}m`;
    return minutes > 0 ? `${hours}h ${minutes}m` : `${hours}h`;
  }, [boostUnlimited, boostPassExpiresMs, boostPassNowMs]);

  // A boost the player can actually fire: one they hold, or any of them while
  // a pass is live. Every "do they have this" question below goes through
  // here so the pass can never be honoured in one place and forgotten in
  // another.
  const hasBoostToSpend = useCallback(
    (boost) => boostUnlimited || Number(boost?.balance) > 0,
    [boostUnlimited]
  );

  // The combo tops up every boost at once, so it has nothing left to offer a
  // player who is already stocked on all of them — same "already holds one"
  // gate the individual buy buttons use, just applied across the whole
  // catalogue instead of one boost at a time. A live pass moots it entirely:
  // there is no cap left for a pack to raise. The Unlimited Boost Pass offer
  // rides the same gate.
  const comboWorthOffering = useMemo(() => {
    if (boostUnlimited) return false;
    return boostCatalog.length > 0 && boostCatalog.some((boost) => Number(boost?.balance) <= 0);
  }, [boostCatalog, boostUnlimited]);

  // The boost the space bar fires: the first one in catalogue order the player
  // actually holds and hasn't already spent this attempt, so the shortcut
  // stays useful without silently picking an empty or exhausted wallet. Under
  // a pass every boost qualifies, so this is simply the first one not yet
  // fired this run.
  const defaultBoostKey = useMemo(() => {
    const held = boostCatalog.find(
      (boost) => hasBoostToSpend(boost) && !boostUsedKeys.has(boost?.boost_key)
    );
    return held ? held.boost_key : null;
  }, [boostCatalog, boostUsedKeys, hasBoostToSpend]);

  // Maps a physical key to a boost this game actually offers. Space falls back
  // to whatever the player holds so it stays useful in games that don't have a
  // transparent boost.
  const shortcutBoostKey = useCallback((rawKey) => {
    const pressed = String(rawKey || "").toLowerCase();
    const has = (key) => boostCatalog.some((boost) => boost?.boost_key === key);
    if (pressed === " " || pressed === "space" || pressed === "spacebar") {
      if (has("transparent")) return "transparent";
      if (has("ghost")) return "ghost";
      return defaultBoostKey;
    }
    const match = Object.keys(BOOST_SHORTCUTS).find(
      (key) => BOOST_SHORTCUTS[key] === pressed && has(key)
    );
    return match || null;
  }, [boostCatalog, defaultBoostKey]);

  // The session token lives in up to three places depending on how the player
  // arrived (fresh registration, restored session, or another tab).
  const getPlayerToken = useCallback(() => {
    const playerId = registrationSummary?.player_id;
    if (!playerId) return null;
    let token = registrationSummary?.session_token || null;
    if (!token) {
      try { token = localStorage.getItem(`feud_st_${playerId}`) || null; } catch (_) {}
    }
    if (!token) {
      try {
        const raw = localStorage.getItem(storageKey);
        token = raw ? JSON.parse(raw)?.session_token : null;
      } catch (_) {}
    }
    return token;
  }, [registrationSummary, storageKey]);

  const refreshBoostBalance = useCallback(async () => {
    const playerId = registrationSummary?.player_id;
    const token = getPlayerToken();
    if (!feud?.id || !playerId || !token) return;
    try {
      const res = await boostGetBalance({ feudId: feud.id, playerId, playerToken: token });
      if (res && typeof res === "object" && !res.status && Array.isArray(res.boosts)) {
        setBoostCatalog(res.boosts);
        setBoostCombo(res.combo || null);
        setBoostPassOffer(res.unlimited_pass || null);
        // Only the deadline is kept. The server's `active` flag was true at
        // the instant it answered; the deadline stays true afterwards, which
        // is what lets the panel count down without re-asking.
        setBoostPassExpiresAt(res.unlimited?.active ? (res.unlimited.expires_at ?? null) : null);
        // Locked means the boosts still exist and still render — they just
        // can't be bought or spent yet. The server refuses both regardless of
        // what the UI does; this only keeps the buttons honest.
        setBoostsLocked(res.boosts_locked === true);
        // Balances read 0 on a rotated token, so say so rather than letting the
        // player think their boosts vanished.
        if (res.session_valid === false) setSessionExpired(true);
      }
    } catch (_) {
      // A catalogue we can't read just leaves the panel as it was.
    }
  }, [feud?.id, registrationSummary?.player_id, getPlayerToken]);

  // Which leaderboard entries were set on a boosted run. Server-derived, so
  // this is a disclosure the player cannot opt out of.
  const refreshBoostFlags = useCallback(async (refOverride) => {
    const feudRef = refOverride ?? feud?.slug ?? slug;
    if (!feudRef) return;
    try {
      const res = await boostGetLeaderboardFlags(feudRef);
      const ids = Array.isArray(res?.boosted_player_ids) ? res.boosted_player_ids : [];
      setBoostedPlayerIds(new Set(ids.map((id) => String(id))));

      // Which boost each of them used, so the row shows the matching icon.
      // Runs recorded before boosts had keys map to "", which falls through to
      // the default icon rather than losing the marker entirely.
      const pairs = Array.isArray(res?.boosted_players) ? res.boosted_players : [];
      setBoostedPlayerKeys(
        new Map(pairs.map((row) => [String(row?.feud_player_id), String(row?.boost_key || "")]))
      );
    } catch (_) {
      // Leave the previous flags in place rather than clearing stars on a blip.
    }
  }, [feud?.slug, slug]);

  const handleBuyBoost = useCallback(async (boostKey) => {
    if (boostsLocked) return;
    const playerId = registrationSummary?.player_id;
    const token = getPlayerToken();
    if (!boostKey) return;
    if (!feud?.id || !playerId || !token) {
      setBoostNotice(t("boostNeedSession"));
      return;
    }
    setBoostBusyKey(boostKey);
    setBoostNotice("");
    try {
      const res = await boostCreateCheckout({
        feudId: feud.id,
        playerId,
        playerToken: token,
        boostKey,
        bundles: 1,
        returnPath: `/feud/${feud.slug || slug}`,
      });
      if (res?.checkout_url) {
        window.location.assign(res.checkout_url);
        return;
      }
      setBoostNotice(res?.message || t("boostCheckoutFailed"));
    } catch (err) {
      setBoostNotice(err?.message || t("boostCheckoutFailed"));
    } finally {
      setBoostBusyKey(null);
    }
  }, [boostsLocked, feud?.id, feud?.slug, slug, registrationSummary?.player_id, getPlayerToken, t]);

  const handleBuyCombo = useCallback(async () => {
    if (boostsLocked) return;
    const playerId = registrationSummary?.player_id;
    const token = getPlayerToken();
    if (!feud?.id || !playerId || !token) {
      setBoostNotice(t("boostNeedSession"));
      return;
    }
    setBoostBusyKey("combo");
    setBoostNotice("");
    try {
      const res = await boostCreateComboCheckout({
        feudId: feud.id,
        playerId,
        playerToken: token,
        returnPath: `/feud/${feud.slug || slug}`,
      });
      if (res?.checkout_url) {
        window.location.assign(res.checkout_url);
        return;
      }
      setBoostNotice(res?.message || t("boostCheckoutFailed"));
    } catch (err) {
      setBoostNotice(err?.message || t("boostCheckoutFailed"));
    } finally {
      setBoostBusyKey(null);
    }
  }, [boostsLocked, feud?.id, feud?.slug, slug, registrationSummary?.player_id, getPlayerToken, t]);

  const handleBuyUnlimited = useCallback(async () => {
    if (boostsLocked) return;
    const playerId = registrationSummary?.player_id;
    const token = getPlayerToken();
    if (!feud?.id || !playerId || !token) {
      setBoostNotice(t("boostNeedSession"));
      return;
    }
    setBoostBusyKey("unlimited");
    setBoostNotice("");
    try {
      const res = await boostCreateUnlimitedCheckout({
        feudId: feud.id,
        playerId,
        playerToken: token,
        returnPath: `/feud/${feud.slug || slug}`,
      });
      if (res?.checkout_url) {
        window.location.assign(res.checkout_url);
        return;
      }
      setBoostNotice(res?.message || t("boostCheckoutFailed"));
    } catch (err) {
      setBoostNotice(err?.message || t("boostCheckoutFailed"));
    } finally {
      setBoostBusyKey(null);
    }
  }, [boostsLocked, feud?.id, feud?.slug, slug, registrationSummary?.player_id, getPlayerToken, t]);

  const handleActivateBoost = useCallback(async (boostKey) => {
    if (boostsLocked) return;
    // The game iframe does not exist yet during the 3-2-1, so an activation here
    // would debit a paid boost server-side and post its message into nothing.
    if (countdownRef.current > 0) return;
    const key = boostKey || defaultBoostKey;
    if (!key) return;
    if (boostActiveKey || boostBusyKey || boostUsedKeys.has(key)) return;

    const playerId = registrationSummary?.player_id;
    const token = getPlayerToken();
    if (!feud?.id || !playerId || !token) {
      setBoostNotice(t("boostNeedSession"));
      return;
    }

    const entry = boostCatalog.find((boost) => boost?.boost_key === key);
    if (!entry || !hasBoostToSpend(entry)) return;

    setBoostBusyKey(key);
    setBoostNotice("");
    try {
      const res = await boostActivate({
        feudId: feud.id,
        playerId,
        playerToken: token,
        boostKey: key,
        attemptNonce: attemptNonceRef.current,
        gameSlug,
      });

      // handleApiError resolves rather than throws, so a failure comes back as
      // an object with a status. Nothing reaches the game unless the debit went
      // through server-side.
      if (!res || res.status || !Number.isFinite(Number(res.duration_ms))) {
        setBoostNotice(res?.message || t("boostActivateFailed"));
        await refreshBoostBalance();
        return;
      }

      // Under a pass the server debits nothing and echoes the wallet back
      // untouched, so this writes the same number it already held — the
      // count only starts moving again once the pass lapses.
      const remaining = Number(res.balance_remaining) || 0;
      setBoostCatalog((current) =>
        current.map((boost) => (boost?.boost_key === key ? { ...boost, balance: remaining } : boost))
      );
      setBoostUsedKeys((current) => new Set(current).add(key));
      setBoostActiveKey(key);

      gameFrameRef.current?.contentWindow?.postMessage(
        { type: "feud_boost_activate", boost_key: key, duration_ms: Number(res.duration_ms) },
        "*"
      );

      // Safety net in case the game never reports the effect ending.
      window.setTimeout(() => setBoostActiveKey(null), Number(res.duration_ms) + 400);
    } catch (err) {
      setBoostNotice(err?.isNetworkError ? t("boostActivateFailedNetwork") : (err?.message || t("boostActivateFailed")));
    } finally {
      setBoostBusyKey(null);
    }
  }, [
    boostsLocked,
    defaultBoostKey,
    boostActiveKey,
    boostBusyKey,
    boostUsedKeys,
    boostCatalog,
    hasBoostToSpend,
    feud?.id,
    registrationSummary?.player_id,
    getPlayerToken,
    gameSlug,
    refreshBoostBalance,
    t,
  ]);

  // Keep the buttons' state in sync with what the game is actually doing.
  useEffect(() => {
    const onBoostMessage = (event) => {
      const iframeWindow = gameFrameRef.current?.contentWindow;
      if (iframeWindow && event.source !== iframeWindow) return;
      const data = event?.data;
      if (!data || typeof data !== "object") return;
      if (data.type === "feud_boost_started") setBoostActiveKey(data.boost_key || null);
      if (data.type === "feud_boost_ended") setBoostActiveKey(null);
    };
    window.addEventListener("message", onBoostMessage);
    return () => window.removeEventListener("message", onBoostMessage);
  }, []);

  // Keyboard shortcuts, desktop only. Space fires the game's headline boost
  // (Transparent in Road Hopper, Ghost in Astray); the rest get a letter — J
  // the jet pack, F the freeze, S the speed.
  //
  // Two listeners because the keypress can land in either document. During a
  // run the iframe holds focus, so the game captures the key and relays it
  // back as a message; the window listener covers the moments focus is on the
  // parent page. Both funnel into handleActivateBoost, which is the single
  // place that checks balance and asks the server to debit — so an empty
  // wallet makes the shortcut inert exactly like the disabled button.
  //
  // Capture phase is required: the scroll-lock effect blocks Space with a
  // capture listener on window. It calls stopPropagation, which spares other
  // listeners on the same target but kills the bubble phase.
  useEffect(() => {
    // Not registered at all while locked, rather than registered and inert:
    // otherwise these still swallow Space, J and F mid-run for no reason.
    if (!playVisible || !boostSupported || !isDesktopPointer || isTestPlay || boostsLocked) return;

    const onKeyDown = (event) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target;
      const tag = target?.tagName;
      if (target?.isContentEditable || tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      const key = shortcutBoostKey(event.code === "Space" ? " " : event.key);
      if (!key) return;
      event.preventDefault();
      handleActivateBoost(key);
    };

    const onRelayedRequest = (event) => {
      const iframeWindow = gameFrameRef.current?.contentWindow;
      if (iframeWindow && event.source !== iframeWindow) return;
      if (event?.data?.type !== "feud_boost_requested") return;
      const key = shortcutBoostKey(event.data.key ?? " ");
      if (!key) return;
      handleActivateBoost(key);
    };

    window.addEventListener("keydown", onKeyDown, true);
    window.addEventListener("message", onRelayedRequest);
    return () => {
      window.removeEventListener("keydown", onKeyDown, true);
      window.removeEventListener("message", onRelayedRequest);
    };
  }, [playVisible, boostSupported, isDesktopPointer, isTestPlay, boostsLocked, shortcutBoostKey, handleActivateBoost]);

  // Refreshed whenever the player is outside the game: on load, and again the
  // moment a run ends. During a run the balance tracks the activate responses,
  // so the pre-game panel and the in-game star never disagree.
  useEffect(() => {
    if (!boostSupported || playVisible) return;
    refreshBoostBalance();
  }, [boostSupported, playVisible, refreshBoostBalance]);

  // Returning from Stripe Checkout: settle immediately so the boost is usable
  // right away rather than whenever the webhook lands.
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const sessionId = params.get("boost_session");
    if (!sessionId) return;

    const playerId = registrationSummary?.player_id;
    const token = getPlayerToken();
    if (!feud?.id || !playerId || !token) return;

    let cancelled = false;
    (async () => {
      try {
        const res = await boostConfirmCheckout({
          feudId: feud.id,
          playerId,
          playerToken: token,
          sessionId,
        });
        if (cancelled) return;
        if (res && !res.status) {
          // A pass adds no boosts to count, so it gets its own confirmation —
          // "Boosts added" would leave the player looking for a number that
          // never moved.
          const message = res.kind === "unlimited"
            ? t("boostUnlimitedPurchaseComplete")
            : t("boostPurchaseComplete");
          setBoostNotice(res.settled ? message : "");
          await refreshBoostBalance();
        }
      } catch (_) {
        // The webhook is the fallback; the balance will catch up.
      } finally {
        if (!cancelled) {
          const next = new URLSearchParams(location.search);
          next.delete("boost_session");
          next.delete("boost_cancelled");
          const qs = next.toString();
          window.history.replaceState({}, "", `${location.pathname}${qs ? `?${qs}` : ""}`);
        }
      }
    })();

    return () => { cancelled = true; };
  }, [location.search, location.pathname, feud?.id, registrationSummary?.player_id, getPlayerToken, refreshBoostBalance, t]);

  const highlightedCommentIdFromSearch = useMemo(() => {
    const params = new URLSearchParams(location.search);
    const value = params.get("commentId");
    return value ? String(value) : null;
  }, [location.search]);


  const shouldRotateGameForMobile = playVisible && isMobilePortraitGame;
  useEffect(() => {
    countdownRef.current = countdown;
  }, [countdown]);

  // Tells the game its hold is over: public/games/_feud/hold.js unfreezes the
  // clocks it shimmed, so the in-game timer starts counting from this moment.
  // Safe to call more than once — the shim ignores repeats — which matters
  // because the countdown ending and the iframe finishing loading race.
  const releaseGameHold = useCallback(() => {
    const frame = gameFrameRef.current;
    if (!frame) return;
    try {
      frame.contentWindow?.postMessage({ type: "feud_game_start" }, "*");
      frame.focus();
      frame.contentWindow?.focus();
    } catch (_) {
      // Ignore focus/post errors from cross-origin frames
    }
  }, []);

  // Only a genuine 1 -> 0 transition releases the game. Checking `countdown === 0`
  // alone would fire on the render where play begins, before the count is even
  // armed, handing the game a start signal three seconds early. Comparing against
  // the previous value makes this independent of effect ordering.
  useEffect(() => {
    const previous = prevCountdownRef.current;
    prevCountdownRef.current = countdown;
    if (!playVisible || previous <= 0 || countdown !== 0) return;
    countdownFinishedRef.current = true;
    releaseGameHold();
  }, [countdown, playVisible, releaseGameHold]);

  const gameReady = playVisible && loadedGameKey === gameKey;

  // Arms the attempt: gameKey changes whenever the player starts or replays, so
  // each run gets its own 3-2-1. The count is parked at its full value until
  // the frame is ready, which keeps the scrim up and boosts locked exactly as
  // before while the game boots — only the ticking waits.
  useEffect(() => {
    if (!playVisible) {
      setCountdown(0);
      return;
    }
    countdownFinishedRef.current = false;
    setLoadedGameKey(null);
    setCountdown(GAME_COUNTDOWN_SECONDS);
  }, [playVisible, gameKey]);

  // The game reports for itself that it is up: public/games/_feud/hold.js posts
  // this once its own document has loaded and painted a frame. That is the only
  // signal that actually means "ready" — see lib/gameFrameReady for why the
  // iframe's load event alone cannot be trusted.
  useEffect(() => {
    if (!playVisible) return undefined;
    const onGameReady = (event) => {
      if (event.data?.type !== "feud_game_ready") return;
      const iframeWindow = gameFrameRef.current?.contentWindow;
      if (iframeWindow && event.source !== iframeWindow) return;
      setLoadedGameKey(gameKey);
      // A game that only reports in after the count already ended missed its
      // start signal, which would leave hold.js freezing its clocks until the
      // 15s safety net. Send it again now that there is something listening.
      if (countdownFinishedRef.current) releaseGameHold();
    };
    window.addEventListener("message", onGameReady);
    return () => window.removeEventListener("message", onGameReady);
  }, [playVisible, gameKey, releaseGameHold]);

  // Nothing has reported in: start the count anyway rather than leave the
  // player looking at a spinner forever.
  useEffect(() => {
    if (!playVisible || gameReady) return undefined;
    const id = window.setTimeout(() => setLoadedGameKey(gameKey), GAME_LOAD_MAX_WAIT_MS);
    return () => window.clearTimeout(id);
  }, [playVisible, gameReady, gameKey]);

  // Ticks off a deadline instead of decrementing, so a hitch cannot leave the
  // count stuck on a digit and then run long: after any stall it lands on the
  // number the clock actually says.
  useEffect(() => {
    if (!gameReady) return undefined;

    let intervalId = 0;
    let frameId = 0;
    let cancelled = false;

    const run = () => {
      if (cancelled) return;
      let deadline = Date.now() + GAME_COUNTDOWN_SECONDS * 1000;
      let previousTick = Date.now();
      intervalId = window.setInterval(() => {
        const now = Date.now();
        const gap = now - previousTick;
        previousTick = now;
        if (gap > COUNTDOWN_TICK_MS + COUNTDOWN_STALL_MS) {
          deadline += gap - COUNTDOWN_TICK_MS;
        }
        const remaining = Math.max(0, Math.ceil((deadline - now) / 1000));
        setCountdown(remaining);
        if (remaining === 0) window.clearInterval(intervalId);
      }, COUNTDOWN_TICK_MS);
    };

    // Two frames of slack before the first tick: the game's first painted frame
    // is where texture uploads and shader compiles land, and a count armed
    // ahead of it would spend its opening second inside that stall.
    frameId = window.requestAnimationFrame(() => {
      frameId = window.requestAnimationFrame(run);
    });

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(frameId);
      window.clearInterval(intervalId);
    };
  }, [gameReady]);

  const gameIframeSrc = useMemo(() => {
    if (!playUrl) return "";
    const params = new URLSearchParams();
    params.set("playerId", String(registrationSummary?.player_id ?? ""));
    params.set("feudId", String(feud?.id ?? ""));
    if (shouldRotateGameForMobile) {
      params.set("mobile_landscape", "1");
    }

    const raw = String(playUrl);
    const hashIndex = raw.indexOf("#");
    const base = hashIndex >= 0 ? raw.slice(0, hashIndex) : raw;
    const hash = hashIndex >= 0 ? raw.slice(hashIndex) : "";
    const separator = base.includes("?") ? "&" : "?";
    return `${base}${separator}${params.toString()}${hash}`;
  }, [playUrl, registrationSummary?.player_id, feud?.id, shouldRotateGameForMobile]);

  useEffect(() => {
    const root = document.documentElement;
    if (root?.classList) root.classList.remove("dark-mode");
    try {
      localStorage.setItem("theme", "light");
    } catch (_) {
      // ignore storage issues
    }
  }, []);

  useEffect(() => {
    const syncLanguage = () => {
      setLanguage(getStoredAppLanguage("en"));
    };

    syncLanguage();
    window.addEventListener("storage", syncLanguage);
    window.addEventListener(APP_LANGUAGE_EVENT, syncLanguage);
    return () => {
      window.removeEventListener("storage", syncLanguage);
      window.removeEventListener(APP_LANGUAGE_EVENT, syncLanguage);
    };
  }, []);

  useEffect(() => {
    const updateMobilePortraitState = () => {
      if (typeof window === "undefined") return;
      const isPortrait = window.matchMedia("(orientation: portrait)").matches;
      const isPhoneViewport = window.innerWidth <= 900;
      const isTouchDevice =
        window.matchMedia("(pointer: coarse)").matches || navigator.maxTouchPoints > 0;
      setIsMobilePortraitGame(isPortrait && isPhoneViewport && isTouchDevice);
    };

    updateMobilePortraitState();
    window.addEventListener("resize", updateMobilePortraitState);
    window.addEventListener("orientationchange", updateMobilePortraitState);
    return () => {
      window.removeEventListener("resize", updateMobilePortraitState);
      window.removeEventListener("orientationchange", updateMobilePortraitState);
    };
  }, []);

  useEffect(() => {
    if (user?.email && !chatEmail) {
      setChatEmail(user.email);
    }
  }, [user?.email, chatEmail]);

  useEffect(() => {
    setRegistrationSummary(null);
    setPlayNotice("");
    setPendingPlayType(null);
    setShowReturningAccess(false);
    setRegistration({
      name: "",
      email: "",
      phone: "",
      phone_country: "CA",
      username: "",
      password: "",
      referral_code: "",
    });
  }, [slug]);

  useEffect(() => {
    if (!storageKey || registrationSummary || loggedOutRef.current) return;
    try {
      const raw = localStorage.getItem(storageKey);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (parsed?.player_id) {
        setRegistrationSummary(parsed);
      }
    } catch (_) {
      // ignore storage issues
    }
  }, [storageKey, registrationSummary]);

  useEffect(() => {
    if (!storageKey) return;
    try {
      if (registrationSummary) {
        localStorage.setItem(storageKey, JSON.stringify(registrationSummary));
        // Persist session_token in a dedicated key so it survives state loss
        if (registrationSummary.session_token && registrationSummary.player_id) {
          localStorage.setItem(`feud_st_${registrationSummary.player_id}`, registrationSummary.session_token);
        }
      } else {
        localStorage.removeItem(storageKey);
      }
    } catch (_) {
      // ignore storage issues
    }
  }, [storageKey, registrationSummary]);

  useEffect(() => {
    if (!registrationSummary) return undefined;
    setShowLandingNotice(false);
    const spamNoticeTimer = setTimeout(() => {
      setShowSpamNotice(true);
    }, 180);
    return () => clearTimeout(spamNoticeTimer);
  }, [registrationSummary]);

  useEffect(() => {
    setShowLandingNotice(true);
  }, [slug]);

  useEffect(() => {
    if (!feud?.id || !registrationSummary?.player_id) return;
    if (fetchedPlayerRef.current === registrationSummary.player_id) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await feudGamingPlatformFeudFeudIdPlayerPlayerIdGET({
          pathParams: { feud_id: feud.id, player_id: registrationSummary.player_id },
        });
        if (cancelled || !res) return;
        fetchedPlayerRef.current = registrationSummary.player_id;
        setRegistrationSummary((prev) => ({
          ...prev,
          player_id: res.id ?? prev.player_id,
          username: res.username ?? prev.username,
          email: res.email ?? prev.email,
          name: res.full_name ?? prev.name,
          phone: res.phone ?? prev.phone,
          referral_code_self: res.referral_code ?? prev.referral_code_self,
          referrer_code_used: res.referrer_code_used ?? prev.referrer_code_used,
          attempts_available: res.attempts_available ?? prev.attempts_available,
          boosts_available: res.boosts_available ?? prev.boosts_available,
        }));
        // Initialize the leaderboard time from the player's existing score. It
        // is their most recent completed run, not their fastest, so it replaces
        // whatever is held locally rather than taking the minimum.
        if (res.score_time_ms != null && res.score_time_ms > 0) {
          setBestTimeMs(res.score_time_ms);
        }
      } catch (_) {
        // ignore refresh issues
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [feud?.id, registrationSummary?.player_id]);

  useEffect(() => {
    if (registrationSummary) {
      setPlayNotice("");
    }
  }, [registrationSummary]);

  const fetchFeud = useCallback(async () => {
    let data;
    try {
      data = await feudGetByRef(slug);
    } catch (err) {
      // If the slug looks like a numeric ID, fall back to the dedicated by-ID endpoint
      if (/^\d+$/.test(slug)) {
        data = await feudGetById(slug);
      } else {
        throw err;
      }
    }
    setFeud(data);
    return data;
  }, [slug]);

  // `silent` is used by the background poll: flipping the loading flag there
  // would swap the rendered table for the short "loading" placeholder on every
  // refresh, collapsing this section and shoving the rest of the page up and
  // down twice a minute (and resetting the table's own scroll position). A
  // silent refresh swaps the data underneath the table that is already on
  // screen, so nothing below it moves.
  const fetchLeaderboard = useCallback(async (refOverride, { silent = false } = {}) => {
    if (!silent) setLeaderboardLoading(true);
    const feudRef = refOverride ?? feud?.slug ?? slug;
    if (!feudRef) {
      if (!silent) setLeaderboardLoading(false);
      return;
    }
    try {
      const res = await feudGetTopPlayers(feudRef, { limit: 100 });
      const list = Array.isArray(res) ? res : [];
      leaderboardRef.current = list;
      setLeaderboard(list);
      setLeaderboardMeta({ total: list.length });
      refreshBoostFlags(feudRef);
    } finally {
      if (!silent) setLeaderboardLoading(false);
    }
  }, [feud?.slug, slug, refreshBoostFlags]);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const feudData = await fetchFeud();
        if (!cancelled) {
          await fetchLeaderboard(feudData?.slug);
          // Record a public impression once per loaded feud (fire-and-forget).
          const impressionRef = feudData?.slug ?? slug;
          if (impressionRef && impressionTrackedRef.current !== impressionRef) {
            impressionTrackedRef.current = impressionRef;
            feudTrackImpression(impressionRef).catch(() => {});
          }
        }
      } catch (e) {
        if (!cancelled) setError(e);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [fetchFeud, fetchLeaderboard, slug]);

  useEffect(() => {
    if (!feud?.slug || feud.status !== "active") return undefined;
    const intervalId = setInterval(() => {
      fetchLeaderboard(feud.slug, { silent: true }).catch(() => {});
    }, 10000);
    return () => clearInterval(intervalId);
  }, [feud?.slug, feud?.status, fetchLeaderboard]);

  useEffect(() => {
    if (!feud?.game_id) {
      setGame(null);
      return;
    }
    let cancelled = false;
    async function loadGame() {
      try {
        const data = await gameLibraryGetById(feud.game_id);
        if (!cancelled) setGame(data);
      } catch (e) {
      }
    }
    loadGame();
    return () => {
      cancelled = true;
    };
  }, [feud?.game_id]);

  useEffect(() => {
    // Only reset test mode after an already-open game window is closed.
    if (wasPlayVisibleRef.current && !playVisible && isTestPlay) {
      setIsTestPlay(false);
    }
    wasPlayVisibleRef.current = playVisible;
  }, [playVisible, isTestPlay]);

  useEffect(() => {
    if (!playVisible || !playUrl) return;
    const focusTimer = setTimeout(() => {
      const frame = gameFrameRef.current;
      if (!frame) return;
      try {
        frame.focus();
        frame.contentWindow?.focus();
      } catch (_) {
        // Ignore focus errors from cross-origin frames
      }
    }, 0);
    return () => clearTimeout(focusTimer);
  }, [playVisible, playUrl]);

  useEffect(() => {
    if (!playVisible || !playUrl) return undefined;

    const body = document.body;
    const html = document.documentElement;
    const scrollY = window.scrollY;

    const prevBodyOverflow = body.style.overflow;
    const prevBodyPosition = body.style.position;
    const prevBodyTop = body.style.top;
    const prevBodyWidth = body.style.width;
    const prevBodyOverscroll = body.style.overscrollBehavior;
    const prevHtmlOverscroll = html.style.overscrollBehavior;

    body.style.overflow = "hidden";
    body.style.position = "fixed";
    body.style.top = `-${scrollY}px`;
    body.style.width = "100%";
    body.style.overscrollBehavior = "none";
    html.style.overscrollBehavior = "none";

    const blockedKeys = new Set([
      " ",
      "Spacebar",
      "ArrowUp",
      "ArrowDown",
      "ArrowLeft",
      "ArrowRight",
      "PageUp",
      "PageDown",
      "Home",
      "End",
    ]);

    const preventBackgroundScrollKeys = (event) => {
      if (!blockedKeys.has(event.key)) return;
      event.preventDefault();
      event.stopPropagation();
    };

    window.addEventListener("keydown", preventBackgroundScrollKeys, true);
    return () => {
      window.removeEventListener("keydown", preventBackgroundScrollKeys, true);

      body.style.overflow = prevBodyOverflow;
      body.style.position = prevBodyPosition;
      body.style.top = prevBodyTop;
      body.style.width = prevBodyWidth;
      body.style.overscrollBehavior = prevBodyOverscroll;
      html.style.overscrollBehavior = prevHtmlOverscroll;
      window.scrollTo(0, scrollY);
    };
  }, [playVisible, playUrl]);

  useEffect(() => {
    if (feud?.title) {
      document.title = `${feud.title} | Feud`;
    } else {
      document.title = "Feud";
    }
  }, [feud?.title]);

  useEffect(() => {
    const handleGameMessage = async (event) => {
      const iframeWindow = gameFrameRef.current?.contentWindow;
      if (iframeWindow && event.source !== iframeWindow) return;

      const completion = parseCompletionPayload(event.data);
      if (!completion.isComplete) return;

      if (!Number.isFinite(completion.timeMs) || completion.timeMs <= 0) {
        // Some games only emit a completion signal with no time payload.
        setShowExitConfirm(false);
        setPlayVisible(false);
        return;
      }

      const roundedTime = Math.round(completion.timeMs);

      // Snapshot the player's standing before this attempt is submitted, so the
      // result modal can show how many places the run moved them.
      const preAttemptBoard = leaderboardRef.current?.length ? leaderboardRef.current : leaderboard;
      const preAttemptIndex = (preAttemptBoard || []).findIndex(
        (p) => p.id === registrationSummary?.player_id
      );
      const previousRank = preAttemptIndex >= 0 ? preAttemptIndex + 1 : null;

      let isNewBest = false;
      let previousTime = null;
      let scoreRecorded = false;
      let resolvedBestTime = bestTimeMs;
      let submitErrorMsg = null;
      let submitErrorIsNetwork = false;
      let freshLeaderboard = null;

      if (!isTestPlay) {
        // Submit attempt to backend. Every completed run becomes the player's
        // leaderboard time, whether it is faster or slower than the last one.
        const playerId = registrationSummary?.player_id;
        if (playerId && feud?.id) {
          let token = registrationSummary?.session_token;
          // Fallback: recover session_token from dedicated localStorage key
          if (!token) {
            try {
              token = localStorage.getItem(`feud_st_${playerId}`) || null;
            } catch (_) {}
          }
          if (!token) {
            try {
              const raw = localStorage.getItem(storageKey);
              token = raw ? JSON.parse(raw)?.session_token : null;
            } catch (_) {}
          }
          console.log("[Attempt] Submitting:", { feud_id: feud.id, player_id: playerId, time_ms: roundedTime, hasToken: !!token, tokenPreview: token ? token.slice(0, 8) + "..." : "NULL" });
          try {
            const submitRes = await feudGamingPlatformFeudFeudIdPlayerPlayerIdAttemptPOST({
              pathParams: { feud_id: feud.id, player_id: playerId },
              data: { time_ms: roundedTime, player_token: token, attempt_nonce: attemptNonceRef.current },
            });
            // Consume the nonce so it cannot be reused for another submission.
            attemptNonceRef.current = null;
            scoreRecorded = true;

            // The server records every completed run as the leaderboard time,
            // so this run replaces the previous one even when it is slower.
            const serverTime = Number(submitRes?.best_time_ms);
            const rankedTime = Number.isFinite(serverTime) && serverTime > 0
              ? Math.round(serverTime)
              : roundedTime;
            previousTime = resolvedBestTime;
            resolvedBestTime = rankedTime;
            setBestTimeMs(rankedTime);
            isNewBest = previousTime === null || roundedTime < previousTime;

            // Fetch fresh leaderboard and compute rank from the updated data
            try {
              const feudRef = feud?.slug;
              if (feudRef) {
                const freshRes = await feudGetTopPlayers(feudRef, { limit: 100 });
                freshLeaderboard = Array.isArray(freshRes) ? freshRes : [];
                prevLeaderboardRef.current = leaderboardRef.current;
                leaderboardRef.current = freshLeaderboard;
                setLeaderboard(freshLeaderboard);
                setLeaderboardMeta({ total: freshLeaderboard.length });
                refreshBoostFlags(feudRef);
              }
            } catch (_) {}
          } catch (submitErr) {
            console.error("Attempt submission failed:", submitErr);
            if (submitErr?.isNetworkError) {
              // A weak/dropped connection, not a real API error — show a plain
              // explanation instead of the raw network error, which used to
              // include the full Xano endpoint URL.
              submitErrorIsNetwork = true;
              submitErrorMsg = t("runNotRecordedNetwork");
            } else {
              const errMsg = submitErr?.message || "Unknown error";
              // Detect session token mismatch and flag it
              if (/session.?token/i.test(errMsg)) {
                setSessionExpired(true);
              }
              submitErrorMsg = errMsg;
            }
          }
        } else {
          console.warn("[Attempt] Skipped � missing playerId or feudId:", { playerId, feudId: feud?.id });
          submitErrorMsg = "Missing player or feud ID";
        }
      }

      const rankSource = freshLeaderboard || leaderboard;
      const playerRank = rankSource.findIndex((p) => p.id === registrationSummary?.player_id) + 1;
      // Positive means the player climbed (a smaller rank number is better).
      const rankDelta =
        previousRank != null && playerRank > 0 ? previousRank - playerRank : null;

      // Always close the games overlay once a run is completed.
      setShowExitConfirm(false);
      setPlayVisible(false);

      setGameResult({
        completionTime: roundedTime,
        bestTime: resolvedBestTime,
        isNewBest,
        previousTime,
        isTestRun: isTestPlay,
        isRecorded: scoreRecorded,
        rank: playerRank > 0 ? playerRank : null,
        previousRank,
        rankDelta,
        username: registrationSummary?.username,
        errorDetail: submitErrorMsg,
        errorIsNetwork: submitErrorIsNetwork,
      });
      setShowGameResult(true);
    };

    window.addEventListener("message", handleGameMessage);
    return () => window.removeEventListener("message", handleGameMessage);
  }, [leaderboard, registrationSummary, feud?.id, feud?.slug, bestTimeMs, isTestPlay, fetchLeaderboard, refreshBoostFlags, storageKey, slug, t]);

  const mediaItems = useMemo(() => {
    const items = feud?.item_media;
    if (!items) return [];
    const list = Array.isArray(items) ? items : [items];
    return list
      .map((item, index) => {
        const url = resolveImageUrl(item);
        if (!url) return null;
        return {
          key: item.path || item.url || index,
          url,
          isVideo: isVideoAttachment(item),
        };
      })
      .filter(Boolean);
  }, [feud?.item_media]);

  const commentatorEntries = useMemo(() => {
    const sortFn = (a, b) => Number(a?.best_time_ms ?? a?.score_time_ms ?? 0) - Number(b?.best_time_ms ?? b?.score_time_ms ?? 0);
    return [...leaderboard].sort(sortFn);
  }, [leaderboard]);

  const itemSpecificPages = useMemo(() => {
    if (!feud) return [];
    const EXCLUDED_SPEC_LABELS = ["entry fee", "top score", "entryfee", "topscore"];
    const hostSpecs = (Array.isArray(feud?.item_specifics) ? feud.item_specifics : [])
      .filter((s) => !EXCLUDED_SPEC_LABELS.includes(String(s?.label || "").toLowerCase().trim()));

    // Always shown, even for a feud with no other host-entered specifics —
    // how many top players win is core prize info, not optional detail.
    const winnersCount = Number(feud?.winners_count) || 1;
    const specs = [{ label: t("itemSpecWinnersLabel"), value: String(winnersCount) }, ...hostSpecs];

    const pages = [];
    for (let i = 0; i < specs.length; i += 4) {
      pages.push(specs.slice(i, i + 4));
    }
    return pages;
  }, [feud, t]);

  const handleNextItemSpecificsPage = useCallback(() => {
    setItemSpecificsPage((prev) => {
      if (itemSpecificPages.length <= 1) return 0;
      return (prev + 1) % itemSpecificPages.length;
    });
  }, [itemSpecificPages.length]);

  useEffect(() => {
    setItemSpecificsPage(0);
  }, [feud?.id]);

  useEffect(() => {
    setItemSpecificsPage((prev) => {
      const lastPageIndex = Math.max(0, itemSpecificPages.length - 1);
      return Math.min(prev, lastPageIndex);
    });
  }, [itemSpecificPages.length]);



  const bestEntry = leaderboard.length
    ? {
        ...leaderboard[0],
        username: leaderboard[0].username || leaderboard[0].full_name,
        best_time_ms: leaderboard[0].best_time_ms ?? leaderboard[0].score_time_ms,
      }
    : feud?.winner_summary
      ? { username: feud.winner_summary.username || feud.winner_summary.full_name, best_time_ms: feud.winner_summary.best_time_ms }
      : feud?.winner_time_ms
        ? { username: null, best_time_ms: feud.winner_time_ms }
        : null;
  const gamePreviewUrl = useMemo(() => resolveVideoUrl(game?.preview_video), [game?.preview_video]);

  const sellerProfile = useMemo(() => {
    const sellerObj =
      feud?.seller_public ||
      feud?.seller_user?.user ||
      feud?.seller_user ||
      feud?.user ||
      (typeof feud?.user_id === "object" ? feud.user_id : null) ||
      {};
    const sellerId = sellerObj?.id ?? (typeof feud?.user_id === "number" ? feud.user_id : null);

    const avatarRaw = sellerObj?.profile_picture;
    const normalizedAvatar = Array.isArray(avatarRaw) && avatarRaw.length > 0 ? avatarRaw[0] : avatarRaw;
    const avatar = (normalizedAvatar ? resolveImageUrl(normalizedAvatar) : "") || "/default-avatar.png";
    const usernameRaw = sellerObj?.username || sellerObj?.name || sellerObj?.email || "";
    const username = usernameRaw ? `@${String(usernameRaw).replace(/^@/, "")}` : "@seller";
    const name = sellerObj?.username || sellerObj?.name || "seller";
    const about = sellerObj?.about_me || sellerObj?.bio || "";

    return { avatar, name, username, id: sellerId, about };
  }, [feud?.seller_public, feud?.seller_user, feud?.user, feud?.user_id]);

  const hostDisplayUser = useMemo(() => ({
    id: sellerProfile?.id ?? null,
    username: sellerProfile?.username || sellerProfile?.name || "Host",
    name: sellerProfile?.name || sellerProfile?.username || "Host",
    avatar: sellerProfile?.avatar || null,
  }), [sellerProfile?.id, sellerProfile?.name, sellerProfile?.username, sellerProfile?.avatar]);

  const isAuthenticatedHost = useMemo(() => {
    const authenticatedUserId = user?.id;
    const feudOwnerId = sellerProfile?.id ?? feud?.user_id ?? feud?.user?.id ?? null;

    if (authenticatedUserId == null || feudOwnerId == null) return false;
    return String(authenticatedUserId) === String(feudOwnerId);
  }, [feud?.user?.id, feud?.user_id, sellerProfile?.id, user?.id]);

  // The comment section acts for a registered player through their session token.
  const commentPlayer = useMemo(() => {
    const playerId = registrationSummary?.player_id;
    if (!playerId) return null;
    return { id: playerId, token: getPlayerToken(), username: registrationSummary?.username || null };
  }, [getPlayerToken, registrationSummary?.player_id, registrationSummary?.username]);

  const [showGameWarning, setShowGameWarning] = useState(false);  const [pendingPlay, setPendingPlay] = useState(false);
  const openWarningForRecordedPlay = () => {
    if (!registrationSummary) {
      setPlayNotice(t("noticeRegisterBeforePlay"));
      registrationSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }

    if (!playUrl) {
      setPlayNotice(t("noticeMissingUrl"));
      return;
    }

    setPlayNotice("");
    setIsTestPlay(false);
    setPendingPlayType("attempt");
    setShowGameWarning(true);
    setPendingPlay(true);
  };

  const handlePlayNowClick = () => {
    openWarningForRecordedPlay();
  };


  // Anti-bot: verify the player's session and obtain a fresh one-time
  // game-start nonce bound to this attempt. The server records a start
  // timestamp so impossibly-fast or replayed submissions can be rejected.
  // Stores the nonce on attemptNonceRef. Resolves on success; throws an
  // Error with a user-facing message on failure. Must be called before
  // every attempt (including replays) so a valid nonce is always present.
  const acquireAttemptNonce = async () => {
    const playerId = registrationSummary?.player_id;
    if (!playerId || !feud?.id) return;

    let token = registrationSummary?.session_token;
    if (!token) {
      try { token = localStorage.getItem(`feud_st_${playerId}`) || null; } catch (_) {}
    }
    if (!token) {
      try { const raw = localStorage.getItem(storageKey); token = raw ? JSON.parse(raw)?.session_token : null; } catch (_) {}
    }

    if (!token) {
      setSessionExpired(true);
      throw new Error(t("sessionExpired"));
    }

    try {
      const verifyRes = await feudGamingPlatformFeudFeudIdPlayerPlayerIdVerifySessionPOST({
        pathParams: { feud_id: feud.id, player_id: playerId },
        data: { player_token: token },
      });
      if (!verifyRes?.valid) {
        setSessionExpired(true);
        throw new Error(t("sessionExpired"));
      }
    } catch (verifyErr) {
      // If it's already our session expired error, re-throw
      if (verifyErr?.message === t("sessionExpired")) throw verifyErr;
      // Network errors should not block the player - only flag on definitive rejection
      console.warn("[Session verify] Network error, proceeding anyway:", verifyErr?.message);
    }

    attemptNonceRef.current = null;
    try {
      const startRes = await feudGamingPlatformFeudFeudIdPlayerPlayerIdAttemptStartPOST({
        pathParams: { feud_id: feud.id, player_id: playerId },
        data: { player_token: token },
      });
      attemptNonceRef.current = startRes?.nonce || null;
      // A fresh nonce means a fresh attempt, which re-arms every Boost.
      setBoostUsedKeys(new Set());
    } catch (startErr) {
      console.error("[Attempt start] Failed to obtain game session nonce:", startErr?.message);
    }
    if (!attemptNonceRef.current) {
      throw new Error(t("errorRegistrationFailed"));
    }
  };

  // Replay handler used by the "New Attempt" button on the result modal.
  // Obtains a fresh nonce BEFORE restarting so the replay submission is valid.
  const handleNewAttempt = async () => {
    try {
      setPlayNotice("");
      await acquireAttemptNonce();
    } catch (err) {
      setShowGameResult(false);
      setPlayNotice(err?.message || t("errorRegistrationFailed"));
      return;
    }
    setShowGameResult(false);
    setIsTestPlay(false);
    setGameKey((k) => k + 1);
    setPlayVisible(true);
  };

  const handleConfirmStartGame = async () => {
    if (pendingPlayType === "attempt") {
      try {
        setPlayNotice("");

        await acquireAttemptNonce();

        setIsTestPlay(false);
        setShowGameWarning(false);
        setPendingPlay(false);
        setPendingPlayType(null);
        setPlayVisible(true);
      } catch (err) {
        setPlayNotice(err?.message || t("errorRegistrationFailed"));
        setShowGameWarning(false);
        setPendingPlay(false);
        setPendingPlayType(null);
      }
      return;
    }

    setShowGameWarning(false);
    setPendingPlay(false);
    setPendingPlayType(null);
    setPlayVisible(true);
  };
  // Show warning modal before starting game
  useEffect(() => {
    if (!showGameWarning || !pendingPlay) return;
    // Focus modal or do nothing
  }, [showGameWarning, pendingPlay]);

  const validateRegistrationFields = () => {
    const missing = ["name", "email", "phone", "password"].filter((field) => !registration[field]?.trim());
    if (missing.length > 0) {
      setRegistrationError(new Error(t("errorRequiredFields")));
      return false;
    }
    if (registration.password !== confirmPassword) {
      setRegistrationError(new Error("Passwords do not match."));
      return false;
    }
    return true;
  };

  const handleRegistrationSubmit = async (event) => {
    event.preventDefault();
    setRegistrationError(null);
    setPlayNotice("");
    if (!validateRegistrationFields()) return;
    // Client-side uniqueness check
    const desired = String(registration.username || "").trim().toLowerCase();
    if (desired) {
      const conflict = leaderboard.some((e) => String(e.username || "").toLowerCase() === desired);
      if (conflict) {
        setRegistrationError(new Error(t("errorUsernameTaken")));
        return;
      }
    }

    try {
      const desiredUsername = String(registration.username || "").trim();
      if (desiredUsername) {
        const res = await feudGamingPlatformCheckUsernamePOST({ data: { username: desiredUsername, feud_id: feud?.id } });
        if (res && res.available === false) {
          setRegistrationError(new Error(t("errorUsernameTaken")));
          return;
        }
      }
    } catch (err) {
      // Fallback
    }

    setRegistrationSubmitting(true);
    try {
      const dialCode = (PHONE_COUNTRY_CODES.find((c) => c.iso === registration.phone_country) ?? PHONE_COUNTRY_CODES[0]).code;
      const fullPhone = `${dialCode} ${String(registration.phone || "").trim()}`.trim();
      const playerRes = await feudGamingPlatformFeudFeudIdRegisterPlayerPOST({
        pathParams: { feud_id: feud?.id },
        data: {
          full_name: registration.name,
          email: registration.email,
          phone: fullPhone,
          username: registration.username,
          password: registration.password,
        },
      });
      
      const playerId = playerRes?.id || playerRes?.result?.id || playerRes?.player?.id;
      const sessionToken = playerRes?.session_token || playerRes?.player?.session_token || null;
      
      // Registration is free; set summary immediately
      const summary = {
        ...registration,
        referral_code_self: registration.username,
        player_id: playerId,
        attempts_available: 0,
        session_token: sessionToken,
        password: undefined,
      };
      loggedOutRef.current = false;
      setSessionExpired(false);
      setRegistrationSummary(summary);
      setRegistrationError(null);
    } catch (err) {
      setRegistrationError(new Error(err?.message || t("errorRegistrationFailed")));
    } finally {
      setRegistrationSubmitting(false);
    }
  };

  const handlePlayerLogout = () => {
    loggedOutRef.current = true;
    if (storageKey) {
      try {
        localStorage.removeItem(storageKey);
      } catch (_) {}
    }
    // Clean up dedicated session_token key
    try {
      const pid = registrationSummary?.player_id;
      if (pid) localStorage.removeItem(`feud_st_${pid}`);
    } catch (_) {}
    setRegistrationSummary(null);
    setSessionExpired(false);
    setPlayVisible(false);
    setPlayNotice("");
    setPendingPlayType(null);
    setShowGameWarning(false);
    setPendingPlay(false);
    fetchedPlayerRef.current = null;
    setShowSpamNotice(false);
    setBestTimeMs(null);
    setGoogleIdToken(null);
    setGoogleProfile(null);
    setGoogleUsername("");
    setGooglePhone("");
    setGoogleError(null);
  };

  const closeGameWindow = useCallback(() => {
    setShowExitConfirm(false);
    setShowGameResult(false);
    setPlayVisible(false);
    setIsTestPlay(false);
  }, []);

  const handleReturningAccessSubmit = async (e) => {
    e && e.preventDefault();
    setReturningError(null);
    if (!returningEmail) return setReturningError(t("errorEnterEmail"));
    if (!returningPassword) return setReturningError(t("errorEnterPassword"));
    setReturningLoading(true);
    try {
      const res = await feudGamingPlatformFeudFeudIdPlayerLoginPOST({
        pathParams: { feud_id: feud?.id },
        data: { email: returningEmail, password: returningPassword },
      });
      console.log("Login response:", res);
      if (res?.success === false) throw new Error(res?.message || t("errorAccessFailed"));
      const payload = res?.player || res?.result || res;
      if (!payload?.id) throw new Error(res?.message || payload?.message || t("errorAccessFailed"));
      loggedOutRef.current = false;
      setSessionExpired(false);
      const summary = {
        player_id: payload.id,
        username: payload.username || payload.name || returningEmail,
        email: returningEmail,
        session_token: payload.session_token || res?.session_token || null,
        referral_code_self: payload.referral_code || null,
        attempts_available: payload.attempts_available ?? 0,
      };
      setRegistrationSummary(summary);
      setShowReturningAccess(false);
      setReturningError(null);
    } catch (err) {
      setReturningError(err?.message || t("errorAccessFailed"));
    } finally {
      setReturningLoading(false);
    }
  };

  const resetGoogleFlow = useCallback(() => {
    setGoogleIdToken(null);
    setGoogleProfile(null);
    setGoogleUsername("");
    setGooglePhone("");
    setGoogleError(null);
  }, []);

  const applyGooglePlayerSession = useCallback((res) => {
    const payload = res?.player || res?.result || res;
    if (!payload?.id) throw new Error(res?.message || t("errorAccessFailed"));
    loggedOutRef.current = false;
    setSessionExpired(false);
    const summary = {
      player_id: payload.id,
      username: payload.username || payload.full_name || payload.email,
      email: payload.email,
      phone: payload.phone,
      session_token: payload.session_token || res?.session_token || null,
      referral_code_self: payload.referral_code || null,
      attempts_available: payload.attempts_available ?? 0,
    };
    setRegistrationSummary(summary);
    setShowReturningAccess(false);
    setRegistrationError(null);
    setReturningError(null);
    resetGoogleFlow();
  }, [t, resetGoogleFlow]);

  const handleGoogleCredential = useCallback(async (credential) => {
    if (!feud?.id) return;
    setGoogleError(null);
    setPlayNotice("");
    const res = await feudGamingPlatformFeudFeudIdPlayerGooglePOST({
      pathParams: { feud_id: feud.id },
      data: { id_token: credential },
    });
    if (res?.success === false) throw new Error(res?.message || t("errorGoogleFailed"));
    if (res?.needs_phone) {
      // First-time registration: hold the credential and collect username + phone.
      setGoogleIdToken(credential);
      setGoogleProfile({ email: res?.email || "", full_name: res?.full_name || "" });
      setGoogleUsername("");
      setGooglePhone("");
      return;
    }
    applyGooglePlayerSession(res);
  }, [feud?.id, t, applyGooglePlayerSession]);

  const handleGoogleCompleteSubmit = async (e) => {
    e && e.preventDefault();
    setGoogleError(null);
    const username = String(googleUsername || "").trim();
    const phone = String(googlePhone || "").trim();
    if (!username) return setGoogleError(t("errorEnterUsername"));
    if (!phone) return setGoogleError(t("errorEnterPhone"));
    const desired = username.toLowerCase();
    if (leaderboard.some((entry) => String(entry.username || "").toLowerCase() === desired)) {
      return setGoogleError(t("errorUsernameTaken"));
    }
    setGoogleSubmitting(true);
    try {
      try {
        const check = await feudGamingPlatformCheckUsernamePOST({ data: { username, feud_id: feud?.id } });
        if (check && check.available === false) {
          setGoogleError(t("errorUsernameTaken"));
          return;
        }
      } catch (_) {
        // Fallback — the register endpoint enforces uniqueness server-side.
      }
      const dialCode = (PHONE_COUNTRY_CODES.find((c) => c.iso === googlePhoneCountry) ?? PHONE_COUNTRY_CODES[0]).code;
      const fullPhone = `${dialCode} ${phone}`.trim();
      const res = await feudGamingPlatformFeudFeudIdPlayerGooglePOST({
        pathParams: { feud_id: feud?.id },
        data: { id_token: googleIdToken, username, phone: fullPhone },
      });
      if (res?.success === false || res?.needs_phone) {
        throw new Error(res?.message || t("errorRegistrationFailed"));
      }
      applyGooglePlayerSession(res);
    } catch (err) {
      setGoogleError(err?.message || t("errorRegistrationFailed"));
    } finally {
      setGoogleSubmitting(false);
    }
  };

  const handleForgotPasswordSubmit = async (e) => {
    e && e.preventDefault();
    setForgotPasswordError(null);
    if (!forgotPasswordEmail) {
      setForgotPasswordError(t("errorEnterEmail"));
      return;
    }
    setForgotPasswordLoading(true);
    try {
      const res = await fetch(`${process.env.REACT_APP_XANO_APP_BASE_URL || process.env.REACT_APP_API_BASE_URL || ''}/feud/${feud?.id}/player/forgot_password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: forgotPasswordEmail }),
      });
      if (!res.ok) {
        if (res.status === 404) throw new Error(t("errorEmailNotFound"));
        throw new Error(t("errorResetFailed"));
      }
      setForgotPasswordSuccess(true);
    } catch (err) {
      setForgotPasswordError(err?.message || t("errorResetFailed"));
    } finally {
      setForgotPasswordLoading(false);
    }
  };

  const handleNextImage = useCallback((e) => {
    e?.stopPropagation();
    setCurrentImageIndex((prev) => {
      if (!mediaItems.length) return 0;
      return (prev + 1) % mediaItems.length;
    });
  }, [mediaItems.length]);

  const handlePrevImage = useCallback((e) => {
    e?.stopPropagation();
    setCurrentImageIndex((prev) => {
      if (!mediaItems.length) return 0;
      return prev === 0 ? mediaItems.length - 1 : prev - 1;
    });
  }, [mediaItems.length]);

  const setSwipeClickSuppression = useCallback(() => {
    suppressMediaClickRef.current = true;
    if (suppressMediaClickTimerRef.current) {
      clearTimeout(suppressMediaClickTimerRef.current);
    }
    suppressMediaClickTimerRef.current = setTimeout(() => {
      suppressMediaClickRef.current = false;
      suppressMediaClickTimerRef.current = null;
    }, 350);
  }, []);

  const handleGalleryTouchStart = useCallback((event) => {
    if (mediaItems.length <= 1) return;
    const touch = event.touches?.[0];
    if (!touch) return;
    galleryTouchStartRef.current = { x: touch.clientX, y: touch.clientY };
  }, [mediaItems.length]);

  const handleGalleryTouchEnd = useCallback((event) => {
    if (mediaItems.length <= 1) return;
    const touch = event.changedTouches?.[0];
    if (!touch) return;

    const deltaX = touch.clientX - galleryTouchStartRef.current.x;
    const deltaY = touch.clientY - galleryTouchStartRef.current.y;
    const absX = Math.abs(deltaX);
    const absY = Math.abs(deltaY);

    if (absX < 32 || absX <= absY || absY > 80) return;

    event.preventDefault();
    setSwipeClickSuppression();
    if (deltaX < 0) {
      handleNextImage();
    } else {
      handlePrevImage();
    }
  }, [mediaItems.length, handleNextImage, handlePrevImage, setSwipeClickSuppression]);

  const handleMediaOpen = useCallback(() => {
    if (suppressMediaClickRef.current) return;
    setFullscreenOpen(true);
  }, []);

  useEffect(() => () => {
    if (suppressMediaClickTimerRef.current) {
      clearTimeout(suppressMediaClickTimerRef.current);
    }
  }, []);
  
  useEffect(() => {
    if (!fullscreenOpen) return undefined;
    const onKey = (e) => {
      if (e.key === "Escape") setFullscreenOpen(false);
      if (e.key === "ArrowLeft") handlePrevImage();
      if (e.key === "ArrowRight") handleNextImage();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [fullscreenOpen, handleNextImage, handlePrevImage]);
  
  const currentMedia = mediaItems[currentImageIndex];
  const dominantColor = useDominantColor(currentMedia?.isVideo ? null : currentMedia?.url);

  const feudStatus = String(feud?.status || "").toLowerCase();
  const feudCategory = useMemo(() => {
    if (feud?.category) return feud.category;
    const specs = Array.isArray(feud?.item_specifics) ? feud.item_specifics : [];
    const catSpec = specs.find((s) => /^(category|type)$/i.test(String(s?.label || "")));
    return catSpec?.value ? String(catSpec.value) : null;
  }, [feud?.category, feud?.item_specifics]);

  useEffect(() => {
    if (!feud?.id) return;
    let cancelled = false;
    setSimilarFeudsLoading(true);
    const params = { page: 1, page_size: 20, status: "active" };
    if (feudCategory) params.category = feudCategory;
    feudGetList(params).then((res) => {
      if (cancelled) return;
      const items = Array.isArray(res?.items) ? res.items : Array.isArray(res) ? res : [];
      const now = Date.now();
      const activeItems = items.filter((item) => {
        if (item.id === feud.id) return false;
        const s = String(item.status || "").toLowerCase();
        if (s === "cancelled" || s === "completed" || s === "closed" || s === "ended") return false;
        const endMs = item.end_time ? parseTimestampMs(item.end_time) : null;
        if (endMs != null && endMs <= now) return false;
        return true;
      });
      setSimilarFeuds(activeItems.slice(0, 8));
    }).catch(() => {
      if (!cancelled) setSimilarFeuds([]);
    }).finally(() => {
      if (!cancelled) setSimilarFeudsLoading(false);
    });
    return () => { cancelled = true; };
  }, [feud?.id, feud?.status, feud?.end_time, feudCategory]);
  const feudEndTimeMs = feud?.end_time ? parseTimestampMs(feud.end_time) : null;
  const isExpiredByTime = feudEndTimeMs != null && feudEndTimeMs <= Date.now();
  const isClosedFeud = feudStatus === "completed" || feudStatus === "cancelled" || feudStatus === "closed" || feudStatus === "ended" || isExpiredByTime;
  const isCancelled = feudStatus === "cancelled";

  const bgStyle = {
    backgroundColor: dominantColor
      ? `rgb(${mixWithWhite(dominantColor.r, 0.16)}, ${mixWithWhite(dominantColor.g, 0.16)}, ${mixWithWhite(dominantColor.b, 0.16)})`
      : "#f7f8fa",
    transition: 'background-color 1.5s ease',
    willChange: 'background-color',
  };

  const isDescriptionLong = feud?.description && (feud?.description?.length > 200 || (feud?.description?.match(/\\n/g) || []).length > 5);

  return (
    <div className="relative min-h-screen overflow-x-hidden text-neutral-900 selection:bg-neutral-900 selection:text-white font-sans antialiased">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Poppins:ital,wght@0,100;0,200;0,300;0,400;0,500;0,600;0,700;0,800;0,900;1,100;1,200;1,300;1,400;1,500;1,600;1,700;1,800;1,900&display=swap');
        .relative.min-h-screen, .relative.min-h-screen * {
          font-family: 'Poppins', sans-serif;
        }
      `}</style>
      
      {/* Ambient Background */}
      <div className="fixed inset-0 z-0 pointer-events-none" style={bgStyle}>
         <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] rounded-full bg-white/70 blur-[120px]" />
         <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] rounded-full bg-black/[0.03] blur-[120px]" />
      </div>

      <div className={`relative z-10 flex flex-col min-h-screen ${playVisible ? "pointer-events-none" : ""}`}>
        
        {/* Navigation */}
        <header className="sticky top-0 z-50 w-full backdrop-blur-xl border-b border-black/10 relative" style={{ backgroundColor: dominantColor ? `rgba(${mixWithWhite(dominantColor.r, 0.16)}, ${mixWithWhite(dominantColor.g, 0.16)}, ${mixWithWhite(dominantColor.b, 0.16)}, 0.86)` : "rgba(255, 255, 255, 0.88)" }}>
           <div className="max-w-screen-2xl mx-auto px-6 h-20 flex items-center justify-between">
             <div className="flex items-center gap-4">
               <a href="/marketplace" className="block group">
                 <img src="/feud-logo.png" alt="FEUD" className="h-16 w-auto opacity-95 group-hover:opacity-100 transition-opacity" />
               </a>
               {feud?.is_private && (
                 <>
                   <div className="h-4 w-px bg-black/10 hidden sm:block" />
                   <span className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-white/70 border border-black/10 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.15em] text-neutral-700 shadow-sm">
                     <Lock className="h-3 w-3 text-neutral-500" />
                     {t("privateEvent")}
                   </span>
                 </>
               )}
             </div>
             <div className="flex items-center gap-6">
                 {feud?.status === 'active' && (
                  <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/80 border border-black/10">
                    <span className="relative flex h-1.5 w-1.5">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-emerald-500"></span>
                    </span>
                    <span className="text-[10px] font-bold tracking-widest uppercase text-neutral-700">{t("live")}</span>
                  </div>
                )}
             </div>
           </div>
           {feud?.end_time && (
             <div className="pointer-events-none absolute inset-0 flex items-center justify-center select-none">
               <CountdownTimer endTime={feud.end_time} status={feud?.status} endedLabel={t("ended")} endsInLabel={t("endsIn")} />
             </div>
           )}
          </header>



        {loading ? (
             <div className="flex-1 flex items-center justify-center min-h-[60vh]"><Loading /></div>
        ) : error ? (
             <div className="flex-1 w-full max-w-7xl mx-auto px-6 py-20"><ErrorAlert error={error} /></div>
        ) : feud && (
        <main className="flex-1 w-full">
          
          {/* HERO SECTION */}
           <section className="w-full max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-8 pt-0 pb-12 lg:pb-20 overflow-x-hidden">
             <div className="grid lg:grid-cols-[1.2fr_1fr] gap-12 lg:gap-24 items-start min-w-0">
               
               {/* LEFT: Gallery */}
               <div className="relative group select-none mx-auto w-full min-w-0 max-w-full overflow-hidden">
                 <motion.div 
                   initial={{ opacity: 0, scale: 0.98 }}
                   animate={{ opacity: 1, scale: 1 }}
                   transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
                   className="relative aspect-square lg:aspect-[4/5] w-full overflow-hidden rounded-none sm:rounded-sm"
                 >
                   <AnimatePresence mode="popLayout">
                     {currentMedia ? (
                       <motion.div
                         key={currentMedia.key}
                       initial={{ opacity: 0 }}
                       animate={{ opacity: 1 }}
                       exit={{ opacity: 0 }}
                       transition={{ duration: 0.5 }}
                       className="absolute inset-0 flex items-center justify-center p-0 active:cursor-grabbing cursor-grab"
                       onTouchStart={handleGalleryTouchStart}
                       onTouchEnd={handleGalleryTouchEnd}
                      >
                           {currentMedia.isVideo ? (
                             <video 
                               src={currentMedia.url} 
                               className="w-full h-full object-contain cursor-zoom-in" 
                               autoPlay loop muted playsInline 
                               onClick={handleMediaOpen}
                             />
                           ) : (
                             <img 
                               src={currentMedia.url} 
                               className="w-full h-full object-contain cursor-zoom-in" 
                               alt={t("itemFallback")} 
                               onClick={handleMediaOpen}
                             />
                           )}
                       </motion.div>
                     ) : (
                       <div className="absolute inset-0 flex items-center justify-center text-white/20 text-sm tracking-widest uppercase">{t("noVisuals")}</div>
                     )}
                   </AnimatePresence>

                   {/* Gallery Controls */}
                   {mediaItems.length > 1 && (
                     <>
                       <div className="absolute inset-0 flex items-center justify-between p-4 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none">
                         <button 
                           onClick={handlePrevImage}
                           className="w-12 h-12 flex items-center justify-center rounded-full bg-black/50 backdrop-blur-md text-white border border-white/10 hover:bg-white hover:text-black hover:border-white transition-all pointer-events-auto transform hover:scale-110 active:scale-95"
                         >
                           <ChevronLeft className="w-5 h-5" />
                         </button>
                         <button 
                           onClick={handleNextImage}
                           className="w-12 h-12 flex items-center justify-center rounded-full bg-black/50 backdrop-blur-md text-white border border-white/10 hover:bg-white hover:text-black hover:border-white transition-all pointer-events-auto transform hover:scale-110 active:scale-95"
                         >
                           <ChevronRight className="w-5 h-5" />
                         </button>
                       </div>
                       
                        {/* Desktop Thumbnails */}
                         <div className="hidden sm:flex absolute bottom-5 left-1/2 -translate-x-1/2 items-center gap-2">
                          {mediaItems.map((media, idx) => (
                            <button
                              key={idx}
                              type="button"
                              onClick={() => setCurrentImageIndex(idx)}
                              aria-label={t("goToMedia", { index: idx + 1 })}
                              aria-current={idx === currentImageIndex}
                              className={`relative w-11 h-11 rounded-md overflow-hidden bg-transparent p-0 transition-all ${
                                idx === currentImageIndex
                                  ? "ring-2 ring-neutral-900 scale-105"
                                  : "ring-1 ring-black/10 opacity-85 hover:opacity-100"
                              }`}
                            >
                              {media.isVideo ? (
                                <div className="relative w-full h-full">
                                  <video src={media.url} muted playsInline preload="metadata" className="block w-full h-full object-cover" />
                                  <div className="absolute inset-0 bg-black/20 flex items-center justify-center">
                                    <Play className="w-3 h-3 text-white fill-current" />
                                  </div>
                                </div>
                              ) : (
                                <img src={media.url} alt={t("thumbnail", { index: idx + 1 })} className="block w-full h-full object-cover" />
                              )}
                            </button>
                          ))}
                        </div>
                     </>
                   )}
                 </motion.div>

                  {/* Mobile Thumbnails (below image) */}
                  {mediaItems.length > 1 && (
                    <div className="sm:hidden mt-2 px-1">
                      <div className="overflow-x-auto py-1">
                        <div className="mx-auto flex w-max items-center gap-2">
                          {mediaItems.map((media, idx) => (
                            <button
                              key={`mobile-thumb-${idx}`}
                              type="button"
                              onClick={() => setCurrentImageIndex(idx)}
                              aria-label={t("goToMedia", { index: idx + 1 })}
                              aria-current={idx === currentImageIndex}
                              className={`feud-public-mobile-thumb relative shrink-0 w-14 h-14 rounded-md overflow-hidden bg-transparent p-0 appearance-none border-0 transition-all ${
                                idx === currentImageIndex
                                  ? "ring-2 ring-neutral-900"
                                  : "ring-1 ring-black/10 opacity-90"
                              }`}
                            >
                              {media.isVideo ? (
                                <div className="relative w-full h-full">
                                  <video src={media.url} muted playsInline preload="metadata" className="feud-public-mobile-thumb-media block w-full h-full object-cover" />
                                  <div className="absolute inset-0 bg-black/20 flex items-center justify-center">
                                    <Play className="w-3.5 h-3.5 text-white fill-current" />
                                  </div>
                                </div>
                              ) : (
                                <img src={media.url} alt={t("thumbnail", { index: idx + 1 })} className="feud-public-mobile-thumb-media block w-full h-full object-cover" />
                              )}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                 )}

                {/* Fullscreen viewer */}
                <AnimatePresence>
                  {fullscreenOpen && currentMedia && (
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.2 }}
                      className="fixed inset-0 z-50 flex items-center justify-center bg-black/95 p-4"
                      onClick={() => setFullscreenOpen(false)}
                    >
                      <div className="relative max-h-full max-w-full w-full h-full flex items-center justify-center">
                        <button
                          onClick={(e) => { e.stopPropagation(); setFullscreenOpen(false); }}
                          className="absolute top-6 right-6 z-50 text-white/90 bg-black/30 rounded-full p-2 hover:bg-black/50"
                          aria-label={t("close")}
                        >
                          <X className="w-5 h-5" />
                        </button>

                        <button
                          onClick={(e) => { e.stopPropagation(); handlePrevImage(); }}
                          className="absolute left-6 z-40 text-white/90 bg-black/30 rounded-full p-2 hover:bg-black/50"
                          aria-label={t("previous")}
                        >
                          <ChevronLeft className="w-6 h-6" />
                        </button>

                        <div onClick={(e) => e.stopPropagation()} className="flex-1 flex items-center justify-center">
                          {currentMedia.isVideo ? (
                            <video src={currentMedia.url} className="max-h-[90vh] max-w-[90vw] object-contain" controls autoPlay playsInline />
                          ) : (
                            <img src={currentMedia.url} alt={`feud-media-${currentImageIndex}`} className="max-h-[90vh] max-w-[90vw] object-contain" />
                          )}
                        </div>

                        <button
                          onClick={(e) => { e.stopPropagation(); handleNextImage(); }}
                          className="absolute right-6 z-40 text-white/90 bg-black/30 rounded-full p-2 hover:bg-black/50"
                          aria-label={t("nextMedia")}
                        >
                          <ChevronRight className="w-6 h-6" />
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
               </div>

               {/* RIGHT: Details */}
               <div className="flex flex-col h-full pt-4">
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.8, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
                  className="rounded-sm border border-black/10 bg-white/72 p-6 sm:p-8 backdrop-blur-md shadow-sm"
                >
                  <div className="flex items-center justify-between mb-8 pb-8 border-b border-black/10">
                      <div className="flex items-start gap-4">
                         <div className="relative">
                          {sellerProfile?.id ? (
                            <Link
                              to={`/host/${sellerProfile.id}`}
                              title={`View ${sellerProfile?.username || "host"}'s profile`}
                              className="block rounded-full focus:outline-none focus:ring-2 focus:ring-black/30"
                            >
                              <img
                                src={sellerProfile?.avatar || "/default-avatar.png"}
                                alt={sellerProfile?.username || "@seller"}
                                className="w-16 h-16 rounded-full object-cover ring-2 ring-black hover:ring-4 transition-all cursor-pointer"
                                onError={(event) => {
                                  event.currentTarget.onerror = null;
                                  event.currentTarget.src = "/default-avatar.png";
                                }}
                              />
                            </Link>
                          ) : (
                            <img
                              src={sellerProfile?.avatar || "/default-avatar.png"}
                              alt={sellerProfile?.username || "@seller"}
                              className="w-16 h-16 rounded-full object-cover ring-2 ring-black"
                              onError={(event) => {
                                event.currentTarget.onerror = null;
                                event.currentTarget.src = "/default-avatar.png";
                              }}
                            />
                          )}
                           <div className="absolute -bottom-1 -right-1 flex items-center justify-center w-4 h-4 bg-emerald-500 rounded-full ring-2 ring-black text-white">
                              <Check className="w-2.5 h-2.5 stroke-[3]" />
                           </div>
                         </div>
                         <div className="flex-1">
                           <div className="text-[10px] uppercase tracking-widest text-neutral-500 mb-0.5">{t("host")}</div>
                            <div className="flex items-center gap-1 text-sm font-medium text-neutral-900">
                              {sellerProfile?.username}
                              <BadgeCheck className="h-4 w-4 text-blue-400 flex-shrink-0" />
                            </div>
                            {sellerProfile?.about && (
                               <div className="relative group">
                                <p className={`text-lg font-handwriting text-neutral-600 mt-2 max-w-[200px] leading-tight ${!aboutModalOpen ? 'line-clamp-2' : ''}`}>
                                  &ldquo;{sellerProfile.about}&rdquo;
                                </p>
                                {!aboutModalOpen && (sellerProfile.about.length > 50 || (sellerProfile.about.match(/\n/g) || []).length > 1) && (
                                   <button 
                                     type="button"
                                     onClick={() => {
                                       setDescriptionModalOpen(false);
                                       setAboutModalOpen(true);
                                     }}
                                     className="text-[10px] text-neutral-500 uppercase tracking-widest hover:text-neutral-900 mt-1"
                                   >
                                     {t("seeMore")}
                                   </button>
                                )}
                              </div>
                           )}
                         </div>
                      </div>
              <div className="text-right flex flex-col items-end justify-start">
                 <div className="flex items-center gap-1.5 px-2 py-1 bg-white/80 rounded-md border border-black/10">
                    <Check className="w-3 h-3 text-emerald-500" />
                    <span className="text-[10px] uppercase tracking-widest font-bold text-neutral-700">{t("verifiedSeller")}</span>
                 </div>
              </div>
           </div>

           <div>
             <h1 className="text-5xl sm:text-6xl lg:text-7xl font-sans font-medium tracking-tight text-neutral-900 leading-[0.9] break-words [overflow-wrap:anywhere]">
               {feud.title || t("theEvent")}
               {feud?.id != null && (
                 <span className="ml-3 text-sm sm:text-base text-neutral-400">#{feud.id}</span>
               )}
             </h1>
           </div>
           <div className="mb-8" />

           <p className={`text-lg text-neutral-700 leading-relaxed font-light mb-8 break-words [overflow-wrap:anywhere] ${!descriptionModalOpen ? 'line-clamp-4' : ''}`}>
             {feud.description}
           </p>
                    {isDescriptionLong && (
                      <button 
                        type="button"
                        onClick={() => {
                          setAboutModalOpen(false);
                          setDescriptionModalOpen(true);
                        }}
                        className="text-neutral-800 text-xs font-bold uppercase tracking-widest hover:underline decoration-black/30 underline-offset-4 mb-10 block"
                      >
                        {t("readFullDetails")}
                     </button>
                   )}
                   
                   {/* Specs Checklist */}
                   {itemSpecificPages.length > 0 && (
                     <div className="mb-10 py-8 border-t border-black/10">
                        {itemSpecificPages.length > 1 && (
                          <div className="mb-5 flex items-center justify-end">
                            <button
                              type="button"
                              onClick={handleNextItemSpecificsPage}
                              className="inline-flex items-center gap-2 rounded-full border border-black/10 bg-white/70 px-3 py-1.5 text-neutral-700 hover:bg-white hover:text-neutral-900 transition-colors"
                              aria-label="Show next item specifics"
                            >
                              <span className="text-[10px] uppercase tracking-widest">
                                {t("next")}
                              </span>
                              <span className="text-[10px] uppercase tracking-widest text-neutral-500">
                                {itemSpecificsPage + 1}/{itemSpecificPages.length}
                              </span>
                              <ChevronRight className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                        <div className="relative overflow-hidden">
                          <AnimatePresence initial={false} mode="wait">
                            <motion.div
                              key={itemSpecificsPage}
                              initial={{ x: 32, opacity: 0 }}
                              animate={{ x: 0, opacity: 1 }}
                              exit={{ x: -32, opacity: 0 }}
                              transition={{ duration: 0.25, ease: "easeOut" }}
                              className="grid grid-cols-2 gap-y-4 gap-x-8"
                            >
                              {itemSpecificPages[itemSpecificsPage].map((spec, i) => (
                                <div key={`${spec?.label || "spec"}-${itemSpecificsPage}-${i}`}>
                                  <div className="text-[10px] uppercase tracking-widest text-neutral-500 mb-1">
                                    {formatSpecLabel(spec?.label) || t("itemFallback")}
                                  </div>
                                  <div className="text-sm text-neutral-900 break-words [overflow-wrap:anywhere]">
                                    {formatSpecValue(spec?.value)}
                                  </div>
                                </div>
                              ))}
                            </motion.div>
                          </AnimatePresence>
                        </div>
                     </div>
                   )}

                   <div className="mt-auto">
                     <button
                       onClick={isClosedFeud ? undefined : handlePlayNowClick}
                       disabled={isClosedFeud}
                       className={`w-full py-5 text-sm font-bold uppercase tracking-[0.15em] transition-colors rounded-sm ${isClosedFeud ? "bg-neutral-200 text-neutral-400 cursor-not-allowed" : "bg-neutral-900 text-white hover:bg-neutral-800"}`}
                     >
                       {t("enterCompetition")}
                     </button>
                     <p className="text-center text-[10px] text-neutral-500 mt-4 uppercase tracking-wider">
                       {isClosedFeud ? t("ended") : t("secureEntryHint")}
                     </p>
                   </div>
                 </motion.div>
               </div>
             </div>
          </section>

          {isClosedFeud ? (
            <div className="bg-white text-neutral-900">
              <div className="min-h-[60vh] flex items-center justify-center px-6 py-10">
              <div className="max-w-md w-full text-center space-y-6">
                <img
                  src="/images/feud-logo-animation.gif"
                  alt="Feud animated logo"
                  className="mx-auto h-32 w-32 object-contain"
                />
                <div className="space-y-2">
                  <h1 className="text-2xl font-bold">
                    {isCancelled ? t("closedCancelledTitle") : t("closedEndedTitle")}
                  </h1>
                  <p className="text-sm text-neutral-600">
                    {isCancelled
                      ? t("closedCancelledBody")
                      : t("closedEndedBody")}
                  </p>

                  {/* Winner row — shown whenever a winner exists */}
                  {bestEntry && (
                    <div className="mt-4 border border-black/10 rounded-sm overflow-x-auto bg-white shadow-sm">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="border-b border-black/10 bg-neutral-50">
                            <th className="py-4 px-6 text-[10px] uppercase tracking-widest text-neutral-500 font-medium w-full">{t("playerName")}</th>
                            <th className="py-4 px-6 text-[10px] uppercase tracking-widest text-neutral-500 font-medium text-right">{t("time")}</th>
                          </tr>
                        </thead>
                        <tbody>
                          <tr className="border-b border-black/10 transition-colors">
                            <td className="py-4 px-6 text-sm font-medium text-black">
                              {bestEntry.username || bestEntry.full_name || t("anonymous")}
                            </td>
                            <td className="py-4 px-6 text-right">
                              <ConfettiZone>
                                <span className="font-mono text-2xl text-emerald-600 font-semibold">
                                  {formatTimeMs(bestEntry.best_time_ms ?? bestEntry.score_time_ms)}
                                </span>
                              </ConfettiZone>
                            </td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
              </div>

              {/* Similar Feuds Section */}
              {(similarFeudsLoading || similarFeuds.length >= 0) && (
                <div className="w-full max-w-screen-xl mx-auto px-4 sm:px-6 pb-16">
                  <div className="flex items-center justify-between mb-6">
                    <h2 className="text-xl font-bold tracking-tight text-neutral-900">
                      {feudCategory ? `Feuds with similar items` : "Other Active Feuds"}
                    </h2>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          document.getElementById("suggested-feuds-scroll")?.scrollBy({ left: -300, behavior: "smooth" });
                        }}
                        className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-black/10 bg-white shadow-sm transition hover:border-orange-200 hover:bg-orange-50 hover:text-orange-500"
                        aria-label="Scroll left"
                      >
                        <ChevronLeft className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          document.getElementById("suggested-feuds-scroll")?.scrollBy({ left: 300, behavior: "smooth" });
                        }}
                        className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-black/10 bg-white shadow-sm transition hover:border-orange-200 hover:bg-orange-50 hover:text-orange-500"
                        aria-label="Scroll right"
                      >
                        <ChevronRight className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  {similarFeudsLoading ? (
                    <div className="flex gap-5 overflow-hidden px-4 sm:px-6" style={railBleedStyle}>
                      {[...Array(4)].map((_, i) => (
                        <div key={i} className="w-[78vw] max-w-[280px] shrink-0 sm:w-[300px] rounded-2xl bg-neutral-100 animate-pulse" style={{ height: 320 }} />
                      ))}
                    </div>
                  ) : similarFeuds.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-neutral-200 bg-neutral-50 px-6 py-10 text-sm text-neutral-500">
                      No active Feuds at this time.
                    </div>
                  ) : (
                    <Suspense fallback={(
                      <div className="flex gap-5 overflow-hidden px-4 sm:px-6" style={railBleedStyle}>
                        {[...Array(4)].map((_, i) => (
                          <div key={i} className="w-[78vw] max-w-[280px] shrink-0 sm:w-[300px] rounded-2xl bg-neutral-100 animate-pulse" style={{ height: 320 }} />
                        ))}
                      </div>
                    )}>
                      <SimilarFeudsCarousel similarFeuds={similarFeuds} copy={copy} contentClassName="px-4 sm:px-6" />
                    </Suspense>
                  )}
                </div>
              )}

              {/* Start a Feud CTA */}
              <div className="w-full text-center py-10">
                <a
                  href="/"
                  className="inline-flex items-center justify-center rounded-lg bg-orange-500 px-4 py-2 text-sm font-semibold text-white shadow-md transition hover:bg-orange-600"
                >
                  {t("startFeudCta")}
                </a>
              </div>
            </div>
          ) : (
            <>
          {/* GAME PREVIEW (Full Width) */}
          <motion.section
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ amount: 0.1, once: false }}
            transition={{ duration: 1, ease: "easeOut" }}
            className="w-full relative bg-[#f4f5f7] overflow-hidden"
          >
             <div className="relative w-full aspect-[4/5] sm:aspect-video lg:aspect-[21/9] max-h-none sm:max-h-[80vh]">
                {gamePreviewUrl ? (
                  <video
                     src={gamePreviewUrl}
                    className="absolute inset-0 w-full h-full object-cover opacity-55"
                    autoPlay muted loop playsInline
                  />
                ) : (
                  <div className="absolute inset-0 flex items-center justify-center bg-[#edf1f4]">
                     <Gamepad2 className="w-12 h-12 text-neutral-400" />
                  </div>
                )}
                
                {/* Cinematic Overlay */}
                <div className="absolute inset-0 bg-gradient-to-t from-white/74 via-white/36 to-white/6" />
                <div className="absolute inset-0 bg-gradient-to-r from-white/64 via-transparent to-white/64" />
                <div className="pointer-events-none absolute inset-x-0 bottom-0 h-28 sm:h-36 md:h-44 bg-gradient-to-t from-[#f7f7f4] via-[#f7f7f4]/90 to-transparent" />
                
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-5 py-8 sm:p-8 z-10">
                  <span className="px-4 py-1.5 rounded-full border border-black/10 bg-white/85 backdrop-blur text-[10px] font-bold uppercase tracking-widest text-neutral-700 mb-4 sm:mb-6">
                    {t("activeChallenge")}
                  </span>
                  <h2 className="text-3xl sm:text-6xl font-sans font-medium text-neutral-900 mb-2 sm:mb-3">
                    {game?.title || t("challengeFallback")}
                  </h2>
                  {/* Credit to whoever made the original game. Every game in
                      the library is adapted from someone else's work, and the
                      name comes from game_library.developer so a new game is
                      still a data change. */}
                  {game?.developer && (
                    <p className="mb-4 sm:mb-6 text-[11px] sm:text-sm font-semibold uppercase tracking-widest text-neutral-500">
                      {t("gameCredit", { name: game.developer })}
                    </p>
                  )}
                  <p className="max-w-[92%] sm:max-w-xl text-neutral-600 text-sm sm:text-lg font-light leading-relaxed mb-6 sm:mb-10">
                    {game?.description || t("challengeDescriptionFallback")}
                  </p>
                  
                  <div className="w-full max-w-xs sm:w-auto sm:max-w-none flex flex-col sm:flex-row items-center gap-3 sm:gap-6">
                  {registrationSummary ? (
                    <button
                      onClick={handlePlayNowClick}
                      disabled={sessionExpired}
                      className="group relative inline-flex w-full sm:w-auto justify-center items-center gap-4 px-10 py-4 rounded-full overflow-hidden transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100 disabled:shadow-none disabled:bg-neutral-400 bg-orange-500 text-white hover:bg-orange-400 hover:scale-105 hover:shadow-[0_0_28px_6px_rgba(249,115,22,0.55)] active:scale-100"
                    >
                      <span className="relative z-10 text-sm font-bold uppercase tracking-widest">
                        {t("startAttempt")}
                      </span>
                      <Play className="w-4 h-4 fill-current relative z-10" />
                    </button>
                  ) : (
                    <button
                      onClick={handlePlayNowClick}
                      className="inline-flex w-full sm:w-auto justify-center items-center gap-3 px-8 py-3 rounded-full bg-white/85 backdrop-blur border border-black/10 text-neutral-700 hover:text-neutral-900 hover:bg-white transition-all text-xs font-bold uppercase tracking-widest cursor-pointer"
                    >
                      <Lock className="w-3 h-3" />
                      {t("registrationRequired")}
                   </button>
                 )}
                 
                  <button 
                     onClick={() => setInstructionsOpen(true)}
                     className="w-full sm:w-auto px-8 py-4 rounded-full border border-black/10 hover:bg-black/5 text-xs font-bold uppercase tracking-widest text-neutral-700 hover:text-neutral-900 transition-colors"
                  >
                     {t("howToPlay")}
                  </button>
                 </div>
               </div>
             </div>
          </motion.section>

          {/* HOW IT WORKS */}
          <section className="relative z-10 w-full bg-[#f7f7f4]">
            <div className="max-w-4xl mx-auto px-6 py-10 lg:py-12">
              <button
                type="button"
                onClick={() => setHowItWorksOpen((prev) => !prev)}
                aria-expanded={howItWorksOpen}
                className="group flex w-full items-center justify-center gap-2.5 text-neutral-900"
              >
                <Lightbulb className="h-6 w-6 shrink-0 text-orange-500" aria-hidden="true" />
                <h2 className="text-2xl sm:text-3xl font-light">{t("howItWorksTitle")}</h2>
                <ChevronDown
                  className={`h-6 w-6 shrink-0 text-neutral-500 transition-transform duration-300 ${howItWorksOpen ? "rotate-180" : ""}`}
                />
              </button>
              <AnimatePresence initial={false}>
                {howItWorksOpen && (
                  <motion.div
                    key="how-it-works-body"
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.3, ease: "easeInOut" }}
                    className="overflow-hidden"
                  >
                    <div className="space-y-4 pt-5 text-sm sm:text-base leading-relaxed text-neutral-700 text-center">
                      <p>{t("howItWorksBody1")}</p>
                      <p>{t("howItWorksBody2")}</p>
                      <p>
                        {(() => {
                          const parts = t("howItWorksBody3").split("{privacyLink}");
                          return (
                            <>
                              {parts[0]}
                              <Link to="/privacy" target="_blank" rel="noopener noreferrer" className="text-orange-600 underline hover:text-orange-500">
                                {t("privacyPolicyLinkLabel")}
                              </Link>
                              {parts[1]}
                            </>
                          );
                        })()}
                      </p>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </section>

          {/* REGISTRATION & LEADERBOARD */}
          <section className="relative z-10 w-full py-24 lg:py-32 bg-[#f7f7f4] overflow-x-hidden">
            <div className="max-w-6xl mx-auto px-6">
              <div ref={registrationSectionRef} className="grid gap-10 xl:grid-cols-2 xl:items-start">
                <div className="order-2 xl:order-1">
                  <div className="flex items-end justify-between mb-8">
                    <h3 className="text-3xl font-light text-neutral-900">{t("leaderboard")}</h3>
                  </div>

                  {feud?.status === "active" && (
                    <LiveCommentator entries={commentatorEntries} winnersCount={Number(feud?.winners_count) || 1} />
                  )}

                  <div className="border border-black/10 rounded-sm bg-white shadow-sm overflow-hidden">
                    {leaderboardLoading ? (
                      <div className="py-20 text-center text-neutral-500 text-sm uppercase tracking-widest">{t("loadingData")}</div>
                    ) : leaderboard.length === 0 ? (
                      <div className="py-20 text-center text-neutral-500 text-sm uppercase tracking-widest">{t("noEntriesRecorded")}</div>
                    ) : (
                      <div className="overflow-y-auto overflow-x-auto max-h-[600px]">
                      <table className="w-full text-left border-collapse">
                        <thead className="sticky top-0 z-10">
                          <tr className="border-b border-black/10 bg-neutral-50">
                            <th className="py-4 px-6 text-[10px] uppercase tracking-widest text-neutral-500 font-medium w-full">{t("playerName")}</th>
                            <th className="py-4 px-6 text-[10px] uppercase tracking-widest text-neutral-500 font-medium text-right">{t("time")}</th>
                          </tr>
                        </thead>
                        <tbody>
                          {(() => {
                            const sortFn = (a, b) => Number(a?.best_time_ms ?? a?.score_time_ms ?? 0) - Number(b?.best_time_ms ?? b?.score_time_ms ?? 0);
                            return [...leaderboard]
                              .sort(sortFn)
                              .map((entry, idx) => {
                                const currentRank = idx + 1;
                                // prev_rank is stored server-side on feud_player, visible to everyone on any device
                                const prevRank = entry.prev_rank ?? null;
                                const rankDelta = prevRank != null ? prevRank - currentRank : 0;
                                const rankChange = prevRank == null ? null : rankDelta > 0 ? "up" : rankDelta < 0 ? "down" : null;
                                // The host-configured number of top players who
                                // actually win the item — can be more or fewer
                                // than the top-3 ordinal styling below, which is
                                // purely decorative rank coloring, not a prize cue.
                                const winnersCount = Number(feud?.winners_count) || 1;
                                const isWinningPosition = currentRank <= winnersCount;
                                return (
                            <tr key={entry.id || idx} className={`border-b border-black/10 transition-colors ${isWinningPosition ? "bg-amber-50" : ""}`}>
                              <td className="py-4 px-6 text-sm font-medium text-black max-w-0">
                                <div className="flex items-center gap-2.5 min-w-0">
                                  <span className={`text-[11px] font-bold w-6 text-center shrink-0 ${idx === 0 ? "text-yellow-500" : idx === 1 ? "text-neutral-400" : idx === 2 ? "text-amber-700" : "text-neutral-400"}`}>
                                    {idx === 0 ? "1st" : idx === 1 ? "2nd" : idx === 2 ? "3rd" : `${idx + 1}th`}
                                  </span>
                                  {isWinningPosition && (
                                    <span className="shrink-0 leading-none text-amber-500" title={t("winningPositionTooltip")} aria-label={t("winningPositionTooltip")}>
                                      <Trophy className="h-3.5 w-3.5" />
                                    </span>
                                  )}
                                  <span className="shrink-0"><BeanheadAvatar seed={entry.id || entry.username} size={28} /></span>
                                  <span className={`truncate min-w-0 ${
                                    registrationSummary && (entry.username || entry.full_name) &&
                                    (entry.username || entry.full_name) === registrationSummary.username
                                      ? "text-orange-500 font-semibold"
                                      : ""
                                  }`}>
                                    {entry.username || entry.full_name || t("anonymous")}
                                  </span>
                                  {boostedPlayerIds.has(String(entry.id)) && (() => {
                                    // Icon of the boost actually used on this
                                    // player's best run. Unknown or legacy keys
                                    // fall back to the star, so the disclosure
                                    // never disappears just because a boost is
                                    // new or predates boost keys.
                                    const usedKey = boostedPlayerKeys.get(String(entry.id)) || "";
                                    const BoostIcon = BOOST_ICONS[usedKey] || Star;
                                    const boostName = boostCatalog.find(
                                      (boost) => boost?.boost_key === usedKey
                                    )?.name;
                                    const label = boostName
                                      ? t("boostedRunWith", { boost: boostName })
                                      : t("boostedRunTooltip");
                                    return (
                                      <span
                                        className="shrink-0 leading-none text-yellow-400"
                                        title={label}
                                        aria-label={label}
                                      >
                                        <BoostIcon
                                          className="h-3.5 w-3.5"
                                          fill={BOOST_OUTLINE_ICONS.has(usedKey) ? "none" : "currentColor"}
                                        />
                                      </span>
                                    );
                                  })()}
                                  {rankChange === "up" && (
                                    <span className="text-green-500 leading-none text-[10.5px] font-semibold whitespace-nowrap shrink-0" title="Moved up">▲ +{rankDelta}</span>
                                  )}
                                  {rankChange === "down" && (
                                    <span className="text-red-500 leading-none text-[10.5px] font-semibold whitespace-nowrap shrink-0" title="Moved down">▼ -{Math.abs(rankDelta)}</span>
                                  )}
                                </div>
                              </td>
                              <td className="py-4 px-6 text-right">
                                {idx === 0 ? (
                                    <span className="font-mono text-2xl text-emerald-600 font-semibold">
                                      {formatTimeMs(entry.best_time_ms ?? entry.score_time_ms)}
                                    </span>
                                ) : (
                                  <span className="font-mono text-sm text-black">
                                    {formatTimeMs(entry.best_time_ms ?? entry.score_time_ms)}
                                  </span>
                                )}
                              </td>
                            </tr>
                                );
                              });
                          })()}
                        </tbody>
                      </table>
                      </div>
                    )}
                  </div>

                  <ul className="mt-6 space-y-3">
                    {[
                      { href: "/blog/how-to-win-your-first-feud", label: "How to win your first feud: a beginner's guide to skill-based Feuds" },
                      { href: "/blog/fair-play-valid-attempts", label: "Fair play on Feud: what counts as a valid attempt (and what gets you flagged)" },
                      { href: "/blog/reading-the-leaderboard", label: "Reading a leaderboard: how your latest run decides winners" },
                      { href: "/blog/boosts-are-not-pay-to-win", label: "Boosts, honestly: what they do, what they don't, and why they aren't pay-to-win" },
                    ].map((article) => (
                      <li key={article.href}>
                        <a
                          href={article.href}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-start gap-1.5 text-xs font-medium text-orange-500 transition-colors hover:text-orange-600"
                        >
                          <BookOpen className="h-3.5 w-3.5 shrink-0 mt-0.5" aria-hidden="true" />
                          <span className="hover:underline">{article.label}</span>
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="order-1 xl:order-2">
                  <div className="mb-8">
                    <h3 className="text-3xl font-light text-neutral-900">{t("registration")}</h3>
                  </div>

                  <div className="bg-white border border-black/10 p-6 sm:p-8 rounded-sm shadow-sm xl:sticky xl:top-8">
                  <div className="flex items-center justify-between mb-8 pb-8 border-b border-black/10">
                    <span className="text-sm font-medium text-neutral-900">
                      {registrationSummary ? t("status") : t("playerDetails")}
                    </span>
                    {registrationSummary ? (
                      <span className="text-emerald-600 text-xs font-bold uppercase tracking-widest">{t("active")}</span>
                    ) : (
                      <span className="text-neutral-500 text-xs font-bold uppercase tracking-widest">{t("stepOneOfTwo")}</span>
                    )}
                  </div>

                  {!registrationSummary && playNotice && (
                    <div className="mb-6 px-4 py-3 bg-amber-100 border border-amber-300 text-amber-800 text-sm">
                      {playNotice}
                    </div>
                  )}

                  {!registrationSummary && !googleIdToken && (
                    <div className="mb-6 flex justify-end">
                      <button
                        type="button"
                        onClick={() => setShowReturningAccess((s) => !s)}
                        className="text-xs font-semibold uppercase tracking-wider text-neutral-500 transition hover:text-neutral-900"
                      >
                        {showReturningAccess ? t("registerNewPlayer") : t("alreadyRegistered")}
                      </button>
                    </div>
                  )}

                  {!registrationSummary && googleIdToken && (
                    <form onSubmit={handleGoogleCompleteSubmit} className="space-y-6 animate-in fade-in slide-in-from-top-2 duration-300" autoComplete="off">
                      <div>
                        <h4 className="text-neutral-900 text-lg">{t("googleCompleteTitle")}</h4>
                        {googleProfile?.email && (
                          <p className="mt-1 text-xs text-neutral-500">{t("googleSignedInAs", { email: googleProfile.email })}</p>
                        )}
                        <p className="mt-3 text-sm text-neutral-600">{t("googleCompleteIntro")}</p>
                      </div>
                      <div className="space-y-4">
                        <div>
                          <label className="block text-[10px] uppercase tracking-widest text-neutral-500 mb-2">{t("username")}</label>
                          <input
                            type="text"
                            autoComplete="off"
                            value={googleUsername}
                            onChange={(e) => setGoogleUsername(e.target.value)}
                            className="w-full bg-white border border-black/15 p-3 text-neutral-900 text-sm focus:border-neutral-500 focus:outline-none transition-colors"
                            required
                          />
                        </div>
                        <div className="flex gap-3">
                          <div className="w-28">
                            <label className="block text-[10px] uppercase tracking-widest text-neutral-500 mb-2">{t("code")}</label>
                            <select
                              value={googlePhoneCountry}
                              onChange={(e) => setGooglePhoneCountry(e.target.value)}
                              className="w-full bg-white border border-black/15 p-3 text-neutral-900 text-sm focus:border-neutral-500 focus:outline-none"
                            >
                              {PHONE_COUNTRY_CODES.map((c) => (
                                <option key={c.iso} value={c.iso}>{`${c.iso} ${c.code}`}</option>
                              ))}
                            </select>
                          </div>
                          <div className="flex-1">
                            <label className="block text-[10px] uppercase tracking-widest text-neutral-500 mb-2">{t("phone")}</label>
                            <input
                              type="tel"
                              autoComplete="off"
                              value={googlePhone}
                              onChange={(e) => setGooglePhone(e.target.value)}
                              className="w-full bg-white border border-black/15 p-3 text-neutral-900 text-sm focus:border-neutral-500 focus:outline-none transition-colors"
                              required
                            />
                          </div>
                        </div>
                      </div>
                      {googleError && (
                        <div className="px-4 py-3 bg-red-100 border border-red-300 text-red-700 text-xs">
                          {String(googleError?.message || googleError)}
                        </div>
                      )}
                      <button
                        type="submit"
                        disabled={googleSubmitting}
                        className="w-full py-4 bg-neutral-900 text-white text-xs font-bold uppercase tracking-widest hover:bg-neutral-800 transition-colors disabled:opacity-50"
                      >
                        {googleSubmitting ? t("processing") : t("completeRegistration")}
                      </button>
                      <button
                        type="button"
                        onClick={resetGoogleFlow}
                        className="w-full text-center text-xs text-neutral-500 transition hover:text-neutral-900"
                      >
                        {t("cancel")}
                      </button>
                    </form>
                  )}

                  {!registrationSummary && showReturningAccess && !googleIdToken && (
                    <form onSubmit={handleReturningAccessSubmit} className="space-y-6 animate-in fade-in slide-in-from-top-2 duration-300" autoComplete="off">
                      <GoogleAuthButton onCredential={handleGoogleCredential} text="signin_with" disabled={returningLoading} />

                      <div className="flex items-center gap-3">
                        <div className="h-px flex-1 bg-black/10" />
                        <span className="text-[10px] uppercase tracking-widest text-neutral-400">{t("orDivider")}</span>
                        <div className="h-px flex-1 bg-black/10" />
                      </div>

                      <div className="space-y-4">
                        <div>
                          <label className="block text-[10px] uppercase tracking-widest text-neutral-500 mb-2">{t("yourEmail")}</label>
                          <input
                            type="email"
                            name="returning_email_noautofill"
                            autoComplete="off"
                            value={returningEmail}
                            onChange={(e) => setReturningEmail(e.target.value)}
                            className="w-full bg-white border border-black/15 p-3 text-neutral-900 text-sm focus:border-neutral-500 focus:outline-none transition-colors"
                            required
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] uppercase tracking-widest text-neutral-500 mb-2">{t("password")}</label>
                          <div className="relative">
                            <input
                              type={showReturningPassword ? "text" : "password"}
                              name="returning_password_noautofill"
                              autoComplete="new-password"
                              value={returningPassword}
                              onChange={(e) => setReturningPassword(e.target.value)}
                              className="w-full bg-white border border-black/15 p-3 pr-10 text-neutral-900 text-sm focus:border-neutral-500 focus:outline-none transition-colors"
                              required
                            />
                            <button
                              type="button"
                              onClick={() => setShowReturningPassword((v) => !v)}
                              className="absolute inset-y-0 right-0 flex items-center px-3 text-neutral-400 hover:text-neutral-700"
                              tabIndex={-1}
                              aria-label={showReturningPassword ? "Hide password" : "Show password"}
                            >
                              {showReturningPassword ? (
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                  <path strokeLinecap="round" strokeLinejoin="round" d="M13.875 18.825A10.05 10.05 0 0112 19c-5 0-9-4-9-7s4-7 9-7a9.97 9.97 0 014.9 1.275M15 12a3 3 0 11-4.5-2.598M3 3l18 18" />
                                </svg>
                              ) : (
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                  <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                  <path strokeLinecap="round" strokeLinejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.477 0 8.268 2.943 9.542 7-1.274 4.057-5.065 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                                </svg>
                              )}
                            </button>
                          </div>
                        </div>
                      </div>
                      <button type="submit" disabled={returningLoading} className="w-full py-4 bg-neutral-900 text-white text-xs font-bold uppercase tracking-widest hover:bg-neutral-800">
                        {returningLoading ? t("checking") : t("accessEntry")}
                      </button>
                      {returningError && <div className="text-xs text-red-400 text-center">{String(returningError)}</div>}
                      <button
                        type="button"
                        onClick={() => {
                          setForgotPasswordEmail(returningEmail);
                          setForgotPasswordOpen(true);
                        }}
                        className="w-full text-center text-xs text-neutral-500 transition hover:text-neutral-900"
                      >
                        {t("forgotPassword")}
                      </button>
                    </form>
                  )}

                  {!registrationSummary && !showReturningAccess && !googleIdToken && (
                    <form onSubmit={handleRegistrationSubmit} className="space-y-6" autoComplete="off">
                      <GoogleAuthButton onCredential={handleGoogleCredential} text="signup_with" disabled={registrationSubmitting} />

                      <div className="flex items-center gap-3">
                        <div className="h-px flex-1 bg-black/10" />
                        <span className="text-[10px] uppercase tracking-widest text-neutral-400">{t("orDivider")}</span>
                        <div className="h-px flex-1 bg-black/10" />
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div className="col-span-2">
                          <label className="block text-[10px] uppercase tracking-widest text-neutral-500 mb-2">{t("fullName")}</label>
                          <input
                            ref={(el) => (registrationInputRefs.current.name = el)}
                            type="text"
                            autoComplete="off"
                            value={registration.name}
                            onChange={(e) => setRegistration((r) => ({ ...r, name: e.target.value }))}
                            className="w-full bg-white border border-black/15 p-3 text-neutral-900 text-sm focus:border-neutral-500 focus:outline-none transition-colors"
                            required
                          />
                        </div>
                        <div className="col-span-2 sm:col-span-1">
                          <label className="block text-[10px] uppercase tracking-widest text-neutral-500 mb-2">{t("email")}</label>
                          <input
                            ref={(el) => (registrationInputRefs.current.email = el)}
                            type="email"
                            autoComplete="off"
                            value={registration.email}
                            onChange={(e) => setRegistration((r) => ({ ...r, email: e.target.value }))}
                            className="w-full bg-white border border-black/15 p-3 text-neutral-900 text-sm focus:border-neutral-500 focus:outline-none transition-colors"
                            required
                          />
                        </div>
                        <div className="col-span-2 sm:col-span-1">
                          <label className="block text-[10px] uppercase tracking-widest text-neutral-500 mb-2">{t("username")}</label>
                          <input
                            ref={(el) => (registrationInputRefs.current.username = el)}
                            type="text"
                            autoComplete="off"
                            value={registration.username}
                            onChange={(e) => setRegistration((r) => ({ ...r, username: e.target.value }))}
                            className="w-full bg-white border border-black/15 p-3 text-neutral-900 text-sm focus:border-neutral-500 focus:outline-none transition-colors"
                            required
                          />
                        </div>
                        <div className="col-span-2 flex gap-3">
                          <div className="w-28">
                            <label className="block text-[10px] uppercase tracking-widest text-neutral-500 mb-2">{t("code")}</label>
                            <select
                              value={registration.phone_country}
                              onChange={(e) => setRegistration((r) => ({ ...r, phone_country: e.target.value }))}
                              className="w-full bg-white border border-black/15 p-3 text-neutral-900 text-sm focus:border-neutral-500 focus:outline-none"
                            >
                              {PHONE_COUNTRY_CODES.map((c) => (
                                <option key={c.iso} value={c.iso}>{`${c.iso} ${c.code}`}</option>
                              ))}
                            </select>
                          </div>
                          <div className="flex-1">
                            <label className="block text-[10px] uppercase tracking-widest text-neutral-500 mb-2">{t("phone")}</label>
                            <input
                              ref={(el) => (registrationInputRefs.current.phone = el)}
                              type="tel"
                              autoComplete="off"
                              value={registration.phone}
                              onChange={(e) => setRegistration((r) => ({ ...r, phone: e.target.value }))}
                              className="w-full bg-white border border-black/15 p-3 text-neutral-900 text-sm focus:border-neutral-500 focus:outline-none transition-colors"
                              required
                            />
                          </div>
                        </div>
                        <div className="col-span-2">
                          <label className="block text-[10px] uppercase tracking-widest text-neutral-500 mb-2">{t("password")}</label>
                          <div className="relative">
                            <input
                              ref={(el) => (registrationInputRefs.current.password = el)}
                              type={showRegPassword ? "text" : "password"}
                              autoComplete="new-password"
                              value={registration.password}
                              onChange={(e) => setRegistration((r) => ({ ...r, password: e.target.value }))}
                              className="w-full bg-white border border-black/15 p-3 pr-10 text-neutral-900 text-sm focus:border-neutral-500 focus:outline-none transition-colors"
                              required
                            />
                            <button
                              type="button"
                              onClick={() => setShowRegPassword((v) => !v)}
                              className="absolute inset-y-0 right-0 flex items-center px-3 text-neutral-400 hover:text-neutral-700"
                              tabIndex={-1}
                              aria-label={showRegPassword ? "Hide password" : "Show password"}
                            >
                              {showRegPassword ? (
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                  <path strokeLinecap="round" strokeLinejoin="round" d="M13.875 18.825A10.05 10.05 0 0112 19c-5 0-9-4-9-7s4-7 9-7a9.97 9.97 0 014.9 1.275M15 12a3 3 0 11-4.5-2.598M3 3l18 18" />
                                </svg>
                              ) : (
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                  <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                  <path strokeLinecap="round" strokeLinejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.477 0 8.268 2.943 9.542 7-1.274 4.057-5.065 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                                </svg>
                              )}
                            </button>
                          </div>
                        </div>
                        <div className="col-span-2">
                          <label className="block text-[10px] uppercase tracking-widest text-neutral-500 mb-2">CONFIRM PASSWORD</label>
                          <div className="relative">
                            <input
                              type={showConfirmPassword ? "text" : "password"}
                              autoComplete="new-password"
                              value={confirmPassword}
                              onChange={(e) => setConfirmPassword(e.target.value)}
                              className={`w-full bg-white border p-3 pr-10 text-neutral-900 text-sm focus:outline-none transition-colors ${
                                confirmPassword && registration.password !== confirmPassword
                                  ? "border-red-400 focus:border-red-500"
                                  : "border-black/15 focus:border-neutral-500"
                              }`}
                              required
                            />
                            <button
                              type="button"
                              onClick={() => setShowConfirmPassword((v) => !v)}
                              className="absolute inset-y-0 right-0 flex items-center px-3 text-neutral-400 hover:text-neutral-700"
                              tabIndex={-1}
                              aria-label={showConfirmPassword ? "Hide password" : "Show password"}
                            >
                              {showConfirmPassword ? (
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                  <path strokeLinecap="round" strokeLinejoin="round" d="M13.875 18.825A10.05 10.05 0 0112 19c-5 0-9-4-9-7s4-7 9-7a9.97 9.97 0 014.9 1.275M15 12a3 3 0 11-4.5-2.598M3 3l18 18" />
                                </svg>
                              ) : (
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                  <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                                  <path strokeLinecap="round" strokeLinejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.477 0 8.268 2.943 9.542 7-1.274 4.057-5.065 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                                </svg>
                              )}
                            </button>
                          </div>
                          {confirmPassword && registration.password !== confirmPassword && (
                            <p className="mt-1 text-[10px] text-red-500">Passwords do not match.</p>
                          )}
                        </div>
                      </div>

                      {registrationError && (
                        <div className="px-4 py-3 bg-red-100 border border-red-300 text-red-700 text-xs mt-4">
                          {registrationError.message || String(registrationError)}
                        </div>
                      )}

                      <button
                        type="submit"
                        disabled={registrationSubmitting}
                        className="w-full py-4 bg-neutral-900 text-white text-xs font-bold uppercase tracking-widest hover:bg-neutral-800 transition-colors disabled:opacity-50"
                      >
                        {registrationSubmitting ? t("processing") : t("register")}
                      </button>
                    </form>
                  )}

                  {registrationSummary && (
                    <div className="relative text-center py-4 sm:py-8 space-y-4">
                      {(() => {
                        const myRank = leaderboard.findIndex((p) => p.id === registrationSummary?.player_id) + 1;
                        return myRank > 0 ? (
                          <div className="absolute top-0 left-0 flex items-center gap-1.5">
                            <span className="text-[10px] uppercase tracking-widest text-neutral-500">{t("rank")}</span>
                            <span className="text-sm font-bold text-neutral-900">#{myRank}</span>
                          </div>
                        ) : null;
                      })()}
                      <div className="mx-auto flex items-center justify-center">
                        <BeanheadAvatar seed={registrationSummary.player_id || registrationSummary.username} size={72} />
                      </div>
                      <h4 className="text-neutral-900 text-lg">{t("youAreRegistered")}</h4>
                      <p className="text-neutral-600 text-sm">{t("welcomeUser", { username: registrationSummary.username })}</p>
                      <div className="mx-auto w-full max-w-xs border-t border-black/10" />
                      {sessionExpired && (
                        <div className="mx-auto w-full max-w-xs px-3 py-2 bg-amber-100 border border-amber-300 text-amber-800 text-[11px] mb-2">
                          {t("sessionExpired")}
                        </div>
                      )}
                      <div className="flex flex-col items-center">
                        <button
                          onClick={handlePlayNowClick}
                          disabled={sessionExpired}
                          className="w-full max-w-xs px-8 py-3 text-white text-xs font-bold uppercase tracking-widest transition-all duration-300 disabled:bg-neutral-400 disabled:opacity-50 disabled:cursor-not-allowed disabled:shadow-none bg-orange-500 hover:bg-orange-400 hover:shadow-[0_0_24px_6px_rgba(249,115,22,0.5)] hover:scale-[1.02] active:scale-100"
                        >
                          {sessionExpired ? t("sessionExpiredShort") : t("startAttempt")}
                        </button>
                      </div>

                      {/* Boosts are stocked up here, before entering the game.
                          The in-game strip only spends what's already owned.
                          No divider above it — it reads as part of the same
                          "start a run" group as the button. */}
                      {boostSupported && boostCatalog.length > 0 && (
                        <div className="mx-auto w-full max-w-xs text-left">
                          <div className="text-[10px] font-bold uppercase tracking-widest text-neutral-400">
                            {t("boostSectionTitle")}
                          </div>

                          {/* Boosts are listed but switched off. Said plainly
                              and first, so nobody works out the buttons are
                              dead by clicking them. */}
                          {boostsLocked && (
                            <div className="mt-2 rounded-sm border border-amber-300 bg-amber-50 px-3 py-2.5">
                              <p className="text-[11px] font-semibold leading-relaxed text-amber-900">
                                {t("boostComingSoonTitle")}
                              </p>
                              <p className="mt-1 text-[11px] font-light leading-relaxed text-amber-800">
                                {t("boostComingSoonBody")}
                              </p>
                            </div>
                          )}
                          {/* The fairness explainer lives in the linked post
                              rather than in the panel, which stays short. */}
                          <a
                            href="/blog/boosts-are-not-pay-to-win"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="mt-2 inline-flex items-start gap-1.5 text-[11px] font-medium text-orange-500 transition-colors hover:text-orange-600"
                          >
                            <BookOpen className="h-3.5 w-3.5 shrink-0 mt-px" aria-hidden="true" />
                            <span className="hover:underline">{t("boostReadMore")}</span>
                          </a>
                          {boostNotice && (
                            <p className="mt-2 text-xs font-light leading-relaxed text-orange-700">
                              {boostNotice}
                            </p>
                          )}
                          {/* A live pass replaces every buy button below with
                              a single statement of what the player already
                              has, and for how much longer. Nothing on this
                              panel is worth selling them until it lapses. */}
                          {boostUnlimited && (
                            <div className="mt-2.5 rounded-sm border border-green-300 bg-gradient-to-br from-green-50 to-emerald-50 px-3 py-2.5">
                              <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-green-900">
                                <InfinityIcon className="h-4 w-4 shrink-0" aria-hidden="true" />
                                <span>{t("boostUnlimitedActiveTitle")}</span>
                              </div>
                              {/* The copy is split around {time} rather than
                                  filled in, so the countdown alone can be set
                                  in red while the sentence keeps the card's
                                  colour. t() without vars leaves the
                                  placeholder in place to split on. */}
                              <p className="mt-1 text-[11px] font-light leading-relaxed text-green-900/80">
                                {t("boostUnlimitedActiveBody").split("{time}").map((part, index) => (
                                  <Fragment key={index}>
                                    {index > 0 && (
                                      <span className="font-semibold text-red-600">{boostPassTimeLeft}</span>
                                    )}
                                    {part}
                                  </Fragment>
                                ))}
                              </p>
                            </div>
                          )}
                          <div className="mt-2.5 space-y-3">
                            {boostCatalog.map((boost) => {
                              const key = boost?.boost_key;
                              const Icon = BOOST_ICONS[key] || Star;
                              const open = openBoostKey === key;
                              const balance = Number(boost?.balance) || 0;
                              const bundle = Number(boost?.bundle_size) || 4;
                              const price = formatBoostPrice(boost?.bundle_amount_cents, boost?.currency);
                              return (
                                <div key={key} className="border-t border-neutral-200 pt-3 first:border-t-0 first:pt-0">
                                  {/* Name and balance double as the disclosure
                                      control: three explainers stacked open
                                      would bury the Start button. */}
                                  <button
                                    type="button"
                                    onClick={() => setOpenBoostKey((current) => (current === key ? null : key))}
                                    aria-expanded={open}
                                    aria-controls={`boost-description-${key}`}
                                    className="flex w-full items-center gap-2 text-sm font-bold uppercase tracking-wide text-neutral-800 transition-colors hover:text-neutral-950"
                                  >
                                    <Icon className="h-4 w-4 shrink-0 text-yellow-500" />
                                    <span className="truncate">{boost?.name || t("boostLabel")}</span>
                                    <span className="ml-auto shrink-0 text-xs font-mono font-normal text-neutral-500">
                                      ×{boostUnlimited ? t("boostUnlimitedBadge") : balance}
                                    </span>
                                    <ChevronDown
                                      className={`h-4 w-4 shrink-0 text-neutral-400 transition-transform duration-300 ${open ? "rotate-180" : ""}`}
                                    />
                                    <span className="sr-only">{t("boostInfoToggle")}</span>
                                  </button>
                                  {open && (
                                    <div id={`boost-description-${key}`}>
                                      <p className="mt-2 text-xs font-light leading-relaxed text-neutral-500 whitespace-pre-line">
                                        {describeBoost(boost)}
                                      </p>
                                    </div>
                                  )}
                                  {/* Only offered to players who are actually
                                      out of this boost. Someone already
                                      holding a few has nothing to gain from
                                      being sold more, and the row reads
                                      cleaner as just name and count.
                                      Same dimensions as Start Attempt, in
                                      purple so the paid action never reads as
                                      the primary one.
                                      A live pass hides it for the same
                                      reason: there is no cap left for a pack
                                      to raise. */}
                                  {balance <= 0 && !boostUnlimited && (
                                    <>
                                      {/* Renewal terms sit above the button so
                                          they are read before the purchase,
                                          not after it. */}
                                      {!boostsLocked && (
                                        <p className="mt-2.5 text-center text-[10px] font-light leading-relaxed text-neutral-400">
                                          {t("boostRenewsInDaysNote")}
                                        </p>
                                      )}
                                      <button
                                        type="button"
                                        onClick={() => handleBuyBoost(key)}
                                        disabled={boostsLocked || Boolean(boostBusyKey)}
                                        title={boostsLocked ? t("boostComingSoonTitle") : undefined}
                                        className={`${boostsLocked ? "mt-2.5" : "mt-1.5"} w-full rounded-full px-8 py-3 text-white text-xs font-bold uppercase tracking-widest transition-all duration-300 disabled:bg-neutral-400 disabled:opacity-50 disabled:cursor-not-allowed disabled:shadow-none bg-purple-600 hover:bg-purple-500 hover:shadow-[0_0_24px_6px_rgba(147,51,234,0.5)] hover:scale-[1.02] active:scale-100`}
                                      >
                                        {boostsLocked
                                          ? t("boostComingSoonCta")
                                          : t("boostGetCta", { count: bundle, price })}
                                      </button>
                                    </>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                          {/* Combo has no single "balance" of its own — it tops
                              up every boost at once — so it renders outside
                              the per-boost list rather than as another row in
                              it. */}
                          {boostCombo && comboWorthOffering && (
                            <div className="mt-3 rounded-sm border border-purple-200 bg-purple-50 px-3 py-2.5">
                              <div className="text-xs font-bold uppercase tracking-wide text-purple-900">
                                {boostCombo.name || t("boostComboFallbackName")}
                              </div>
                              {boostCombo.description && (
                                <p className="mt-1 text-[11px] font-light leading-relaxed text-purple-800">
                                  {boostCombo.description}
                                </p>
                              )}
                              <button
                                type="button"
                                onClick={handleBuyCombo}
                                disabled={boostsLocked || Boolean(boostBusyKey)}
                                title={boostsLocked ? t("boostComingSoonTitle") : undefined}
                                className="mt-2.5 w-full rounded-full px-8 py-3 text-neutral-900 text-xs font-bold uppercase tracking-widest transition-all duration-300 disabled:bg-neutral-400 disabled:text-white disabled:opacity-50 disabled:cursor-not-allowed disabled:shadow-none bg-yellow-500 hover:bg-yellow-400 hover:shadow-[0_0_24px_6px_rgba(234,179,8,0.5)] hover:scale-[1.02] active:scale-100"
                              >
                                {boostsLocked
                                  ? t("boostComingSoonCta")
                                  : t("boostComboGetCta", {
                                      count: Number(boostCombo.bundle_size) || 4,
                                      price: formatBoostPrice(boostCombo.bundle_price_cents, boostCombo.currency),
                                    })}
                              </button>
                            </div>
                          )}
                          {/* The third way to buy, and the only one that sells
                              time rather than a quantity — so it sits last,
                              below both pack options, and states the
                              per-attempt rule on its face. Someone paying for
                              "unlimited" must not discover afterwards that it
                              never meant two of the same boost in one run.
                              Same gate as the combo: stay quiet while the
                              player still holds one of every boost, so a fresh
                              registration isn't greeted with a sales pitch. */}
                          {boostPassOffer && comboWorthOffering && (
                            <div className="mt-3 rounded-sm border border-green-300 bg-gradient-to-br from-green-50 to-emerald-50 px-3 py-2.5">
                              <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-green-900">
                                <InfinityIcon className="h-4 w-4 shrink-0" aria-hidden="true" />
                                <span>{boostPassOffer.name || t("boostUnlimitedFallbackName")}</span>
                              </div>
                              <p className="mt-1 text-[11px] font-light leading-relaxed text-green-900/80">
                                {boostPassOffer.description
                                  || t("boostUnlimitedPitch", {
                                    hours: Number(boostPassOffer.duration_hours) || 6,
                                  })}
                              </p>
                              <button
                                type="button"
                                onClick={handleBuyUnlimited}
                                disabled={boostsLocked || Boolean(boostBusyKey)}
                                title={boostsLocked ? t("boostComingSoonTitle") : undefined}
                                className="mt-2.5 w-full rounded-full px-8 py-3 text-white text-xs font-bold uppercase tracking-widest transition-all duration-300 disabled:bg-neutral-400 disabled:opacity-50 disabled:cursor-not-allowed disabled:shadow-none bg-green-600 hover:bg-green-500 hover:shadow-[0_0_24px_6px_rgba(22,163,74,0.5)] hover:scale-[1.02] active:scale-100"
                              >
                                {boostsLocked
                                  ? t("boostComingSoonCta")
                                  : t("boostUnlimitedGetCta", {
                                      hours: Number(boostPassOffer.duration_hours) || 6,
                                      price: formatBoostPrice(boostPassOffer.price_cents, boostPassOffer.currency),
                                    })}
                              </button>
                            </div>
                          )}
                          <p className="mt-3 text-[11px] font-light leading-relaxed text-neutral-400">
                            {t("boostOptionalNote")}
                          </p>
                          <p className="mt-1 text-[11px] font-light leading-relaxed text-neutral-400">
                            {t("boostWelcomeGrantNote")}
                          </p>
                        </div>
                      )}

                      {playNotice && (
                        <div className="mx-auto w-full max-w-xs px-3 py-2 bg-amber-100 border border-amber-300 text-amber-800 text-[11px]">
                          {playNotice}
                        </div>
                      )}
                      {bestTimeMs && (
                        <div className="pt-2">
                          <div className="text-[10px] uppercase tracking-widest text-neutral-500">{t("yourBestScore")}</div>
                          <div className="mt-1 inline-flex items-center justify-center px-3 py-1.5 bg-emerald-500/10 border border-emerald-500/20 text-sm font-mono text-emerald-400">
                            {formatTimeMs(bestTimeMs)}
                          </div>
                        </div>
                      )}

                      {/* Account action, kept last and fenced off from the
                          things a player actually came here to do. */}
                      <div className="mx-auto w-full max-w-xs border-t border-black/10 pt-4">
                        <button
                          onClick={handlePlayerLogout}
                          className="text-xs uppercase tracking-widest text-neutral-500 transition hover:text-neutral-900"
                        >
                          {t("logOut")}
                        </button>
                      </div>
                    </div>
                  )}
                  </div>
                </div>
              </div>

            </div>
          </section>

          <section id="ask-host" className="relative z-10 w-full pb-24 lg:pb-32">
            <div className="max-w-6xl mx-auto px-6">
              <FeudComments
                copy={copy}
                feudId={feud?.id}
                feudRef={feud?.slug ?? slug}
                feudActive={feud?.status === "active"}
                hostUser={hostDisplayUser}
                isHost={isAuthenticatedHost}
                hostUserId={isAuthenticatedHost ? user?.id : null}
                player={commentPlayer}
                highlightedCommentId={highlightedCommentIdFromSearch}
              />

              {/* Suggested Feuds */}
              {(similarFeudsLoading || similarFeuds.length > 0) && (
                <div className="mt-16 pt-10 border-t border-black/10">
                  <div className="flex items-center justify-between mb-6">
                    <div>
                      <h3 className="text-2xl font-light text-neutral-900">
                        {feudCategory ? "Feuds with similar items" : "You might also like"}
                      </h3>
                      <p className="mt-1 text-sm text-neutral-500">
                        Other Feuds you can join right now.
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          document.getElementById("suggested-feuds-scroll")?.scrollBy({ left: -300, behavior: "smooth" });
                        }}
                        className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-black/10 bg-white shadow-sm transition hover:border-orange-200 hover:bg-orange-50 hover:text-orange-500"
                        aria-label="Scroll left"
                      >
                        <ChevronLeft className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          document.getElementById("suggested-feuds-scroll")?.scrollBy({ left: 300, behavior: "smooth" });
                        }}
                        className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-black/10 bg-white shadow-sm transition hover:border-orange-200 hover:bg-orange-50 hover:text-orange-500"
                        aria-label="Scroll right"
                      >
                        <ChevronRight className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  {similarFeudsLoading ? (
                    <div className="flex gap-5 overflow-hidden px-6" style={railBleedStyle}>
                      {[...Array(4)].map((_, i) => (
                        <div key={i} className="w-[78vw] max-w-[280px] shrink-0 sm:w-[300px] rounded-2xl bg-neutral-100 animate-pulse" style={{ height: 320 }} />
                      ))}
                    </div>
                  ) : (
                    <Suspense fallback={(
                      <div className="flex gap-5 overflow-hidden px-6" style={railBleedStyle}>
                        {[...Array(4)].map((_, i) => (
                          <div key={i} className="w-[78vw] max-w-[280px] shrink-0 sm:w-[300px] rounded-2xl bg-neutral-100 animate-pulse" style={{ height: 320 }} />
                        ))}
                      </div>
                    )}>
                      <SimilarFeudsCarousel similarFeuds={similarFeuds} copy={copy} contentClassName="px-6" />
                    </Suspense>
                  )}
                </div>
              )}
            </div>
          </section>
            </>
          )}

          {/* Footer */}
          <footer className="py-12 border-t border-black/10 bg-white text-center">
            <nav className="mb-6 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 px-4">
              <a href="/how-it-works" target="_blank" rel="noopener noreferrer" className="text-[11px] font-medium uppercase tracking-widest text-neutral-500 transition-colors hover:text-neutral-900">How It Works</a>
              <a href="/faq" target="_blank" rel="noopener noreferrer" className="text-[11px] font-medium uppercase tracking-widest text-neutral-500 transition-colors hover:text-neutral-900">FAQ</a>
              <a href="/about" target="_blank" rel="noopener noreferrer" className="text-[11px] font-medium uppercase tracking-widest text-neutral-500 transition-colors hover:text-neutral-900">About</a>
              <a href="/privacy" target="_blank" rel="noopener noreferrer" className="text-[11px] font-medium uppercase tracking-widest text-neutral-500 transition-colors hover:text-neutral-900">Privacy</a>
              <a href="/terms" target="_blank" rel="noopener noreferrer" className="text-[11px] font-medium uppercase tracking-widest text-neutral-500 transition-colors hover:text-neutral-900">Terms</a>
            </nav>
            <p className="text-[10px] text-neutral-500 uppercase tracking-widest">
               {t("copyright")}
            </p>
          </footer>
        </main>
        )}
      </div>

      {/* MODALS */}
      <AnimatePresence>
        {aboutModalOpen && (
          <div
             className="fixed inset-0 z-[100] flex items-center justify-center bg-black/90 px-6 backdrop-blur-sm"
             onClick={() => setAboutModalOpen(false)}
          >
             <motion.div
               initial={{ opacity: 0, scale: 0.95 }}
               animate={{ opacity: 1, scale: 1 }}
               exit={{ opacity: 0, scale: 0.95 }}
               className="bg-white p-8 sm:p-12 max-w-2xl w-full border border-black/10 relative shadow-2xl"
               onClick={(e) => e.stopPropagation()}
             >
                <button
                   onClick={() => setAboutModalOpen(false)}
                   className="absolute top-6 right-6 text-neutral-500 hover:text-neutral-900 transition-colors"
                >
                   <X className="w-6 h-6" />
                </button>
                <h3 className="text-2xl font-light text-neutral-900 mb-6 uppercase tracking-wide">
                  {t("aboutHost", { host: sellerProfile?.username || t("host") })}
                </h3>
                <div className="text-neutral-700 leading-relaxed font-light whitespace-pre-wrap max-h-[60vh] overflow-y-auto pr-4 custom-scrollbar">
                   {sellerProfile?.about}
                </div>
             </motion.div>
          </div>
        )}
        {registrationModalOpen && (
          <div
            className="fixed inset-0 z-[110] flex items-center justify-center bg-black/85 px-4 py-6 backdrop-blur-sm sm:px-6"
            onClick={() => setRegistrationModalOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.97, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97, y: 8 }}
              className="relative w-full max-w-2xl rounded-sm border border-black/10 bg-[#f7f7f4] shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                onClick={() => setRegistrationModalOpen(false)}
                className="absolute right-5 top-5 z-10 text-neutral-500 transition-colors hover:text-neutral-900"
              >
                <X className="h-6 w-6" />
              </button>

              <div className="max-h-[92vh] overflow-y-auto p-6 sm:p-8 lg:p-10">
                <div className="inline-block">
                  <h3 className="text-3xl font-light text-neutral-900 mb-2">{t("registration")}</h3>
                  <div className="h-0.5 w-12 bg-black/15" />
                </div>

                <p className="mt-6 text-lg sm:text-xl text-neutral-600 font-light leading-relaxed pr-0 sm:pr-8">
                  {t("registrationIntro")}
                </p>

                <div className="mt-8 space-y-6">
                  {copy.benefits.map((item, i) => (
                    <div key={i} className="flex gap-4">
                      <div className="mt-1.5 h-1.5 w-1.5 rounded-full bg-black/20" />
                      <div>
                        <div className="text-sm font-medium text-neutral-900 mb-1">{item.title}</div>
                        <div className="text-xs uppercase tracking-wider text-neutral-500">{item.desc}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>
          </div>
        )}
        {descriptionModalOpen && (
          <div 
             className="fixed inset-0 z-[100] flex items-center justify-center bg-black/90 px-6 backdrop-blur-sm" 
             onClick={() => setDescriptionModalOpen(false)}
          >
             <motion.div 
               initial={{ opacity: 0, scale: 0.95 }}
               animate={{ opacity: 1, scale: 1 }}
               exit={{ opacity: 0, scale: 0.95 }}
               className="bg-white p-8 sm:p-12 max-w-2xl w-full border border-black/10 relative shadow-2xl" 
               onClick={e => e.stopPropagation()}
             >
                <button 
                   onClick={() => setDescriptionModalOpen(false)}
                   className="absolute top-6 right-6 text-neutral-500 hover:text-neutral-900 transition-colors"
                >
                   <X className="w-6 h-6" />
                </button>
                <h3 className="text-2xl font-light text-neutral-900 mb-6 uppercase tracking-wide">{feud?.title}</h3>
                <div className="text-neutral-700 leading-relaxed font-light whitespace-pre-wrap max-h-[60vh] overflow-y-auto pr-4 custom-scrollbar">
                   {feud.description}
                </div>
             </motion.div>
          </div>
        )}
      </AnimatePresence>
      
      {instructionsOpen && (
        <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 px-4"
            onClick={() => setInstructionsOpen(false)}
        >
            <div
                className="relative w-full max-w-lg rounded-sm border border-black/10 bg-white p-8 text-left text-neutral-900 shadow-2xl"
                onClick={(event) => event.stopPropagation()}
            >
                <div className="flex items-start justify-between gap-4 mb-6">
                    <div>
                        <h3 className="text-xl font-light">{t("instructions")}</h3>
                        <p className="mt-1 text-xs uppercase tracking-widest text-neutral-500">{game?.title || t("gameFallback")}</p>
                    </div>
                    <button
                        type="button"
                        onClick={() => setInstructionsOpen(false)}
                        className="text-neutral-500 hover:text-neutral-900 transition-colors"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>
                <div className="text-sm font-light text-neutral-700 leading-relaxed whitespace-pre-line max-h-[50vh] overflow-y-auto pr-2 custom-scrollbar">
                    {game?.instructions || game?.instruction || t("noInstructions")}
                </div>
            </div>
        </div>
      )}

      {/* Game Start Warning Modal */}
      {showGameWarning && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/80 px-4" onClick={() => {
          setShowGameWarning(false);
          setPendingPlay(false);
          setPendingPlayType(null);
        }}>
          <div className="relative w-full max-w-md rounded-sm border border-white/10 bg-[#0A0A0A] p-8 text-center text-white shadow-2xl" onClick={e => e.stopPropagation()}>
            <h3 className="text-xl font-bold mb-4">{t("important")}</h3>
            <div className="space-y-2 mb-6">
              <p className="text-base font-light">{t("warningBody")}</p>
              {boostSupported && (
                <p className="text-base font-light">{t("warningBodyBoosts")}</p>
              )}
            </div>
            <button
              className="mt-2 px-6 py-2 rounded-full bg-white text-black font-bold uppercase tracking-widest text-xs hover:bg-neutral-200 transition-colors"
              onClick={handleConfirmStartGame}
            >
              {t("understandStartAttempt")}
            </button>
          </div>
        </div>
      )}

      {/* Game Modal */}
      {playVisible && playUrl && (
        <div className="fixed inset-0 z-[150] bg-black overflow-hidden">
          {boostNotice && (
            <div className="absolute left-1/2 top-16 z-[161] max-w-[280px] -translate-x-1/2 rounded-sm border border-white/10 bg-black/80 px-3 py-2 text-center text-[11px] font-light text-white/80 backdrop-blur-md">
              {boostNotice}
            </div>
          )}

          <div
            className={
              shouldRotateGameForMobile
                ? "absolute inset-x-0 top-3 z-[160] flex justify-center px-4 pointer-events-none"
                : "absolute inset-x-0 top-3 z-[160] flex justify-center px-4 pointer-events-none"
            }
            style={
              shouldRotateGameForMobile
                ? { paddingTop: "env(safe-area-inset-top, 0px)" }
                : { paddingTop: "env(safe-area-inset-top, 0px)" }
            }
          >
            <div className="pointer-events-auto flex items-center gap-2">
              {isTestPlay && (
                <button
                  onClick={() => setGameKey((k) => k + 1)}
                  className="bg-black/50 backdrop-blur-md text-white border border-white/10 rounded-full text-xs font-bold uppercase tracking-widest hover:bg-white hover:text-black transition-colors shadow-lg flex items-center justify-center gap-1.5"
                  style={
                    shouldRotateGameForMobile
                      ? { padding: "8px 14px" }
                      : { padding: "8px 16px" }
                  }
                  title={t("restart")}
                >
                  <RotateCcw className="h-3.5 w-3.5 shrink-0" />
                  <span>{t("restart")}</span>
                </button>
              )}
              <button
                onClick={() => setShowExitConfirm(true)}
                className="bg-black/50 backdrop-blur-md text-white border border-white/10 rounded-full text-xs font-bold uppercase tracking-widest hover:bg-white hover:text-black transition-colors shadow-lg flex items-center justify-center"
                style={
                  shouldRotateGameForMobile
                    ? { padding: "8px 16px" }
                    : { padding: "8px 20px" }
                }
              >
                {t("exitGame")}
              </button>

              {/* Boost strip, sitting to the right of Exit Game — one button
                  per boost the game offers. Optional and paid; the feud itself
                  is always free to play. Practice runs are excluded so a paid
                  boost can never be spent on a run that isn't recorded. */}
              {boostSupported && !isTestPlay && boostCatalog.length > 0 && (
                <div className="relative flex items-center gap-1.5">
                  {boostCatalog.map((boost) => {
                    const key = boost?.boost_key;
                    const Icon = BOOST_ICONS[key] || Star;
                    const shortcut = BOOST_SHORTCUT_LABELS[key];
                    const balance = Number(boost?.balance) || 0;
                    const running = boostActiveKey === key;
                    const spent = boostUsedKeys.has(key);
                    // A pass makes every boost affordable; `spent` is
                    // untouched by it, which is what keeps one-of-each-per-
                    // attempt true for pass holders too.
                    const affordable = hasBoostToSpend(boost);
                    const usable = !boostsLocked && affordable && !spent && !boostActiveKey;
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => handleActivateBoost(key)}
                        disabled={boostsLocked || !affordable || Boolean(boostActiveKey) || Boolean(boostBusyKey) || spent}
                        aria-label={boost?.name || t("boostLabel")}
                        title={
                          boostsLocked
                            ? t("boostComingSoonTitle")
                            : spent
                            ? t("boostOnePerAttempt")
                            : boostUnlimited
                            ? t("boostUnlimitedReady", { name: boost?.name || t("boostLabel") })
                            : balance > 0
                              ? t("boostReady", { name: boost?.name || t("boostLabel"), count: balance })
                              : t("boostBuyHint", {
                                  name: boost?.name || t("boostLabel"),
                                  bundle: Number(boost?.bundle_size) || 4,
                                  price: formatBoostPrice(boost?.bundle_amount_cents, boost?.currency),
                                })
                        }
                        className={`relative flex h-9 w-9 items-center justify-center rounded-full border shadow-lg backdrop-blur-md transition-colors ${
                          running
                            ? "border-yellow-300 bg-yellow-400 text-black"
                            : usable
                              ? "border-yellow-400/60 bg-black/50 text-yellow-400 hover:bg-yellow-400 hover:text-black"
                              : "border-white/10 bg-black/50 text-white/25 cursor-not-allowed"
                        }`}
                        // Phone players turn the device sideways to play, so an
                        // icon drawn upright on the screen lies on its side from
                        // where they are looking. Spinning the button with the
                        // game frame stands the icon (and its count badge) back
                        // up. The button is a circle, so nothing else shifts.
                        style={shouldRotateGameForMobile ? { transform: "rotate(90deg)" } : undefined}
                      >
                        <Icon className="h-4 w-4" />
                        {affordable && (
                          <span className="absolute -bottom-0.5 -right-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-yellow-400 px-1 text-[10px] font-bold text-black">
                            {boostUnlimited ? t("boostUnlimitedBadge") : balance}
                          </span>
                        )}
                        {/* Keyboard players get the shortcut on the button
                            itself; there is no room for three separate hint
                            bubbles. */}
                        {isDesktopPointer && shortcut && (
                          <span className="pointer-events-none absolute -top-1.5 -left-1.5 flex h-3.5 min-w-[14px] items-center justify-center rounded-full border border-white/20 bg-black/80 px-1 text-[9px] font-bold leading-none text-white/70">
                            {shortcut}
                          </span>
                        )}
                      </button>
                    );
                  })}

                  {/* Only worth showing when a shortcut would actually do
                      something: a real keyboard, a boost in hand, and no boost
                      already running. */}
                  {isDesktopPointer && defaultBoostKey && !boostActiveKey && !boostUsedKeys.has(defaultBoostKey) && (
                    <div className="pointer-events-none absolute left-1/2 top-full mt-2.5 -translate-x-1/2 whitespace-nowrap rounded-lg border border-yellow-400/40 bg-black/80 px-3 py-1.5 text-[11px] font-semibold text-yellow-300 shadow-lg backdrop-blur-md">
                      <span className="absolute -top-[5px] left-1/2 h-2 w-2 -translate-x-1/2 rotate-45 border-l border-t border-yellow-400/40 bg-black/80" />
                      {t("boostSpaceHint")}
                    </div>
                  )}

                  {boostActiveKey && (
                    <span className="pointer-events-none absolute left-1/2 top-full mt-2.5 -translate-x-1/2 whitespace-nowrap rounded-full bg-yellow-400/20 px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-yellow-300">
                      {t("boostRunning")}
                    </span>
                  )}
                </div>
              )}
            </div>
          </div>
          <div className="absolute inset-0 overflow-hidden">
            {/* Scrim, not a blackout: the game is loaded and rendering behind
                this. It also swallows taps/clicks so the joystick and any
                in-game control are dead until the count ends. */}
            {countdown > 0 && (
              <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/50">
                {/* Same trick as the boost buttons: on a phone the game frame is
                    spun 90deg so the player can hold the device sideways, so
                    anything drawn upright on the screen lies on its side from
                    where they are looking. Rotating with the frame stands it
                    back up. */}
                {gameReady ? (
                  /* font-sans + font-bold, not font-black: Quicksand ships only
                     400-700 here, so a 900 weight gets synthesised and stops
                     looking like the rest of the site. */
                  <div
                    className="font-sans text-8xl font-bold text-orange-400 drop-shadow-[0_0_18px_rgba(251,146,60,0.5)]"
                    style={shouldRotateGameForMobile ? { transform: "rotate(90deg)" } : undefined}
                  >
                    {countdown}
                  </div>
                ) : (
                  <div
                    className="flex flex-col items-center gap-4"
                    style={shouldRotateGameForMobile ? { transform: "rotate(90deg)" } : undefined}
                  >
                    {/* A transform animation, so the compositor keeps it turning
                        even while the game's boot is holding the main thread —
                        the difference between "loading" and "the page died". */}
                    <span className="h-12 w-12 animate-spin rounded-full border-[3px] border-orange-400/25 border-t-orange-400" />
                    <span className="text-[11px] font-bold uppercase tracking-widest text-white/70">
                      {t("gameLoading")}
                    </span>
                  </div>
                )}
              </div>
            )}
            <iframe
              key={gameKey}
              ref={gameFrameRef}
              src={gameIframeSrc}
              className={
                shouldRotateGameForMobile
                  ? "absolute left-1/2 top-1/2 border-none bg-transparent"
                  : "w-full h-full border-none bg-transparent"
              }
              style={
                shouldRotateGameForMobile
                  ? {
                      width: "100vh",
                      height: "100vw",
                      // Fully fill the viewport after rotation so no black
                      // backdrop bleeds around the game frame.
                      transform: "translate(-50%, -50%) rotate(90deg)",
                      transformOrigin: "center center",
                    }
                  : undefined
              }
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              title={t("gameFallback")}
              onLoad={() => {
                const frame = gameFrameRef.current;
                if (!frame) return;
                // Backs up the ready message for a game that cannot send one —
                // a third-party play_url, or a stale cached hold.js. Never on
                // the placeholder document, which is the load that used to
                // start the count against a blank frame.
                if (!isGameDocumentLoaded(frame)) return;
                setLoadedGameKey(gameKey);
                // The game loads behind the 3-2-1, but focus is withheld until
                // the count ends so keystrokes reach the parent, not the game.
                // Only a game that finished loading *after* the count is
                // released here — one slow enough that the load fallback above
                // started the count without it.
                if (!countdownFinishedRef.current) return;
                releaseGameHold();
              }}
            />
          </div>
          {/* Exit Game Confirmation Modal */}
          {showExitConfirm && (
            <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/80 px-4" onClick={() => setShowExitConfirm(false)}>
              <div
                className={`relative w-full ${shouldRotateGameForMobile ? "max-w-none" : "max-w-md"} rounded-sm border border-white/10 bg-[#0A0A0A] p-8 text-center text-white shadow-2xl`}
                style={
                  shouldRotateGameForMobile
                    ? {
                        position: "absolute",
                        left: "50%",
                        top: "50%",
                        width: "min(88vh, 760px)",
                        maxWidth: "88vh",
                        transform: "translate(-50%, -50%) rotate(90deg)",
                      }
                    : undefined
                }
                onClick={e => e.stopPropagation()}
              >
                <h3 className="text-xl font-bold mb-4">{t("exitGameQuestion")}</h3>
                <p className={`text-base font-light mb-6 ${shouldRotateGameForMobile ? "max-w-2xl mx-auto" : ""}`}>
                  {isTestPlay
                    ? t("exitTestBody")
                    : t("exitRecordedBody")}
                </p>
                <div className="flex flex-wrap justify-center gap-4">
                  <button
                    className="px-6 py-2 rounded-full bg-white text-black font-bold uppercase tracking-widest text-xs hover:bg-neutral-200 transition-colors"
                    onClick={() => {
                      setShowExitConfirm(false);
                      setPlayVisible(false);
                      setIsTestPlay(false);
                    }}
                  >
                    {t("yesExit")}
                  </button>
                  <button
                    className="px-6 py-2 rounded-full bg-black border border-white/20 text-white font-bold uppercase tracking-widest text-xs hover:bg-white/10 transition-colors"
                    onClick={() => {
                      setShowExitConfirm(false);
                      // Restore focus to game iframe
                      setTimeout(() => {
                        if (gameFrameRef && gameFrameRef.current) {
                          try {
                            gameFrameRef.current.focus();
                            gameFrameRef.current.contentWindow?.focus();
                          } catch (_) {}
                        }
                      }, 100);
                    }}
                  >
                    {t("cancel")}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
      
      {/* Game Result Modal */}
      {showGameResult && gameResult && (
        <div className="fixed inset-0 z-[170] flex items-center justify-center bg-black/95 px-4 sm:px-6 backdrop-blur-md">
           <motion.div 
             initial={{ opacity: 0, scale: 0.9 }}
             animate={{ opacity: 1, scale: 1 }}
             className="bg-[#0A0A0A] border border-white/10 p-4 sm:p-6 md:p-8 text-center max-w-lg w-full rounded-sm max-h-[95vh] overflow-y-auto"
           >
              <div className="mx-auto w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-emerald-500/20 flex items-center justify-center text-emerald-400 mb-3 sm:mb-4">
                 <Trophy className="w-5 h-5 sm:w-6 sm:h-6" />
              </div>
              <h2 className="text-xl sm:text-2xl font-light text-white mb-1.5">{t("runCompleted")}</h2>
              <div className="text-3xl sm:text-4xl font-mono text-white mb-3 tracking-tight">{formatTimeMs(gameResult.completionTime)}</div>
              
              {gameResult.isTestRun ? (
                <div className="text-xs uppercase tracking-widest text-white/40 mb-4">
                  {t("testRunOnly")}
                </div>
              ) : gameResult.isRecorded === false ? (
                <div className="text-xs uppercase tracking-widest text-white/40 mb-4">
                  {sessionExpired ? (
                    <div className="mt-1 text-[11px] text-amber-400 normal-case tracking-normal">
                      {t("sessionExpired")}
                    </div>
                  ) : gameResult.errorIsNetwork ? (
                    <div className="mt-1 text-[11px] text-amber-400 normal-case tracking-normal">
                      {gameResult.errorDetail || t("runNotRecordedNetwork")}
                    </div>
                  ) : (
                    <>
                      {t("runNotRecorded")}
                      {gameResult.errorDetail && (
                        <div className="mt-1 text-[10px] text-red-400/70 normal-case tracking-normal font-mono">
                          Error: {gameResult.errorDetail}
                        </div>
                      )}
                    </>
                  )}
                </div>
              ) : gameResult.rankDelta ? (
                // No wording here on purpose: the run's outcome is shown purely
                // as how many places it moved the player. Same triangle markers
                // and colors the leaderboard rows use for rank movement, sized
                // up for the modal, and on its own line above the rank pill.
                <div
                  className={`flex items-center justify-center mb-2 text-xl sm:text-2xl font-semibold leading-none whitespace-nowrap ${
                    gameResult.rankDelta > 0 ? "text-green-500" : "text-red-500"
                  }`}
                  title={gameResult.rankDelta > 0 ? "Moved up" : "Moved down"}
                >
                  {gameResult.rankDelta > 0
                    ? `▲ +${gameResult.rankDelta}`
                    : `▼ -${Math.abs(gameResult.rankDelta)}`}
                </div>
              ) : null}

              {gameResult.rank && (
                 <div className="inline-block px-4 py-1 bg-white/5 border border-white/5 rounded-full text-xs uppercase tracking-widest text-white/60 mb-4 sm:mb-5">
                    {t("rankLabel", { rank: gameResult.rank })}
                 </div>
              )}

              {/* Leaderboard snippet: either show the current #1 player, or — if
                  the attempt just put the player at #1 — show the player as #1
                  with the confetti celebration. Mirrors the main leaderboard
                  table's #1 row exactly (white card, avatar, etc.). */}
              {!gameResult.isTestRun && gameResult.isRecorded !== false && gameResult.rank !== 1 && bestEntry && (
                <div className="text-xs uppercase tracking-widest text-white/50 mb-2 text-left">
                  {t("scoreToBeat")}
                </div>
              )}
              {!gameResult.isTestRun && gameResult.isRecorded !== false && (gameResult.rank === 1 || bestEntry) && (
                <div className="mb-4 sm:mb-5 border border-black/10 rounded-sm bg-white shadow-sm overflow-hidden text-left">
                  <table className="w-full text-left border-collapse">
                    <colgroup>
                      <col style={{ width: "100%" }} />
                      <col />
                    </colgroup>
                    <tbody>
                      <tr className="border-b border-black/10 transition-colors">
                        <td className="py-4 px-6 text-sm font-medium text-black max-w-0">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span className="text-[11px] font-bold w-6 text-center shrink-0 text-yellow-500">
                              1st
                            </span>
                            {gameResult.rank === 1 ? (
                              <>
                                <span className="shrink-0">
                                  <BeanheadAvatar
                                    seed={registrationSummary?.player_id || registrationSummary?.username || gameResult.username || user?.id || user?.username || bestEntry?.id || bestEntry?.username}
                                    size={28}
                                  />
                                </span>
                                <span className="truncate min-w-0 text-orange-500 font-semibold">
                                  {gameResult.username
                                    || registrationSummary?.username
                                    || registrationSummary?.full_name
                                    || user?.username
                                    || user?.full_name
                                    || user?.name
                                    || bestEntry?.username
                                    || bestEntry?.full_name
                                    || t("anonymous")}
                                </span>
                              </>
                            ) : (
                              <>
                                <span className="shrink-0">
                                  <BeanheadAvatar seed={bestEntry.id || bestEntry.username} size={28} />
                                </span>
                                <span className={`truncate min-w-0 ${
                                  registrationSummary && (bestEntry.username || bestEntry.full_name) &&
                                  (bestEntry.username || bestEntry.full_name) === registrationSummary.username
                                    ? "text-orange-500 font-semibold"
                                    : ""
                                }`}>
                                  {bestEntry.username || bestEntry.full_name || t("anonymous")}
                                </span>
                              </>
                            )}
                          </div>
                        </td>
                        <td className="py-4 px-6 text-right">
                          {gameResult.rank === 1 ? (
                            <ConfettiZone>
                              <span className="font-mono text-2xl text-emerald-600 font-semibold">
                                {formatTimeMs(gameResult.bestTime ?? gameResult.completionTime)}
                              </span>
                            </ConfettiZone>
                          ) : (
                            <span className="font-mono text-2xl text-emerald-600 font-semibold">
                              {formatTimeMs(bestEntry.best_time_ms ?? bestEntry.score_time_ms)}
                            </span>
                          )}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              )}

              <div className="grid gap-2.5 border-t border-white/10 pt-4">
                 {gameResult.isTestRun && (
                   <>
                     {/* 1. Restart Free Trial — orange primary */}
                     <button
                       onClick={() => {
                         setShowGameResult(false);
                         setIsTestPlay(true);
                         setPlayVisible(true);
                         setGameKey((k) => k + 1);
                       }}
                       className="w-full py-2.5 sm:py-3 bg-orange-500 text-white text-xs font-bold uppercase tracking-widest hover:bg-orange-400 transition-colors flex items-center justify-center gap-2"
                     >
                       <RotateCcw className="w-3.5 h-3.5" />
                       {t("restartFreeTrial")}
                     </button>

                     {/* 2. Exit */}
                     <button
                       onClick={() => {
                         closeGameWindow();
                         fetchLeaderboard();
                       }}
                       className="w-full py-2.5 sm:py-3 bg-white text-black text-xs font-bold uppercase tracking-widest hover:bg-neutral-200 transition-colors"
                     >
                       {t("exit")}
                     </button>

                   </>
                 )}

                 {/* Non-test-run result */}
                 {!gameResult.isTestRun && (
                   <>
                     {playUrl && gameResult.isRecorded !== false && (
                       <button
                         onClick={handleNewAttempt}
                         className="w-full py-2.5 sm:py-3 bg-orange-500 text-white text-xs font-bold uppercase tracking-widest hover:bg-orange-400 transition-colors flex items-center justify-center gap-2"
                       >
                         <RotateCcw className="w-3.5 h-3.5" />
                         {t("newAttempt")}
                       </button>
                     )}
                     <button
                       onClick={() => {
                         closeGameWindow();
                         fetchLeaderboard();
                       }}
                       className="w-full py-2.5 sm:py-3 bg-white text-black text-xs font-bold uppercase tracking-widest hover:bg-neutral-200 transition-colors"
                     >
                       {t("ok")}
                     </button>
                   </>
                 )}
              </div>
           </motion.div>
        </div>
      )}

      {/* Forgot Password Modal */}
      {forgotPasswordOpen && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/90 px-6 backdrop-blur-sm">
          <div className="relative bg-white rounded-sm border border-black/10 p-8 max-w-md w-full shadow-2xl">
            <button
              type="button"
              aria-label={t("close") || "Close"}
              onClick={() => {
                setForgotPasswordOpen(false);
                setForgotPasswordSuccess(false);
                setForgotPasswordError(null);
              }}
              className="absolute top-3 right-3 p-1.5 text-neutral-500 hover:text-neutral-900 hover:bg-black/5 rounded-sm transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
            {forgotPasswordSuccess ? (
              <div className="text-center space-y-4">
                <p className="text-sm text-neutral-700">{t("checkYourEmail")}</p>
                <button
                  type="button"
                  onClick={() => { setForgotPasswordOpen(false); setForgotPasswordSuccess(false); }}
                  className="w-full py-4 bg-neutral-900 text-white text-xs font-bold uppercase tracking-widest hover:bg-neutral-800"
                >
                  {t("done")}
                </button>
              </div>
            ) : (
              <form onSubmit={handleForgotPasswordSubmit} className="space-y-4">
                <div>
                  <label className="block text-[10px] uppercase tracking-widest text-neutral-500 mb-2">{t("emailAddress")}</label>
                  <input
                    type="email"
                    value={forgotPasswordEmail}
                    onChange={(e) => setForgotPasswordEmail(e.target.value)}
                    className="w-full bg-white border border-black/15 p-3 text-neutral-900 text-sm focus:border-neutral-500 focus:outline-none transition-colors"
                    placeholder={t("emailPlaceholder")}
                    required
                  />
                </div>
                {forgotPasswordError && (
                  <div className="text-xs text-red-400">{forgotPasswordError}</div>
                )}
                <button
                  type="submit"
                  disabled={forgotPasswordLoading}
                  className="w-full py-4 bg-neutral-900 text-white text-xs font-bold uppercase tracking-widest hover:bg-neutral-800 disabled:opacity-50"
                >
                  {forgotPasswordLoading ? t("sending") : t("sendResetLink")}
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Landing Notice (Bottom Center) */}
      <AnimatePresence>
        {!isClosedFeud && showLandingNotice && (
          <div className="fixed inset-x-0 bottom-4 z-[200] px-4 sm:px-6">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 20 }}
              className="mx-auto w-full max-w-5xl bg-white border border-black/10 p-4 rounded-sm shadow-2xl"
            >
              <div className="relative">
                <div className="px-8">
                  <p className="text-black/80 text-xs font-light leading-relaxed text-center">
                    {t("landingNotice")}
                  </p>
                  <div className="mt-2 flex justify-center items-center">
                    <img src="/feud-logo.png" alt="Feud" className="h-8 w-auto" />
                  </div>
                </div>
                <button
                  onClick={() => setShowLandingNotice(false)}
                  className="absolute right-0 top-0 text-black/30 hover:text-black transition-colors"
                  aria-label={t("closeNotice")}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Spam Notice (Bottom Right) */}
      <AnimatePresence>
        {!isClosedFeud && showSpamNotice && (
          <motion.div
            initial={{ opacity: 0, x: 20, y: 20 }}
            animate={{ opacity: 1, x: 0, y: 0 }}
            exit={{ opacity: 0, x: 20, y: 20 }}
            className="fixed bottom-4 right-4 z-[200] max-w-sm w-[calc(100%-2rem)] bg-white border border-black/10 p-4 rounded-sm shadow-2xl"
          >
            <div className="flex justify-between items-start gap-4">
              <div className="flex-1">
                <p className="text-black/80 text-xs font-light leading-relaxed mb-3">
                  {t("spamNotice")}
                </p>
                <div className="flex justify-center items-center mt-2 opacity-100">
                   <img src="/feud-logo.png" alt="Feud" className="h-8 w-auto" />
                </div>
              </div>
              <button 
                onClick={() => setShowSpamNotice(false)}
                className="text-black/30 hover:text-black transition-colors"
                aria-label={t("closeNotice")}
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

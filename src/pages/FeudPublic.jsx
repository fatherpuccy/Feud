// ...existing code...
import { Fragment, lazy, Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useNavigationType, useParams } from "react-router-dom";
// Infinity is aliased: lucide exports an icon by that name, and importing it
// unaliased would shadow the JS global inside this module.
import { X, Check, Camera, Trophy, Gamepad2, Play, Lock, ChevronLeft, ChevronRight, ChevronDown, RotateCcw, BadgeCheck, BookOpen, Star, Zap, Snowflake, Ghost, ListOrdered, Pause, Timer, Coins, Rainbow, ShieldCheck, Shield, ChevronsUp, Instagram, Music2, Youtube, Facebook, Globe, LogOut, Infinity as InfinityIcon } from "lucide-react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { ErrorAlert } from "../components/ErrorAlert";
import FeudComments from "../components/FeudComments";
import { Footer } from "../components/Footer";
import { ConfettiZone } from "../components/ConfettiButton";
import { PlayerAvatar } from "../components/PlayerAvatar";
import { StarRatingDisplay } from "../components/StarRating";
import { ReferrerPicker } from "../components/ReferrerPicker";
import { ProfilePicturePicker, PROFILE_PICTURE_TYPES, profilePictureError } from "../components/ProfilePicturePicker";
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
  feudGamingPlatformFeudFeudIdCheckReferralCodePOST,
  feudGamingPlatformFeudFeudIdEmailSendCodePOST,
  feudGamingPlatformFeudFeudIdEmailVerifyCodePOST,
  feudGamingPlatformFeudFeudIdPlayerDirectoryGET,
  feudGamingPlatformFeudFeudIdRegisterPlayerPOST,
  feudGamingPlatformFeudFeudIdPlayerLoginPOST,
  feudGamingPlatformFeudFeudIdPlayerGooglePOST,
  feudGamingPlatformFeudFeudIdPlayerPlayerIdGET,
  feudGamingPlatformFeudFeudIdPlayerPlayerIdProfilePicturePOST,
  feudGamingPlatformFeudFeudIdPlayerPlayerIdRateGamePOST,
  feudGamingPlatformFeudFeudIdPlayerPlayerIdAttemptPOST,
  feudGamingPlatformFeudFeudIdPlayerPlayerIdAttemptStartPOST,
  feudGamingPlatformFeudFeudIdPlayerPlayerIdVerifySessionPOST,
} from "../api/feudgamingplatformService";
import {
  boostActivate,
  boostWarm,
  boostConfirmCheckout,
  boostGetBalance,
  boostGetLeaderboardFlags,
  boostTopupCheckout,
  boostTopupConfirm,
  boostBalanceLink,
} from "../api/boostService";
import resolveImageUrl from "../lib/resolveImageUrl";
import { isNativeApp, onAppReturn, openExternal } from "../lib/nativeApp";
import { useWebTopupAllowed } from "../lib/storefront";
import GoogleAuthButton from "../components/auth/GoogleAuthButton";
import { useAppLanguage } from "../hooks/useAppLanguage";
import { PHONE_COUNTRY_CODES } from "../constants/phoneCountryCodes";
import { useAuth } from "../hooks/useAuth";
import useVisibleVideo from "../hooks/useVisibleVideo";
import useTypedVideoSrc from "../hooks/useTypedVideoSrc";
import { countryName } from "../constants/countries";
import { RANK_BADGE, colorFor } from "./FeudHome";
import { getGameSlug, getPlayUrl } from "../lib/gamePlayUrl";
import { isGameDocumentLoaded } from "../lib/gameFrameReady";
import {
  localizeKnownMarketplaceValue,
  localizeMarketplaceSpecLabel,
} from "../lib/marketplaceValueLocalization";

// Lazy-loaded: the carousel uses the marketplace card, and importing it eagerly
// would pull the whole FeudMarketplace page into this chunk.
const SimilarFeudsCarousel = lazy(() => import("../components/SimilarFeudsCarousel"));

// Boost presentation, keyed by the boost_key the server sends. Unknown keys
// fall back to the star, so adding a boost to the catalogue never breaks the
// page — it just looks generic until it gets an entry here.
// Rainbow Racers uses `nitro` rather than Astray's `speed`: its S key is the
// brake, so that boost's S shortcut would fire a boost every time a player
// slowed down. Its second boost is `freeze`, Time Freeze, which Road Hopper
// sells too, so both games share the snowflake and the F shortcut.
// Road Hopper's Forward Bounce shares N with nitro: a key only fires a boost
// in the player's loadout, and the two never share a game.
const BOOST_ICONS = { transparent: Ghost, jetpack: Zap, freeze: Snowflake, ghost: Ghost, speed: Zap, nitro: Zap, golden: Coins, leap: Rainbow, rails: ShieldCheck, shield: Shield, bounce: ChevronsUp };
const BOOST_SHORTCUTS = { transparent: " ", jetpack: "j", freeze: "f", ghost: " ", speed: "s", nitro: "n", golden: "g", leap: "l", rails: "r", shield: "b", bounce: "n" };
const BOOST_SHORTCUT_LABELS = { transparent: "SPC", jetpack: "J", freeze: "F", ghost: "SPC", speed: "S", nitro: "N", golden: "G", leap: "L", rails: "R", shield: "B", bounce: "N" };

// Icons drawn as outlines rather than filled shapes. Filling these turns them
// into unreadable blobs at leaderboard size.
const BOOST_OUTLINE_ICONS = new Set(["freeze", "ghost", "transparent", "bounce"]);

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
    itemFallback: "Prize",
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
    howItWorksBody1: "Register below for this Feud, then play the game as many times as you want before the countdown ends \u2014 it is completely free, and every completed run counts: your most recent time is your leaderboard time, so a slower run can move you down. Some games offer Boosts, temporary in-game advantages you get for free on a 72-hour refill cycle, or can buy instantly instead of waiting \u2014 but a Boost never posts a time for you, so you still have to make the run yourself. When the timer reaches zero, the player holding the fastest leaderboard time wins the prize. There is no entry fee and no random draw: the winner is simply the most skilled player.",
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
    stepOneOfThree: "Step 1 of 3",
    stepTwoOfThree: "Step 2 of 3",
    stepThreeOfThree: "Step 3 of 3",
    verifyEmailTitle: "Confirm your email",
    verifyEmailIntro: "We sent a 6-digit code to {email}. Enter it below. It expires in 15 minutes.",
    verifyCodeLabel: "Verification code",
    verifyCodeSubmit: "Confirm",
    verifyResend: "Send a new code",
    verifyResent: "A new code is on its way. Check your spam folder too.",
    errorVerifyCodeFormat: "Enter the 6-digit code from the email.",
    rateThisGame: "Rate this game",
    yourRating: "You rated {n}/5",
    referralCodeLabel: "Referral code",
    referralCodePlaceholder: "Start typing a player's name",
    referralNoMatch: "No player with that name in this feud.",
    errorReferralInvalid: "That referral code doesn't match any player in this feud.",
    referralTitle: "Invite players",
    referralBody: "Share your code. When a player who joins with it makes their first top-up, you get 50% of it as free Boost credit. And for every 10 players who join with your code, you get $5 of Boost credit.",
    referralYourCode: "Your code",
    referralCopyCode: "Copy code",
    referralCopied: "Code copied!",
    referralJoined: "Joined with your code: {count}",
    referralEarned: "Rewards earned: {count}",
    noRatingsYet: "No ratings yet",
    ratingOne: "1 rating",
    ratingMany: "{count} ratings",
    ratingAria: "Rated {avg} out of 5",
    rateStar: "Rate {n} out of 5",
    ratingThanks: "Thanks for rating!",
    errorRatingFailed: "Couldn't save your rating. Please try again.",
    profilePicture: "Profile Picture",
    profilePictureIntro: "Shown next to your username on the leaderboard and in the comments.",
    pickPhoto: "Choose a photo",
    changePhoto: "Change photo",
    removePhoto: "Remove",
    skip: "Skip",
    back: "Back",
    errorPhotoType: "Please choose a JPEG, PNG, WebP or GIF image.",
    errorPhotoTooLarge: "That photo is larger than 5 MB. Please choose a smaller one.",
    errorPhotoUpload: "Your photo couldn't be uploaded. Tap your picture to try again.",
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
    logOut: "Exit",
    leaderboard: "Leaderboard",
    railBeatToTake: "Beat {time} to take #1",
    railSetFirstTime: "Set the first time",
    railPlay: "Play",
    railFinalStandings: "Final standings",
    railNoTimesYet: "No times yet. The first finisher takes #1.",
    railYourRank: "You're #{rank} \u00B7 My entry",
    youSuffix: "(you)",
    playNow: "Play now",
    myEntry: "My entry",
    playersLabel: "players",
    pauseSlideshow: "Pause slideshow",
    resumeSlideshow: "Play slideshow",
    choosePhoto: "Choose photo",
    openFullscreen: "Open full screen",
    playVideo: "Play video",
    aboutThisItem: "About this prize",
    includesHeading: "What's included",
    readMore: "Read more",
    showLess: "Show less",
    fromHost: "{host}",
    descriptionHeading: "Description",
    specificsHeading: "Prize specifics",
    detailsCount: "{n} details",
    joinTitle: "Join this FEUD",
    similarTitle: "Feuds with similar prizes",
    similarSubtitle: "Other Feuds you can join right now.",
    similarFallbackTitle: "You might also like",
    totalEntries: "Total Entries",
    loadingData: "Loading Data...",
    noEntriesRecorded: "No entries recorded",
    rank: "Rank",
    playerName: "Player Name",
    time: "Time",
    anonymous: "Anonymous",
    copyright: "\u00A9 2026 Feud Platform. All rights reserved.",
    footerTerms: "Terms & Conditions",
    footerCopyright: "© {year} FEUD. All rights reserved.",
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
    boostComboGetCta: "Get {count} of Each",
    boostComboFallbackName: "Boost Combo",
    boostBrowseMore: "Browse more boosts",
    boostPickerTitle: "Pick your {count} Boosts",
    boostPickerIntro: "Your {count} picks are the Boosts you can use in your attempts, and the ones your combo tops up. Every Boost comes with 2 free. Once you've used them all, it refills to 2 within 72 hours.",
    boostPickerStarter: "Starter: 2 free, refilled once used up",
    boostPickerFreeLater: "Refills to 2 free once used up",
    boostPickerUnlimited: "Unlimited with your pass",
    boostPickerChooseMore: "Pick {count} more",
    boostPickerSave: "Use these {count}",
    boostPickerSaving: "Saving…",
    boostPickerSaveFailed: "Couldn't save your picks. Please try again.",
    boostFreeIn: "Refills to 1 free in {time}",
    boostFreeSoon: "Refill to 1 free arriving any moment",
    boostUnlimitedFallbackName: "Unlimited Boost Pass",
    boostUnlimitedGetCta: "Go Unlimited for {hours}h",
    boostUnlimitedFeudFallbackName: "Whole-Feud Unlimited Boost Pass",
    boostUnlimitedFeudPitch: "All Boosts unlimited until this feud ends. One of each per attempt.",
    boostUnlimitedFeudGetCta: "Unlimited until the feud ends",
    boostUnlimitedPitch: "All Boosts unlimited for {hours} hours. One of each per attempt.",
    boostUnlimitedActiveTitle: "Unlimited Boost Pass active",
    boostUnlimitedActiveBody: "Every Boost in this game is yours, uncapped, for the next {time}. One of each kind per attempt, as always.",
    boostUnlimitedReady: "Use {name} — unlimited",
    boostUnlimitedBadge: "∞",
    boostRenewsInDaysNote: "Free refill in 72 hours — get the combo now to skip the wait.",
    boostInfoToggle: "What does this Boost do?",
    boostPanelHint: "A temporary advantage lasting {seconds} seconds during your run.",
    boostPanelHintInstant: "A one-shot advantage you fire once during your run.",
    boostNotPayToWinTitle: "Boosts are not pay-to-win.",
    boostNotPayToWinBody: "Up to 2 Boosts per attempt, no matter how much usage you hold, and you can't top up once a run has started. A Boost never posts a time for you — it buys you a few seconds of relief in a run you still have to make. Any leaderboard time set with one is marked on the leaderboard for everyone to see.",
    boostWelcomeGrantNote: "Free usage: $5 when you join. Every 72 hours, if your usage is below $0.75, you get $5 more. Free usage is always spent before money you top up.",
    boostBalanceTitle: "Boost usage",
    boostUsageLeft: "{left} of {full} left",
    boostBalanceCreditNote: "Includes {amount} free credit",
    boostTopUpCta: "Top up {amount}",
    boostTopUpCustomLabel: "Other amount (USD)",
    boostTopUpCustomPlaceholder: "e.g. 15",
    boostTopUpInvalid: "Enter a whole-dollar amount from $5 to $200.",
    boostTopUpTerms: "Charged in USD. Your usage never expires and works in every FEUD. It can't be withdrawn or refunded as cash.",
    boostTopUpOpensWeb: "Payment opens on feuds.ca, handled by Stripe.",
    boostTopUpComplete: "Usage topped up: +{amount}",
    boostTopUpPending: "Payment received. Your usage will update in a moment.",
    boostPricePerUse: "{price} per use",
    boostFreeLeft: "{count} free",
    boostTwoPerAttempt: "Up to 2 Boosts per attempt. The same one twice is fine.",
    boostAttemptFull: "You've used your 2 Boosts for this attempt.",
    boostReadyPrice: "Use {name} — {price} from your usage",
    boostBalanceFrozen: "Your Boost usage is on hold while a payment is reviewed.",
    boostNoEmail: "Add an email to your player account to top up.",
    boostLinkTitle: "You already have Boost usage",
    boostLinkBody: "This email has Boost usage from another FEUD. Enter the password you use in that FEUD to use it here.",
    boostLinkPasswordLabel: "Password from that FEUD",
    boostLinkCta: "Use it here",
    boostLinkFailed: "That password didn't match. Try again.",
    boostReadMore: "How Boosts work, and why they can't buy a feud",
    boostOptionalNote: "Free to play. Fire Boosts from the top of the game.",
    boostReady: "Use {name} — {count} left",
    boostBuyHint: "Out of {name} — get more from the Boosts panel",
    boostRunning: "Boost active",
    boostOnePerAttempt: "Boost already used this attempt",
    boostNeedSession: "Sign in to this feud before using a Boost.",
    boostCheckoutFailed: "Could not open checkout. Please try again.",
    boostActivateFailed: "Could not activate your Boost. Please try again.",
    boostActivateFailedNetwork: "Could not activate your Boost — this usually means a weak connection. Check your signal and try again.",
    boostPurchaseComplete: "Boosts added. Fire one from the strip during your run.",
    boostUnlimitedPurchaseComplete: "Unlimited Boost Pass active. Every Boost in this game is uncapped until it ends, not just your two picks — still one of each kind per attempt.",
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
    geoBlockedTitle: "Not available in your country",
    geoBlockedBody: "This Feud is only open to players in certain countries, and {country} isn't one of them.",
    geoBlockedBodyNoCountry: "This Feud is only open to players in certain countries, and yours isn't one of them.",
    geoBlockedCta: "Browse other Feuds",
    hostSocialHeading: "Follow {host}",
    hostSocialWebsite: "Website",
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
    itemFallback: "Lot",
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
    stepOneOfThree: "Étape 1 sur 3",
    stepTwoOfThree: "Étape 2 sur 3",
    stepThreeOfThree: "Étape 3 sur 3",
    verifyEmailTitle: "Confirmez votre e-mail",
    verifyEmailIntro: "Nous avons envoyé un code à 6 chiffres à {email}. Saisissez-le ci-dessous. Il expire dans 15 minutes.",
    verifyCodeLabel: "Code de vérification",
    verifyCodeSubmit: "Confirmer",
    verifyResend: "Envoyer un nouveau code",
    verifyResent: "Un nouveau code est en route. Vérifiez aussi vos spams.",
    errorVerifyCodeFormat: "Saisissez le code à 6 chiffres reçu par e-mail.",
    rateThisGame: "Notez ce jeu",
    yourRating: "Votre note : {n}/5",
    referralCodeLabel: "Code de parrainage",
    referralCodePlaceholder: "Commencez à taper le nom d'un joueur",
    referralNoMatch: "Aucun joueur de ce feud ne porte ce nom.",
    errorReferralInvalid: "Ce code de parrainage ne correspond à aucun joueur de ce feud.",
    referralTitle: "Invitez des joueurs",
    referralBody: "Partagez votre code. Quand un joueur qui s'inscrit avec fait sa première recharge, vous recevez 50 % de celle-ci en crédit Boost gratuit. Et tous les 10 joueurs inscrits avec votre code, vous recevez 5 $ de crédit Boost.",
    referralYourCode: "Votre code",
    referralCopyCode: "Copier le code",
    referralCopied: "Code copié !",
    referralJoined: "Inscrits avec votre code : {count}",
    referralEarned: "Récompenses gagnées : {count}",
    noRatingsYet: "Pas encore de notes",
    ratingOne: "1 note",
    ratingMany: "{count} notes",
    ratingAria: "Noté {avg} sur 5",
    rateStar: "Donner {n} sur 5",
    ratingThanks: "Merci pour votre note !",
    errorRatingFailed: "Impossible d'enregistrer votre note. Veuillez réessayer.",
    profilePicture: "Photo de profil",
    profilePictureIntro: "Affichée à côté de votre nom d'utilisateur dans le classement et les commentaires.",
    pickPhoto: "Choisir une photo",
    changePhoto: "Changer de photo",
    removePhoto: "Retirer",
    skip: "Passer",
    back: "Retour",
    errorPhotoType: "Veuillez choisir une image JPEG, PNG, WebP ou GIF.",
    errorPhotoTooLarge: "Cette photo dépasse 5 Mo. Veuillez en choisir une plus petite.",
    errorPhotoUpload: "Votre photo n'a pas pu être envoyée. Touchez votre image pour réessayer.",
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
    logOut: "Quitter",
    leaderboard: "Classement",
    railBeatToTake: "Battez {time} pour prendre la 1re place",
    railSetFirstTime: "\u00c9tablissez le premier temps",
    railPlay: "Jouer",
    railFinalStandings: "Classement final",
    railNoTimesYet: "Aucun temps pour l'instant. Le premier \u00e0 finir prend la 1re place.",
    railYourRank: "Vous \u00eates n\u00b0{rank} \u00b7 Mon inscription",
    youSuffix: "(vous)",
    playNow: "Jouer",
    myEntry: "Mon inscription",
    playersLabel: "joueurs",
    pauseSlideshow: "Mettre le diaporama en pause",
    resumeSlideshow: "Lancer le diaporama",
    choosePhoto: "Choisir une photo",
    openFullscreen: "Ouvrir en plein \u00e9cran",
    playVideo: "Lire la vid\u00e9o",
    aboutThisItem: "\u00c0 propos de ce lot",
    includesHeading: "Ce lot comprend",
    readMore: "Lire la suite",
    showLess: "R\u00e9duire",
    descriptionHeading: "Description",
    specificsHeading: "Caract\u00e9ristiques",
    detailsCount: "{n} d\u00e9tails",
    joinTitle: "Rejoindre ce FEUD",
    similarTitle: "Feuds avec des lots similaires",
    similarFallbackTitle: "Vous aimerez peut-\u00eatre aussi",
    similarSubtitle: "D'autres Feuds que vous pouvez rejoindre d\u00e8s maintenant.",
    totalEntries: "Total des entr\u00e9es",
    loadingData: "Chargement des donn\u00e9es...",
    noEntriesRecorded: "Aucune entr\u00e9e enregistr\u00e9e",
    rank: "Rang",
    playerName: "Nom du joueur",
    time: "Temps",
    anonymous: "Anonyme",
    copyright: "\u00a9 2026 Plateforme Feud. Tous droits r\u00e9serv\u00e9s.",
    footerTerms: "Conditions d'utilisation",
    footerCopyright: "© {year} FEUD. Tous droits réservés.",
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
    geoBlockedTitle: "Indisponible dans votre pays",
    geoBlockedBody: "Ce Feud est réservé aux joueurs de certains pays, et {country} n'en fait pas partie.",
    geoBlockedBodyNoCountry: "Ce Feud est réservé aux joueurs de certains pays, et le vôtre n'en fait pas partie.",
    geoBlockedCta: "Voir d'autres Feuds",
    hostSocialHeading: "Suivre {host}",
    hostSocialWebsite: "Site web",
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
    itemFallback: "Premio",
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
    stepOneOfThree: "Paso 1 de 3",
    stepTwoOfThree: "Paso 2 de 3",
    stepThreeOfThree: "Paso 3 de 3",
    verifyEmailTitle: "Confirma tu correo",
    verifyEmailIntro: "Enviamos un código de 6 dígitos a {email}. Escríbelo abajo. Caduca en 15 minutos.",
    verifyCodeLabel: "Código de verificación",
    verifyCodeSubmit: "Confirmar",
    verifyResend: "Enviar un código nuevo",
    verifyResent: "Un código nuevo va en camino. Revisa también tu carpeta de spam.",
    errorVerifyCodeFormat: "Escribe el código de 6 dígitos del correo.",
    rateThisGame: "Califica este juego",
    yourRating: "Tu calificación: {n}/5",
    referralCodeLabel: "Código de referido",
    referralCodePlaceholder: "Empieza a escribir el nombre de un jugador",
    referralNoMatch: "Ningún jugador de este feud tiene ese nombre.",
    errorReferralInvalid: "Ese código de referido no coincide con ningún jugador de este feud.",
    referralTitle: "Invita jugadores",
    referralBody: "Comparte tu código. Cuando un jugador que se una con él haga su primera recarga, recibirás el 50 % como crédito de Boosts gratis. Y por cada 10 jugadores que se unan con tu código, recibirás 5 $ de crédito de Boosts.",
    referralYourCode: "Tu código",
    referralCopyCode: "Copiar código",
    referralCopied: "¡Código copiado!",
    referralJoined: "Unidos con tu código: {count}",
    referralEarned: "Recompensas ganadas: {count}",
    noRatingsYet: "Aún sin calificaciones",
    ratingOne: "1 calificación",
    ratingMany: "{count} calificaciones",
    ratingAria: "Calificado con {avg} de 5",
    rateStar: "Calificar con {n} de 5",
    ratingThanks: "¡Gracias por calificar!",
    errorRatingFailed: "No se pudo guardar tu calificación. Inténtalo de nuevo.",
    profilePicture: "Foto de perfil",
    profilePictureIntro: "Se muestra junto a tu nombre de usuario en la clasificación y en los comentarios.",
    pickPhoto: "Elegir una foto",
    changePhoto: "Cambiar foto",
    removePhoto: "Quitar",
    skip: "Omitir",
    back: "Atrás",
    errorPhotoType: "Elige una imagen JPEG, PNG, WebP o GIF.",
    errorPhotoTooLarge: "Esa foto supera los 5 MB. Elige una más pequeña.",
    errorPhotoUpload: "No se pudo subir tu foto. Toca tu imagen para intentarlo de nuevo.",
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
    logOut: "Salir",
    leaderboard: "Clasificaci\u00f3n",
    railBeatToTake: "Supera {time} para quedar 1.\u00ba",
    railSetFirstTime: "Marca el primer tiempo",
    railPlay: "Jugar",
    railFinalStandings: "Clasificaci\u00f3n final",
    railNoTimesYet: "A\u00fan no hay tiempos. El primero en terminar queda 1.\u00ba.",
    railYourRank: "Vas n.\u00ba {rank} \u00b7 Mi inscripci\u00f3n",
    youSuffix: "(t\u00fa)",
    playNow: "Jugar ahora",
    myEntry: "Mi inscripci\u00f3n",
    playersLabel: "jugadores",
    pauseSlideshow: "Pausar presentaci\u00f3n",
    resumeSlideshow: "Reanudar presentaci\u00f3n",
    choosePhoto: "Elegir foto",
    openFullscreen: "Abrir en pantalla completa",
    playVideo: "Reproducir video",
    aboutThisItem: "Sobre este premio",
    includesHeading: "Qué incluye",
    readMore: "Leer m\u00e1s",
    showLess: "Ver menos",
    descriptionHeading: "Descripci\u00f3n",
    specificsHeading: "Caracter\u00edsticas",
    detailsCount: "{n} detalles",
    joinTitle: "\u00danete a este FEUD",
    similarTitle: "Feuds con premios similares",
    similarFallbackTitle: "Tambi\u00e9n te puede gustar",
    similarSubtitle: "Otros Feuds a los que puedes unirte ahora mismo.",
    totalEntries: "Entradas totales",
    loadingData: "Cargando datos...",
    noEntriesRecorded: "No hay entradas registradas",
    rank: "Posici\u00f3n",
    playerName: "Nombre del jugador",
    time: "Tiempo",
    anonymous: "An\u00f3nimo",
    copyright: "\u00a9 2026 Plataforma Feud. Todos los derechos reservados.",
    footerTerms: "Términos y condiciones",
    footerCopyright: "© {year} FEUD. Todos los derechos reservados.",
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
    geoBlockedTitle: "No disponible en tu país",
    geoBlockedBody: "Este Feud solo está abierto a jugadores de ciertos países, y {country} no es uno de ellos.",
    geoBlockedBodyNoCountry: "Este Feud solo está abierto a jugadores de ciertos países, y el tuyo no es uno de ellos.",
    geoBlockedCta: "Ver otros Feuds",
    hostSocialHeading: "Sigue a {host}",
    hostSocialWebsite: "Sitio web",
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
    itemFallback: "Prêmio",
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
    stepOneOfThree: "Etapa 1 de 3",
    stepTwoOfThree: "Etapa 2 de 3",
    stepThreeOfThree: "Etapa 3 de 3",
    verifyEmailTitle: "Confirme seu e-mail",
    verifyEmailIntro: "Enviamos um código de 6 dígitos para {email}. Digite-o abaixo. Ele expira em 15 minutos.",
    verifyCodeLabel: "Código de verificação",
    verifyCodeSubmit: "Confirmar",
    verifyResend: "Enviar um novo código",
    verifyResent: "Um novo código está a caminho. Verifique também a pasta de spam.",
    errorVerifyCodeFormat: "Digite o código de 6 dígitos do e-mail.",
    rateThisGame: "Avalie este jogo",
    yourRating: "Sua avaliação: {n}/5",
    referralCodeLabel: "Código de indicação",
    referralCodePlaceholder: "Comece a digitar o nome de um jogador",
    referralNoMatch: "Nenhum jogador deste feud tem esse nome.",
    errorReferralInvalid: "Esse código de indicação não corresponde a nenhum jogador deste feud.",
    referralTitle: "Convide jogadores",
    referralBody: "Compartilhe seu código. Quando um jogador que entrar com ele fizer a primeira recarga, você ganha 50% dela em crédito de Boosts grátis. E a cada 10 jogadores que entrarem com seu código, você ganha US$ 5 em crédito de Boosts.",
    referralYourCode: "Seu código",
    referralCopyCode: "Copiar código",
    referralCopied: "Código copiado!",
    referralJoined: "Entraram com seu código: {count}",
    referralEarned: "Recompensas ganhas: {count}",
    noRatingsYet: "Ainda sem avaliações",
    ratingOne: "1 avaliação",
    ratingMany: "{count} avaliações",
    ratingAria: "Avaliado em {avg} de 5",
    rateStar: "Avaliar com {n} de 5",
    ratingThanks: "Obrigado pela avaliação!",
    errorRatingFailed: "Não foi possível salvar sua avaliação. Tente novamente.",
    profilePicture: "Foto de perfil",
    profilePictureIntro: "Exibida ao lado do seu nome de usuário no ranking e nos comentários.",
    pickPhoto: "Escolher uma foto",
    changePhoto: "Trocar foto",
    removePhoto: "Remover",
    skip: "Pular",
    back: "Voltar",
    errorPhotoType: "Escolha uma imagem JPEG, PNG, WebP ou GIF.",
    errorPhotoTooLarge: "Essa foto tem mais de 5 MB. Escolha uma menor.",
    errorPhotoUpload: "Não foi possível enviar sua foto. Toque na sua imagem para tentar novamente.",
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
    railBeatToTake: "Supere {time} para ficar em 1.\u00ba",
    railSetFirstTime: "Marque o primeiro tempo",
    railPlay: "Jogar",
    railFinalStandings: "Classifica\u00e7\u00e3o final",
    railNoTimesYet: "Ainda n\u00e3o h\u00e1 tempos. Quem terminar primeiro fica em 1.\u00ba.",
    railYourRank: "Voc\u00ea est\u00e1 em {rank}.\u00ba \u00b7 Minha inscri\u00e7\u00e3o",
    youSuffix: "(voc\u00ea)",
    playNow: "Jogar agora",
    myEntry: "Minha inscri\u00e7\u00e3o",
    playersLabel: "jogadores",
    pauseSlideshow: "Pausar apresenta\u00e7\u00e3o",
    resumeSlideshow: "Retomar apresenta\u00e7\u00e3o",
    choosePhoto: "Escolher foto",
    openFullscreen: "Abrir em tela cheia",
    playVideo: "Reproduzir v\u00eddeo",
    aboutThisItem: "Sobre este prêmio",
    includesHeading: "O que está incluído",
    readMore: "Ler mais",
    showLess: "Ver menos",
    descriptionHeading: "Descri\u00e7\u00e3o",
    specificsHeading: "Especifica\u00e7\u00f5es",
    detailsCount: "{n} detalhes",
    joinTitle: "Participe deste FEUD",
    similarTitle: "Feuds com prêmios semelhantes",
    similarFallbackTitle: "Voc\u00ea tamb\u00e9m pode gostar",
    similarSubtitle: "Outros Feuds em que voc\u00ea pode entrar agora.",
    totalEntries: "Total de entradas",
    loadingData: "Carregando dados...",
    noEntriesRecorded: "Nenhuma entrada registrada",
    rank: "Posi\u00e7\u00e3o",
    playerName: "Nome do jogador",
    time: "Tempo",
    anonymous: "An\u00f4nimo",
    copyright: "\u00a9 2026 Plataforma Feud. Todos os direitos reservados.",
    footerTerms: "Termos e condições",
    footerCopyright: "© {year} FEUD. Todos os direitos reservados.",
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
    geoBlockedTitle: "Indisponível no seu país",
    geoBlockedBody: "Este Feud está aberto apenas a jogadores de certos países, e {country} não é um deles.",
    geoBlockedBodyNoCountry: "Este Feud está aberto apenas a jogadores de certos países, e o seu não é um deles.",
    geoBlockedCta: "Ver outros Feuds",
    hostSocialHeading: "Siga {host}",
    hostSocialWebsite: "Site",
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
    itemFallback: "Preis",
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
    stepOneOfThree: "Schritt 1 von 3",
    stepTwoOfThree: "Schritt 2 von 3",
    stepThreeOfThree: "Schritt 3 von 3",
    verifyEmailTitle: "Bestätige deine E-Mail",
    verifyEmailIntro: "Wir haben einen 6-stelligen Code an {email} gesendet. Gib ihn unten ein. Er läuft in 15 Minuten ab.",
    verifyCodeLabel: "Bestätigungscode",
    verifyCodeSubmit: "Bestätigen",
    verifyResend: "Neuen Code senden",
    verifyResent: "Ein neuer Code ist unterwegs. Sieh auch im Spam-Ordner nach.",
    errorVerifyCodeFormat: "Gib den 6-stelligen Code aus der E-Mail ein.",
    rateThisGame: "Bewerte dieses Spiel",
    yourRating: "Deine Bewertung: {n}/5",
    referralCodeLabel: "Empfehlungscode",
    referralCodePlaceholder: "Gib den Namen eines Spielers ein",
    referralNoMatch: "In diesem Feud gibt es keinen Spieler mit diesem Namen.",
    errorReferralInvalid: "Dieser Empfehlungscode passt zu keinem Spieler in diesem Feud.",
    referralTitle: "Spieler einladen",
    referralBody: "Teile deinen Code. Wenn ein Spieler, der sich damit anmeldet, zum ersten Mal Guthaben auflädt, bekommst du 50 % davon als kostenloses Boost-Guthaben. Und für je 10 Spieler, die sich mit deinem Code anmelden, bekommst du 5 $ Boost-Guthaben.",
    referralYourCode: "Dein Code",
    referralCopyCode: "Code kopieren",
    referralCopied: "Code kopiert!",
    referralJoined: "Mit deinem Code beigetreten: {count}",
    referralEarned: "Verdiente Belohnungen: {count}",
    noRatingsYet: "Noch keine Bewertungen",
    ratingOne: "1 Bewertung",
    ratingMany: "{count} Bewertungen",
    ratingAria: "Bewertet mit {avg} von 5",
    rateStar: "Mit {n} von 5 bewerten",
    ratingThanks: "Danke für deine Bewertung!",
    errorRatingFailed: "Deine Bewertung konnte nicht gespeichert werden. Bitte versuche es erneut.",
    profilePicture: "Profilbild",
    profilePictureIntro: "Wird neben deinem Benutzernamen in der Rangliste und in den Kommentaren angezeigt.",
    pickPhoto: "Foto auswählen",
    changePhoto: "Foto ändern",
    removePhoto: "Entfernen",
    skip: "Überspringen",
    back: "Zurück",
    errorPhotoType: "Bitte wähle ein JPEG-, PNG-, WebP- oder GIF-Bild.",
    errorPhotoTooLarge: "Dieses Foto ist größer als 5 MB. Bitte wähle ein kleineres.",
    errorPhotoUpload: "Dein Foto konnte nicht hochgeladen werden. Tippe auf dein Bild, um es erneut zu versuchen.",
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
    logOut: "Verlassen",
    leaderboard: "Bestenliste",
    railBeatToTake: "Schlage {time} f\u00fcr Platz 1",
    railSetFirstTime: "Setze die erste Zeit",
    railPlay: "Spielen",
    railFinalStandings: "Endstand",
    railNoTimesYet: "Noch keine Zeiten. Wer zuerst ins Ziel kommt, holt Platz 1.",
    railYourRank: "Du bist #{rank} \u00b7 Meine Teilnahme",
    youSuffix: "(du)",
    playNow: "Jetzt spielen",
    myEntry: "Meine Teilnahme",
    playersLabel: "Spieler",
    pauseSlideshow: "Diashow pausieren",
    resumeSlideshow: "Diashow fortsetzen",
    choosePhoto: "Foto w\u00e4hlen",
    openFullscreen: "Im Vollbild \u00f6ffnen",
    playVideo: "Video abspielen",
    aboutThisItem: "\u00dcber diesen Preis",
    includesHeading: "Im Preis enthalten",
    readMore: "Mehr lesen",
    showLess: "Weniger anzeigen",
    descriptionHeading: "Beschreibung",
    specificsHeading: "Artikelmerkmale",
    detailsCount: "{n} Details",
    joinTitle: "Diesem FEUD beitreten",
    similarTitle: "Feuds mit \u00e4hnlichen Preisen",
    similarFallbackTitle: "Das k\u00f6nnte dir auch gefallen",
    similarSubtitle: "Weitere Feuds, denen du jetzt beitreten kannst.",
    totalEntries: "Gesamteintr\u00e4ge",
    loadingData: "Daten werden geladen...",
    noEntriesRecorded: "Keine Eintr\u00e4ge vorhanden",
    rank: "Rang",
    playerName: "Spielername",
    time: "Zeit",
    anonymous: "Anonym",
    copyright: "\u00a9 2026 Feud-Plattform. Alle Rechte vorbehalten.",
    footerTerms: "Nutzungsbedingungen",
    footerCopyright: "© {year} FEUD. Alle Rechte vorbehalten.",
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
    geoBlockedTitle: "In deinem Land nicht verfügbar",
    geoBlockedBody: "Dieses Feud ist nur für Spieler aus bestimmten Ländern offen, und {country} gehört nicht dazu.",
    geoBlockedBodyNoCountry: "Dieses Feud ist nur für Spieler aus bestimmten Ländern offen, und dein Land gehört nicht dazu.",
    geoBlockedCta: "Andere Feuds ansehen",
    hostSocialHeading: "{host} folgen",
    hostSocialWebsite: "Website",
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
    itemFallback: "Premio",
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
    stepOneOfThree: "Passo 1 di 3",
    stepTwoOfThree: "Passo 2 di 3",
    stepThreeOfThree: "Passo 3 di 3",
    verifyEmailTitle: "Conferma la tua email",
    verifyEmailIntro: "Abbiamo inviato un codice di 6 cifre a {email}. Inseriscilo qui sotto. Scade tra 15 minuti.",
    verifyCodeLabel: "Codice di verifica",
    verifyCodeSubmit: "Conferma",
    verifyResend: "Invia un nuovo codice",
    verifyResent: "Un nuovo codice è in arrivo. Controlla anche la cartella spam.",
    errorVerifyCodeFormat: "Inserisci il codice di 6 cifre ricevuto via email.",
    rateThisGame: "Valuta questo gioco",
    yourRating: "La tua valutazione: {n}/5",
    referralCodeLabel: "Codice invito",
    referralCodePlaceholder: "Inizia a digitare il nome di un giocatore",
    referralNoMatch: "Nessun giocatore di questo feud ha questo nome.",
    errorReferralInvalid: "Questo codice invito non corrisponde a nessun giocatore di questo feud.",
    referralTitle: "Invita giocatori",
    referralBody: "Condividi il tuo codice. Quando un giocatore che si iscrive con esso fa la sua prima ricarica, ricevi il 50% in credito Boost gratuito. E ogni 10 giocatori che si iscrivono con il tuo codice, ricevi 5 $ di credito Boost.",
    referralYourCode: "Il tuo codice",
    referralCopyCode: "Copia codice",
    referralCopied: "Codice copiato!",
    referralJoined: "Iscritti con il tuo codice: {count}",
    referralEarned: "Ricompense ottenute: {count}",
    noRatingsYet: "Ancora nessuna valutazione",
    ratingOne: "1 valutazione",
    ratingMany: "{count} valutazioni",
    ratingAria: "Valutato {avg} su 5",
    rateStar: "Valuta {n} su 5",
    ratingThanks: "Grazie per la valutazione!",
    errorRatingFailed: "Impossibile salvare la tua valutazione. Riprova.",
    profilePicture: "Foto profilo",
    profilePictureIntro: "Mostrata accanto al tuo username nella classifica e nei commenti.",
    pickPhoto: "Scegli una foto",
    changePhoto: "Cambia foto",
    removePhoto: "Rimuovi",
    skip: "Salta",
    back: "Indietro",
    errorPhotoType: "Scegli un'immagine JPEG, PNG, WebP o GIF.",
    errorPhotoTooLarge: "Questa foto supera i 5 MB. Scegline una più piccola.",
    errorPhotoUpload: "Non è stato possibile caricare la tua foto. Tocca la tua immagine per riprovare.",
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
    railBeatToTake: "Batti {time} per il 1\u00b0 posto",
    railSetFirstTime: "Segna il primo tempo",
    railPlay: "Gioca",
    railFinalStandings: "Classifica finale",
    railNoTimesYet: "Ancora nessun tempo. Chi finisce per primo prende il 1\u00b0 posto.",
    railYourRank: "Sei n. {rank} \u00b7 La mia iscrizione",
    youSuffix: "(tu)",
    playNow: "Gioca ora",
    myEntry: "La mia iscrizione",
    playersLabel: "giocatori",
    pauseSlideshow: "Metti in pausa la presentazione",
    resumeSlideshow: "Riprendi la presentazione",
    choosePhoto: "Scegli foto",
    openFullscreen: "Apri a schermo intero",
    playVideo: "Riproduci video",
    aboutThisItem: "Informazioni sul premio",
    includesHeading: "Cosa include",
    readMore: "Leggi di pi\u00f9",
    showLess: "Mostra meno",
    descriptionHeading: "Descrizione",
    specificsHeading: "Caratteristiche",
    detailsCount: "{n} dettagli",
    joinTitle: "Partecipa a questo FEUD",
    similarTitle: "Feud con premi simili",
    similarFallbackTitle: "Potrebbe piacerti anche",
    similarSubtitle: "Altri Feud a cui puoi partecipare subito.",
    totalEntries: "Totale iscrizioni",
    loadingData: "Caricamento dati...",
    noEntriesRecorded: "Nessun risultato registrato",
    rank: "Posizione",
    playerName: "Nome giocatore",
    time: "Tempo",
    anonymous: "Anonimo",
    copyright: "\u00a9 2026 Piattaforma Feud. Tutti i diritti riservati.",
    footerTerms: "Termini e condizioni",
    footerCopyright: "© {year} FEUD. Tutti i diritti riservati.",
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
    geoBlockedTitle: "Non disponibile nel tuo paese",
    geoBlockedBody: "Questo Feud è aperto solo ai giocatori di alcuni paesi, e {country} non è tra questi.",
    geoBlockedBodyNoCountry: "Questo Feud è aperto solo ai giocatori di alcuni paesi, e il tuo non è tra questi.",
    geoBlockedCta: "Scopri altri Feud",
    hostSocialHeading: "Segui {host}",
    hostSocialWebsite: "Sito web",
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
    itemFallback: "\u5956\u54c1",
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
    stepOneOfThree: "第 1 步，共 3 步",
    stepTwoOfThree: "第 2 步，共 3 步",
    stepThreeOfThree: "第 3 步，共 3 步",
    verifyEmailTitle: "确认你的邮箱",
    verifyEmailIntro: "我们已向 {email} 发送了 6 位验证码。请在下方输入，15 分钟内有效。",
    verifyCodeLabel: "验证码",
    verifyCodeSubmit: "确认",
    verifyResend: "发送新验证码",
    verifyResent: "新验证码已发送，也请检查垃圾邮件文件夹。",
    errorVerifyCodeFormat: "请输入邮件中的 6 位验证码。",
    rateThisGame: "为这款游戏评分",
    yourRating: "你的评分：{n}/5",
    referralCodeLabel: "邀请码",
    referralCodePlaceholder: "输入玩家名称",
    referralNoMatch: "此 Feud 中没有该名称的玩家。",
    errorReferralInvalid: "该邀请码与此 Feud 中的任何玩家都不匹配。",
    referralTitle: "邀请玩家",
    referralBody: "分享你的邀请码。使用它加入的玩家首次充值时，你将获得其金额 50% 的免费 Boost 余额。每有 10 名玩家使用你的邀请码加入，你还将获得 5 美元的 Boost 余额。",
    referralYourCode: "你的邀请码",
    referralCopyCode: "复制邀请码",
    referralCopied: "邀请码已复制！",
    referralJoined: "使用你的邀请码加入：{count}",
    referralEarned: "已获得奖励：{count}",
    noRatingsYet: "暂无评分",
    ratingOne: "1 个评分",
    ratingMany: "{count} 个评分",
    ratingAria: "评分 {avg}/5",
    rateStar: "评 {n} 星（满分 5 星）",
    ratingThanks: "感谢你的评分！",
    errorRatingFailed: "无法保存你的评分，请重试。",
    profilePicture: "头像",
    profilePictureIntro: "显示在排行榜和评论中你的用户名旁边。",
    pickPhoto: "选择照片",
    changePhoto: "更换照片",
    removePhoto: "移除",
    skip: "跳过",
    back: "返回",
    errorPhotoType: "请选择 JPEG、PNG、WebP 或 GIF 图片。",
    errorPhotoTooLarge: "这张照片超过 5 MB，请选择更小的照片。",
    errorPhotoUpload: "你的照片上传失败。点击你的头像重试。",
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
    logOut: "\u9000\u51fa",
    leaderboard: "\u6392\u884c\u699c",
    railBeatToTake: "\u8d85\u8fc7 {time} \u5373\u53ef\u767b\u4e0a\u7b2c 1 \u540d",
    railSetFirstTime: "\u521b\u4e0b\u7b2c\u4e00\u4e2a\u6210\u7ee9",
    railPlay: "\u5f00\u73a9",
    railFinalStandings: "\u6700\u7ec8\u6392\u540d",
    railNoTimesYet: "\u6682\u65e0\u6210\u7ee9\u3002\u7b2c\u4e00\u4e2a\u5b8c\u6210\u7684\u73a9\u5bb6\u5c06\u6392\u540d\u7b2c 1\u3002",
    railYourRank: "\u4f60\u6392\u540d\u7b2c {rank} \u00b7 \u6211\u7684\u62a5\u540d",
    youSuffix: "\uff08\u4f60\uff09",
    playNow: "\u7acb\u5373\u5f00\u73a9",
    myEntry: "\u6211\u7684\u62a5\u540d",
    playersLabel: "\u540d\u73a9\u5bb6",
    pauseSlideshow: "\u6682\u505c\u8f6e\u64ad",
    resumeSlideshow: "\u7ee7\u7eed\u8f6e\u64ad",
    choosePhoto: "\u9009\u62e9\u7167\u7247",
    openFullscreen: "\u5168\u5c4f\u67e5\u770b",
    playVideo: "\u64ad\u653e\u89c6\u9891",
    aboutThisItem: "\u5173\u4e8e\u6b64\u5956\u54c1",
    includesHeading: "奖品包含",
    readMore: "\u5c55\u5f00\u9605\u8bfb",
    showLess: "\u6536\u8d77",
    descriptionHeading: "\u63cf\u8ff0",
    specificsHeading: "\u5956\u54c1\u8be6\u60c5",
    detailsCount: "{n} \u9879\u8be6\u60c5",
    joinTitle: "\u52a0\u5165\u6b64 FEUD",
    similarTitle: "\u7c7b\u4f3c\u5956\u54c1\u7684 Feud",
    similarFallbackTitle: "\u4f60\u53ef\u80fd\u4e5f\u4f1a\u559c\u6b22",
    similarSubtitle: "\u4f60\u73b0\u5728\u5c31\u53ef\u4ee5\u52a0\u5165\u7684\u5176\u4ed6 Feud\u3002",
    totalEntries: "\u603b\u53c2\u8d5b\u6570",
    loadingData: "\u6b63\u5728\u52a0\u8f7d\u6570\u636e...",
    noEntriesRecorded: "\u6682\u65e0\u8bb0\u5f55",
    rank: "\u6392\u540d",
    playerName: "\u73a9\u5bb6\u540d",
    time: "\u65f6\u95f4",
    anonymous: "\u533f\u540d",
    copyright: "\u00a9 2026 Feud Platform. \u4fdd\u7559\u6240\u6709\u6743\u5229\u3002",
    footerTerms: "条款与条件",
    footerCopyright: "© {year} FEUD. 保留所有权利。",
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
    geoBlockedTitle: "在你所在的国家/地区不可用",
    geoBlockedBody: "此 Feud 仅向特定国家/地区的玩家开放，{country}不在其中。",
    geoBlockedBodyNoCountry: "此 Feud 仅向特定国家/地区的玩家开放，你所在的国家/地区不在其中。",
    geoBlockedCta: "浏览其他 Feud",
    hostSocialHeading: "关注 {host}",
    hostSocialWebsite: "网站",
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
    itemFallback: "\u8cde\u54c1",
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
    stepOneOfThree: "ステップ 1 / 3",
    stepTwoOfThree: "ステップ 2 / 3",
    stepThreeOfThree: "ステップ 3 / 3",
    verifyEmailTitle: "メールアドレスを確認",
    verifyEmailIntro: "{email} に 6 桁のコードを送信しました。下に入力してください。有効期限は 15 分です。",
    verifyCodeLabel: "確認コード",
    verifyCodeSubmit: "確認する",
    verifyResend: "新しいコードを送信",
    verifyResent: "新しいコードを送信しました。迷惑メールフォルダも確認してください。",
    errorVerifyCodeFormat: "メールに記載された 6 桁のコードを入力してください。",
    rateThisGame: "このゲームを評価",
    yourRating: "あなたの評価：{n}/5",
    referralCodeLabel: "招待コード",
    referralCodePlaceholder: "プレイヤー名を入力してください",
    referralNoMatch: "この Feud にその名前のプレイヤーはいません。",
    errorReferralInvalid: "この招待コードはこの Feud のどのプレイヤーとも一致しません。",
    referralTitle: "プレイヤーを招待",
    referralBody: "コードを共有しましょう。そのコードで参加したプレイヤーが初めてチャージすると、その 50% が無料の Boost クレジットとしてもらえます。さらに、あなたのコードで 10 人参加するごとに 5 ドル分の Boost クレジットがもらえます。",
    referralYourCode: "あなたのコード",
    referralCopyCode: "コードをコピー",
    referralCopied: "コードをコピーしました！",
    referralJoined: "あなたのコードで参加：{count}",
    referralEarned: "獲得した報酬：{count}",
    noRatingsYet: "まだ評価はありません",
    ratingOne: "評価 1 件",
    ratingMany: "評価 {count} 件",
    ratingAria: "5 段階中 {avg}",
    rateStar: "5 段階中 {n} で評価",
    ratingThanks: "評価ありがとうございます！",
    errorRatingFailed: "評価を保存できませんでした。もう一度お試しください。",
    profilePicture: "プロフィール写真",
    profilePictureIntro: "ランキングとコメントでユーザー名の横に表示されます。",
    pickPhoto: "写真を選ぶ",
    changePhoto: "写真を変更",
    removePhoto: "削除",
    skip: "スキップ",
    back: "戻る",
    errorPhotoType: "JPEG、PNG、WebP、GIF のいずれかの画像を選んでください。",
    errorPhotoTooLarge: "この写真は 5 MB を超えています。もっと小さい写真を選んでください。",
    errorPhotoUpload: "写真をアップロードできませんでした。画像をタップしてもう一度お試しください。",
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
    logOut: "\u9000\u51fa",
    leaderboard: "\u30ea\u30fc\u30c0\u30fc\u30dc\u30fc\u30c9",
    railBeatToTake: "{time} \u3092\u8d85\u3048\u30661\u4f4d\u3092\u7372\u5f97",
    railSetFirstTime: "\u6700\u521d\u306e\u30bf\u30a4\u30e0\u3092\u8a18\u9332\u3057\u3088\u3046",
    railPlay: "\u30d7\u30ec\u30a4",
    railFinalStandings: "\u6700\u7d42\u9806\u4f4d",
    railNoTimesYet: "\u307e\u3060\u30bf\u30a4\u30e0\u304c\u3042\u308a\u307e\u305b\u3093\u3002\u6700\u521d\u306b\u30b4\u30fc\u30eb\u3057\u305f\u4eba\u304c1\u4f4d\u3067\u3059\u3002",
    railYourRank: "\u73fe\u5728{rank}\u4f4d \u00b7 \u30de\u30a4\u30a8\u30f3\u30c8\u30ea\u30fc",
    youSuffix: "\uff08\u3042\u306a\u305f\uff09",
    playNow: "\u4eca\u3059\u3050\u30d7\u30ec\u30a4",
    myEntry: "\u30de\u30a4\u30a8\u30f3\u30c8\u30ea\u30fc",
    playersLabel: "\u4eba\u306e\u30d7\u30ec\u30a4\u30e4\u30fc",
    pauseSlideshow: "\u30b9\u30e9\u30a4\u30c9\u30b7\u30e7\u30fc\u3092\u4e00\u6642\u505c\u6b62",
    resumeSlideshow: "\u30b9\u30e9\u30a4\u30c9\u30b7\u30e7\u30fc\u3092\u518d\u958b",
    choosePhoto: "\u5199\u771f\u3092\u9078\u3076",
    openFullscreen: "\u5168\u753b\u9762\u3067\u958b\u304f",
    playVideo: "\u52d5\u753b\u3092\u518d\u751f",
    aboutThisItem: "\u3053\u306e\u8cde\u54c1\u306b\u3064\u3044\u3066",
    includesHeading: "賞品の内容",
    readMore: "\u7d9a\u304d\u3092\u8aad\u3080",
    showLess: "\u9589\u3058\u308b",
    descriptionHeading: "\u8aac\u660e",
    specificsHeading: "\u8cde\u54c1\u8a73\u7d30",
    detailsCount: "{n}\u4ef6\u306e\u8a73\u7d30",
    joinTitle: "\u3053\u306eFEUD\u306b\u53c2\u52a0",
    similarTitle: "\u4f3c\u305f\u8cde\u54c1\u306eFeud",
    similarFallbackTitle: "\u3053\u3061\u3089\u3082\u304a\u3059\u3059\u3081",
    similarSubtitle: "\u4eca\u3059\u3050\u53c2\u52a0\u3067\u304d\u308b\u4ed6\u306eFeud\u3002",
    totalEntries: "\u53c2\u52a0\u7dcf\u6570",
    loadingData: "\u30c7\u30fc\u30bf\u3092\u8aad\u307f\u8fbc\u307f\u4e2d...",
    noEntriesRecorded: "\u307e\u3060\u8a18\u9332\u304c\u3042\u308a\u307e\u305b\u3093",
    rank: "\u9806\u4f4d",
    playerName: "\u30d7\u30ec\u30a4\u30e4\u30fc\u540d",
    time: "\u30bf\u30a4\u30e0",
    anonymous: "\u533f\u540d",
    copyright: "\u00a9 2026 Feud Platform. All rights reserved.",
    footerTerms: "利用規約",
    footerCopyright: "© {year} FEUD. 無断転載を禁じます。",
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
    geoBlockedTitle: "お住まいの国では利用できません",
    geoBlockedBody: "この Feud は特定の国のプレイヤーのみが参加でき、{country}は対象外です。",
    geoBlockedBodyNoCountry: "この Feud は特定の国のプレイヤーのみが参加でき、お住まいの国は対象外です。",
    geoBlockedCta: "ほかの Feud を見る",
    hostSocialHeading: "{host} をフォロー",
    hostSocialWebsite: "ウェブサイト",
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
  ar: {
    ended: "انتهت",
    endsIn: "تنتهي خلال:",
    officialEvent: "فعالية رسمية",
    publicEvent: "عامة",
    privateEvent: "خاصة",
    live: "مباشر",
    noVisuals: "لا توجد صور",
    host: "المضيف",
    seeMore: "عرض المزيد",
    verifiedSeller: "موثّق",
    theEvent: "الفعالية",
    feudId: "معرّف الـ Feud",
    readFullDetails: "اقرأ التفاصيل كاملة",
    next: "التالي",
    itemFallback: "الجائزة",
    itemSpecWinnersLabel: "الفائزون",
    winningPositionTooltip: "في مركز فائز حاليًا",
    enterCompetition: "ادخل المنافسة",
    secureEntryHint: "دخول آمن • وصول فوري",
    activeChallenge: "تحدٍّ نشط",
    gameCredit: "من {name}",
    challengeFallback: "التحدي",
    challengeDescriptionFallback: "تجاوز حدودك. تغلّب على الوقت. اربح الجائزة.",
    startAttempt: "ابدأ المحاولة",
    registrationRequired: "التسجيل مطلوب",
    howToPlay: "طريقة اللعب",
    howItWorksTitle: "كيف تعمل",
    howItWorksBody1: "سجّل أدناه في هذا الـ Feud، ثم العب اللعبة بقدر ما تشاء قبل انتهاء العد التنازلي — الأمر مجاني تمامًا، وكل محاولة مكتملة تُحتسب: آخر وقت لك هو وقتك في لوحة الصدارة، لذا قد تُنزلك محاولة أبطأ في الترتيب. تقدّم بعض الألعاب معززات، وهي مزايا مؤقتة داخل اللعبة تحصل عليها مجانًا كل 72 ساعة، أو يمكنك شراؤها فورًا بدل الانتظار — لكن المعزز لا يسجّل وقتًا نيابةً عنك، فعليك أن تُكمل المحاولة بنفسك. عندما يصل المؤقت إلى الصفر، يفوز بالجائزة صاحب أسرع وقت في لوحة الصدارة. لا رسوم دخول ولا سحب عشوائي: الفائز ببساطة هو اللاعب الأمهر.",
    howItWorksBody2: "إذا كنت صاحب أسرع وقت في لوحة الصدارة عند انتهاء الـ Feud، تتم مشاركة بيانات تسجيلك مع المضيف ليتواصل معك ويرتّب توصيل الجائزة. المضيف هو الشخص الوحيد الذي يتلقى هذه المعلومات، وفقط إذا فزت.",
    howItWorksBody3: "تُحفظ معلوماتك الشخصية فقط طوال المدة اللازمة لإدارة هذا الـ Feud وترتيب التوصيل، ثم تُحذف تلقائيًا بعد ذلك. راجع {privacyLink} لمعرفة كل التفاصيل حول كيفية التعامل مع بياناتك.",
    privacyPolicyLinkLabel: "سياسة الخصوصية",
    registrationIntro: "احجز مكانك في المنافسة. جميع المشاركات موثّقة وتخضع للمراقبة لضمان اللعب النظيف.",
    benefits: [
      { title: "لعب نظيف موثّق", desc: "مراقبة مكافحة الغش مفعّلة" },
      { title: "تصنيف عالمي", desc: "تحديثات فورية للوحة الصدارة" },
      { title: "تسجيل مجاني", desc: "سجّل فورًا بدون أي رسوم أو تكاليف خفية" },
      { title: "تجارب لعب مجانية بلا حدود", desc: "تدرّب بقدر ما تشاء في وضع التجربة المجانية" },
    ],
    status: "الحالة",
    playerDetails: "بيانات اللاعب",
    active: "نشط",
    stepOneOfThree: "الخطوة 1 من 3",
    stepTwoOfThree: "الخطوة 2 من 3",
    stepThreeOfThree: "الخطوة 3 من 3",
    verifyEmailTitle: "أكّد بريدك الإلكتروني",
    verifyEmailIntro: "أرسلنا رمزًا من 6 أرقام إلى {email}. أدخله أدناه. تنتهي صلاحيته خلال 15 دقيقة.",
    verifyCodeLabel: "رمز التحقق",
    verifyCodeSubmit: "تأكيد",
    verifyResend: "أرسل رمزًا جديدًا",
    verifyResent: "رمز جديد في الطريق إليك. تحقّق من مجلد الرسائل غير المرغوب فيها أيضًا.",
    errorVerifyCodeFormat: "أدخل الرمز المكوّن من 6 أرقام الموجود في البريد.",
    rateThisGame: "قيّم هذه اللعبة",
    yourRating: "تقييمك {n}/5",
    referralCodeLabel: "رمز الإحالة",
    referralCodePlaceholder: "ابدأ بكتابة اسم لاعب",
    referralNoMatch: "لا يوجد لاعب بهذا الاسم في هذا الـ Feud.",
    errorReferralInvalid: "رمز الإحالة هذا لا يطابق أي لاعب في هذا الـ Feud.",
    referralTitle: "ادعُ لاعبين",
    referralBody: "شارك رمزك. عندما يشحن لاعب انضم برمزك رصيده لأول مرة، تحصل على 50% منه رصيدًا مجانيًا للمعززات. ولكل 10 لاعبين ينضمون برمزك، تحصل على 5 دولارات رصيدًا للمعززات.",
    referralYourCode: "رمزك",
    referralCopyCode: "انسخ الرمز",
    referralCopied: "تم نسخ الرمز!",
    referralJoined: "انضموا برمزك: {count}",
    referralEarned: "المكافآت المكتسبة: {count}",
    noRatingsYet: "لا توجد تقييمات بعد",
    ratingOne: "تقييم واحد",
    ratingMany: "{count} تقييمات",
    ratingAria: "التقييم {avg} من 5",
    rateStar: "قيّم بـ {n} من 5",
    ratingThanks: "شكرًا على تقييمك!",
    errorRatingFailed: "تعذّر حفظ تقييمك. يُرجى المحاولة مرة أخرى.",
    profilePicture: "صورة الملف الشخصي",
    profilePictureIntro: "تظهر بجانب اسم المستخدم في لوحة الصدارة وفي التعليقات.",
    pickPhoto: "اختر صورة",
    changePhoto: "غيّر الصورة",
    removePhoto: "إزالة",
    skip: "تخطَّ",
    back: "رجوع",
    errorPhotoType: "يُرجى اختيار صورة بصيغة JPEG أو PNG أو WebP أو GIF.",
    errorPhotoTooLarge: "حجم هذه الصورة أكبر من 5 ميغابايت. يُرجى اختيار صورة أصغر.",
    errorPhotoUpload: "تعذّر رفع صورتك. اضغط على صورتك للمحاولة مرة أخرى.",
    registerNewPlayer: "تسجيل لاعب جديد",
    alreadyRegistered: "مسجّل بالفعل؟",
    orDivider: "أو",
    googleCompleteTitle: "أكمل تسجيلك",
    googleSignedInAs: "سجّلت الدخول عبر Google باسم {email}",
    googleCompleteIntro: "اختر اسم مستخدم وأدخل رقم هاتفك لإتمام التسجيل. سيُطلب منك ذلك مرة واحدة فقط.",
    completeRegistration: "إتمام التسجيل",
    errorEnterUsername: "يُرجى اختيار اسم مستخدم.",
    errorEnterPhone: "يُرجى إدخال رقم هاتفك.",
    errorGoogleFailed: "فشل تسجيل الدخول عبر Google. يُرجى المحاولة مرة أخرى.",
    yourEmail: "بريدك الإلكتروني",
    password: "كلمة المرور",
    accessEntry: "الدخول إلى مشاركتي",
    checking: "جارٍ التحقق...",
    forgotPassword: "نسيت كلمة المرور؟",
    fullName: "الاسم الكامل",
    email: "البريد الإلكتروني",
    username: "اسم المستخدم",
    address: "العنوان",
    addressHelp: "العنوان مطلوب للتوصيل.",
    code: "الرمز",
    phone: "الهاتف",
    processing: "جارٍ المعالجة...",
    register: "تسجيل",
    youAreRegistered: "أنت مسجّل",
    welcomeUser: "أهلًا، {username}.",
    yourBestScore: "وقتك في لوحة الصدارة",
    logOut: "خروج",
    leaderboard: "لوحة الصدارة",
    railBeatToTake: "تغلّب على {time} لتصبح الأول",
    railSetFirstTime: "سجّل أول وقت",
    railPlay: "العب",
    railFinalStandings: "الترتيب النهائي",
    railNoTimesYet: "لا توجد أوقات بعد. أول من يُنهي يحتل المركز الأول.",
    railYourRank: "أنت رقم {rank} · مشاركتي",
    youSuffix: "(أنت)",
    playNow: "العب الآن",
    myEntry: "مشاركتي",
    playersLabel: "لاعبين",
    pauseSlideshow: "إيقاف العرض مؤقتًا",
    resumeSlideshow: "تشغيل العرض",
    choosePhoto: "اختر صورة",
    openFullscreen: "فتح بملء الشاشة",
    playVideo: "تشغيل الفيديو",
    aboutThisItem: "عن هذه الجائزة",
    includesHeading: "ما الذي تتضمنه",
    readMore: "اقرأ المزيد",
    showLess: "عرض أقل",
    fromHost: "{host}",
    descriptionHeading: "الوصف",
    specificsHeading: "تفاصيل الجائزة",
    detailsCount: "{n} تفاصيل",
    joinTitle: "انضم إلى هذا الـ FEUD",
    similarTitle: "Feuds بجوائز مشابهة",
    similarSubtitle: "Feuds أخرى يمكنك الانضمام إليها الآن.",
    similarFallbackTitle: "قد يعجبك أيضًا",
    totalEntries: "إجمالي المشاركات",
    loadingData: "جارٍ تحميل البيانات...",
    noEntriesRecorded: "لا توجد مشاركات مسجّلة",
    rank: "الترتيب",
    playerName: "اسم اللاعب",
    time: "الوقت",
    anonymous: "مجهول",
    copyright: "© 2026 منصة Feud. جميع الحقوق محفوظة.",
    footerTerms: "الشروط والأحكام",
    footerCopyright: "© {year} FEUD. جميع الحقوق محفوظة.",
    aboutHost: "عن {host}",
    instructions: "التعليمات",
    gameFallback: "اللعبة",
    gameLoading: "جارٍ تحميل اللعبة...",
    noInstructions: "لا تتوفر تعليمات لهذه اللعبة بعد.",
    important: "مهم",
    warningBody: "لا تُغلق نافذة اللعبة حتى تُنهي اللعبة بالكامل، وإلا ستفقد محاولتك.",
    warningBodyBoosts: "يمكنك استخدام معزز واحد فقط من كل نوع في كل محاولة.",
    understandStartAttempt: "فهمت، ابدأ المحاولة",
    restart: "إعادة البدء",
    exitGame: "الخروج من اللعبة",
    exitGameQuestion: "الخروج من اللعبة؟",
    boostLabel: "معزز",
    boostSectionTitle: "المعززات",
    boostComingSoonTitle: "المعززات قادمة قريبًا",
    boostComingSoonBody: "المعززات غير متاحة بعد، فلا يمكن لأحد شراؤها أو استخدامها. كل محاولة في هذا الـ Feud تُحسم بالمهارة وحدها.",
    boostComingSoonCta: "قريبًا",
    boostComboGetCta: "احصل على {count} من كلٍّ منهما",
    boostComboFallbackName: "مجموعة المعززات",
    boostBrowseMore: "تصفّح المزيد من المعززات",
    boostPickerTitle: "اختر معززاتك الـ {count}",
    boostPickerIntro: "اختياراتك الـ {count} هي المعززات التي يمكنك استخدامها في محاولاتك، وهي التي تُعيد مجموعتك تعبئتها. يأتي كل معزز مع 2 مجانًا. بعد أن تستخدمها كلها، يُعاد تعبئته إلى 2 خلال 72 ساعة.",
    boostPickerStarter: "أساسي: 2 مجانًا، يُعاد تعبئته بعد نفاده",
    boostPickerFreeLater: "يُعاد تعبئته إلى 2 مجانًا بعد نفاده",
    boostPickerUnlimited: "غير محدود مع تذكرتك",
    boostPickerChooseMore: "اختر {count} إضافية",
    boostPickerSave: "استخدم هذه الـ {count}",
    boostPickerSaving: "جارٍ الحفظ…",
    boostPickerSaveFailed: "تعذّر حفظ اختياراتك. يُرجى المحاولة مرة أخرى.",
    boostFreeIn: "يُعاد تعبئته إلى 1 مجانًا خلال {time}",
    boostFreeSoon: "إعادة التعبئة إلى 1 مجانًا ستصل في أي لحظة",
    boostUnlimitedFallbackName: "تذكرة المعززات غير المحدودة",
    boostUnlimitedGetCta: "معززات غير محدودة لمدة {hours} ساعة",
    boostUnlimitedFeudFallbackName: "تذكرة المعززات غير المحدودة طوال الـ Feud",
    boostUnlimitedFeudPitch: "جميع المعززات بلا حدود حتى نهاية هذا الـ Feud. واحد من كل نوع في كل محاولة.",
    boostUnlimitedFeudGetCta: "بلا حدود حتى نهاية الـ Feud",
    boostUnlimitedPitch: "جميع المعززات بلا حدود لمدة {hours} ساعة. واحد من كل نوع في كل محاولة.",
    boostUnlimitedActiveTitle: "تذكرة المعززات غير المحدودة مفعّلة",
    boostUnlimitedActiveBody: "كل معززات هذه اللعبة لك بلا حدود خلال الـ {time} القادمة. واحد من كل نوع في كل محاولة، كالمعتاد.",
    boostUnlimitedReady: "استخدم {name} — غير محدود",
    boostUnlimitedBadge: "∞",
    boostRenewsInDaysNote: "إعادة تعبئة مجانية خلال 72 ساعة — احصل على المجموعة الآن لتتجاوز الانتظار.",
    boostInfoToggle: "ماذا يفعل هذا المعزز؟",
    boostPanelHint: "ميزة مؤقتة تدوم {seconds} ثانية أثناء محاولتك.",
    boostPanelHintInstant: "ميزة لمرة واحدة تُطلقها مرة واحدة أثناء محاولتك.",
    boostNotPayToWinTitle: "المعززات ليست شراءً للفوز.",
    boostNotPayToWinBody: "حتى معززين في كل محاولة، مهما كان رصيد استخدامك، ولا يمكن الشحن بعد بدء المحاولة. المعزز لا يسجّل وقتًا نيابةً عنك — بل يمنحك بضع ثوانٍ من الراحة في محاولة عليك أن تُكملها بنفسك. وأي وقت يُسجَّل باستخدام معزز يظهر مميّزًا في لوحة الصدارة ليراه الجميع.",
    boostWelcomeGrantNote: "استخدام مجاني: 5 دولارات عند انضمامك. كل 72 ساعة، إذا كان رصيد استخدامك أقل من 0.75 دولار، تحصل على 5 دولارات إضافية. يُصرف الاستخدام المجاني دائمًا قبل المبلغ الذي تشحنه.",
    boostBalanceTitle: "استخدام المعززات",
    boostUsageLeft: "{left} من {full} متبقٍ",
    boostBalanceCreditNote: "يشمل {amount} رصيدًا مجانيًا",
    boostTopUpCta: "اشحن {amount}",
    boostTopUpCustomLabel: "مبلغ آخر (دولار أمريكي)",
    boostTopUpCustomPlaceholder: "مثلًا 15",
    boostTopUpInvalid: "أدخل مبلغًا بالدولار الكامل من 5 إلى 200 دولار.",
    boostTopUpTerms: "يُخصم بالدولار الأمريكي. لا ينتهي رصيد استخدامك ويعمل في كل FEUD. لا يمكن سحبه أو استرداده نقدًا.",
    boostTopUpOpensWeb: "يتم الدفع على feuds.ca عبر Stripe.",
    boostTopUpComplete: "تم شحن الاستخدام: +{amount}",
    boostTopUpPending: "تم استلام الدفع. سيُحدَّث رصيد استخدامك بعد لحظات.",
    boostPricePerUse: "{price} لكل استخدام",
    boostFreeLeft: "{count} مجانًا",
    boostTwoPerAttempt: "حتى معززين في كل محاولة، ويمكن استخدام المعزز نفسه مرتين.",
    boostAttemptFull: "استخدمت معززَيك لهذه المحاولة.",
    boostReadyPrice: "استخدم {name} — {price} من رصيد استخدامك",
    boostBalanceFrozen: "رصيد استخدام معززاتك معلّق أثناء مراجعة إحدى الدفعات.",
    boostNoEmail: "أضف بريدًا إلكترونيًا إلى حساب اللاعب للشحن.",
    boostLinkTitle: "لديك رصيد استخدام معززات بالفعل",
    boostLinkBody: "لهذا البريد الإلكتروني رصيد استخدام معززات من FEUD آخر. أدخل كلمة المرور التي تستخدمها في ذلك الـ FEUD لاستخدامه هنا.",
    boostLinkPasswordLabel: "كلمة المرور في ذلك الـ FEUD",
    boostLinkCta: "استخدمه هنا",
    boostLinkFailed: "كلمة المرور غير مطابقة. حاول مرة أخرى.",
    boostReadMore: "كيف تعمل المعززات، ولماذا لا يمكنها شراء الفوز في Feud",
    boostOptionalNote: "اللعب مجاني. أطلق المعززات من أعلى اللعبة.",
    boostReady: "استخدم {name} — متبقٍّ {count}",
    boostBuyHint: "نفد {name} — احصل على المزيد من لوحة المعززات",
    boostRunning: "المعزز مفعّل",
    boostOnePerAttempt: "تم استخدام المعزز بالفعل في هذه المحاولة",
    boostNeedSession: "سجّل الدخول إلى هذا الـ Feud قبل استخدام معزز.",
    boostCheckoutFailed: "تعذّر فتح صفحة الدفع. يُرجى المحاولة مرة أخرى.",
    boostActivateFailed: "تعذّر تفعيل المعزز. يُرجى المحاولة مرة أخرى.",
    boostActivateFailedNetwork: "تعذّر تفعيل المعزز — يعني هذا غالبًا أن الاتصال ضعيف. تحقّق من الإشارة وحاول مرة أخرى.",
    boostPurchaseComplete: "تمت إضافة المعززات. أطلق واحدًا من الشريط أثناء محاولتك.",
    boostUnlimitedPurchaseComplete: "تذكرة المعززات غير المحدودة مفعّلة. كل معززات هذه اللعبة بلا حدود حتى انتهائها، وليس اختيارَيك فقط — ولا يزال واحد من كل نوع في كل محاولة.",
    boostedRunTooltip: "وقت مُسجّل في محاولة باستخدام معزز",
    boostedRunWith: "وقت مُسجّل باستخدام {boost}",
    exitTestBody: "أنت في وضع التدريب المجاني. اخرج الآن وابدأ محاولة مُسجّلة عندما تكون مستعدًا لتسجيل نتيجة رسمية. كل محاولة مجانية.",
    exitRecordedBody: "هل أنت متأكد أنك تريد الخروج؟ قد تفقد محاولتك إذا غادرت قبل إنهاء اللعبة.",
    yesExit: "نعم، اخرج",
    cancel: "إلغاء",
    runCompleted: "اكتملت المحاولة",
    testRunOnly: "محاولة تجريبية فقط - لم تُسجَّل النتيجة",
    runNotRecorded: "اكتملت المحاولة - لم تُسجَّل النتيجة",
    runNotRecordedNetwork: "اكتملت المحاولة، لكن نتيجتك لم تصل إلى خوادمنا — يعني هذا غالبًا أن الاتصال ضعيف أو انقطع. لم تُسجَّل النتيجة؛ يُرجى المحاولة مرة أخرى بإشارة أقوى.",
    newBestTime: "أسرع من محاولتك السابقة!",
    firstRankedRun: "تم تسجيل المحاولة",
    yourBest: "أبطأ من محاولتك السابقة ({time}) — هذه المحاولة هي التي تُحتسب الآن",
    rankLabel: "المركز {rank}",
    scoreToBeat: "النتيجة التي يجب التغلب عليها:",
    restartFreeTrial: "أعد بدء التجربة المجانية",
    newAttempt: "حاول مجددًا",
    exit: "خروج",
    ok: "حسنًا",
    resetPassword: "إعادة تعيين كلمة المرور",
    resetSubtitle: "سنرسل لك رابط إعادة التعيين",
    resetSuccess: "تحقّق من بريدك الإلكتروني للحصول على رابط إعادة تعيين كلمة المرور.",
    done: "تم",
    emailAddress: "عنوان البريد الإلكتروني",
    emailPlaceholder: "your@email.com",
    sendResetLink: "إرسال رابط إعادة التعيين",
    sending: "جارٍ الإرسال...",
    spamNotice: "تحقّق من مجلد الرسائل غير المرغوب فيها لتلقي رسائل المضيف لاحقًا. قد تكون أنت الفائز.",
    closeNotice: "إغلاق الإشعار",
    close: "إغلاق",
    previous: "السابق",
    nextMedia: "التالي",
    goToMedia: "الانتقال إلى الوسائط {index}",
    thumbnail: "صورة مصغّرة {index}",
    closedCancelledTitle: "تم إلغاء هذا الـ Feud",
    closedEndedTitle: "انتهى هذا الـ Feud",
    closedCancelledBody: "ألغى المضيف هذه الفعالية ولم تعد تقبل مشاركين.",
    closedEndedBody: "انتهت هذه الفعالية ولم تعد تقبل مشاركين.",
    geoBlockedTitle: "غير متاح في بلدك",
    geoBlockedBody: "هذا الـ Feud متاح فقط للاعبين في دول معيّنة، و{country} ليست من بينها.",
    geoBlockedBodyNoCountry: "هذا الـ Feud متاح فقط للاعبين في دول معيّنة، وبلدك ليس من بينها.",
    geoBlockedCta: "تصفّح مسابقات Feud أخرى",
    hostSocialHeading: "تابع {host}",
    hostSocialWebsite: "الموقع الإلكتروني",
    startFeudCta: "هل تريد بدء Feud؟",
    noticeRegisterBeforePlay: "يُرجى التسجيل أدناه للمشاركة في هذا الـ Feud قبل اللعب.",
    noticeMissingUrl: "اللعبة تفتقد رابط تشغيل. يُرجى التواصل مع الدعم.",
    errorPlayerSession: "لم يتم العثور على جلسة اللاعب. يُرجى التسجيل أولًا.",
    errorRequiredFields: "يُرجى تعبئة جميع الحقول المطلوبة قبل المتابعة.",
    errorUsernameTaken: "اسم المستخدم مأخوذ بالفعل. يُرجى اختيار اسم آخر.",
    errorRegistrationFailed: "فشل التسجيل. يُرجى المحاولة مرة أخرى.",
    errorEnterEmail: "يُرجى إدخال بريدك الإلكتروني.",
    errorEnterPassword: "يُرجى إدخال كلمة المرور.",
    errorAccessFailed: "فشل الدخول",
    errorResetFailed: "تعذّر إرسال بريد إعادة التعيين. يُرجى المحاولة مرة أخرى.",
    errorEmailNotFound: "لا يوجد حساب بهذا البريد الإلكتروني.",
    sessionExpired: "انتهت الجلسة. يُرجى تسجيل الخروج ثم الدخول مجددًا لمتابعة اللعب.",
    sessionExpiredShort: "انتهت الجلسة",
    askHostTitle: "اسأل المضيف",
    commentsTitle: "التعليقات",
    commentsSortLabel: "ترتيب التعليقات",
    commentsSortTop: "الأفضل",
    commentsSortNew: "الأحدث",
    commentsCount: "{n} تعليقات",
    commentsCountOne: "تعليق واحد",
    commentsPlaceholder: "أضف تعليقًا",
    commentsReplyPlaceholder: "اكتب ردًا",
    commentsPost: "علّق",
    commentsReply: "رد",
    commentsReplyToFeudTeam: "رد على فريق Feud",
    commentsDelete: "حذف",
    commentsDeleteConfirm: "حذف هذا التعليق؟",
    commentsDeleted: "تم حذف هذا التعليق.",
    commentsDeletedAuthor: "[محذوف]",
    commentsLike: "إعجاب",
    commentsLikedBy: "أعجب به {names}",
    commentsEmpty: "لا توجد تعليقات بعد. ابدأ المحادثة!",
    commentsRegisterNotice: "سجّل كلاعب في هذا الـ Feud لتتمكن من التعليق والرد والإعجاب.",
    commentsClosedNotice: "التعليقات مغلقة لأن هذا الـ Feud لم يعد نشطًا.",
    commentsMentionNotice: "اكتب @Feud في أي مكان في التعليق لإرساله مباشرةً إلى مشرفي المنصة.",
    commentsMentionModerators: "المشرفين",
    commentsAddImage: "صورة",
    commentsAddGif: "GIF",
    commentsGifSearch: "ابحث عن صور GIF",
    commentsGifPowered: "بدعم من GIPHY",
    commentsGifUnavailable: "البحث عن صور GIF غير متاح حاليًا.",
    commentsImageTooLarge: "يجب ألا يتجاوز حجم الصور 5 ميغابايت.",
    commentsImageType: "صور JPEG أو PNG أو WebP أو GIF فقط.",
    commentsRemoveAttachment: "إزالة",
    commentsContinueThread: "متابعة هذه المحادثة ({n})",
    commentsCollapse: "طي الردود",
    commentsExpand: "عرض {n} ردود أخرى",
    commentsHostBadge: "المضيف",
    commentsLoadError: "تعذّر تحميل التعليقات.",
    commentsPostError: "تعذّر نشر تعليقك.",
    commentsLikeError: "تعذّر تحديث إعجابك.",
    commentsDeleteError: "تعذّر حذف التعليق.",
    commentsMediaAlt: "صورة مرفقة",
    askHostSubtitle: "الأسئلة والردود العامة مرئية لكل من يشاهد هذا الـ Feud.",
    askHostPlaceholder: "اطرح سؤالًا",
    askHostPlaceholderDisabled: "سجّل لتطرح سؤالًا عامًا",
    askHostMentionNotice: "اكتب @Feud في أي مكان في سؤالك لإرساله مباشرةً إلى مشرفي المنصة.",
    askHostSending: "جارٍ الإرسال...",
    askHostSubmit: "اطرح السؤال",
    askHostReplyPlaceholder: "اكتب ردًا عامًا",
    askHostCancel: "إلغاء",
    askHostReplying: "جارٍ الرد...",
    askHostReply: "رد",
    askHostRegisterNotice: "سجّل كلاعب في هذا الـ Feud لتطرح سؤالًا عامًا على المضيف.",
    askHostEmpty: "لا توجد أسئلة عامة بعد. كن أول لاعب مسجّل يسأل المضيف.",
    askHostShowMore: "عرض المزيد ({count} من {remaining} متبقية)",
    askHostReplyCount: "رد",
    askHostRepliesCount: "ردود",
    askHostJustNow: "الآن",
    askHostMinAgo: "منذ {n} دقيقة",
    askHostHrAgo: "منذ {n} ساعة",
    askHostDayAgo: "منذ {n} يوم",
    askHostDaysAgo: "منذ {n} أيام",
    askHostMoAgo: "منذ {n} شهر",
    askHostYrAgo: "منذ {n} سنة",
    askHostAnonymous: "مجهول",
    askHostPlayer: "لاعب",
  },
};

const formatTimeMs = (value) => {
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0) return "--";
  const seconds = n / 1000;
  return `${seconds.toFixed(3)}s`;
};

const VIDEO_EXTENSION = /\.(mp4|m4v|mov|webm|ogv|3gp)(?:[?#]|$)/i;
// Uploads carry a full MIME ("video/quicktime") in `type` or `mime`, or just
// the kind ("video"); the file extension is the last resort.
const isVideoAttachment = (attachment) => {
  if (!attachment) return false;
  const kinds = [attachment.type, attachment.mime].map((v) => String(v || "").toLowerCase());
  if (kinds.some((k) => k === "video" || k.startsWith("video/"))) return true;
  if (kinds.some((k) => k.startsWith("image/") || k === "image")) return false;
  const name = [attachment.name, attachment.path, attachment.url].find((v) => typeof v === "string" && v);
  return Boolean(name && VIDEO_EXTENSION.test(name));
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

/* ---------- Home-style building blocks ----------
   This page renders inside the home layout (HomeLayout in FeudHome.jsx), so
   these pieces use its --k-* theme variables and mirror the home page's hero
   and live leaderboard. */

const HERO_SLIDE_MS = 4000;
const EASE_OUT = [0.16, 1, 0.3, 1];

function useMediaQuery(query) {
  const [matches, setMatches] = useState(() => (
    typeof window !== "undefined" && typeof window.matchMedia === "function"
      ? window.matchMedia(query).matches
      : false
  ));
  useEffect(() => {
    if (typeof window.matchMedia !== "function") return undefined;
    const mql = window.matchMedia(query);
    const onChange = () => setMatches(mql.matches);
    onChange();
    mql.addEventListener("change", onChange);
    return () => mql.removeEventListener("change", onChange);
  }, [query]);
  return matches;
}

// Fades a block in the first time it scrolls into view.
function Reveal({ as = "section", delay = 0, className = "", children, ...rest }) {
  const reduceMotion = useReducedMotion();
  const Component = motion[as];
  return (
    <Component
      initial={reduceMotion ? false : { opacity: 0 }}
      whileInView={{ opacity: 1 }}
      viewport={{ once: true, amount: 0.1 }}
      transition={{ duration: 0.7, delay, ease: "easeOut" }}
      className={className}
      {...rest}
    >
      {children}
    </Component>
  );
}

// "35d 01h" while days remain, then a ticking hh:mm:ss, like the home hero.
function HeroClock({ endTime, status, endedLabel }) {
  const endMs = useMemo(() => parseTimestampMs(endTime), [endTime]);
  const [left, setLeft] = useState(() => getTimeLeft(endMs, status));
  useEffect(() => {
    setLeft(getTimeLeft(endMs, status));
    if (!isStatusActive(status) || endMs == null) return undefined;
    const id = setInterval(() => setLeft(getTimeLeft(endMs, status)), 1000);
    return () => clearInterval(id);
  }, [endMs, status]);
  if (endMs == null && isStatusActive(status)) return null;
  if (left.total <= 0) return <span>{endedLabel}</span>;
  const pad = (n) => String(n).padStart(2, "0");
  return (
    <span className="font-mono">
      {left.days > 0 ? `${left.days}d ${pad(left.hours)}h` : `${pad(left.hours)}:${pad(left.minutes)}:${pad(left.seconds)}`}
    </span>
  );
}

const heroSlide = {
  enter: (dir) => ({ x: dir > 0 ? "100%" : "-100%" }),
  center: { x: 0 },
  exit: (dir) => ({ x: dir > 0 ? "-100%" : "100%" }),
};
// Shrinks the hero from its open height to the compact banner over the first
// (open - compact) pixels of page scroll.
const HERO_RETRACT_CSS = `
@keyframes feud-hero-retract {
  from { height: var(--hero-expanded); }
  to { height: var(--hero-collapsed); }
}
.feud-hero-retract {
  animation: feud-hero-retract linear both;
  animation-timeline: scroll(root block);
  animation-range: 0px calc(var(--hero-expanded) - var(--hero-collapsed));
}
`;
const SUPPORTS_SCROLL_TIMELINE = typeof CSS !== "undefined" && typeof CSS.supports === "function"
  && CSS.supports("animation-timeline: scroll()");

const heroFade = { enter: { opacity: 0 }, center: { opacity: 1 }, exit: { opacity: 0 } };

function HeroChip({ children }) {
  return (
    <span className="inline-flex max-w-full items-center gap-1 truncate rounded-full bg-[color:var(--k-elevated)] px-2.5 py-0.5 text-xs font-semibold text-[color:var(--k-fg)]">
      {children}
    </span>
  );
}

// Light theme only: the page takes on the colour of the photo on show. Each
// photo is sampled once (small canvas, saturation-weighted so the item's colour
// wins over white backdrops and shadows) and turned into strongly tinted versions of the
// theme's surface colours. The --tint-* properties are registered so the page
// can fade between photos instead of jumping.
const TINT_CSS = `
@property --tint-bg { syntax: '<color>'; inherits: true; initial-value: #ffffff; }
@property --tint-header { syntax: '<color>'; inherits: true; initial-value: rgba(255,255,255,0.95); }
@property --tint-surface { syntax: '<color>'; inherits: true; initial-value: #f4f4f5; }
@property --tint-surface-2 { syntax: '<color>'; inherits: true; initial-value: #ededf0; }
@property --tint-elevated { syntax: '<color>'; inherits: true; initial-value: #e6e6ea; }
@property --tint-elevated-2 { syntax: '<color>'; inherits: true; initial-value: #dadade; }
@property --tint-border { syntax: '<color>'; inherits: true; initial-value: #d4d4d8; }
.feud-home[data-theme="light"].feud-tinted {
  --k-bg: var(--tint-bg); --k-header: var(--tint-header); --k-surface: var(--tint-surface);
  --k-surface-2: var(--tint-surface-2); --k-elevated: var(--tint-elevated);
  --k-elevated-2: var(--tint-elevated-2); --k-border: var(--tint-border);
  transition: --tint-bg 0.9s ease, --tint-header 0.9s ease, --tint-surface 0.9s ease,
    --tint-surface-2 0.9s ease, --tint-elevated 0.9s ease, --tint-elevated-2 0.9s ease,
    --tint-border 0.9s ease;
}
@media (prefers-reduced-motion: reduce) {
  .feud-home[data-theme="light"].feud-tinted { transition: none; }
}
`;

const photoColorCache = new Map();

const PHOTO_SAMPLE_SIZE = 32;

// Saturation-weighted average colour of a tiny drawable (bitmap or image).
function dominantColor(source) {
  const size = PHOTO_SAMPLE_SIZE;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  ctx.drawImage(source, 0, 0, size, size);
  const { data } = ctx.getImageData(0, 0, size, size);
  let wr = 0, wg = 0, wb = 0, wsum = 0, ar = 0, ag = 0, ab = 0, n = 0;
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 128) continue;
    const r = data[i], g = data[i + 1], b = data[i + 2];
    ar += r; ag += g; ab += b; n += 1;
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    // Near-white backdrops and near-black shadows say little about the item.
    if (min > 235 || max < 25) continue;
    const sat = (max - min) / max;
    const w = sat * sat;
    wr += r * w; wg += g * w; wb += b * w; wsum += w;
  }
  if (!n) return null;
  return wsum > n * 0.01 ? [wr / wsum, wg / wsum, wb / wsum] : [ar / n, ag / n, ab / n];
}

// Hosts upload full-size photos (several MB, thousands of pixels a side).
// Drawing one of those into a canvas decodes the whole thing on the main
// thread, which froze the page for half a second per photo. Decoding the file
// straight to a 32x32 bitmap happens off the main thread instead.
async function samplePhotoColorOffThread(url) {
  if (typeof createImageBitmap !== "function" || typeof fetch !== "function") throw new Error("unsupported");
  const res = await fetch(url, { mode: "cors", credentials: "omit" });
  if (!res.ok) throw new Error(`status ${res.status}`);
  const blob = await res.blob();
  const bitmap = await createImageBitmap(blob, {
    resizeWidth: PHOTO_SAMPLE_SIZE,
    resizeHeight: PHOTO_SAMPLE_SIZE,
    resizeQuality: "low",
  });
  try {
    return dominantColor(bitmap);
  } finally {
    bitmap.close?.();
  }
}

// Older browsers: the original image-element path, decoded asynchronously first.
function samplePhotoColorWithImage(url) {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.decoding = "async";
    img.onload = async () => {
      try {
        await img.decode?.().catch(() => {});
        resolve(dominantColor(img));
      } catch (_) {
        // Canvas tainted (no CORS) or unavailable: leave the page untinted.
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

// Resolves to the photo's dominant [r, g, b], or null if it can't be read.
function samplePhotoColor(url) {
  if (!photoColorCache.has(url)) {
    photoColorCache.set(url, samplePhotoColorOffThread(url).catch(() => samplePhotoColorWithImage(url)));
  }
  return photoColorCache.get(url);
}

// Tinted stand-ins for the light theme's surfaces, in the photo's hue.
function tintPalette([r, g, b]) {
  const rn = r / 255, gn = g / 255, bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  const d = max - min;
  let h = 0;
  let s = 0;
  if (d) {
    s = d / (1 - Math.abs(2 * l - 1));
    if (max === rn) h = ((gn - bn) / d) % 6;
    else if (max === gn) h = (bn - rn) / d + 2;
    else h = (rn - gn) / d + 4;
    h = Math.round(h * 60 + 360) % 360;
  }
  // Push colourful photos to a strong, clearly visible tint; near-grey photos
  // stay near-grey rather than being forced into a random hue.
  const boosted = s < 0.08 ? s : Math.min(Math.max(s * 0.59, 0.24), 0.35);
  const sat = Math.round(boosted * 100);
  const c = (light, alpha) => `hsl(${h} ${sat}% ${light}%${alpha ? ` / ${alpha}` : ""})`;
  // Lightness stays high enough for the muted text (#5f6368) to keep ~4.5:1.
  return {
    "--tint-bg": c(92.9),
    "--tint-header": c(92.9, 0.95),
    "--tint-surface": c(89.1),
    "--tint-surface-2": c(86.5),
    "--tint-elevated": c(83.1),
    "--tint-elevated-2": c(78.7),
    "--tint-border": c(71.9),
  };
}

// The item photos slide like the home page's featured FEUD, with the host,
// title and countdown laid over them. Joining and playing happen in the
// panel below the item details.
function FeudHero({
  title,
  media,
  index,
  onIndexChange,
  hold,
  onOpenMedia,
  host,
  players,
  chips,
  isPrivate,
  endTime,
  status,
  isClosed,
  t,
}) {
  const reduceMotion = useReducedMotion();
  const [paused, setPaused] = useState(false);
  const [dragging, setDragging] = useState(false);
  const draggedRef = useRef(false);
  const [direction, setDirection] = useState(1);
  const socialLinks = buildHostSocialLinks(host?.social, t);
  const count = media.length;
  const safeIndex = count ? index % count : 0;
  const current = media[safeIndex];
  const videoRef = useRef(null);
  const sectionRef = useRef(null);

  // No point decoding a video nobody can see: behind the game, scrolled away,
  // or in a background tab.
  // iPhones won't play the stored file as served (see useTypedVideoSrc): where
  // the browser rejects it, the video falls back to a correctly typed local copy.
  const [videoSrc, onVideoError] = useTypedVideoSrc(current?.isVideo ? current.url : null, current?.type);
  const { blocked: videoBlocked, play: playVideo } = useVisibleVideo(videoRef, { hold, src: videoSrc });

  // The hero opens tall enough to show the photos uncropped, then retracts to
  // the compact 4:3 (16:9 from sm) banner as the page scrolls down.
  const [ratios, setRatios] = useState({});
  const noteRatio = useCallback((url, w, h) => {
    if (!url || !w || !h) return;
    setRatios((prev) => (prev[url] === w / h ? prev : { ...prev, [url]: w / h }));
  }, []);
  useEffect(() => {
    const imgs = media.filter((m) => m?.url && !m.isVideo).map((m) => {
      const img = new Image();
      img.onload = () => noteRatio(m.url, img.naturalWidth, img.naturalHeight);
      img.src = m.url;
      return img;
    });
    return () => imgs.forEach((img) => { img.onload = null; });
  }, [media, noteRatio]);

  const [box, setBox] = useState({ width: 0, viewport: 0, wide: false });
  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return undefined;
    const measure = () => setBox((prev) => {
      const width = el.clientWidth;
      const next = {
        width,
        // Kept while the width holds: a phone's toolbar sliding away on
        // scroll changes only the height, and shouldn't resize the frame.
        viewport: prev.viewport && prev.width === width ? prev.viewport : window.innerHeight,
        wide: window.matchMedia("(min-width: 640px)").matches,
      };
      return prev.width === next.width && prev.viewport === next.viewport && prev.wide === next.wide ? prev : next;
    });
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    window.addEventListener("resize", measure);
    return () => { ro.disconnect(); window.removeEventListener("resize", measure); };
  }, []);

  const collapsedH = box.width * (box.wide ? 9 / 16 : 3 / 4);
  // Never taller than most of the screen, so the details below still peek in.
  const capH = Math.max(collapsedH, Math.round(box.viewport * 0.8));
  // One height for the whole set (the tallest photo that fits), so the page
  // doesn't bounce every time the slideshow advances.
  const naturalH = (url) => (ratios[url] ? box.width / ratios[url] : 0);
  const expandedH = Math.min(capH, Math.max(collapsedH, ...media.map((m) => naturalH(m?.url))));

  // The retract itself is a scroll-driven CSS animation where the browser has
  // them: it runs in step with the scroll instead of a frame behind it, and
  // nothing re-renders. Elsewhere a scroll listener writes the height directly.
  const retractable = box.width > 0 && expandedH > collapsedH + 1;
  const cssRetract = retractable && SUPPORTS_SCROLL_TIMELINE;
  useLayoutEffect(() => {
    const el = sectionRef.current;
    if (!el || !box.width) return undefined;
    if (!retractable || cssRetract) {
      el.style.height = cssRetract ? "" : `${Math.round(collapsedH)}px`;
      return undefined;
    }
    const apply = () => {
      el.style.height = `${Math.round(Math.max(collapsedH, expandedH - window.scrollY))}px`;
    };
    apply();
    // Frozen while the game is open: the scroll lock pins the body at top 0.
    if (hold) return undefined;
    let frame = 0;
    const onScroll = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => { frame = 0; apply(); });
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => { window.removeEventListener("scroll", onScroll); cancelAnimationFrame(frame); };
  }, [box.width, collapsedH, expandedH, retractable, cssRetract, hold]);

  // The height follows the scroll position directly; browser scroll anchoring
  // would fight that by re-adjusting the scroll as the hero shrinks.
  useEffect(() => {
    const html = document.documentElement;
    const prev = html.style.overflowAnchor;
    html.style.overflowAnchor = "none";
    return () => { html.style.overflowAnchor = prev; };
  }, []);

  // Each photo keeps one fixed size, centred in the frame, while only the
  // frame's height changes: shown whole (over a blurred copy) while the frame
  // is taller than the photo, cropped top and bottom once it retracts past it.
  // Media always spans the full width, like a post: one taller than the cap
  // fills the frame and is cropped top and bottom. (Fitting it whole used to
  // leave bands down both sides, which came and went as the phone's toolbar
  // resized the viewport, and so the cap, on scroll.)
  // Videos follow the same rule, never with bars down the sides: shown whole
  // when they fit under the cap (the frame grows to them), else full width and
  // cropped top and bottom. A shorter one sits on black rather than a blurred
  // copy (a second decoder is too costly on phones).
  const mediaFit = (url, isVideo) => {
    const h = naturalH(url);
    if (!h || h > capH + 1) return { className: "absolute inset-0 h-full w-full object-cover", blur: false };
    return {
      className: "absolute left-0 top-1/2 w-full -translate-y-1/2 object-cover",
      style: { height: Math.round(h) },
      blur: !isVideo && h < expandedH - 1,
    };
  };
  const fit = current ? mediaFit(current.url, current.isVideo) : null;

  // `from` is where the incoming slide starts, in px: after a drag it is the
  // spot its peeking copy had reached, so the hand-off doesn't jump.
  const [slideFrom, setSlideFrom] = useState(null);
  const go = useCallback((delta, from = null) => {
    if (count < 2) return;
    setDirection(delta);
    setSlideFrom(from);
    onIndexChange((i) => (i + delta + count) % count);
  }, [count, onIndexChange]);

  // Restarts on every slide change, so a manual step gets a full interval.
  useEffect(() => {
    if (paused || dragging || hold || reduceMotion || count < 2) return undefined;
    const id = setTimeout(() => go(1), HERO_SLIDE_MS);
    return () => clearTimeout(id);
  }, [paused, dragging, hold, reduceMotion, count, go, safeIndex]);

  // The photo follows the finger like a post's carousel; a short flick or a
  // drag past a quarter of the width turns the page, anything less springs back.
  const onDragEnd = (_, info) => {
    setDragging(false);
    const width = box.width || 1;
    const dx = info.offset.x;
    if (dx < -width / 4 || info.velocity.x < -400) go(1, width + dx);
    else if (dx > width / 4 || info.velocity.x > 400) go(-1, -width + dx);
  };
  const slideVariants = reduceMotion ? heroFade : {
    ...heroSlide,
    enter: (dir) => (slideFrom != null ? { x: slideFrom } : heroSlide.enter(dir)),
  };
  // The neighbours ride along either side of the dragged photo, so the next
  // one slides into view under the finger. Videos peek as a dark panel rather
  // than spinning up a second decoder.
  const peek = (offset, side) => {
    const m = media[(safeIndex + offset + count) % count];
    if (!m) return null;
    const pf = mediaFit(m.url, m.isVideo);
    return (
      <div aria-hidden="true" className={`absolute inset-y-0 w-full overflow-hidden ${side}`}>
        {m.isVideo ? (
          <div className="absolute inset-0 bg-black" />
        ) : (
          <img src={m.url} alt="" className={pf.className} style={pf.style} draggable={false} />
        )}
      </div>
    );
  };


  const hostInitial = String(host?.name || "F").charAt(0).toUpperCase();
  const avatar = host?.avatar && host.avatar !== "/default-avatar.png" ? (
    <img
      src={host.avatar}
      alt=""
      className="h-12 w-12 shrink-0 rounded-full object-cover ring-2 ring-[#ff5a1f] ring-offset-2 ring-offset-[color:var(--k-bg)] sm:h-14 sm:w-14"
      onError={(event) => { event.currentTarget.onerror = null; event.currentTarget.src = "/default-avatar.png"; }}
    />
  ) : (
    <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[color:var(--k-elevated)] text-lg font-bold text-[color:var(--k-fg)] ring-2 ring-[#ff5a1f] ring-offset-2 ring-offset-[color:var(--k-bg)] sm:h-14 sm:w-14">
      {hostInitial}
    </span>
  );

  return (
    <>
    <section
      ref={sectionRef}
      className={`relative w-full overflow-hidden bg-[color:var(--k-surface)] ${box.width ? "" : "aspect-[4/3] sm:aspect-video"} ${cssRetract ? "feud-hero-retract" : ""}`}
      style={cssRetract ? { "--hero-expanded": `${Math.round(expandedH)}px`, "--hero-collapsed": `${Math.round(collapsedH)}px` } : undefined}
      aria-roledescription="carousel"
      aria-label={title}
    >
      {cssRetract && <style>{HERO_RETRACT_CSS}</style>}
      <AnimatePresence initial={false} custom={direction}>
        {current ? (
          <motion.div
            key={`${safeIndex}-${current.url}`}
            custom={direction}
            variants={slideVariants}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ duration: 0.7, ease: [0.4, 0, 0.2, 1] }}
            className={`absolute inset-0 cursor-zoom-in ${current.isVideo ? "bg-black" : ""} ${count > 1 ? "active:cursor-grabbing" : ""}`}
            drag={count > 1 ? "x" : false}
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={0.9}
            dragMomentum={false}
            onTapStart={() => { draggedRef.current = false; }}
            onDragStart={() => { draggedRef.current = true; setDragging(true); }}
            onDragEnd={onDragEnd}
            // A tap opens the full-screen viewer; the release of a swipe
            // doesn't.
            onTap={() => { if (!draggedRef.current) onOpenMedia(); }}
            style={{ touchAction: count > 1 ? "pan-y" : "auto" }}
          >
            {count > 1 && !reduceMotion && peek(-1, "right-full")}
            {count > 1 && !reduceMotion && peek(1, "left-full")}
            {!current.isVideo && fit.blur && (
              // Sized to the open frame, not the live one, so the blur is
              // painted once rather than on every frame of the retract.
              <img
                src={current.url}
                alt=""
                aria-hidden="true"
                className="absolute left-0 top-1/2 w-full -translate-y-1/2 scale-110 object-cover opacity-60 blur-2xl"
                style={{ height: Math.round(expandedH) || "100%" }}
                draggable={false}
              />
            )}
            {current.isVideo && !videoSrc ? (
              <div className="absolute inset-0 flex items-center justify-center bg-black">
                <span className="h-10 w-10 animate-spin rounded-full border-[3px] border-white/25 border-t-white" aria-hidden="true" />
              </div>
            ) : current.isVideo ? (
              <video
                ref={videoRef}
                // The time fragment makes iOS paint the first frame instead of
                // a blank box when it won't autoplay (not on a blob URL).
                src={videoSrc.startsWith("blob:") || videoSrc.includes("#") ? videoSrc : `${videoSrc}#t=0.001`}
                className={fit.className}
                style={fit.style}
                onLoadedMetadata={(e) => noteRatio(current.url, e.currentTarget.videoWidth, e.currentTarget.videoHeight)}
                onError={onVideoError}
                preload="metadata"
                autoPlay
                loop
                muted
                playsInline
              />
            ) : (
              <img
                src={current.url}
                alt={title}
                className={fit.className}
                style={fit.style}
                onLoad={(e) => noteRatio(current.url, e.currentTarget.naturalWidth, e.currentTarget.naturalHeight)}
                draggable={false}
              />
            )}
          </motion.div>
        ) : (
          <div className="absolute inset-0 flex items-center justify-center text-sm font-semibold uppercase tracking-widest text-[color:var(--k-faint)]">
            {t("noVisuals")}
          </div>
        )}
      </AnimatePresence>

      {/* Tapping the photo opens the viewer; this is the keyboard route to it. */}
      {current && (
        <button type="button" onClick={onOpenMedia} aria-label={t("openFullscreen")} className="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:bottom-3 focus:z-10 focus:rounded-md focus:bg-black/70 focus:px-3 focus:py-1.5 focus:text-xs focus:font-semibold focus:text-white">
          {t("openFullscreen")}
        </button>
      )}

      {/* The browser wouldn't start the video by itself (e.g. iOS Low Power
          Mode); a tap is allowed to. */}
      {current?.isVideo && videoBlocked && (
        <button
          type="button"
          onClick={playVideo}
          aria-label={t("playVideo")}
          className="absolute left-1/2 top-1/2 z-10 inline-flex h-16 w-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-black/60 text-white backdrop-blur-sm transition-transform hover:scale-105"
        >
          <Play className="ml-1 h-7 w-7" fill="currentColor" />
        </button>
      )}

      <div className="absolute left-3 top-3 flex items-center gap-2 sm:left-4 sm:top-4">
        <span className="inline-flex items-center gap-1.5 rounded-md bg-black/70 px-2 py-1 text-sm font-bold text-white backdrop-blur-sm">
          <span className={`h-2 w-2 rounded-full ${isClosed ? "bg-white/50" : "bg-[#53fc18] motion-safe:animate-pulse"}`} aria-hidden="true" />
          {players}
          <span className="sr-only">{t("playersLabel")}</span>
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-md bg-black/70 px-2 py-1 text-sm font-bold text-white backdrop-blur-sm">
          <Timer className="h-3.5 w-3.5" aria-hidden="true" />
          <HeroClock endTime={endTime} status={status} endedLabel={t("ended")} />
        </span>
        {count > 1 && (
          <span className="rounded-md bg-black/60 px-2 py-1 text-xs font-semibold text-white/90 backdrop-blur-sm">
            {safeIndex + 1}/{count}
          </span>
        )}
        {isPrivate && (
          <span className="inline-flex items-center gap-1 rounded-md bg-black/60 px-2 py-1 text-xs font-semibold text-white/90 backdrop-blur-sm">
            <Lock className="h-3 w-3" />
            {t("privateEvent")}
          </span>
        )}
      </div>

      {count > 1 && (
        <button
          type="button"
          onClick={() => setPaused((p) => !p)}
          aria-label={paused ? t("resumeSlideshow") : t("pauseSlideshow")}
          className="absolute right-3 top-3 inline-flex h-9 w-9 items-center justify-center rounded-md bg-black/60 text-white transition-colors hover:bg-black/80 sm:right-4 sm:top-4"
        >
          {paused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
        </button>
      )}

      {/* Pointer users get arrows on the photo's sides; on touch the photo
          is swiped. */}
      {count > 1 && (
        <>
          <button type="button" onClick={() => go(-1)} aria-label={t("previous")} className="absolute left-3 top-1/2 hidden h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-black/45 text-white backdrop-blur-sm transition-colors hover:bg-black/70 sm:inline-flex">
            <ChevronLeft className="h-5 w-5" />
          </button>
          <button type="button" onClick={() => go(1)} aria-label={t("nextMedia")} className="absolute right-3 top-1/2 hidden h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-black/45 text-white backdrop-blur-sm transition-colors hover:bg-black/70 sm:inline-flex">
            <ChevronRight className="h-5 w-5" />
          </button>
        </>
      )}
    </section>

    {/* Below the photos, like a post: progress dots centred under the media,
        then the host, the title and the tags. */}
    <div className="bg-[color:var(--k-bg)] px-4 pb-4 pt-3 text-[color:var(--k-fg)] sm:px-5">
      {/* Where you are in the set; the photo itself is swiped (or the arrows
          used), so the dots are only a readout. */}
      {count > 1 && (
        <div className="mb-3 flex items-center justify-center gap-1.5" aria-hidden="true">
          {media.map((m, i) => (
            <span
              key={`${i}-${m.url}`}
              className={`h-1.5 w-1.5 rounded-full transition-all duration-300 ${i === safeIndex ? "scale-125 bg-[#ff5a1f]" : "bg-[color:var(--k-fg)] opacity-25"}`}
            />
          ))}
        </div>
      )}
      <div className="flex items-start gap-3 sm:gap-4">
        {host?.id ? (
          <Link to={`/host/${host.id}`} aria-label={host?.name} className="shrink-0 rounded-full transition-transform hover:scale-105">
            {avatar}
          </Link>
        ) : avatar}
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-lg font-bold sm:text-xl">{title}</h1>
          <p className="mt-0.5 flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 text-sm font-semibold text-[color:var(--k-muted)]">
            <span className="inline-flex min-w-0 items-center gap-1 truncate">
              {host?.username}
              <BadgeCheck className="h-4 w-4 shrink-0 text-[#60a5fa]" aria-label={t("verifiedSeller")} />
            </span>
          </p>
          {chips.length > 0 && (
            <div className="mt-2 flex min-w-0 flex-wrap gap-2">
              {chips.map((chip) => <HeroChip key={chip}>{chip}</HeroChip>)}
            </div>
          )}
          {/* The host's socials on one line under the chips; the label
              truncates before anything wraps. */}
          {socialLinks.length > 0 && (
            <div className="mt-2 flex min-w-0 flex-nowrap items-center gap-1.5">
              <span className="mr-0.5 min-w-0 truncate text-xs font-semibold text-[color:var(--k-muted)]">
                {t("hostSocialHeading", { host: host?.username || host?.name || "" })}
              </span>
              {socialLinks.map(({ key, url, label, Icon }) => (
                <a
                  key={key}
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer nofollow"
                  aria-label={label}
                  title={label}
                  className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[color:var(--k-elevated)] text-[color:var(--k-fg)] transition-colors hover:bg-[#ff5a1f] hover:text-white"
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </a>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
    </>
  );
}

// Open by default, showing the description, the remaining specifics and the
// host's note; visitors can fold it to one summary bar (a preview line plus
// the key facts).
const ITEM_HIGHLIGHT_COUNT = 3;

// X's own logo; lucide only ships the old Twitter bird. Takes the same
// className / aria props as the lucide icons beside it.
function XLogo(props) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" {...props}>
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  );
}

// The host's social pages, in display order. Brand names stay untranslated.
const HOST_SOCIAL_PLATFORMS = [
  { key: "instagram", label: "Instagram", Icon: Instagram },
  { key: "tiktok", label: "TikTok", Icon: Music2 },
  { key: "x", label: "X", Icon: XLogo },
  { key: "youtube", label: "YouTube", Icon: Youtube },
  { key: "facebook", label: "Facebook", Icon: Facebook },
  { key: "snapchat", label: "Snapchat", Icon: Ghost },
  { key: "website", label: null, Icon: Globe },
];

// The host's links that can be shown. Only real web links are rendered,
// whatever was stored.
function buildHostSocialLinks(social, t) {
  return HOST_SOCIAL_PLATFORMS.map((platform) => ({
    ...platform,
    url: String(social?.[platform.key] || "").trim(),
    label: platform.label || t("hostSocialWebsite"),
  })).filter((link) => /^https?:\/\//i.test(link.url));
}

function ItemDetails({ description, includes, includesByPlace, formatPlace, specs, t }) {
  const reduceMotion = useReducedMotion();
  const [open, setOpen] = useState(true);
  const [expandedText, setExpandedText] = useState(false);
  const text = String(description || "").trim();
  const cleanList = (list) =>
    (Array.isArray(list) ? list : []).map((entry) => String(entry ?? "").trim()).filter(Boolean);
  // Everything the prize includes, as the host listed it (often a bundle).
  const includedItems = cleanList(includes);
  // With several winners, what each place gets, 1st first. Feuds from before
  // per-place lists have none, and show the one list above for everyone.
  const placeLists = (Array.isArray(includesByPlace) ? includesByPlace : []).map(cleanList);
  const showPlaces = placeLists.length > 1 && placeLists.some((list) => list.length > 0);
  const preview = text.split("\n").find((line) => line.trim()) || "";
  const isLong = text.length > 280 || (text.match(/\n/g) || []).length > 4;
  // Winners count is always first; the host's first specs follow.
  const highlights = specs.slice(0, ITEM_HIGHLIGHT_COUNT);
  const rest = specs.slice(ITEM_HIGHLIGHT_COUNT);

  return (
    <div className="text-[color:var(--k-fg)]">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls="item-details-body"
        className="group flex w-full items-center gap-4 p-4 text-left sm:p-5"
      >
        <span className="min-w-0 flex-1">
          <span className="block text-lg font-bold leading-tight">{t("aboutThisItem")}</span>
          <span className="mt-0.5 block truncate text-sm text-[color:var(--k-muted)]">
            {preview || t("detailsCount", { n: specs.length })}
          </span>
        </span>
        {highlights.length > 0 && (
          <span className={`hidden shrink-0 items-center gap-1.5 transition-opacity duration-300 md:flex ${open ? "opacity-0" : "opacity-100"}`} aria-hidden={open}>
            {highlights.map((spec, i) => (
              <span
                key={`${spec.label}-${i}`}
                title={`${spec.label}: ${spec.value}`}
                className="max-w-[11rem] truncate rounded-full bg-[color:var(--k-elevated)] px-2.5 py-1 text-xs font-semibold text-[color:var(--k-fg)]"
              >
                <span className="font-medium text-[color:var(--k-muted)]">{spec.label}</span> {spec.value}
              </span>
            ))}
          </span>
        )}
        <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[color:var(--k-elevated)] transition-colors group-hover:bg-[color:var(--k-elevated-2)]">
          <ChevronDown className={`h-5 w-5 transition-transform duration-300 ${open ? "rotate-180" : ""}`} />
        </span>
      </button>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            id="item-details-body"
            key="item-details-body"
            initial={reduceMotion ? { opacity: 0 } : { height: 0, opacity: 0 }}
            animate={reduceMotion ? { opacity: 1 } : { height: "auto", opacity: 1 }}
            exit={reduceMotion ? { opacity: 0 } : { height: 0, opacity: 0 }}
            transition={{ duration: 0.35, ease: EASE_OUT }}
            className="overflow-hidden"
          >
            <div className="space-y-6 px-4 pb-6 pt-1 sm:px-5">
              {highlights.length > 0 && (
                <div className="grid grid-cols-3 gap-2">
                  {highlights.map((spec, i) => (
                    <motion.div
                      key={`${spec.label}-${i}`}
                      initial={reduceMotion ? false : { opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.3, delay: 0.08 + i * 0.06, ease: EASE_OUT }}
                      className="min-w-0 rounded-lg bg-[color:var(--k-bg)] px-3 py-3 text-center"
                    >
                      <div className="truncate text-[11px] font-semibold uppercase tracking-wider text-[color:var(--k-muted)]">{spec.label}</div>
                      <div className="mt-1 break-words text-base font-bold leading-tight [overflow-wrap:anywhere]">{spec.value}</div>
                    </motion.div>
                  ))}
                </div>
              )}

              {showPlaces ? (
                <section>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[color:var(--k-muted)]">{t("includesHeading")}</h3>
                  <div className="mt-2 space-y-4">
                    {placeLists.map((list, place) => list.length > 0 && (
                      <div key={place}>
                        <h4 className="text-sm font-bold text-[#ff5a1f]">{formatPlace(place + 1)}</h4>
                        <ul className="mt-1.5 grid gap-x-8 gap-y-1.5 sm:grid-cols-2">
                          {list.map((entry, i) => (
                            <li key={`${entry}-${i}`} className="flex items-start gap-2 text-[15px] leading-snug">
                              <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#ff5a1f]" aria-hidden="true" />
                              <span className="min-w-0 break-words font-semibold [overflow-wrap:anywhere]">{entry}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                </section>
              ) : includedItems.length > 0 && (
                <section>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[color:var(--k-muted)]">{t("includesHeading")}</h3>
                  <ul className="mt-2 grid gap-x-8 gap-y-1.5 sm:grid-cols-2">
                    {includedItems.map((entry, i) => (
                      <li key={`${entry}-${i}`} className="flex items-start gap-2 text-[15px] leading-snug">
                        <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#ff5a1f]" aria-hidden="true" />
                        <span className="min-w-0 break-words font-semibold [overflow-wrap:anywhere]">{entry}</span>
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              {text && (
                <section>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[color:var(--k-muted)]">{t("descriptionHeading")}</h3>
                  <p className={`mt-2 whitespace-pre-line break-words text-[15px] leading-relaxed text-[color:var(--k-soft)] [overflow-wrap:anywhere] ${expandedText ? "" : "line-clamp-5"}`}>
                    {text}
                  </p>
                  {isLong && (
                    <button
                      type="button"
                      onClick={() => setExpandedText((v) => !v)}
                      className="mt-2 inline-flex items-center gap-1 text-sm font-bold text-[#ff5a1f] transition-colors hover:text-[#ff7a45]"
                    >
                      {expandedText ? t("showLess") : t("readMore")}
                      <ChevronDown className={`h-4 w-4 transition-transform duration-300 ${expandedText ? "rotate-180" : ""}`} />
                    </button>
                  )}
                </section>
              )}

              {rest.length > 0 && (
                <section>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[color:var(--k-muted)]">{t("specificsHeading")}</h3>
                  <dl className="mt-2 grid sm:grid-cols-2 sm:gap-x-8">
                    {rest.map((spec, i) => (
                      <div
                        key={`${spec.label}-${i}`}
                        className="flex items-baseline justify-between gap-4 border-b border-[color:var(--k-elevated)] py-2.5"
                      >
                        <dt className="shrink-0 text-sm text-[color:var(--k-muted)]">{spec.label}</dt>
                        <dd className="min-w-0 break-words text-right text-sm font-semibold [overflow-wrap:anywhere]">{spec.value}</dd>
                      </div>
                    ))}
                  </dl>
                </section>
              )}

            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// The home page's live leaderboard, fed by this FEUD's own standings. Used as
// the pinned rail on wide screens and inline on smaller ones.
function LeaderboardCard({
  entries,
  loading,
  winnersCount,
  isLive,
  currentUsername,
  boostedPlayerIds,
  boostedPlayerKeys,
  boostCatalog,
  onPlay,
  onOpenEntry,
  frame = "",
  t,
}) {
  const reduceMotion = useReducedMotion();
  const leader = entries[0];
  const [beatBefore, beatAfter] = t("railBeatToTake").split("{time}");
  const myRank = currentUsername
    ? entries.findIndex((e) => (e.username || e.full_name) === currentUsername) + 1
    : 0;
  // The rows' layout animation measures the whole page (a forced layout) on
  // every render unless told what it depends on. This page re-renders for the
  // slideshow, the polls and every timer, so without this the measuring alone
  // kept a laptop core busy and phones hot. Rows only move when the order does.
  const rowOrderKey = entries.map((e, i) => e.id ?? e.username ?? i).join(",");
  return (
    <div className={`flex h-full flex-col bg-[color:var(--k-bg)] p-3 text-[color:var(--k-fg)] ${frame}`}>
      <div className="flex items-center justify-between rounded-md border border-[color:var(--k-elevated)] bg-[color:var(--k-surface)] px-3 py-2.5">
        <span className="flex items-center gap-2 text-lg font-bold">
          <ListOrdered className="h-5 w-5" />
          {t("leaderboard")}
        </span>
        {isLive ? (
          <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[color:var(--k-live-text)]">
            <span className="h-2 w-2 animate-pulse rounded-full bg-[#53fc18]" aria-hidden="true" />
            {t("live")}
          </span>
        ) : (
          <span className="text-xs font-bold uppercase tracking-wider text-[color:var(--k-muted)]">{t("railFinalStandings")}</span>
        )}
      </div>

      <ol className="mt-2 min-h-0 flex-1 space-y-1 overflow-y-auto pr-1 no-scrollbar" aria-live="polite">
        {loading && !entries.length && Array.from({ length: 8 }).map((_, i) => (
          <li key={i} className="h-6 animate-pulse rounded bg-[color:var(--k-surface-2)]" />
        ))}
        {!loading && !entries.length && (
          <li className="flex h-full flex-col items-center justify-center gap-2 px-6 text-center text-sm text-[color:var(--k-muted)]">
            <Trophy className="h-8 w-8 text-[color:var(--k-border)]" />
            {t("railNoTimesYet")}
          </li>
        )}
        {entries.map((entry, idx) => {
          const rank = idx + 1;
          const name = entry.username || entry.full_name || t("anonymous");
          const isYou = Boolean(currentUsername) && name === currentUsername;
          const prev = entry.prev_rank ?? null;
          const delta = prev != null ? prev - rank : 0;
          const boosted = boostedPlayerIds.has(String(entry.id));
          const usedKey = boosted ? boostedPlayerKeys.get(String(entry.id)) || "" : "";
          const BoostIcon = BOOST_ICONS[usedKey] || Star;
          const boostName = boosted ? boostCatalog.find((boost) => boost?.boost_key === usedKey)?.name : null;
          const boostLabel = boostName ? t("boostedRunWith", { boost: boostName }) : t("boostedRunTooltip");
          return (
            // layout: rows glide to their new place when the standings change.
            <motion.li
              key={entry.id ?? name}
              layout={!reduceMotion}
              layoutDependency={rowOrderKey}
              initial={reduceMotion ? false : { opacity: 0, x: 12 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ layout: { type: "spring", stiffness: 380, damping: 34 }, duration: 0.3, delay: Math.min(idx, 12) * 0.025 }}
              className={`flex items-center gap-2 rounded px-1 py-1 text-[15px] leading-snug ${isYou ? "bg-[#ff5a1f]/15" : "hover:bg-[color:var(--k-surface)]"}`}
            >
              <span className={`inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded px-1 text-[11px] font-black ${RANK_BADGE[rank] || "bg-[color:var(--k-elevated)] text-[color:var(--k-fg)]"}`}>
                {rank}
              </span>
              {rank <= winnersCount && (
                <Trophy className="h-3.5 w-3.5 shrink-0 text-[#f5c542]" aria-label={t("winningPositionTooltip")} />
              )}
              <PlayerAvatar picture={entry.profile_picture} seed={entry.id || entry.username} size={20} />
              <span className="min-w-0 truncate font-bold" style={{ color: isYou ? "#ff5a1f" : colorFor(name) }}>
                {name}{isYou ? ` ${t("youSuffix")}` : ""}:
              </span>
              {boosted && (
                <span className="shrink-0 leading-none text-yellow-400" title={boostLabel} aria-label={boostLabel}>
                  <BoostIcon className="h-3.5 w-3.5" fill={BOOST_OUTLINE_ICONS.has(usedKey) ? "none" : "currentColor"} />
                </span>
              )}
              <span className="ml-auto shrink-0 font-mono text-sm font-semibold">
                {formatTimeMs(entry.best_time_ms ?? entry.score_time_ms)}
              </span>
              {delta > 0 && <span className="shrink-0 text-[11px] font-bold text-[color:var(--k-live-text)]">{"▲"}{delta}</span>}
              {delta < 0 && <span className="shrink-0 text-[11px] font-bold text-[#fc8181]">{"▼"}{Math.abs(delta)}</span>}
            </motion.li>
          );
        })}
      </ol>

      {isLive && (
        <button
          type="button"
          onClick={onPlay}
          className="group mt-2 flex w-full items-center justify-between gap-2 rounded-md border border-[color:var(--k-border)] bg-[color:var(--k-surface)] px-3 py-2.5 text-left text-sm text-[color:var(--k-muted)] transition-colors hover:bg-[color:var(--k-elevated)]"
        >
          <span className="truncate">
            {leader ? (
              <>
                {beatBefore}
                <span className="font-mono font-bold text-[color:var(--k-fg)]">{formatTimeMs(leader.best_time_ms ?? leader.score_time_ms)}</span>
                {beatAfter}
              </>
            ) : t("railSetFirstTime")}
          </span>
          <span className="inline-flex h-8 shrink-0 items-center rounded bg-[#ff5a1f] px-3 text-xs font-bold text-black transition-transform group-hover:scale-105">{t("railPlay")}</span>
        </button>
      )}
      {onOpenEntry && (
        <button
          type="button"
          onClick={onOpenEntry}
          className="mt-2 w-full text-center text-xs font-semibold text-[color:var(--k-muted)] transition-colors hover:text-[#ff5a1f]"
        >
          {myRank > 0 ? t("railYourRank", { rank: myRank }) : t("myEntry")}
        </button>
      )}
    </div>
  );
}

// The game and registration, shown in the page right below the item details
// and running the full width of the column. Every Play button scrolls here.
const JOIN_SECTION_ID = "join-feud";

// All-time average of the stars players gave this game, under its title.
// `rating` is set for a registered player: the stars become clickable and a
// click rates the game.
function GameRatingSummary({ game, t, rating }) {
  const count = Number(game?.rating_count) || 0;
  const avg = Number(game?.rating_avg) || 0;
  const avgText = avg.toFixed(1);
  const myRating = rating?.myRating || 0;

  let note = null;
  if (rating?.notice) {
    note = (
      <span className={`text-[11px] font-semibold ${rating.notice.ok ? "text-yellow-300" : "text-red-300"}`}>
        {rating.notice.text}
      </span>
    );
  } else if (rating) {
    note = (
      <span className="text-[11px] font-semibold text-yellow-300">
        {myRating > 0 ? t("yourRating", { n: myRating }) : t("rateThisGame")}
      </span>
    );
  }

  return (
    <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1">
      <StarRatingDisplay
        value={avg}
        size={rating ? 18 : 14}
        emptyColor="#ffffff"
        label={rating ? t("rateThisGame") : count > 0 ? t("ratingAria", { avg: avgText }) : t("noRatingsYet")}
        onRate={rating?.onRate}
        disabled={rating?.disabled}
        starLabel={(n) => t("rateStar", { n })}
      />
      {count > 0 ? (
        <>
          <span className="text-[12px] font-bold text-white">{avgText}</span>
          <span className="text-[11px] font-medium text-white/70">
            {count === 1 ? t("ratingOne") : t("ratingMany", { count })}
          </span>
        </>
      ) : (
        <span className="text-[11px] font-medium text-white/70">{t("noRatingsYet")}</span>
      )}
      {note}
    </div>
  );
}

function JoinPanel({ game, rating, previewUrl, hold, onHowToPlay, t, children }) {
  const videoRef = useRef(null);

  // Same as the hero: behind the game, scrolled away or in a background tab
  // this would keep decoding, and on iOS that extra memory is what gets the
  // tab killed and reloaded.
  useVisibleVideo(videoRef, { hold, src: previewUrl });

  return (
    <section
      aria-label={t("joinTitle")}
      className="w-full bg-[color:var(--k-surface)] text-[color:var(--k-fg)]"
    >
      <div className="relative h-52 overflow-hidden bg-neutral-900 text-white sm:h-64">
        {previewUrl ? (
          <video ref={videoRef} src={previewUrl} className="absolute inset-0 h-full w-full object-cover opacity-80" autoPlay muted loop playsInline />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center">
            <Gamepad2 className="h-12 w-12 text-white/30" />
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-black/10" />
        <div className="absolute inset-x-0 bottom-0 p-5 sm:px-8">
          <span className="rounded-full bg-white/15 px-2.5 py-1 text-[10px] font-bold uppercase tracking-widest backdrop-blur">
            {t("activeChallenge")}
          </span>
          <h2 className="mt-2 text-2xl font-bold">{game?.title || t("challengeFallback")}</h2>
          {game?.developer && (
            <p className="text-[11px] font-semibold uppercase tracking-widest text-white/70">{t("gameCredit", { name: game.developer })}</p>
          )}
          {game && <GameRatingSummary game={game} t={t} rating={rating} />}
        </div>
      </div>

      <div className="space-y-5 px-4 py-6 sm:px-8 sm:py-8">
        <div className="flex items-start justify-between gap-4">
          <p className="text-sm leading-relaxed text-[color:var(--k-muted)]">{game?.description || t("challengeDescriptionFallback")}</p>
          <button
            type="button"
            onClick={onHowToPlay}
            className="shrink-0 rounded-full border border-[color:var(--k-elevated)] px-4 py-2 text-[11px] font-bold uppercase tracking-widest text-[color:var(--k-soft)] transition-colors hover:bg-[color:var(--k-surface-2)] hover:text-[color:var(--k-fg)]"
          >
            {t("howToPlay")}
          </button>
        </div>
        {children}
      </div>
    </section>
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
  const language = useAppLanguage("en");
  const [feud, setFeud] = useState(null);
  const navigationType = useNavigationType();
  // Opening a FEUD lands on the very top, photos in full. The app's own
  // scroll-to-top runs while this page is still loading, and on iPhones a
  // flick on the previous page can keep the page coasting after it, leaving
  // it a little way down. So once the FEUD is on screen: stop any coasting
  // (briefly locking the scroll does that), go to the top, and unlock. Back
  // and forward (POP) keep the browser's restored position.
  const feudLoaded = Boolean(feud?.id);
  useLayoutEffect(() => {
    if (!feudLoaded || navigationType === "POP") return undefined;
    const html = document.documentElement;
    const prev = html.style.overflow;
    html.style.overflow = "hidden";
    window.scrollTo(0, 0);
    const frame = requestAnimationFrame(() => {
      html.style.overflow = prev;
      window.scrollTo(0, 0);
    });
    return () => {
      cancelAnimationFrame(frame);
      html.style.overflow = prev;
    };
  }, [feudLoaded, slug, navigationType]);
  const [leaderboard, setLeaderboard] = useState([]);
  const prevLeaderboardRef = useRef([]);
  const leaderboardRef = useRef([]);
  // Last standings / boost flags handed to React, as JSON, so a poll that
  // brings back the same thing can skip the re-render.
  const leaderboardSignatureRef = useRef("");
  const boostFlagsSignatureRef = useRef("");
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
  // Email sign-up is two steps: details, then an optional profile picture.
  // 1 details, 2 confirm the emailed code, 3 optional photo, then register.
  const [registrationStep, setRegistrationStep] = useState(1);
  // The emailed-code step: the code typed so far, which address the last code
  // went to, and the token a confirmed code earns (sent with registration).
  const [verifyCode, setVerifyCode] = useState("");
  const [verifyCodeSentTo, setVerifyCodeSentTo] = useState("");
  const [verifiedEmail, setVerifiedEmail] = useState({ email: "", token: "" });
  const [verifyBusy, setVerifyBusy] = useState(false);
  const [verifyNotice, setVerifyNotice] = useState("");
  // Photo picked during registration (either flow); uploaded once the player exists.
  const [pictureFile, setPictureFile] = useState(null);
  // Upload from the registered card (a retry, or a later change of photo).
  const [pictureUploading, setPictureUploading] = useState(false);
  const [pictureNotice, setPictureNotice] = useState("");
  const cardPictureInputRef = useRef(null);
  // Game rating from the registered card.
  const [ratingSubmitting, setRatingSubmitting] = useState(false);
  const [ratingNotice, setRatingNotice] = useState(null);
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
  const [googleReferralCode, setGoogleReferralCode] = useState("");
  // "Copy code" feedback on the registered card.
  const [referralCodeCopied, setReferralCodeCopied] = useState(false);
  // The feud's players, suggested in the referral-code field at sign-up.
  const [referralPlayers, setReferralPlayers] = useState([]);
  const [googleSubmitting, setGoogleSubmitting] = useState(false);
  const [googleError, setGoogleError] = useState(null);
  const [returningError, setReturningError] = useState(null);
  const [chatEmail, setChatEmail] = useState("");
  const [forgotPasswordOpen, setForgotPasswordOpen] = useState(false);
  const [forgotPasswordEmail, setForgotPasswordEmail] = useState("");
  const [forgotPasswordLoading, setForgotPasswordLoading] = useState(false);
  const [forgotPasswordSuccess, setForgotPasswordSuccess] = useState(false);
  const [forgotPasswordError, setForgotPasswordError] = useState(null);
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
  const [registrationModalOpen, setRegistrationModalOpen] = useState(false);
  // The join dialog holds registration, the game and how it works.
  // Brings the registration panel (below the item details) into view.
  const scrollToJoin = useCallback(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    document.getElementById(JOIN_SECTION_ID)?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  }, []);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [fullscreenOpen, setFullscreenOpen] = useState(false);
  const fetchedPlayerRef = useRef(null);
  const loggedOutRef = useRef(false);
  const gameFrameRef = useRef(null);
  // Anti-bot: one-time server-issued nonce for the current recorded attempt.
  const attemptNonceRef = useRef(null);
  const suppressMediaClickRef = useRef(false);
  const suppressMediaClickTimerRef = useRef(null);
  const [showSpamNotice, setShowSpamNotice] = useState(false);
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

  // The prepaid Boost balance (docs/boost_balance_spec.md), shared across
  // every feud by the player's email: {status, paid_cents, credit_cents,
  // total_cents, frozen}, null until loaded. status "needs_proof" means the
  // email has a balance this player must confirm with a password first.
  const [boostMoney, setBoostMoney] = useState(null);
  // Boosts a run may use, repeats allowed; the server enforces it.
  const [boostsPerAttempt, setBoostsPerAttempt] = useState(2);
  const [topupCustom, setTopupCustom] = useState("");
  const [balanceLinkPassword, setBalanceLinkPassword] = useState("");
  const [balanceLinkBusy, setBalanceLinkBusy] = useState(false);
  const [balanceLinkError, setBalanceLinkError] = useState("");

  // A live Unlimited Boost Pass bought before the balance model: it pays for
  // every boost until it lapses. Passes are no longer sold.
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

  // The boosts spent this attempt, in order, repeats included. A run may use
  // any two, the same one twice if the player likes (a live pass keeps its own
  // rule of one of each, no cap). Mirrors the server rule so the buttons grey
  // out immediately instead of the player discovering the limit via an error.
  // Cleared whenever a new attempt nonce is issued.
  const [boostUsedList, setBoostUsedList] = useState(() => []);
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

  // A winning place as a heading, the way each language writes it: "1st place",
  // "1re place", "1.º puesto", "1. Platz", "第 1 名", "1位"...
  const formatPlace = useCallback((place) => {
    switch (language) {
      case "fr":
        return `${place}${place === 1 ? "re" : "e"} place`;
      case "es":
        return `${place}.º puesto`;
      case "pt":
        return `${place}.º lugar`;
      case "it":
        return `${place}º posto`;
      case "de":
        return `${place}. Platz`;
      case "zh":
        return `第 ${place} 名`;
      case "ja":
        return `${place}位`;
      case "ar":
        return `المركز ${place}`;
      default: {
        const tens = place % 100;
        const suffix = tens >= 11 && tens <= 13 ? "th" : { 1: "st", 2: "nd", 3: "rd" }[place % 10] || "th";
        return `${place}${suffix} place`;
      }
    }
  }, [language]);

  // Host-written copy per boost, with generic wording as a fallback so an
  // unfilled catalogue column never leaves a card blank.
  const describeBoost = useCallback((boost) => {
    const written = String(boost?.description || "").trim();
    if (written) return written;
    const durationMs = Number(boost?.duration_ms) || 0;
    // Instant boosts carry a nominal duration only to satisfy the activation
    // row's min:1 filter, so quoting it back at the player would be a lie.
    if (durationMs < 1000) return t("boostPanelHintInstant");
    // Pack size is deliberately absent: the buy button underneath already
    // states it, next to the price it belongs to.
    return t("boostPanelHint", { seconds: Math.round(durationMs / 1000) });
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

  // The balance a player can spend right now: theirs (linked), and not on hold.
  const boostMoneyCents = boostMoney?.status === "linked" && !boostMoney?.frozen
    ? Number(boostMoney?.total_cents) || 0
    : 0;

  // The usage bar under the boost list: what's left since the last top-up or
  // credit (full_cents, from the server), shrinking with every paid boost
  // until it's empty. Shown for the player's own usage, or an empty bar
  // before their first top-up.
  const boostUsageMeter = useMemo(() => {
    if (!boostMoney || (boostMoney.status !== "linked" && boostMoney.status !== "none")) return null;
    const left = Number(boostMoney.total_cents) || 0;
    const full = Math.max(Number(boostMoney.full_cents) || 0, left);
    const pct = full > 0 ? Math.min(100, Math.max(0, (left / full) * 100)) : 0;
    return { left, full, pct };
  }, [boostMoney]);

  // A boost the player can actually fire, in the order the server pays for
  // it: a live pass, a free (or previously bought) one of that kind, then the
  // balance at the boost's per-use price. Every "can they fire this" question
  // below goes through here so the three are never honoured in one place and
  // forgotten in another.
  const hasBoostToSpend = useCallback(
    (boost) => {
      if (boostUnlimited || Number(boost?.balance) > 0) return true;
      const price = Number(boost?.use_price_cents) || 0;
      return price > 0 && boostMoneyCents >= price;
    },
    [boostUnlimited, boostMoneyCents]
  );

  // Every boost the game offers that can be had: any of them under a pass,
  // otherwise those sold per use or still held. No picking beforehand — a run
  // may use any two (see boostAttemptFull).
  const boostUsable = useMemo(
    () => boostCatalog.filter(
      (boost) => boostUnlimited || Number(boost?.balance) > 0 || Number(boost?.use_price_cents) > 0
    ),
    [boostUnlimited, boostCatalog]
  );

  // Two boosts per attempt, repeats allowed. Once two are spent every button
  // greys out for this run. A live pass has no cap but one of each instead.
  const boostAttemptFull = !boostUnlimited && boostUsedList.length >= boostsPerAttempt;
  const boostSpentUnderPass = useCallback(
    (key) => boostUnlimited && boostUsedList.includes(key),
    [boostUnlimited, boostUsedList]
  );

  const formatUsdCents = useCallback(
    (cents) => `$${((Number(cents) || 0) / 100).toFixed(2)}`,
    []
  );

  // The boost the space bar fires: the first usable one they actually hold,
  // so the shortcut stays useful without silently picking an empty wallet.
  // Under a pass every boost qualifies, so this is simply the first one not
  // yet fired this run.
  //  Only free (held) boosts, or any under a pass: a fallback key must never
  //  spend money the player didn't explicitly point at.
  const defaultBoostKey = useMemo(() => {
    if (boostAttemptFull) return null;
    const held = boostUsable.find(
      (boost) => (boostUnlimited || Number(boost?.balance) > 0) && !boostSpentUnderPass(boost?.boost_key)
    );
    return held ? held.boost_key : null;
  }, [boostUsable, boostSpentUnderPass, boostUnlimited, boostAttemptFull]);

  // Maps a physical key to one of the usable boosts. Space falls back to
  // whatever the player holds so it stays useful in games that don't have a
  // transparent boost.
  const shortcutBoostKey = useCallback((rawKey) => {
    const pressed = String(rawKey || "").toLowerCase();
    const has = (key) => boostUsable.some((boost) => boost?.boost_key === key);
    if (pressed === " " || pressed === "space" || pressed === "spacebar") {
      if (has("transparent")) return "transparent";
      if (has("ghost")) return "ghost";
      return defaultBoostKey;
    }
    const match = Object.keys(BOOST_SHORTCUTS).find(
      (key) => BOOST_SHORTCUTS[key] === pressed && has(key)
    );
    return match || null;
  }, [boostUsable, defaultBoostKey]);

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
      const res = await boostGetBalance({ feudId: feud.id, playerId, playerToken: token, includeAll: true });
      if (res && typeof res === "object" && !res.status && Array.isArray(res.boosts)) {
        setBoostCatalog(res.boosts);
        setBoostMoney(res.money ?? null);
        setBoostsPerAttempt(Number(res.boosts_per_attempt) || 2);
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
      const pairs = Array.isArray(res?.boosted_players) ? res.boosted_players : [];
      // Same as the standings: an unchanged answer must not re-render the page.
      const signature = JSON.stringify([ids, pairs]);
      if (signature === boostFlagsSignatureRef.current) return;
      boostFlagsSignatureRef.current = signature;
      setBoostedPlayerIds(new Set(ids.map((id) => String(id))));

      // Which boost each of them used, so the row shows the matching icon.
      // Runs recorded before boosts had keys map to "", which falls through to
      // the default icon rather than losing the marker entirely.
      setBoostedPlayerKeys(
        new Map(pairs.map((row) => [String(row?.feud_player_id), String(row?.boost_key || "")]))
      );
    } catch (_) {
      // Leave the previous flags in place rather than clearing stars on a blip.
    }
  }, [feud?.slug, slug]);

  // Top up the prepaid balance: off to Stripe Checkout, back to this feud with
  // ?topup_session=... (settled by the effect further down). Whole dollars,
  // $5 to $200; the server re-checks the amount.
  // In the iOS/Android apps the top-up button only exists where the store
  // allows linking out to a web payment (see lib/storefront.js); there the
  // Stripe page opens in a browser sheet and is confirmed when it closes.
  const webTopupAllowed = useWebTopupAllowed();
  const pendingAppTopupRef = useRef(null);

  const handleTopUp = useCallback(async (amountCents) => {
    if (boostsLocked || !webTopupAllowed) return;
    const cents = Math.round(Number(amountCents) || 0);
    if (cents < 500 || cents > 20000 || cents % 100 !== 0) {
      setBoostNotice(t("boostTopUpInvalid"));
      return;
    }
    const playerId = registrationSummary?.player_id;
    const token = getPlayerToken();
    if (!feud?.id || !playerId || !token) {
      setBoostNotice(t("boostNeedSession"));
      return;
    }
    setBoostBusyKey("topup");
    setBoostNotice("");
    try {
      const res = await boostTopupCheckout({
        feudId: feud.id,
        playerId,
        playerToken: token,
        amountCents: cents,
        // The app's Stripe page returns to a "go back to the app" page.
        returnPath: isNativeApp() ? "/app-return" : `/feud/${feud.slug || slug}`,
      });
      if (res?.checkout_url) {
        if (isNativeApp()) {
          pendingAppTopupRef.current = res.session_id || null;
          await openExternal(res.checkout_url);
          return;
        }
        window.location.assign(res.checkout_url);
        return;
      }
      setBoostNotice(res?.message || t("boostCheckoutFailed"));
    } catch (err) {
      setBoostNotice(err?.message || t("boostCheckoutFailed"));
    } finally {
      setBoostBusyKey(null);
    }
  }, [boostsLocked, webTopupAllowed, feud?.id, feud?.slug, slug, registrationSummary?.player_id, getPlayerToken, t]);

  // App only: when the Stripe sheet closes (or the app comes back), settle the
  // top-up the player just made. Nothing is said if they closed without paying.
  useEffect(() => {
    if (!isNativeApp()) return undefined;
    return onAppReturn(async () => {
      const sessionId = pendingAppTopupRef.current;
      const playerId = registrationSummary?.player_id;
      const token = getPlayerToken();
      if (!sessionId || !feud?.id || !playerId || !token) {
        if (feud?.id) refreshBoostBalance();
        return;
      }
      try {
        const res = await boostTopupConfirm({ feudId: feud.id, playerId, playerToken: token, sessionId });
        if (res && !res.status && res.settled) {
          pendingAppTopupRef.current = null;
          if (res.balance) setBoostMoney(res.balance);
          setBoostNotice(t("boostTopUpComplete", { amount: formatUsdCents(res.amount_cents) }));
        }
      } catch (_) {
        // The webhook settles it too; the refresh below catches up.
      }
      refreshBoostBalance();
    });
  }, [feud?.id, registrationSummary?.player_id, getPlayerToken, refreshBoostBalance, formatUsdCents, t]);

  // The custom amount field: whole dollars typed by the player.
  const handleTopUpCustom = useCallback(() => {
    const dollars = Number(String(topupCustom).trim());
    if (!Number.isInteger(dollars)) {
      setBoostNotice(t("boostTopUpInvalid"));
      return;
    }
    handleTopUp(dollars * 100);
  }, [topupCustom, handleTopUp, t]);

  // A balance from another feud (same email): the password of the player
  // account there proves it's theirs, after which it shows and works here.
  const handleBalanceLink = useCallback(async (event) => {
    event?.preventDefault?.();
    const playerId = registrationSummary?.player_id;
    const token = getPlayerToken();
    if (!feud?.id || !playerId || !token) {
      setBalanceLinkError(t("boostNeedSession"));
      return;
    }
    if (!balanceLinkPassword) return;
    setBalanceLinkBusy(true);
    setBalanceLinkError("");
    try {
      const res = await boostBalanceLink({
        feudId: feud.id,
        playerId,
        playerToken: token,
        password: balanceLinkPassword,
      });
      if (!res || res.status || !res.linked) {
        setBalanceLinkError(res?.message || t("boostLinkFailed"));
        return;
      }
      setBalanceLinkPassword("");
      if (res.balance) setBoostMoney(res.balance);
      await refreshBoostBalance();
    } catch (err) {
      setBalanceLinkError(err?.message || t("boostLinkFailed"));
    } finally {
      setBalanceLinkBusy(false);
    }
  }, [feud?.id, registrationSummary?.player_id, getPlayerToken, balanceLinkPassword, refreshBoostBalance, t]);

  const handleActivateBoost = useCallback(async (boostKey) => {
    if (boostsLocked) return;
    // The game iframe does not exist yet during the 3-2-1, so an activation here
    // would debit a paid boost server-side and post its message into nothing.
    if (countdownRef.current > 0) return;
    const key = boostKey || defaultBoostKey;
    if (!key) return;
    if (boostActiveKey || boostBusyKey || boostSpentUnderPass(key)) return;
    if (boostAttemptFull) {
      setBoostNotice(t("boostAttemptFull"));
      return;
    }

    const playerId = registrationSummary?.player_id;
    const token = getPlayerToken();
    if (!feud?.id || !playerId || !token) {
      setBoostNotice(t("boostNeedSession"));
      return;
    }

    const entry = boostUsable.find((boost) => boost?.boost_key === key);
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
      // Paid from the balance: show what's left now. The split between free
      // credit and paid money catches up on the next refresh after the run.
      if (res.paid_with === "balance") {
        const left = Number(res.money_left_cents) || 0;
        setBoostMoney((current) => (current ? { ...current, total_cents: left } : current));
      }
      setBoostUsedList((current) => [...current, key]);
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
    boostSpentUnderPass,
    boostAttemptFull,
    boostUsable,
    hasBoostToSpend,
    feud?.id,
    registrationSummary?.player_id,
    getPlayerToken,
    gameSlug,
    refreshBoostBalance,
    t,
  ]);

  // Keeps the boost endpoint warm while a run is on. Left idle for a minute or
  // two it takes about a second longer to answer, and the leaderboard poll is
  // paused during runs, so without this a boost tap is often the slow first
  // request. One ping as the run opens, then every 25s; spends nothing.
  useEffect(() => {
    if (!playVisible || !boostSupported || isTestPlay || boostsLocked) return undefined;
    const playerId = registrationSummary?.player_id;
    if (!feud?.id || !playerId) return undefined;
    const ping = () => boostWarm({ feudId: feud.id, playerId, playerToken: getPlayerToken() });
    ping();
    const intervalId = window.setInterval(ping, 25000);
    return () => window.clearInterval(intervalId);
  }, [playVisible, boostSupported, isTestPlay, boostsLocked, feud?.id, registrationSummary?.player_id, getPlayerToken]);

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

  // Returning from a top-up Checkout (?topup_session=...): settle it now so
  // the balance shows straight away; the webhook settles it too if this
  // can't. A cancelled checkout (?topup_cancelled=1) just clears the URL.
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const sessionId = params.get("topup_session");
    const cancelledCheckout = params.get("topup_cancelled");
    if (!sessionId && !cancelledCheckout) return undefined;

    const clearParams = () => {
      const next = new URLSearchParams(window.location.search);
      next.delete("topup_session");
      next.delete("topup_cancelled");
      const qs = next.toString();
      window.history.replaceState({}, "", `${location.pathname}${qs ? `?${qs}` : ""}`);
    };

    if (!sessionId) {
      clearParams();
      return undefined;
    }

    const playerId = registrationSummary?.player_id;
    const token = getPlayerToken();
    if (!feud?.id || !playerId || !token) return undefined;

    let cancelled = false;
    (async () => {
      try {
        const res = await boostTopupConfirm({ feudId: feud.id, playerId, playerToken: token, sessionId });
        if (cancelled) return;
        if (res && !res.status) {
          if (res.balance) setBoostMoney(res.balance);
          setBoostNotice(
            res.settled
              ? t("boostTopUpComplete", { amount: formatUsdCents(res.amount_cents) })
              : t("boostTopUpPending")
          );
          await refreshBoostBalance();
        }
      } catch (_) {
        // The webhook is the fallback; the balance will catch up.
      } finally {
        if (!cancelled) clearParams();
      }
    })();

    return () => { cancelled = true; };
  }, [location.search, location.pathname, feud?.id, registrationSummary?.player_id, getPlayerToken, refreshBoostBalance, formatUsdCents, t]);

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
    setRegistrationStep(1);
    setPictureFile(null);
    setPictureNotice("");
  }, [slug]);

  // Only someone still signing up needs the player list for referral suggestions.
  const needsReferralPlayers = Boolean(feud?.id) && !registrationSummary?.player_id;
  useEffect(() => {
    if (!needsReferralPlayers) return undefined;
    let cancelled = false;
    feudGamingPlatformFeudFeudIdPlayerDirectoryGET({ feudId: feud.id })
      .then((list) => {
        if (!cancelled) setReferralPlayers(Array.isArray(list) ? list : []);
      })
      .catch(() => {
        // Suggestions are a convenience; the field still accepts a typed code.
      });
    return () => {
      cancelled = true;
    };
  }, [needsReferralPlayers, feud?.id]);

  // An invite link (?ref=<code>) fills the referral code in both sign-up forms.
  // Declared after the reset above so it runs after it on a feud change.
  useEffect(() => {
    const ref = (new URLSearchParams(location.search).get("ref") || "").trim();
    if (!ref) return;
    setRegistration((r) => ({ ...r, referral_code: ref }));
    setGoogleReferralCode(ref);
  }, [location.search, slug]);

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
    const spamNoticeTimer = setTimeout(() => {
      setShowSpamNotice(true);
    }, 180);
    return () => clearTimeout(spamNoticeTimer);
  }, [registrationSummary]);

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
          profile_picture: res.profile_picture ?? prev.profile_picture ?? null,
          my_game_rating: res.my_game_rating ?? prev.my_game_rating ?? 0,
          referral_code_self: res.referral_code ?? prev.referral_code_self,
          referrer_code_used: res.referrer_code_used ?? prev.referrer_code_used,
          referrals_count: res.referrals_count ?? prev.referrals_count ?? 0,
          referral_rewards_count: res.referral_rewards_count ?? prev.referral_rewards_count ?? 0,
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
      // The poll mostly brings back the same standings. Handing React a fresh
      // array anyway re-renders this whole page every 10s for nothing.
      const signature = JSON.stringify(list);
      if (signature !== leaderboardSignatureRef.current) {
        leaderboardSignatureRef.current = signature;
        leaderboardRef.current = list;
        setLeaderboard(list);
        setLeaderboardMeta((prev) => (prev?.total === list.length ? prev : { total: list.length }));
      }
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

  // Paused during a run: each refresh re-renders this whole page and animates
  // the rows, and a same-origin game shares the main thread, so it stutters.
  // Catches up the moment the run ends.
  const leaderboardPollStartedRef = useRef(false);
  useEffect(() => {
    if (!feud?.slug || feud.status !== "active" || playVisible) return undefined;
    if (leaderboardPollStartedRef.current) {
      fetchLeaderboard(feud.slug, { silent: true }).catch(() => {});
    }
    leaderboardPollStartedRef.current = true;
    // Skipped while the tab is in the background (a phone in a pocket, a
    // laptop tab left open); catches up the moment it comes back.
    const refresh = () => {
      if (document.visibilityState !== "visible") return;
      fetchLeaderboard(feud.slug, { silent: true }).catch(() => {});
    };
    const intervalId = setInterval(refresh, 10000);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      clearInterval(intervalId);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [feud?.slug, feud?.status, fetchLeaderboard, playVisible]);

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

  // Mobile pull-to-refresh fires on any downward drag at the top of the page:
  // a slightly diagonal swipe on the hero carousel, or a drag that chains out
  // of the leaderboard or a modal's scroll area, reloads the page mid-form.
  // Held for the whole visit, not just a run.
  useEffect(() => {
    const body = document.body;
    const html = document.documentElement;
    const prevBodyOverscrollY = body.style.overscrollBehaviorY;
    const prevHtmlOverscrollY = html.style.overscrollBehaviorY;
    body.style.overscrollBehaviorY = "none";
    html.style.overscrollBehaviorY = "none";
    return () => {
      body.style.overscrollBehaviorY = prevBodyOverscrollY;
      html.style.overscrollBehaviorY = prevHtmlOverscrollY;
    };
  }, []);

  useEffect(() => {
    if (!playVisible || !playUrl) return undefined;

    const body = document.body;
    const html = document.documentElement;
    const scrollY = window.scrollY;

    const prevBodyOverflow = body.style.overflow;
    const prevBodyPosition = body.style.position;
    const prevBodyTop = body.style.top;
    const prevBodyWidth = body.style.width;
    // Longhands, so restoring them leaves the page-wide pull-to-refresh guard
    // above intact (a shorthand read comes back empty when only Y is set).
    const prevBodyOverscrollX = body.style.overscrollBehaviorX;
    const prevHtmlOverscrollX = html.style.overscrollBehaviorX;

    body.style.overflow = "hidden";
    body.style.position = "fixed";
    body.style.top = `-${scrollY}px`;
    body.style.width = "100%";
    body.style.overscrollBehaviorX = "none";
    html.style.overscrollBehaviorX = "none";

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
      body.style.overscrollBehaviorX = prevBodyOverscrollX;
      html.style.overscrollBehaviorX = prevHtmlOverscrollX;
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
                leaderboardSignatureRef.current = JSON.stringify(freshLeaderboard);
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
          // The type recorded at upload ("video/mp4"); the file host itself
          // only ever says "application/octet-stream". See useTypedVideoSrc.
          type: [item.type, item.mime].find((v) => typeof v === "string" && /^(?:video|image)\//i.test(v)) || "",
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
    const social = sellerObj?.social_links && typeof sellerObj.social_links === "object" ? sellerObj.social_links : null;

    return { avatar, name, username, id: sellerId, about, social };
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
    return {
      id: playerId,
      token: getPlayerToken(),
      username: registrationSummary?.username || null,
      picture: registrationSummary?.profile_picture || null,
    };
  }, [getPlayerToken, registrationSummary?.player_id, registrationSummary?.username, registrationSummary?.profile_picture]);

  const [showGameWarning, setShowGameWarning] = useState(false);  const [pendingPlay, setPendingPlay] = useState(false);
  const openWarningForRecordedPlay = () => {
    if (!registrationSummary) {
      setPlayNotice(t("noticeRegisterBeforePlay"));
      scrollToJoin();
      return;
    }

    if (!playUrl) {
      setPlayNotice(t("noticeMissingUrl"));
      scrollToJoin();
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
      setBoostUsedList([]);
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

  // Uploads the photo picked during registration for a player that now exists.
  // Never throws: the player is already registered, so a failed upload leaves
  // them on their generated avatar with a notice on the card to try again.
  const uploadRegistrationPicture = async (playerId, sessionToken, file) => {
    if (!file || !playerId || !sessionToken || !feud?.id) return null;
    try {
      const res = await feudGamingPlatformFeudFeudIdPlayerPlayerIdProfilePicturePOST({
        feudId: feud.id,
        playerId,
        playerToken: sessionToken,
        file,
      });
      setPictureNotice("");
      return res?.profile_picture || null;
    } catch (err) {
      console.error("[Registration] Profile picture upload failed:", err?.message);
      setPictureNotice(t("errorPhotoUpload"));
      return null;
    }
  };

  // The thanks fades back to the player's own rating after a moment; errors stay.
  useEffect(() => {
    if (!ratingNotice?.ok) return undefined;
    const timer = setTimeout(() => setRatingNotice(null), 4000);
    return () => clearTimeout(timer);
  }, [ratingNotice]);

  // Stars clicked in the game header. Shows the choice straight away and
  // rolls back if the server refuses it.
  const handleRateGame = async (stars) => {
    const playerId = registrationSummary?.player_id;
    if (!playerId || !feud?.id || ratingSubmitting) return;
    const previous = registrationSummary?.my_game_rating || 0;
    setRatingNotice(null);
    setRatingSubmitting(true);
    setRegistrationSummary((prev) => (prev ? { ...prev, my_game_rating: stars } : prev));
    try {
      const res = await feudGamingPlatformFeudFeudIdPlayerPlayerIdRateGamePOST({
        feudId: feud.id,
        playerId,
        playerToken: getPlayerToken(),
        stars,
      });
      setGame((prev) => (prev ? { ...prev, rating_avg: res?.rating_avg, rating_count: res?.rating_count } : prev));
      setRatingNotice({ ok: true, text: t("ratingThanks") });
    } catch (err) {
      setRegistrationSummary((prev) => (prev ? { ...prev, my_game_rating: previous } : prev));
      setRatingNotice({ ok: false, text: err?.status === 403 ? err.message : t("errorRatingFailed") });
    } finally {
      setRatingSubmitting(false);
    }
  };

  // Photo picked from the registered card's avatar.
  const handleCardPictureChange = async (event) => {
    const file = event.target.files?.[0];
    // Cleared so picking the same file again still fires onChange.
    event.target.value = "";
    if (!file || !registrationSummary?.player_id) return;
    const problem = profilePictureError(file, pictureCopy);
    if (problem) {
      setPictureNotice(problem);
      return;
    }
    setPictureUploading(true);
    try {
      const picture = await uploadRegistrationPicture(registrationSummary.player_id, getPlayerToken(), file);
      if (picture) setRegistrationSummary((prev) => (prev ? { ...prev, profile_picture: picture } : prev));
    } finally {
      setPictureUploading(false);
    }
  };

  // Step 1: check the details, then move on to the optional picture step.
  // The player's referral code is their username in this feud, unique within it.
  const referralCode = registrationSummary?.referral_code_self || registrationSummary?.username || "";

  const handleCopyReferralCode = async () => {
    if (!referralCode) return;
    try {
      await navigator.clipboard.writeText(referralCode);
      setReferralCodeCopied(true);
      setTimeout(() => setReferralCodeCopied(false), 2500);
    } catch (_) {
      window.prompt(t("referralCopyCode"), referralCode);
    }
  };

  // true/false for a typed referral code, true when none was typed, and null
  // when the check itself failed (the register call re-checks it anyway).
  const checkReferralCode = async (code) => {
    const clean = String(code || "").trim();
    if (!clean) return true;
    try {
      const res = await feudGamingPlatformFeudFeudIdCheckReferralCodePOST({ feudId: feud?.id, code: clean });
      return res?.valid === true;
    } catch (_) {
      return null;
    }
  };

  const handleRegistrationNext = async (event) => {
    event.preventDefault();
    setRegistrationError(null);
    setPlayNotice("");
    if (!validateRegistrationFields()) return;
    // Client-side uniqueness check
    const desired = String(registration.username || "").trim().toLowerCase();
    if (desired) {
      // Every registered player counts, not just those on the leaderboard.
      const conflict = [...leaderboard, ...referralPlayers].some((e) => String(e.username || "").trim().toLowerCase() === desired);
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

    if ((await checkReferralCode(registration.referral_code)) === false) {
      setRegistrationError(new Error(t("errorReferralInvalid")));
      return;
    }

    // An email already confirmed in this sitting (say, after going back to fix
    // another field) needs no second code.
    const email = String(registration.email || "").trim().toLowerCase();
    if (verifiedEmail.token && verifiedEmail.email === email) {
      setRegistrationStep(3);
      return;
    }
    const sent = await sendVerifyCode(email);
    if (!sent) return;
    // Test inboxes are confirmed by the server on the spot (no email goes
    // out): it hands the token back here, so the code step is skipped.
    if (sent.verification_token) {
      setVerifiedEmail({ email, token: sent.verification_token });
      setRegistrationStep(3);
      return;
    }
    setRegistrationStep(2);
  };

  // Emails a code to the address; the server's reply once it's on its way,
  // false otherwise. Server refusals (throwaway inbox, already registered,
  // too many requests) land in the registration error box.
  const sendVerifyCode = async (email) => {
    setVerifyBusy(true);
    setVerifyNotice("");
    try {
      const res = await feudGamingPlatformFeudFeudIdEmailSendCodePOST({ feudId: feud?.id, email });
      setVerifyCodeSentTo(email);
      setVerifyCode("");
      return res || {};
    } catch (err) {
      setRegistrationError(new Error(err?.message || t("errorRegistrationFailed")));
      return false;
    } finally {
      setVerifyBusy(false);
    }
  };

  const handleResendVerifyCode = async () => {
    setRegistrationError(null);
    if (await sendVerifyCode(verifyCodeSentTo)) setVerifyNotice(t("verifyResent"));
  };

  // Step 2: the code from the email earns the token registration requires.
  const handleVerifyCodeSubmit = async (event) => {
    event.preventDefault();
    setRegistrationError(null);
    setVerifyNotice("");
    const code = verifyCode.replace(/\D/g, "");
    if (code.length !== 6) {
      setRegistrationError(new Error(t("errorVerifyCodeFormat")));
      return;
    }
    setVerifyBusy(true);
    try {
      const res = await feudGamingPlatformFeudFeudIdEmailVerifyCodePOST({ feudId: feud?.id, email: verifyCodeSentTo, code });
      setVerifiedEmail({ email: verifyCodeSentTo, token: res?.verification_token || "" });
      setRegistrationStep(3);
    } catch (err) {
      setRegistrationError(new Error(err?.message || t("errorRegistrationFailed")));
    } finally {
      setVerifyBusy(false);
    }
  };

  // Step 3: register, with the picked photo or (on Skip) without one.
  const handleRegistrationComplete = async (file) => {
    setRegistrationError(null);
    setPlayNotice("");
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
          referrer_code_used: String(registration.referral_code || "").trim() || undefined,
          email_verification_token: verifiedEmail.token || undefined,
        },
      });
      
      const playerId = playerRes?.id || playerRes?.result?.id || playerRes?.player?.id;
      const sessionToken = playerRes?.session_token || playerRes?.player?.session_token || null;
      const profilePicture = await uploadRegistrationPicture(playerId, sessionToken, file);

      // Registration is free; set summary immediately
      const summary = {
        ...registration,
        referral_code_self: registration.username,
        player_id: playerId,
        attempts_available: 0,
        session_token: sessionToken,
        profile_picture: profilePicture,
        password: undefined,
      };
      loggedOutRef.current = false;
      setSessionExpired(false);
      setRegistrationSummary(summary);
      setRegistrationError(null);
      setRegistrationStep(1);
      setPictureFile(null);
      setVerifiedEmail({ email: "", token: "" });
    } catch (err) {
      // Every server-side rejection (email, phone or username taken) is about a
      // step-1 field, so send the player back there to fix it. The photo stays picked.
      // The confirmed email is dropped too: if the server refused the token
      // itself, keeping it would only loop, so the next try asks for a code.
      setVerifiedEmail({ email: "", token: "" });
      setRegistrationStep(1);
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
    setRegistrationStep(1);
    setPictureFile(null);
    setPictureNotice("");
    setRatingNotice(null);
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
        profile_picture: payload.profile_picture || null,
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
    setPictureFile(null);
  }, []);

  // `profilePicture` is passed when a photo was just uploaded for a new player,
  // whose registration response predates the upload.
  const applyGooglePlayerSession = useCallback((res, profilePicture = null) => {
    const payload = res?.player || res?.result || res;
    if (!payload?.id) throw new Error(res?.message || t("errorAccessFailed"));
    loggedOutRef.current = false;
    setSessionExpired(false);
    const summary = {
      player_id: payload.id,
      username: payload.username || payload.full_name || payload.email,
      email: payload.email,
      phone: payload.phone,
      profile_picture: profilePicture || payload.profile_picture || null,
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
    if ([...leaderboard, ...referralPlayers].some((entry) => String(entry.username || "").trim().toLowerCase() === desired)) {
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
      if ((await checkReferralCode(googleReferralCode)) === false) {
        setGoogleError(t("errorReferralInvalid"));
        return;
      }
      const dialCode = (PHONE_COUNTRY_CODES.find((c) => c.iso === googlePhoneCountry) ?? PHONE_COUNTRY_CODES[0]).code;
      const fullPhone = `${dialCode} ${phone}`.trim();
      const res = await feudGamingPlatformFeudFeudIdPlayerGooglePOST({
        pathParams: { feud_id: feud?.id },
        data: {
          id_token: googleIdToken,
          username,
          phone: fullPhone,
          referrer_code_used: String(googleReferralCode || "").trim() || undefined,
        },
      });
      if (res?.success === false || res?.needs_phone) {
        throw new Error(res?.message || t("errorRegistrationFailed"));
      }
      const newPlayer = res?.player || res;
      const profilePicture = await uploadRegistrationPicture(
        newPlayer?.id || res?.id,
        newPlayer?.session_token || res?.session_token,
        pictureFile
      );
      applyGooglePlayerSession(res, profilePicture);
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
  // Same correctly typed copy as the hero's (shared cache, so no second download).
  const [viewerVideoSrc, onViewerVideoError] = useTypedVideoSrc(fullscreenOpen && currentMedia?.isVideo ? currentMedia.url : null, currentMedia?.type);

  // Light theme: tint the whole page (header and left menu included) with the
  // photo on show. Videos keep the last photo's tint.
  const pageRootRef = useRef(null);
  const [photoTints, setPhotoTints] = useState({});
  useEffect(() => {
    let stop = false;
    mediaItems.filter((m) => !m.isVideo).forEach((m) => {
      samplePhotoColor(m.url).then((rgb) => {
        if (!stop && rgb) setPhotoTints((prev) => ({ ...prev, [m.url]: rgb }));
      });
    });
    return () => { stop = true; };
  }, [mediaItems]);
  const currentTint = currentMedia && !currentMedia.isVideo ? photoTints[currentMedia.url] : null;
  useEffect(() => {
    const shell = pageRootRef.current?.closest(".feud-home");
    if (!shell || !currentTint) return;
    Object.entries(tintPalette(currentTint)).forEach(([name, value]) => shell.style.setProperty(name, value));
    shell.classList.add("feud-tinted");
  }, [currentTint]);
  useEffect(() => {
    const shell = pageRootRef.current?.closest(".feud-home");
    return () => {
      if (!shell) return;
      shell.classList.remove("feud-tinted");
      Object.keys(tintPalette([255, 255, 255])).forEach((name) => shell.style.removeProperty(name));
    };
  }, []);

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

  const isXl = useMediaQuery("(min-width: 1280px)");
  const reduceMotion = useReducedMotion();
  // Boost purchase results are shown in the registration panel, so bring it into view for them.
  useEffect(() => {
    if (boostNotice) scrollToJoin();
  }, [boostNotice, scrollToJoin]);

  const heroChips = [game?.title, feudCategory].filter(Boolean);
  const playersCount = Math.max(0, Number(feud?.players_count ?? feud?.participants_count ?? leaderboard.length) || 0);
  const itemSpecs = itemSpecificPages.flat().map((spec) => ({
    label: formatSpecLabel(spec?.label) || t("itemFallback"),
    value: formatSpecValue(spec?.value),
  }));

  // Unregistered visitors (or an expired session) are taken to the registration
  // panel; registered players go straight to the pre-game warning.
  const handlePlay = () => {
    if (!registrationSummary || sessionExpired) {
      scrollToJoin();
      return;
    }
    handlePlayNowClick();
  };

  // One instance only: it hosts the live commentary ticker, which must not be
  // mounted twice. Pinned as a rail from xl up, inline below that.
  // The server says the visitor's country isn't one this feud is open to. The
  // host always sees their own feud, wherever they are.
  const isFeudHost = Boolean(user?.id) && Number(user.id) === Number(feud?.user_id);
  const geoBlocked = feud?.geo_allowed === false && !isFeudHost;

  const leaderboardCard = feud && !error && !geoBlocked ? (
    <LeaderboardCard
      entries={commentatorEntries}
      loading={leaderboardLoading}
      winnersCount={Number(feud?.winners_count) || 1}
      currentUsername={registrationSummary?.username}
      boostedPlayerIds={boostedPlayerIds}
      boostedPlayerKeys={boostedPlayerKeys}
      boostCatalog={boostCatalog}
      isLive={!isClosedFeud}
      onPlay={handlePlay}
      onOpenEntry={registrationSummary ? scrollToJoin : null}
      // The rail sits flush against the column, so it only rounds its outer side.
      frame={isXl ? "rounded-r-lg border border-l-0 border-[color:var(--k-elevated)]" : ""}
      t={t}
    />
  ) : null;

  // The column is one flush stack of sections, each with its own background.
  const SECTION_BG = {
    surface: "var(--k-surface)",
    page: "var(--k-bg)",
  };

  const onSignupFlow = !registrationSummary && !googleIdToken && !showReturningAccess;
  const onVerifyStep = onSignupFlow && registrationStep === 2;
  const onPictureStep = onSignupFlow && registrationStep === 3;
  const pictureCopy = {
    choosePhoto: t("pickPhoto"),
    changePhoto: t("changePhoto"),
    removePhoto: t("removePhoto"),
    errorPhotoType: t("errorPhotoType"),
    errorPhotoTooLarge: t("errorPhotoTooLarge"),
  };

  // Registration, sign-in and the start button, shown inside the JoinPanel
  // right below the item details.
  const joinPanelContent = (
    <>
      <div className="rounded-lg border border-[color:var(--k-elevated)] bg-[color:var(--k-bg)] p-6 shadow-sm sm:p-8">
                <div className="flex items-center justify-between mb-8 pb-8 border-b border-[color:var(--k-elevated)]">
                  <span className="text-sm font-medium text-[color:var(--k-fg)]">
                    {registrationSummary ? t("status") : t("playerDetails")}
                  </span>
                  {registrationSummary ? (
                    <span className="text-[color:var(--k-live-text)] text-xs font-bold uppercase tracking-widest">{t("active")}</span>
                  ) : (
                    <span className="text-[color:var(--k-muted)] text-xs font-bold uppercase tracking-widest">
                      {onPictureStep ? t("stepThreeOfThree") : onVerifyStep ? t("stepTwoOfThree") : t("stepOneOfThree")}
                    </span>
                  )}
                </div>

                {!registrationSummary && playNotice && (
                  <div className="mb-6 px-4 py-3 bg-amber-500/10 border border-amber-500/40 text-[color:var(--k-warn)] text-sm">
                    {playNotice}
                  </div>
                )}

                {!registrationSummary && !googleIdToken && !onPictureStep && !onVerifyStep && (
                  <div className="mb-6 flex justify-end">
                    <button
                      type="button"
                      onClick={() => setShowReturningAccess((s) => !s)}
                      className="text-xs font-semibold uppercase tracking-wider text-[color:var(--k-muted)] transition hover:text-[color:var(--k-fg)]"
                    >
                      {showReturningAccess ? t("registerNewPlayer") : t("alreadyRegistered")}
                    </button>
                  </div>
                )}

                {!registrationSummary && googleIdToken && (
                  <form onSubmit={handleGoogleCompleteSubmit} className="space-y-6 animate-in fade-in slide-in-from-top-2 duration-300" autoComplete="off">
                    <div>
                      <h4 className="text-[color:var(--k-fg)] text-lg">{t("googleCompleteTitle")}</h4>
                      {googleProfile?.email && (
                        <p className="mt-1 text-xs text-[color:var(--k-muted)]">{t("googleSignedInAs", { email: googleProfile.email })}</p>
                      )}
                      <p className="mt-3 text-sm text-[color:var(--k-muted)]">{t("googleCompleteIntro")}</p>
                    </div>
                    <div className="space-y-4">
                      <div>
                        <label className="block text-[10px] uppercase tracking-widest text-[color:var(--k-muted)] mb-2">{t("username")}</label>
                        <input
                          type="text"
                          autoComplete="off"
                          value={googleUsername}
                          onChange={(e) => setGoogleUsername(e.target.value)}
                          className="w-full bg-[color:var(--k-bg)] border border-[color:var(--k-border)] p-3 text-[color:var(--k-fg)] text-sm focus:border-[color:var(--k-muted)] focus:outline-none transition-colors"
                          required
                        />
                      </div>
                      <div className="flex gap-3">
                        <div className="w-28">
                          <label className="block text-[10px] uppercase tracking-widest text-[color:var(--k-muted)] mb-2">{t("code")}</label>
                          <select
                            value={googlePhoneCountry}
                            onChange={(e) => setGooglePhoneCountry(e.target.value)}
                            className="w-full bg-[color:var(--k-bg)] border border-[color:var(--k-border)] p-3 text-[color:var(--k-fg)] text-sm focus:border-[color:var(--k-muted)] focus:outline-none"
                          >
                            {PHONE_COUNTRY_CODES.map((c) => (
                              <option key={c.iso} value={c.iso}>{`${c.iso} ${c.code}`}</option>
                            ))}
                          </select>
                        </div>
                        <div className="flex-1">
                          <label className="block text-[10px] uppercase tracking-widest text-[color:var(--k-muted)] mb-2">{t("phone")}</label>
                          <input
                            type="tel"
                            autoComplete="off"
                            value={googlePhone}
                            onChange={(e) => setGooglePhone(e.target.value)}
                            className="w-full bg-[color:var(--k-bg)] border border-[color:var(--k-border)] p-3 text-[color:var(--k-fg)] text-sm focus:border-[color:var(--k-muted)] focus:outline-none transition-colors"
                            required
                          />
                        </div>
                      </div>
                      <div>
                        <label className="block text-[10px] uppercase tracking-widest text-[color:var(--k-muted)] mb-2">{t("referralCodeLabel")}</label>
                        <ReferrerPicker
                          players={referralPlayers}
                          value={googleReferralCode}
                          onChange={setGoogleReferralCode}
                          placeholder={t("referralCodePlaceholder")}
                          copy={{ noMatch: t("referralNoMatch") }}
                          disabled={googleSubmitting}
                          inputClassName="w-full bg-[color:var(--k-bg)] border border-[color:var(--k-border)] p-3 text-[color:var(--k-fg)] text-sm placeholder:text-[color:var(--k-faint)] focus:border-[color:var(--k-muted)] focus:outline-none transition-colors"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] uppercase tracking-widest text-[color:var(--k-muted)] mb-2">{t("profilePicture")}</label>
                        <ProfilePicturePicker
                          file={pictureFile}
                          onChange={setPictureFile}
                          copy={pictureCopy}
                          size={56}
                          disabled={googleSubmitting}
                        />
                      </div>
                    </div>
                    {googleError && (
                      <div className="px-4 py-3 bg-red-500/10 border border-red-500/40 text-[color:var(--k-danger)] text-xs">
                        {String(googleError?.message || googleError)}
                      </div>
                    )}
                    <button
                      type="submit"
                      disabled={googleSubmitting}
                      className="w-full py-4 bg-[color:var(--k-fg)] text-[color:var(--k-bg)] text-xs font-bold uppercase tracking-widest hover:opacity-90 transition-colors disabled:opacity-50"
                    >
                      {googleSubmitting ? t("processing") : t("completeRegistration")}
                    </button>
                    <button
                      type="button"
                      onClick={resetGoogleFlow}
                      className="w-full text-center text-xs text-[color:var(--k-muted)] transition hover:text-[color:var(--k-fg)]"
                    >
                      {t("cancel")}
                    </button>
                  </form>
                )}

                {!registrationSummary && showReturningAccess && !googleIdToken && (
                  <form onSubmit={handleReturningAccessSubmit} className="space-y-6 animate-in fade-in slide-in-from-top-2 duration-300" autoComplete="off">
                    <GoogleAuthButton onCredential={handleGoogleCredential} text="signin_with" disabled={returningLoading} />

                    <div className="flex items-center gap-3">
                      <div className="h-px flex-1 bg-[color:var(--k-elevated)]" />
                      <span className="text-[10px] uppercase tracking-widest text-[color:var(--k-faint)]">{t("orDivider")}</span>
                      <div className="h-px flex-1 bg-[color:var(--k-elevated)]" />
                    </div>

                    <div className="space-y-4">
                      <div>
                        <label className="block text-[10px] uppercase tracking-widest text-[color:var(--k-muted)] mb-2">{t("yourEmail")}</label>
                        <input
                          type="email"
                          name="returning_email_noautofill"
                          autoComplete="off"
                          value={returningEmail}
                          onChange={(e) => setReturningEmail(e.target.value)}
                          className="w-full bg-[color:var(--k-bg)] border border-[color:var(--k-border)] p-3 text-[color:var(--k-fg)] text-sm focus:border-[color:var(--k-muted)] focus:outline-none transition-colors"
                          required
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] uppercase tracking-widest text-[color:var(--k-muted)] mb-2">{t("password")}</label>
                        <div className="relative">
                          <input
                            type={showReturningPassword ? "text" : "password"}
                            name="returning_password_noautofill"
                            autoComplete="new-password"
                            value={returningPassword}
                            onChange={(e) => setReturningPassword(e.target.value)}
                            className="w-full bg-[color:var(--k-bg)] border border-[color:var(--k-border)] p-3 pr-10 text-[color:var(--k-fg)] text-sm focus:border-[color:var(--k-muted)] focus:outline-none transition-colors"
                            required
                          />
                          <button
                            type="button"
                            onClick={() => setShowReturningPassword((v) => !v)}
                            className="absolute inset-y-0 right-0 flex items-center px-3 text-[color:var(--k-faint)] hover:text-[color:var(--k-soft)]"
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
                    <button type="submit" disabled={returningLoading} className="w-full py-4 bg-[color:var(--k-fg)] text-[color:var(--k-bg)] text-xs font-bold uppercase tracking-widest hover:opacity-90">
                      {returningLoading ? t("checking") : t("accessEntry")}
                    </button>
                    {returningError && <div className="text-xs text-[color:var(--k-danger)] text-center">{String(returningError)}</div>}
                    <button
                      type="button"
                      onClick={() => {
                        setForgotPasswordEmail(returningEmail);
                        setForgotPasswordOpen(true);
                      }}
                      className="w-full text-center text-xs text-[color:var(--k-muted)] transition hover:text-[color:var(--k-fg)]"
                    >
                      {t("forgotPassword")}
                    </button>
                  </form>
                )}

                {!registrationSummary && !showReturningAccess && !googleIdToken && !onPictureStep && !onVerifyStep && (
                  <form onSubmit={handleRegistrationNext} className="space-y-6" autoComplete="off">
                    <GoogleAuthButton onCredential={handleGoogleCredential} text="signup_with" disabled={registrationSubmitting} />

                    <div className="flex items-center gap-3">
                      <div className="h-px flex-1 bg-[color:var(--k-elevated)]" />
                      <span className="text-[10px] uppercase tracking-widest text-[color:var(--k-faint)]">{t("orDivider")}</span>
                      <div className="h-px flex-1 bg-[color:var(--k-elevated)]" />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div className="col-span-2">
                        <label className="block text-[10px] uppercase tracking-widest text-[color:var(--k-muted)] mb-2">{t("fullName")}</label>
                        <input
                          ref={(el) => (registrationInputRefs.current.name = el)}
                          type="text"
                          autoComplete="off"
                          value={registration.name}
                          onChange={(e) => setRegistration((r) => ({ ...r, name: e.target.value }))}
                          className="w-full bg-[color:var(--k-bg)] border border-[color:var(--k-border)] p-3 text-[color:var(--k-fg)] text-sm focus:border-[color:var(--k-muted)] focus:outline-none transition-colors"
                          required
                        />
                      </div>
                      <div className="col-span-2 sm:col-span-1">
                        <label className="block text-[10px] uppercase tracking-widest text-[color:var(--k-muted)] mb-2">{t("email")}</label>
                        <input
                          ref={(el) => (registrationInputRefs.current.email = el)}
                          type="email"
                          autoComplete="off"
                          value={registration.email}
                          onChange={(e) => setRegistration((r) => ({ ...r, email: e.target.value }))}
                          className="w-full bg-[color:var(--k-bg)] border border-[color:var(--k-border)] p-3 text-[color:var(--k-fg)] text-sm focus:border-[color:var(--k-muted)] focus:outline-none transition-colors"
                          required
                        />
                      </div>
                      <div className="col-span-2 sm:col-span-1">
                        <label className="block text-[10px] uppercase tracking-widest text-[color:var(--k-muted)] mb-2">{t("username")}</label>
                        <input
                          ref={(el) => (registrationInputRefs.current.username = el)}
                          type="text"
                          autoComplete="off"
                          value={registration.username}
                          onChange={(e) => setRegistration((r) => ({ ...r, username: e.target.value }))}
                          className="w-full bg-[color:var(--k-bg)] border border-[color:var(--k-border)] p-3 text-[color:var(--k-fg)] text-sm focus:border-[color:var(--k-muted)] focus:outline-none transition-colors"
                          required
                        />
                      </div>
                      <div className="col-span-2 flex gap-3">
                        <div className="w-28">
                          <label className="block text-[10px] uppercase tracking-widest text-[color:var(--k-muted)] mb-2">{t("code")}</label>
                          <select
                            value={registration.phone_country}
                            onChange={(e) => setRegistration((r) => ({ ...r, phone_country: e.target.value }))}
                            className="w-full bg-[color:var(--k-bg)] border border-[color:var(--k-border)] p-3 text-[color:var(--k-fg)] text-sm focus:border-[color:var(--k-muted)] focus:outline-none"
                          >
                            {PHONE_COUNTRY_CODES.map((c) => (
                              <option key={c.iso} value={c.iso}>{`${c.iso} ${c.code}`}</option>
                            ))}
                          </select>
                        </div>
                        <div className="flex-1">
                          <label className="block text-[10px] uppercase tracking-widest text-[color:var(--k-muted)] mb-2">{t("phone")}</label>
                          <input
                            ref={(el) => (registrationInputRefs.current.phone = el)}
                            type="tel"
                            autoComplete="off"
                            value={registration.phone}
                            onChange={(e) => setRegistration((r) => ({ ...r, phone: e.target.value }))}
                            className="w-full bg-[color:var(--k-bg)] border border-[color:var(--k-border)] p-3 text-[color:var(--k-fg)] text-sm focus:border-[color:var(--k-muted)] focus:outline-none transition-colors"
                            required
                          />
                        </div>
                      </div>
                      <div className="col-span-2">
                        <label className="block text-[10px] uppercase tracking-widest text-[color:var(--k-muted)] mb-2">{t("password")}</label>
                        <div className="relative">
                          <input
                            ref={(el) => (registrationInputRefs.current.password = el)}
                            type={showRegPassword ? "text" : "password"}
                            autoComplete="new-password"
                            value={registration.password}
                            onChange={(e) => setRegistration((r) => ({ ...r, password: e.target.value }))}
                            className="w-full bg-[color:var(--k-bg)] border border-[color:var(--k-border)] p-3 pr-10 text-[color:var(--k-fg)] text-sm focus:border-[color:var(--k-muted)] focus:outline-none transition-colors"
                            required
                          />
                          <button
                            type="button"
                            onClick={() => setShowRegPassword((v) => !v)}
                            className="absolute inset-y-0 right-0 flex items-center px-3 text-[color:var(--k-faint)] hover:text-[color:var(--k-soft)]"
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
                        <label className="block text-[10px] uppercase tracking-widest text-[color:var(--k-muted)] mb-2">CONFIRM PASSWORD</label>
                        <div className="relative">
                          <input
                            type={showConfirmPassword ? "text" : "password"}
                            autoComplete="new-password"
                            value={confirmPassword}
                            onChange={(e) => setConfirmPassword(e.target.value)}
                            className={`w-full bg-[color:var(--k-bg)] border p-3 pr-10 text-[color:var(--k-fg)] text-sm focus:outline-none transition-colors ${
                              confirmPassword && registration.password !== confirmPassword
                                ? "border-red-500/60 focus:border-red-500"
                                : "border-[color:var(--k-border)] focus:border-[color:var(--k-muted)]"
                            }`}
                            required
                          />
                          <button
                            type="button"
                            onClick={() => setShowConfirmPassword((v) => !v)}
                            className="absolute inset-y-0 right-0 flex items-center px-3 text-[color:var(--k-faint)] hover:text-[color:var(--k-soft)]"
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
                          <p className="mt-1 text-[10px] text-[color:var(--k-danger)]">Passwords do not match.</p>
                        )}
                      </div>
                      <div className="col-span-2">
                        <label className="block text-[10px] uppercase tracking-widest text-[color:var(--k-muted)] mb-2">{t("referralCodeLabel")}</label>
                        <ReferrerPicker
                          players={referralPlayers}
                          value={registration.referral_code}
                          onChange={(code) => setRegistration((r) => ({ ...r, referral_code: code }))}
                          placeholder={t("referralCodePlaceholder")}
                          copy={{ noMatch: t("referralNoMatch") }}
                          inputClassName="w-full bg-[color:var(--k-bg)] border border-[color:var(--k-border)] p-3 text-[color:var(--k-fg)] text-sm placeholder:text-[color:var(--k-faint)] focus:border-[color:var(--k-muted)] focus:outline-none transition-colors"
                        />
                      </div>
                    </div>

                    {registrationError && (
                      <div className="px-4 py-3 bg-red-500/10 border border-red-500/40 text-[color:var(--k-danger)] text-xs mt-4">
                        {registrationError.message || String(registrationError)}
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={registrationSubmitting || verifyBusy}
                      className="w-full py-4 bg-[color:var(--k-fg)] text-[color:var(--k-bg)] text-xs font-bold uppercase tracking-widest hover:opacity-90 transition-colors disabled:opacity-50"
                    >
                      {registrationSubmitting || verifyBusy ? t("processing") : t("next")}
                    </button>
                  </form>
                )}

                {onVerifyStep && (
                  <form
                    onSubmit={handleVerifyCodeSubmit}
                    className="space-y-6 animate-in fade-in slide-in-from-right-2 duration-300"
                    autoComplete="off"
                  >
                    <div className="text-center">
                      <h4 className="text-[color:var(--k-fg)] text-lg">{t("verifyEmailTitle")}</h4>
                      <p className="mt-2 text-sm text-[color:var(--k-muted)] break-words">
                        {t("verifyEmailIntro", { email: verifyCodeSentTo })}
                      </p>
                    </div>
                    <div>
                      <label htmlFor="verify-code" className="block text-[10px] uppercase tracking-widest text-[color:var(--k-muted)] mb-2">
                        {t("verifyCodeLabel")}
                      </label>
                      <input
                        id="verify-code"
                        type="text"
                        inputMode="numeric"
                        autoComplete="one-time-code"
                        maxLength={7}
                        value={verifyCode}
                        onChange={(e) => setVerifyCode(e.target.value.replace(/[^\d ]/g, ""))}
                        className="w-full bg-[color:var(--k-bg)] border border-[color:var(--k-border)] p-3 text-center font-mono text-2xl tracking-[0.5em] text-[color:var(--k-fg)] focus:border-[color:var(--k-muted)] focus:outline-none transition-colors"
                        autoFocus
                        required
                      />
                    </div>
                    {verifyNotice && (
                      <div className="px-4 py-3 bg-green-500/10 border border-green-500/40 text-[color:var(--k-success)] text-xs">
                        {verifyNotice}
                      </div>
                    )}
                    {registrationError && (
                      <div className="px-4 py-3 bg-red-500/10 border border-red-500/40 text-[color:var(--k-danger)] text-xs">
                        {registrationError.message || String(registrationError)}
                      </div>
                    )}
                    <div className="space-y-3">
                      <button
                        type="submit"
                        disabled={verifyBusy}
                        className="w-full py-4 bg-[color:var(--k-fg)] text-[color:var(--k-bg)] text-xs font-bold uppercase tracking-widest hover:opacity-90 transition-colors disabled:opacity-50"
                      >
                        {verifyBusy ? t("processing") : t("verifyCodeSubmit")}
                      </button>
                      <button
                        type="button"
                        onClick={handleResendVerifyCode}
                        disabled={verifyBusy}
                        className="w-full py-4 border border-[color:var(--k-border)] text-[color:var(--k-fg)] text-xs font-bold uppercase tracking-widest transition-colors hover:bg-[color:var(--k-surface)] disabled:opacity-50"
                      >
                        {t("verifyResend")}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setRegistrationError(null);
                          setVerifyNotice("");
                          setRegistrationStep(1);
                        }}
                        disabled={verifyBusy}
                        className="w-full text-center text-xs text-[color:var(--k-muted)] transition hover:text-[color:var(--k-fg)] disabled:opacity-50"
                      >
                        {t("back")}
                      </button>
                    </div>
                  </form>
                )}

                {onPictureStep && (
                  <div className="space-y-6 animate-in fade-in slide-in-from-right-2 duration-300">
                    <div className="text-center">
                      <h4 className="text-[color:var(--k-fg)] text-lg">{t("profilePicture")}</h4>
                      <p className="mt-2 text-sm text-[color:var(--k-muted)]">{t("profilePictureIntro")}</p>
                    </div>
                    <ProfilePicturePicker
                      file={pictureFile}
                      onChange={setPictureFile}
                      copy={pictureCopy}
                      size={112}
                      layout="stacked"
                      disabled={registrationSubmitting}
                    />
                    {registrationError && (
                      <div className="px-4 py-3 bg-red-500/10 border border-red-500/40 text-[color:var(--k-danger)] text-xs">
                        {registrationError.message || String(registrationError)}
                      </div>
                    )}
                    <div className="space-y-3">
                      <button
                        type="button"
                        onClick={() => handleRegistrationComplete(pictureFile)}
                        disabled={registrationSubmitting || !pictureFile}
                        className="w-full py-4 bg-[color:var(--k-fg)] text-[color:var(--k-bg)] text-xs font-bold uppercase tracking-widest hover:opacity-90 transition-colors disabled:opacity-50"
                      >
                        {registrationSubmitting && pictureFile ? t("processing") : t("register")}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRegistrationComplete(null)}
                        disabled={registrationSubmitting}
                        className="w-full py-4 border border-[color:var(--k-border)] text-[color:var(--k-fg)] text-xs font-bold uppercase tracking-widest transition-colors hover:bg-[color:var(--k-surface)] disabled:opacity-50"
                      >
                        {registrationSubmitting && !pictureFile ? t("processing") : t("skip")}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setRegistrationError(null);
                          setRegistrationStep(1);
                        }}
                        disabled={registrationSubmitting}
                        className="w-full text-center text-xs text-[color:var(--k-muted)] transition hover:text-[color:var(--k-fg)] disabled:opacity-50"
                      >
                        {t("back")}
                      </button>
                    </div>
                  </div>
                )}

                {registrationSummary && (
                  <div className="relative text-center py-4 sm:py-8 space-y-4">
                    {(() => {
                      const myRank = leaderboard.findIndex((p) => p.id === registrationSummary?.player_id) + 1;
                      return myRank > 0 ? (
                        <div className="absolute top-0 left-0 flex items-center gap-1.5">
                          <span className="text-[10px] uppercase tracking-widest text-[color:var(--k-muted)]">{t("rank")}</span>
                          <span className="text-sm font-bold text-[color:var(--k-fg)]">#{myRank}</span>
                        </div>
                      ) : null;
                    })()}
                    <div className="mx-auto flex flex-col items-center justify-center gap-2">
                      <button
                        type="button"
                        onClick={() => cardPictureInputRef.current?.click()}
                        disabled={pictureUploading}
                        aria-label={registrationSummary.profile_picture ? t("changePhoto") : t("pickPhoto")}
                        title={registrationSummary.profile_picture ? t("changePhoto") : t("pickPhoto")}
                        className="relative rounded-full transition hover:opacity-90 disabled:opacity-60"
                      >
                        <PlayerAvatar picture={registrationSummary.profile_picture} seed={registrationSummary.player_id || registrationSummary.username} size={72} />
                        <span className="absolute -bottom-0.5 -right-0.5 flex h-6 w-6 items-center justify-center rounded-full border-2 border-[color:var(--k-bg)] bg-[color:var(--k-fg)] text-[color:var(--k-bg)]">
                          {pictureUploading ? (
                            <span className="h-3 w-3 animate-spin rounded-full border-2 border-current border-t-transparent" aria-hidden="true" />
                          ) : (
                            <Camera className="h-3 w-3" aria-hidden="true" />
                          )}
                        </span>
                      </button>
                      <input
                        ref={cardPictureInputRef}
                        type="file"
                        accept={PROFILE_PICTURE_TYPES.join(",")}
                        className="hidden"
                        onChange={handleCardPictureChange}
                      />
                      {pictureNotice && (
                        <p className="max-w-xs text-[11px] text-[color:var(--k-danger)]">{pictureNotice}</p>
                      )}
                    </div>
                    <h4 className="text-[color:var(--k-fg)] text-lg">{t("youAreRegistered")}</h4>
                    <p className="text-[color:var(--k-muted)] text-sm">{t("welcomeUser", { username: registrationSummary.username })}</p>
                    <div className="mx-auto w-full max-w-xs border-t border-[color:var(--k-elevated)]" />
                    {sessionExpired && (
                      <div className="mx-auto w-full max-w-xs px-3 py-2 bg-amber-500/10 border border-amber-500/40 text-[color:var(--k-warn)] text-[11px] mb-2">
                        {t("sessionExpired")}
                      </div>
                    )}
                    <div className="flex flex-col items-center">
                      <button
                        onClick={handlePlayNowClick}
                        disabled={sessionExpired}
                        className="w-full max-w-xs px-8 py-3 text-white text-xs font-bold uppercase tracking-widest transition-all duration-300 disabled:bg-neutral-400 disabled:opacity-50 disabled:cursor-not-allowed disabled:shadow-none bg-orange-500 hover:bg-orange-400 hover:scale-[1.02] active:scale-100"
                      >
                        {sessionExpired ? t("sessionExpiredShort") : t("startAttempt")}
                      </button>
                    </div>

                    {/* Boosts are stocked up here, before entering the game.
                        The in-game strip only spends what's already owned.
                        No divider above it — it reads as part of the same
                        "start a run" group as the button. */}
                    {boostSupported && boostUsable.length > 0 && (
                      <div className="mx-auto w-full max-w-xs text-left">
                        <div className="text-[10px] font-bold uppercase tracking-widest text-[color:var(--k-faint)]">
                          {t("boostSectionTitle")}
                        </div>

                        {/* Boosts are listed but switched off. Said plainly
                            and first, so nobody works out the buttons are
                            dead by clicking them. */}
                        {boostsLocked && (
                          <div className="mt-2 rounded-sm border border-amber-500/40 bg-amber-500/10 px-3 py-2.5">
                            <p className="text-[11px] font-semibold leading-relaxed text-[color:var(--k-warn)]">
                              {t("boostComingSoonTitle")}
                            </p>
                            <p className="mt-1 text-[11px] font-light leading-relaxed text-[color:var(--k-warn)]">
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
                          <div className="mt-2.5 rounded-sm border border-green-500/40 bg-gradient-to-br from-green-500/10 to-emerald-500/10 px-3 py-2.5">
                            <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-[color:var(--k-success)]">
                              <InfinityIcon className="h-4 w-4 shrink-0" aria-hidden="true" />
                              <span>{t("boostUnlimitedActiveTitle")}</span>
                            </div>
                            {/* The copy is split around {time} rather than
                                filled in, so the countdown alone can be set
                                in red while the sentence keeps the card's
                                colour. t() without vars leaves the
                                placeholder in place to split on. */}
                            <p className="mt-1 text-[11px] font-light leading-relaxed text-[color:var(--k-success)]">
                              {t("boostUnlimitedActiveBody").split("{time}").map((part, index) => (
                                <Fragment key={index}>
                                  {index > 0 && (
                                    <span className="font-semibold text-[color:var(--k-danger)]">{boostPassTimeLeft}</span>
                                  )}
                                  {part}
                                </Fragment>
                              ))}
                            </p>
                          </div>
                        )}
                        <div className="mt-2.5 space-y-3">
                          {boostUsable.map((boost) => {
                            const key = boost?.boost_key;
                            const Icon = BOOST_ICONS[key] || Star;
                            const open = openBoostKey === key;
                            const balance = Number(boost?.balance) || 0;
                            return (
                              <div key={key} className="border-t border-[color:var(--k-elevated)] pt-3 first:border-t-0 first:pt-0">
                                {/* Name and balance double as the disclosure
                                    control: three explainers stacked open
                                    would bury the Start button. */}
                                <button
                                  type="button"
                                  onClick={() => setOpenBoostKey((current) => (current === key ? null : key))}
                                  aria-expanded={open}
                                  aria-controls={`boost-description-${key}`}
                                  className="flex w-full items-center gap-2 text-sm font-bold uppercase tracking-wide text-[color:var(--k-fg)] transition-colors hover:text-[color:var(--k-fg)]"
                                >
                                  <Icon className="h-4 w-4 shrink-0 text-yellow-500" />
                                  <span className="truncate">{boost?.name || t("boostLabel")}</span>
                                  {/* What firing it costs: nothing under a
                                      pass, a free one while any are left,
                                      otherwise its price from the balance. */}
                                  <span className="ml-auto shrink-0 text-xs font-mono font-normal normal-case tracking-normal text-[color:var(--k-muted)]">
                                    {boostUnlimited
                                      ? `×${t("boostUnlimitedBadge")}`
                                      : balance > 0
                                        ? t("boostFreeLeft", { count: balance })
                                        : Number(boost?.use_price_cents) > 0
                                          ? t("boostPricePerUse", { price: formatUsdCents(boost.use_price_cents) })
                                          : "×0"}
                                  </span>
                                  <ChevronDown
                                    className={`h-4 w-4 shrink-0 text-[color:var(--k-faint)] transition-transform duration-300 ${open ? "rotate-180" : ""}`}
                                  />
                                  <span className="sr-only">{t("boostInfoToggle")}</span>
                                </button>
                                {open && (
                                  <div id={`boost-description-${key}`}>
                                    <p className="mt-2 text-xs font-light leading-relaxed text-[color:var(--k-muted)] whitespace-pre-line">
                                      {describeBoost(boost)}
                                    </p>
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                        <p className="mt-3 text-[11px] font-light leading-relaxed text-[color:var(--k-muted)]">
                          {t("boostTwoPerAttempt")}
                        </p>
                        {/* Boost usage, right under the boosts it pays for:
                            what's left and a bar that empties with every
                            paid boost until it reaches zero, so players can
                            track it. Hidden under a live pass, which already
                            pays for every boost. */}
                        {boostUsageMeter && !boostUnlimited && (
                          <div className="mt-3">
                            <div className="flex items-baseline justify-between gap-2">
                              <span className="text-[10px] font-bold uppercase tracking-widest text-[color:var(--k-faint)]">
                                {t("boostBalanceTitle")}
                              </span>
                              <span className="font-mono text-xs font-semibold text-[color:var(--k-fg)]">
                                {formatUsdCents(boostUsageMeter.left)}
                              </span>
                            </div>
                            <div
                              role="progressbar"
                              aria-label={t("boostBalanceTitle")}
                              aria-valuemin={0}
                              aria-valuemax={boostUsageMeter.full}
                              aria-valuenow={boostUsageMeter.left}
                              aria-valuetext={t("boostUsageLeft", {
                                left: formatUsdCents(boostUsageMeter.left),
                                full: formatUsdCents(boostUsageMeter.full),
                              })}
                              className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-[color:var(--k-elevated)]"
                            >
                              <div
                                className={`h-full rounded-full transition-[width] duration-500 ease-out ${
                                  boostUsageMeter.pct > 25 ? "bg-green-500" : "bg-amber-500"
                                }`}
                                style={{ width: `${boostUsageMeter.pct}%` }}
                              />
                            </div>
                            {Number(boostMoney.credit_cents) > 0 && (
                              <p className="mt-1 text-[10px] font-light text-[color:var(--k-muted)]">
                                {t("boostBalanceCreditNote", { amount: formatUsdCents(boostMoney.credit_cents) })}
                              </p>
                            )}
                          </div>
                        )}
                        {/* Topping up usage (docs/boost_balance_spec.md):
                            paid here, spent in any feud, shared by the
                            player's email. Usage from another feud must be
                            confirmed with that feud's password first. */}
                        {boostMoney && !boostUnlimited && (
                          <div className="mt-3 border-t border-[color:var(--k-elevated)] pt-3">
                            {boostMoney.frozen ? (
                              <p className="mt-2 text-[11px] font-light leading-relaxed text-[color:var(--k-warn)]">
                                {t("boostBalanceFrozen")}
                              </p>
                            ) : boostMoney.status === "no_email" ? (
                              <p className="mt-2 text-[11px] font-light leading-relaxed text-[color:var(--k-muted)]">
                                {t("boostNoEmail")}
                              </p>
                            ) : boostMoney.status === "needs_proof" ? (
                              <form onSubmit={handleBalanceLink} className="mt-2">
                                <p className="text-[11px] font-semibold leading-relaxed text-[color:var(--k-fg)]">
                                  {t("boostLinkTitle")}
                                </p>
                                <p className="mt-1 text-[11px] font-light leading-relaxed text-[color:var(--k-muted)]">
                                  {t("boostLinkBody")}
                                </p>
                                <label
                                  htmlFor="boost-link-password"
                                  className="mt-2 block text-[10px] uppercase tracking-widest text-[color:var(--k-faint)]"
                                >
                                  {t("boostLinkPasswordLabel")}
                                </label>
                                <input
                                  id="boost-link-password"
                                  type="password"
                                  autoComplete="current-password"
                                  value={balanceLinkPassword}
                                  onChange={(event) => setBalanceLinkPassword(event.target.value)}
                                  className="mt-1 w-full rounded-sm border border-[color:var(--k-border)] bg-transparent px-3 py-2 text-sm text-[color:var(--k-fg)] focus:border-orange-500 focus:outline-none"
                                />
                                {balanceLinkError && (
                                  <p className="mt-1 text-[11px] text-[color:var(--k-danger)]">{balanceLinkError}</p>
                                )}
                                <button
                                  type="submit"
                                  disabled={balanceLinkBusy || !balanceLinkPassword}
                                  className="mt-2 w-full rounded-full bg-orange-500 px-4 py-2.5 text-xs font-bold uppercase tracking-widest text-white transition-colors hover:bg-orange-400 disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                  {t("boostLinkCta")}
                                </button>
                              </form>
                            ) : !webTopupAllowed ? null : (
                              <>
                                <div className="mt-2.5 grid grid-cols-3 gap-2">
                                  {[500, 1000, 2000].map((cents) => (
                                    <button
                                      key={cents}
                                      type="button"
                                      onClick={() => handleTopUp(cents)}
                                      disabled={boostsLocked || Boolean(boostBusyKey)}
                                      aria-label={t("boostTopUpCta", { amount: formatUsdCents(cents) })}
                                      title={boostsLocked ? t("boostComingSoonTitle") : undefined}
                                      className="rounded-full bg-green-600 px-2 py-2.5 text-xs font-bold tracking-wide text-white transition-colors hover:bg-green-500 disabled:cursor-not-allowed disabled:bg-neutral-400 disabled:opacity-50"
                                    >
                                      {`$${cents / 100}`}
                                    </button>
                                  ))}
                                </div>
                                <form
                                  onSubmit={(event) => {
                                    event.preventDefault();
                                    handleTopUpCustom();
                                  }}
                                  className="mt-2 flex items-center gap-2"
                                >
                                  <div className="relative min-w-0 flex-1">
                                    <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-[color:var(--k-muted)]">$</span>
                                    <input
                                      type="number"
                                      inputMode="numeric"
                                      min={5}
                                      max={200}
                                      step={1}
                                      value={topupCustom}
                                      onChange={(event) => setTopupCustom(event.target.value)}
                                      placeholder={t("boostTopUpCustomPlaceholder")}
                                      aria-label={t("boostTopUpCustomLabel")}
                                      className="w-full rounded-full border border-[color:var(--k-border)] bg-transparent py-2 pl-7 pr-3 text-sm text-[color:var(--k-fg)] focus:border-green-600 focus:outline-none"
                                    />
                                  </div>
                                  <button
                                    type="submit"
                                    disabled={boostsLocked || Boolean(boostBusyKey) || !topupCustom}
                                    className="shrink-0 rounded-full border border-green-600 px-4 py-2 text-xs font-bold uppercase tracking-wide text-green-700 transition-colors hover:bg-green-600 hover:text-white disabled:cursor-not-allowed disabled:opacity-50 [.feud-home[data-theme=dark]_&]:text-green-400"
                                  >
                                    {t("boostTopUpCta", { amount: topupCustom ? `$${topupCustom}` : "" }).trim()}
                                  </button>
                                </form>
                                <p className="mt-2 text-[10px] font-light leading-relaxed text-[color:var(--k-faint)]">
                                  {t("boostTopUpTerms")}
                                  {isNativeApp() ? ` ${t("boostTopUpOpensWeb")}` : ""}
                                </p>
                              </>
                            )}
                          </div>
                        )}
                        <p className="mt-4 text-[11px] font-light leading-relaxed text-[color:var(--k-faint)]">
                          {t("boostOptionalNote")}
                        </p>
                        <p className="mt-1 text-[11px] font-light leading-relaxed text-[color:var(--k-faint)]">
                          {t("boostWelcomeGrantNote")}
                        </p>
                      </div>
                    )}

                    {playNotice && (
                      <div className="mx-auto w-full max-w-xs px-3 py-2 bg-amber-500/10 border border-amber-500/40 text-[color:var(--k-warn)] text-[11px]">
                        {playNotice}
                      </div>
                    )}
                    {bestTimeMs && (
                      <div className="pt-2">
                        <div className="text-[10px] uppercase tracking-widest text-[color:var(--k-muted)]">{t("yourBestScore")}</div>
                        <div className="mt-1 inline-flex items-center justify-center px-3 py-1.5 bg-emerald-500/10 border border-emerald-500/20 text-sm font-mono text-[color:var(--k-live-text)]">
                          {formatTimeMs(bestTimeMs)}
                        </div>
                      </div>
                    )}

                    {/* Player referral: the code is the player's username in
                        this feud. A referred player's first Boost purchase
                        earns this player a copy (any pass earns the 24-hour
                        pass; a whole-feud pass is only sold, never given). */}
                    {referralCode && (
                      <div className="mx-auto w-full max-w-xs border-t border-[color:var(--k-elevated)] pt-4 text-left">
                        <div className="text-[10px] font-bold uppercase tracking-widest text-[color:var(--k-faint)]">
                          {t("referralTitle")}
                        </div>
                        <p className="mt-1.5 text-[11px] font-light leading-relaxed text-[color:var(--k-muted)]">
                          {t("referralBody")}
                        </p>
                        <div className="mt-2.5 flex items-center justify-between gap-3 border border-[color:var(--k-border)] px-3 py-2">
                          <div className="min-w-0">
                            <div className="text-[9px] uppercase tracking-widest text-[color:var(--k-faint)]">{t("referralYourCode")}</div>
                            <div className="truncate font-mono text-sm font-semibold text-[color:var(--k-fg)] select-all">
                              {referralCode}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={handleCopyReferralCode}
                            className="shrink-0 text-[10px] font-bold uppercase tracking-widest text-orange-500 transition-colors hover:text-orange-600"
                          >
                            {referralCodeCopied ? t("referralCopied") : t("referralCopyCode")}
                          </button>
                        </div>
                        {(registrationSummary.referrals_count > 0 || registrationSummary.referral_rewards_count > 0) && (
                          <div className="mt-2 space-y-0.5 text-[11px] text-[color:var(--k-muted)]">
                            <div>{t("referralJoined", { count: registrationSummary.referrals_count || 0 })}</div>
                            <div>{t("referralEarned", { count: registrationSummary.referral_rewards_count || 0 })}</div>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Account action, kept last and fenced off from the
                        things a player actually came here to do. */}
                    <div className="mx-auto w-full max-w-xs border-t border-[color:var(--k-elevated)] pt-4">
                      <button
                        onClick={handlePlayerLogout}
                        className="text-xs uppercase tracking-widest text-[color:var(--k-muted)] transition hover:text-[color:var(--k-fg)]"
                      >
                        {t("logOut")}
                      </button>
                    </div>
                  </div>
                )}
      </div>

      <ul className="space-y-2.5">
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
    </>
  );

  const columnSections = !feud || error ? [] : [
    {
      key: "hero",
      node: (
        <motion.div
          initial={reduceMotion ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.6, ease: "easeOut" }}
        >
          <FeudHero
            title={feud.title || t("theEvent")}
            media={mediaItems}
            index={currentImageIndex}
            onIndexChange={setCurrentImageIndex}
            // Held during a run too: the game shares this page's main thread, and
            // each slide re-renders the page and fades the whole-page tint.
            hold={fullscreenOpen || playVisible}
            onOpenMedia={handleMediaOpen}
            host={sellerProfile}
            players={playersCount}
            chips={heroChips}
            isPrivate={Boolean(feud.is_private)}
            endTime={feud.end_time}
            status={feud.status}
            isClosed={isClosedFeud}
            t={t}
          />
        </motion.div>
      ),
    },
    isClosedFeud && {
      key: "closed",
      bg: SECTION_BG.surface,
      node: (
        <div className="flex flex-col items-center gap-4 px-5 py-6 text-center text-[color:var(--k-fg)] sm:flex-row sm:text-left">
          <img src="/images/feud-logo-animation.gif" alt="" className="h-20 w-20 shrink-0 object-contain" />
          <div className="min-w-0 flex-1">
            <h2 className="text-xl font-bold">{isCancelled ? t("closedCancelledTitle") : t("closedEndedTitle")}</h2>
            <p className="mt-1 text-sm text-[color:var(--k-muted)]">{isCancelled ? t("closedCancelledBody") : t("closedEndedBody")}</p>
          </div>
          {bestEntry && (
            <div className="shrink-0 rounded-md bg-[color:var(--k-bg)] px-4 py-3 text-center">
              <div className="flex items-center justify-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#f5c542]">
                <Trophy className="h-4 w-4" />
                {bestEntry.username || t("anonymous")}
              </div>
              <ConfettiZone>
                <span className="font-mono text-2xl font-semibold text-[color:var(--k-live-text)]">
                  {formatTimeMs(bestEntry.best_time_ms ?? bestEntry.score_time_ms)}
                </span>
              </ConfettiZone>
            </div>
          )}
        </div>
      ),
    },
    {
      key: "details",
      bg: SECTION_BG.surface,
      node: (
        <ItemDetails
          description={feud.description}
          includes={feud.prize_includes}
          includesByPlace={feud.prize_includes_by_place}
          formatPlace={formatPlace}
          specs={itemSpecs}
          t={t}
        />
      ),
    },
    !isClosedFeud && {
      key: "join",
      id: JOIN_SECTION_ID,
      bg: SECTION_BG.page,
      node: (
        <JoinPanel
          game={game}
          rating={
            registrationSummary?.player_id
              ? {
                  myRating: registrationSummary.my_game_rating || 0,
                  onRate: handleRateGame,
                  disabled: ratingSubmitting || sessionExpired,
                  notice: ratingNotice,
                }
              : null
          }
          previewUrl={gamePreviewUrl}
          hold={fullscreenOpen || playVisible}
          onHowToPlay={() => setInstructionsOpen(true)}
          t={t}
        >
          {joinPanelContent}
        </JoinPanel>
      ),
    },
    !isXl && leaderboardCard && {
      key: "leaderboard",
      bg: SECTION_BG.page,
      node: <div className="h-[460px]">{leaderboardCard}</div>,
    },
    {
      key: "comments",
      id: "ask-host",
      bg: SECTION_BG.page,
      node: (
        <FeudComments
          className="!mx-0 !mt-0 !w-full !rounded-none !border-0 !shadow-none !px-4 !py-6 sm:!rounded-none sm:!border-0 sm:!shadow-none sm:!px-8 sm:!py-8"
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
      ),
    },
    (similarFeudsLoading || similarFeuds.length > 0) && {
      key: "similar",
      bg: SECTION_BG.page,
      // Same section as the deployed page: heading, scroll arrows and the
      // home-card carousel led by the "Explore every live FEUD" card.
      node: (
        <div className="px-4 pb-4 pt-8 text-[color:var(--k-fg)]">
          <div className="mb-4 flex items-center justify-between gap-4">
            <div>
              <h3 className="text-2xl font-light">
                {feudCategory ? t("similarTitle") : t("similarFallbackTitle")}
              </h3>
              <p className="mt-1 text-sm text-[color:var(--k-muted)]">{t("similarSubtitle")}</p>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              {[
                ["left", -300, ChevronLeft],
                ["right", 300, ChevronRight],
              ].map(([side, left, Icon]) => (
                <button
                  key={side}
                  type="button"
                  onClick={() => document.getElementById("suggested-feuds-scroll")?.scrollBy({ left, behavior: "smooth" })}
                  aria-label={side === "left" ? "Scroll left" : "Scroll right"}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[color:var(--k-elevated)] bg-[color:var(--k-surface)] text-[color:var(--k-fg)] transition-colors hover:text-[#ff5a1f]"
                >
                  <Icon className="h-4 w-4" />
                </button>
              ))}
            </div>
          </div>

          {similarFeudsLoading ? (
            <div className="-mx-4 flex gap-5 overflow-hidden px-4 pb-5 pt-3">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="aspect-video w-[78vw] max-w-[280px] shrink-0 animate-pulse rounded-lg bg-[color:var(--k-surface-2)] sm:w-[320px]" />
              ))}
            </div>
          ) : (
            <Suspense fallback={(
              <div className="-mx-4 flex gap-5 overflow-hidden px-4 pb-5 pt-3">
                {[...Array(4)].map((_, i) => (
                  <div key={i} className="aspect-video w-[78vw] max-w-[280px] shrink-0 animate-pulse rounded-lg bg-[color:var(--k-surface-2)] sm:w-[320px]" />
                ))}
              </div>
            )}>
              <SimilarFeudsCarousel similarFeuds={similarFeuds} contentClassName="px-4" bleed="-1rem" />
            </Suspense>
          )}
        </div>
      ),
    },
    {
      key: "footer",
      bg: SECTION_BG.page,
      node: (
        <Footer
          themed
          socialLinks={[]}
          mainLinks={[
            { href: "/how-it-works", label: "How It Works" },
            { href: "/guides", label: "Game Guides" },
            { href: "/blog", label: "Strategy & News" },
            { href: "/faq", label: "FAQ" },
            { href: "/about", label: "About" },
          ]}
          legalLinks={[
            { href: "/privacy", label: "Privacy Policy" },
            { href: "/terms", label: t("footerTerms") },
            { href: "/disclaimer", label: "Disclaimer" },
          ]}
          copyright={{
            text: t("footerCopyright", { year: new Date().getFullYear() }),
          }}
        />
      ),
    },
  ].filter(Boolean);

  // Rendered inside HomeLayout (see App.js), whose header and left menu frame
  // the page: photos, description, comments and suggestions scroll in the
  // middle while the leaderboard stays pinned on the right.
  return (
    // Edge to edge on phones, with the photos right under the header; the top
    // and side gutters come back from md up.
    <div ref={pageRootRef} className="feud-public flex items-start text-neutral-900 md:pt-4 antialiased selection:bg-[#ff5a1f] selection:text-black md:px-6 lg:pl-3 lg:pr-6">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Poppins:ital,wght@0,100;0,200;0,300;0,400;0,500;0,600;0,700;0,800;0,900;1,100;1,200;1,300;1,400;1,500;1,600;1,700;1,800;1,900&display=swap');
      `}</style>
      <style>{TINT_CSS}</style>

      {/* Bottom gap is margin, not padding on the row, so the sticky rail can
          stay pinned all the way to the end of the page. */}
      <div
        className={`mb-12 min-w-0 flex-1 overflow-hidden bg-[color:var(--k-bg)] ${isXl && leaderboardCard ? "rounded-l-lg" : "md:rounded-lg"} ${playVisible ? "pointer-events-none" : ""}`}
      >
        {loading ? (
          <div aria-busy="true">
            <div className="aspect-[4/3] w-full animate-pulse bg-[color:var(--k-surface-2)] sm:aspect-video" />
            <div className="h-40 w-full animate-pulse bg-[color:var(--k-surface)]" />
          </div>
        ) : error ? (
          <div className="py-10"><ErrorAlert error={error} /></div>
        ) : geoBlocked ? (
          <div className="flex flex-col items-center gap-4 px-5 py-16 text-center text-[color:var(--k-fg)]">
            <img src="/images/feud-logo-animation.gif" alt="" className="h-20 w-20 object-contain" />
            <h2 className="text-xl font-bold">{t("geoBlockedTitle")}</h2>
            <p className="max-w-md text-sm text-[color:var(--k-muted)]">
              {feud?.viewer_country
                ? t("geoBlockedBody", { country: countryName(feud.viewer_country, language) })
                : t("geoBlockedBodyNoCountry")}
            </p>
            <Link
              to="/"
              className="mt-2 rounded-full bg-[#ff5a1f] px-6 py-2.5 text-xs font-bold uppercase tracking-widest text-white transition-colors hover:bg-[#ff7a45]"
            >
              {t("geoBlockedCta")}
            </Link>
          </div>
        ) : columnSections.map((section, i) => {
          if (i === 0) return <Fragment key={section.key}>{section.node}</Fragment>;
          // Sections simply end where the next begins; a plain rule only
          // separates two that share a background.
          const sameAsPrev = columnSections[i - 1].bg === section.bg;
          return (
            <Reveal
              key={section.key}
              id={section.id}
              className={`${section.id ? "scroll-mt-20" : ""} ${sameAsPrev ? "border-t border-[color:var(--k-elevated)]" : ""}`}
              style={{ backgroundColor: section.bg }}
            >
              {section.node}
            </Reveal>
          );
        })}
      </div>

      {isXl && leaderboardCard && (
        <aside className="sticky top-[76px] h-[calc(100vh-92px)] w-[340px] shrink-0" aria-label={t("leaderboard")}>
          {leaderboardCard}
        </aside>
      )}

      {/* Fullscreen viewer, portaled so the home header can't sit on top of it. */}
      {createPortal(
        <AnimatePresence>
          {fullscreenOpen && currentMedia && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="fixed inset-0 z-[120] flex items-center justify-center bg-black/95 p-4"
              onClick={() => setFullscreenOpen(false)}
            >
              {/* Fixed 44px circles with the icon centred: phones enforce a
                  44px minimum on buttons, which a padding-sized circle grew
                  into with its icon left in the top-left corner. */}
              <button
                onClick={(e) => { e.stopPropagation(); setFullscreenOpen(false); }}
                className="absolute top-6 right-6 z-50 inline-flex h-11 w-11 items-center justify-center rounded-full bg-black/30 text-white/90 hover:bg-black/50"
                aria-label={t("close")}
              >
                <X className="w-5 h-5" />
              </button>
              {mediaItems.length > 1 && (
                <button
                  onClick={(e) => { e.stopPropagation(); handlePrevImage(); }}
                  className="absolute left-6 z-40 inline-flex h-11 w-11 items-center justify-center rounded-full bg-black/30 text-white/90 hover:bg-black/50"
                  aria-label={t("previous")}
                >
                  <ChevronLeft className="w-6 h-6" />
                </button>
              )}
              <div onClick={(e) => e.stopPropagation()} className="flex items-center justify-center">
                {currentMedia.isVideo ? (
                  <video src={viewerVideoSrc || undefined} onError={onViewerVideoError} className="max-h-[90vh] max-w-[90vw] object-contain" controls autoPlay playsInline />
                ) : (
                  <img src={currentMedia.url} alt={`feud-media-${currentImageIndex}`} className="max-h-[90vh] max-w-[90vw] object-contain" />
                )}
              </div>
              {mediaItems.length > 1 && (
                <button
                  onClick={(e) => { e.stopPropagation(); handleNextImage(); }}
                  className="absolute right-6 z-40 inline-flex h-11 w-11 items-center justify-center rounded-full bg-black/30 text-white/90 hover:bg-black/50"
                  aria-label={t("nextMedia")}
                >
                  <ChevronRight className="w-6 h-6" />
                </button>
              )}
            </motion.div>
          )}
        </AnimatePresence>,
        document.body
      )}

      {/* MODALS */}
      <AnimatePresence>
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
        // Always left to right: the game, its control strip and the timers are
        // laid out for it, whatever the page's language.
        <div className="fixed inset-0 z-[150] bg-black overflow-hidden" dir="ltr">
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
              {/* Boost strip, centred along the top edge — one button
                  per boost the game offers. Optional and paid; the feud itself
                  is always free to play. Practice runs are excluded so a paid
                  boost can never be spent on a run that isn't recorded. */}
              {boostSupported && !isTestPlay && boostUsable.length > 0 && (
                <div className="relative flex items-center gap-1.5">
                  {boostUsable.map((boost) => {
                    const key = boost?.boost_key;
                    const Icon = BOOST_ICONS[key] || Star;
                    const shortcut = BOOST_SHORTCUT_LABELS[key];
                    const balance = Number(boost?.balance) || 0;
                    const running = boostActiveKey === key;
                    // Only a live pass keeps one of each; everyone else may
                    // fire the same boost twice.
                    const spent = boostSpentUnderPass(key);
                    const affordable = hasBoostToSpend(boost);
                    // Two boosts per run: once two are spent every button
                    // waits for the next attempt.
                    const blockedThisRun = boostAttemptFull && !spent;
                    const usable = !boostsLocked && affordable && !spent && !blockedThisRun && !boostActiveKey;
                    const paidUse = !boostUnlimited && balance <= 0 && affordable;
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => handleActivateBoost(key)}
                        disabled={boostsLocked || !affordable || Boolean(boostActiveKey) || Boolean(boostBusyKey) || spent || blockedThisRun}
                        aria-label={boost?.name || t("boostLabel")}
                        title={
                          boostsLocked
                            ? t("boostComingSoonTitle")
                            : spent
                            ? t("boostOnePerAttempt")
                            : blockedThisRun
                            ? t("boostAttemptFull")
                            : boostUnlimited
                            ? t("boostUnlimitedReady", { name: boost?.name || t("boostLabel") })
                            : balance > 0
                              ? t("boostReady", { name: boost?.name || t("boostLabel"), count: balance })
                              : paidUse
                                ? t("boostReadyPrice", { name: boost?.name || t("boostLabel"), price: formatUsdCents(boost?.use_price_cents) })
                                : t("boostBuyHint", { name: boost?.name || t("boostLabel") })
                        }
                        className={`relative flex h-9 w-9 items-center justify-center rounded-full border shadow-lg backdrop-blur-md transition-colors ${
                          running
                            ? "border-green-300 bg-green-400 text-black"
                            : usable
                              ? "border-green-400/60 bg-black/50 text-green-400 hover:bg-green-400 hover:text-black"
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
                        {/* Badge: ∞ under a pass, the free count while any
                            are left. A use that would come off the balance
                            gets no badge; the button's title still says so. */}
                        {affordable && (boostUnlimited || balance > 0) && (
                          <span className="absolute -bottom-0.5 -right-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-green-400 px-1 text-[10px] font-bold text-black">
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

                  {boostActiveKey && (
                    <span className="pointer-events-none absolute left-1/2 top-full mt-2.5 -translate-x-1/2 whitespace-nowrap rounded-full bg-green-400/20 px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-green-300">
                      {t("boostRunning")}
                    </span>
                  )}
                </div>
              )}
            </div>
          </div>
          {/* Exit: a plain icon in the player's top-right corner, clear of the
              centred boost strip. On a phone the game frame is spun 90deg
              clockwise, so the player's top-right is the screen's
              bottom-right; the icon is spun with the frame to stand upright. */}
          <button
            type="button"
            onClick={() => setShowExitConfirm(true)}
            aria-label={t("exitGame")}
            title={t("exitGame")}
            className="absolute z-[160] flex h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-black/50 text-white shadow-lg backdrop-blur-md transition-colors hover:bg-white hover:text-black"
            style={
              shouldRotateGameForMobile
                ? {
                    right: "calc(env(safe-area-inset-right, 0px) + 12px)",
                    bottom: "calc(env(safe-area-inset-bottom, 0px) + 12px)",
                    transform: "rotate(90deg)",
                  }
                : {
                    right: "calc(env(safe-area-inset-right, 0px) + 12px)",
                    top: "calc(env(safe-area-inset-top, 0px) + 12px)",
                  }
            }
          >
            <LogOut className="h-4 w-4" />
          </button>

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
                                  <PlayerAvatar
                                    picture={registrationSummary?.profile_picture}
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
                                  <PlayerAvatar picture={bestEntry.profile_picture} seed={bestEntry.id || bestEntry.username} size={28} />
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

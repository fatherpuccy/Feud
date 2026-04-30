// ...existing code...
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { X, Trophy, Gamepad2, Play, Lock, ChevronLeft, ChevronRight, Check, RotateCcw } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { ErrorAlert } from "../components/ErrorAlert";
import { Loading } from "../components/Loading";
import FeudCheckoutModal from "../components/FeudCheckoutModal";
import AskTheHost from "../components/AskTheHost";
import { ConfettiZone } from "../components/ConfettiButton";
import { BeanheadAvatar } from "../components/BeanheadAvatar";
import {
  feudGetByRef,
  feudGetList,
  feudGetTopPlayers,
  gameLibraryGetById,
} from "../api/feudMarketplaceService";
import {
  feudGamingPlatformReferralPOST,
  feudGamingPlatformCheckUsernamePOST,
  feudGamingPlatformFeudFeudIdCommentsCommentIdReplyPOST,
  feudGamingPlatformFeudFeudIdCommentsCommentIdFollowupPOST,
  feudGamingPlatformFeudFeudIdPlayerPlayerIdCommentsPOST,
  feudGamingPlatformFeudFeudIdRegisterPlayerPOST,
  feudGamingPlatformFeudFeudIdPlayerLoginPOST,
  feudGamingPlatformFeudFeudIdPlayerPlayerIdGET,
  feudGamingPlatformFeudFeudIdPlayerPlayerIdUseRetryPOST,
  feudGamingPlatformFeudFeudIdPlayerPlayerIdAttemptPOST,
  feudGamingPlatformFeudFeudIdPlayerPlayerIdVerifySessionPOST,
  feudGamingPlatformFeudFeudRefCommentsGET,
} from "../api/feudgamingplatformService";
import resolveImageUrl from "../lib/resolveImageUrl";
import { APP_LANGUAGE_EVENT, getStoredAppLanguage } from "../lib/appLanguage";
import { useAuth } from "../hooks/useAuth";
import { useDominantColor } from "../hooks/useDominantColor";
import { getPlayUrl } from "../lib/gamePlayUrl";
import {
  localizeKnownMarketplaceValue,
  localizeMarketplaceSpecLabel,
} from "../lib/marketplaceValueLocalization";
import { formatMoney } from "../lib/money";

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
    live: "Live",
    noVisuals: "No visuals",
    host: "Host",
    seeMore: "See more",
    verifiedSeller: "Verified Seller",
    theEvent: "The Event",
    feudId: "Feud ID",
    entryFee: "Entry Fee",
    topScore: "Top Score",
    readFullDetails: "Read full details",
    next: "Next",
    itemFallback: "Item",
    enterCompetition: "Enter Competition",
    secureEntryHint: "Secure entry \u2022 Instant access",
    activeChallenge: "Active Challenge",
    challengeFallback: "The Challenge",
    challengeDescriptionFallback: "Push your limits. Beat the clock. Win the prize.",
    startAttempt: "Start Attempt",
    preparing: "Preparing...",
    registrationRequired: "Registration Required",
    howToPlay: "How to Play",
    registration: "Registration",
    registrationIntro: "Secure your spot in the competition. All entries are verified and monitored for fair play.",
    benefits: [
      { title: "Fair Play Verified", desc: "Anti-cheat monitoring active" },
      { title: "Secure Transactions", desc: "Encrypted payment processing" },
      { title: "Global Ranking", desc: "Real-time leaderboard updates" },
      { title: "Free Registration", desc: "Sign up instantly with no fees or hidden costs" },
      { title: "Unlimited Free Game Trials", desc: "Practice as many times as you want in free trial mode" },
      { title: "Referral Rewards", desc: "Refer friends and earn a free attempt" },
      { title: "1 Free Attempt", desc: "To request a free attempt, email support@feuds.ca. Response within 48 to 72 hours." },
    ],
    status: "Status",
    playerDetails: "Player Details",
    active: "Active",
    stepOneOfTwo: "Step 1 of 2",
    registerNewPlayer: "Register New Player",
    alreadyRegistered: "Already Registered?",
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
    areYouBeingReferred: "Are you being referred?",
    referralPlaceholder: "Referral code (optional)",
    processing: "Processing...",
    register: "Register",
    youAreRegistered: "You are registered",
    welcomeUser: "Welcome, {username}.",
    yourReferralCode: "Your referral code",
    referralHint: "Refer friends to earn free attempts",
    attemptsAvailable: "Attempts available: {count}",
    yourBestScore: "Your best score",
    buyAttempt: "Buy Attempt",
    freeTrial: "Free Trial",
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
    noInstructions: "No instructions are available for this game yet.",
    important: "Important",
    warningBody: "Do not close the game window until you finish the game fully or else you will lose your attempt.",
    understandStartAttempt: "I Understand, Start Attempt",
    restart: "Restart",
    exitGame: "Exit Game",
    exitGameQuestion: "Exit Game?",
    exitTestBody: "You are in Try for Free mode. Exit now and buy an attempt when you're ready to post an official score.",
    exitRecordedBody: "Are you sure you want to exit? You may lose your attempt if you leave before finishing the game.",
    yesExit: "Yes, Exit",
    cancel: "Cancel",
    runCompleted: "Run Completed",
    testRunOnly: "Test run only - score not recorded",
    runNotRecorded: "Run completed - score not recorded",
    newBestTime: "New Best Time!",
    yourBest: "Your best: {time}",
    rankLabel: "Rank #{rank}",
    restartFreeTrial: "Restart Free Trial",
    exit: "Exit",
    useAttempt: "Use Attempt",
    ok: "OK",
    resetPassword: "Reset Password",
    resetSubtitle: "We'll send you a reset link",
    resetSuccess: "Check your email for a password reset link.",
    done: "Done",
    emailAddress: "Email Address",
    emailPlaceholder: "your@email.com",
    sendResetLink: "Send Reset Link",
    sending: "Sending...",
    landingNotice: "Player with the best completion time (fastest) wins the item. Register now!",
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
    noticeNeedAttempt: "You need to purchase an attempt or earn one through referrals to play.",
    noticeMissingUrl: "Game is missing a playable URL. Please contact support.",
    noticeAttemptPurchased: "Attempt purchased! You can now play.",
    noticeUseAttemptFailed: "Unable to use attempt",
    errorPlayerSession: "Player session not found. Please register first.",
    errorRequiredFields: "Please fill all required fields before continuing.",
    errorUsernameTaken: "Username already taken. Please choose another.",
    errorRegistrationFailed: "Registration failed. Please try again.",
    errorEnterEmail: "Please enter your email.",
    errorEnterPassword: "Please enter your password.",
    errorAccessFailed: "Access failed",
    errorResetFailed: "Failed to send reset email. Please try again.",
    sessionExpired: "Session expired. Please log out and log back in to continue playing.",
    sessionExpiredShort: "Session expired",
    askHostTitle: "Ask the host",
    askHostSubtitle: "Public questions and replies are visible to everyone viewing this Feud.",
    askHostPlaceholder: "Ask a question",
    askHostPlaceholderDisabled: "Register to ask a public question",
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
    live: "Live",
    noVisuals: "Aucun visuel",
    host: "H\u00f4te",
    seeMore: "Voir plus",
    verifiedSeller: "Vendeur v\u00e9rifi\u00e9",
    theEvent: "L'\u00e9v\u00e9nement",
    feudId: "ID du Feud",
    entryFee: "Frais d'entr\u00e9e",
    topScore: "Meilleur score",
    readFullDetails: "Lire tous les d\u00e9tails",
    next: "Suivant",
    itemFallback: "Article",
    enterCompetition: "Entrer dans la comp\u00e9tition",
    secureEntryHint: "Entr\u00e9e s\u00e9curis\u00e9e \u2022 Acc\u00e8s instantan\u00e9",
    activeChallenge: "D\u00e9fi actif",
    challengeFallback: "Le d\u00e9fi",
    challengeDescriptionFallback: "Repoussez vos limites. Battez le chrono. Gagnez le prix.",
    startAttempt: "Commencer la tentative",
    preparing: "Pr\u00e9paration...",
    registrationRequired: "Inscription requise",
    howToPlay: "Comment jouer",
    registration: "Inscription",
    registrationIntro: "R\u00e9servez votre place dans la comp\u00e9tition. Toutes les inscriptions sont v\u00e9rifi\u00e9es et surveill\u00e9es pour garantir l'\u00e9quit\u00e9.",
    benefits: [
      { title: "Fair-play v\u00e9rifi\u00e9", desc: "Surveillance anti-triche active" },
      { title: "Transactions s\u00e9curis\u00e9es", desc: "Paiement chiffr\u00e9" },
      { title: "Classement mondial", desc: "Classement en temps r\u00e9el" },
      { title: "Inscription gratuite", desc: "Inscrivez-vous instantan\u00e9ment sans frais cach\u00e9s" },
      { title: "Essais gratuits illimit\u00e9s", desc: "Entra\u00eenez-vous autant que vous voulez en mode essai gratuit" },
      { title: "R\u00e9compenses de parrainage", desc: "Parrainez des amis et gagnez une tentative gratuite" },
      { title: "1 tentative gratuite", desc: "\u00c9crivez \u00e0 support@feuds.ca pour demander une tentative gratuite. R\u00e9ponse sous 48 \u00e0 72 heures." },
    ],
    status: "Statut",
    playerDetails: "D\u00e9tails du joueur",
    active: "Actif",
    stepOneOfTwo: "\u00c9tape 1 sur 2",
    registerNewPlayer: "Inscrire un nouveau joueur",
    alreadyRegistered: "D\u00e9j\u00e0 inscrit ?",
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
    areYouBeingReferred: "\u00cates-vous parrain\u00e9 ?",
    referralPlaceholder: "Code de parrainage (optionnel)",
    processing: "Traitement...",
    register: "S'inscrire",
    youAreRegistered: "Vous \u00eates inscrit",
    welcomeUser: "Bienvenue, {username}.",
    yourReferralCode: "Votre code de parrainage",
    referralHint: "Parrainez des amis pour gagner des tentatives gratuites",
    attemptsAvailable: "Tentatives disponibles : {count}",
    yourBestScore: "Votre meilleur score",
    buyAttempt: "Acheter une tentative",
    freeTrial: "Essai gratuit",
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
    noInstructions: "Aucune instruction n'est encore disponible pour ce jeu.",
    important: "Important",
    warningBody: "Ne fermez pas la fen\u00eatre du jeu avant d'avoir termin\u00e9, sinon vous perdrez votre tentative.",
    understandStartAttempt: "J'ai compris, commencer",
    restart: "Red\u00e9marrer",
    exitGame: "Quitter le jeu",
    exitGameQuestion: "Quitter le jeu ?",
    exitTestBody: "Vous \u00eates en mode essai gratuit. Quittez maintenant et achetez une tentative quand vous serez pr\u00eat \u00e0 enregistrer un score officiel.",
    exitRecordedBody: "Voulez-vous vraiment quitter ? Vous pouvez perdre votre tentative si vous partez avant la fin.",
    yesExit: "Oui, quitter",
    cancel: "Annuler",
    runCompleted: "Partie termin\u00e9e",
    testRunOnly: "Essai uniquement - score non enregistr\u00e9",
    runNotRecorded: "Partie termin\u00e9e - score non enregistr\u00e9",
    newBestTime: "Nouveau meilleur temps !",
    yourBest: "Votre meilleur : {time}",
    rankLabel: "Rang #{rank}",
    restartFreeTrial: "Recommencer l'essai gratuit",
    exit: "Quitter",
    useAttempt: "Utiliser une tentative",
    ok: "OK",
    resetPassword: "R\u00e9initialiser le mot de passe",
    resetSubtitle: "Nous vous enverrons un lien de r\u00e9initialisation",
    resetSuccess: "V\u00e9rifiez votre e-mail pour le lien de r\u00e9initialisation.",
    done: "Termin\u00e9",
    emailAddress: "Adresse e-mail",
    emailPlaceholder: "votre@email.com",
    sendResetLink: "Envoyer le lien",
    sending: "Envoi...",
    landingNotice: "Le joueur avec le meilleur temps remporte l'objet. Inscrivez-vous maintenant !",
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
    noticeNeedAttempt: "Vous devez acheter une tentative ou en gagner une via les parrainages pour jouer.",
    noticeMissingUrl: "Le jeu n'a pas d'URL jouable. Veuillez contacter le support.",
    noticeAttemptPurchased: "Tentative achet\u00e9e ! Vous pouvez maintenant jouer.",
    noticeUseAttemptFailed: "Impossible d'utiliser la tentative",
    errorPlayerSession: "Session joueur introuvable. Veuillez d'abord vous inscrire.",
    errorRequiredFields: "Veuillez remplir tous les champs requis avant de continuer.",
    errorUsernameTaken: "Nom d'utilisateur d\u00e9j\u00e0 pris. Veuillez en choisir un autre.",
    errorRegistrationFailed: "\u00c9chec de l'inscription. Veuillez r\u00e9essayer.",
    errorEnterEmail: "Veuillez entrer votre e-mail.",
    errorEnterPassword: "Veuillez entrer votre mot de passe.",
    errorAccessFailed: "Acc\u00e8s refus\u00e9",
    errorResetFailed: "Impossible d'envoyer l'e-mail de r\u00e9initialisation. Veuillez r\u00e9essayer.",
    sessionExpired: "Session expir\u00e9e. Veuillez vous d\u00e9connecter et vous reconnecter pour continuer \u00e0 jouer.",
    sessionExpiredShort: "Session expir\u00e9e",
    askHostTitle: "Poser une question",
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
    live: "En vivo",
    noVisuals: "Sin visuales",
    host: "Anfitri\u00f3n",
    seeMore: "Ver m\u00e1s",
    verifiedSeller: "Vendedor verificado",
    theEvent: "El evento",
    feudId: "ID del Feud",
    entryFee: "Costo de entrada",
    topScore: "Mejor puntuaci\u00f3n",
    readFullDetails: "Leer todos los detalles",
    next: "Siguiente",
    itemFallback: "Art\u00edculo",
    enterCompetition: "Entrar a la competencia",
    secureEntryHint: "Entrada segura \u2022 Acceso instant\u00e1neo",
    activeChallenge: "Desaf\u00edo activo",
    challengeFallback: "El desaf\u00edo",
    challengeDescriptionFallback: "Supera tus l\u00edmites. Vence al reloj. Gana el premio.",
    startAttempt: "Comenzar intento",
    preparing: "Preparando...",
    registrationRequired: "Registro requerido",
    howToPlay: "C\u00f3mo jugar",
    registration: "Registro",
    registrationIntro: "Asegura tu lugar en la competencia. Todas las entradas se verifican y supervisan para un juego limpio.",
    benefits: [
      { title: "Juego limpio verificado", desc: "Monitoreo antitrampas activo" },
      { title: "Transacciones seguras", desc: "Procesamiento cifrado" },
      { title: "Ranking global", desc: "Clasificaci\u00f3n en tiempo real" },
      { title: "Registro gratuito", desc: "Reg\u00edstrate al instante sin costos ocultos" },
      { title: "Pruebas gratuitas ilimitadas", desc: "Practica todo lo que quieras en modo gratuito" },
      { title: "Recompensas por referidos", desc: "Refiere amigos y gana un intento gratis" },
      { title: "1 intento gratis", desc: "Para solicitar un intento gratis, escribe a support@feuds.ca. Responderemos en 48 a 72 horas." },
    ],
    status: "Estado",
    playerDetails: "Datos del jugador",
    active: "Activo",
    stepOneOfTwo: "Paso 1 de 2",
    registerNewPlayer: "Registrar nuevo jugador",
    alreadyRegistered: "\u00bfYa est\u00e1s registrado?",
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
    areYouBeingReferred: "\u00bfTe est\u00e1n refiriendo?",
    referralPlaceholder: "C\u00f3digo de referido (opcional)",
    processing: "Procesando...",
    register: "Registrarse",
    youAreRegistered: "Ya est\u00e1s registrado",
    welcomeUser: "Bienvenido, {username}.",
    yourReferralCode: "Tu c\u00f3digo de referido",
    referralHint: "Refiere amigos para ganar intentos gratis",
    attemptsAvailable: "Intentos disponibles: {count}",
    yourBestScore: "Tu mejor puntuaci\u00f3n",
    buyAttempt: "Comprar intento",
    freeTrial: "Prueba gratis",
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
    noInstructions: "A\u00fan no hay instrucciones disponibles para este juego.",
    important: "Importante",
    warningBody: "No cierres la ventana del juego hasta terminar por completo o perder\u00e1s tu intento.",
    understandStartAttempt: "Entiendo, comenzar intento",
    restart: "Reiniciar",
    exitGame: "Salir del juego",
    exitGameQuestion: "\u00bfSalir del juego?",
    exitTestBody: "Est\u00e1s en modo prueba gratis. Sal ahora y compra un intento cuando quieras registrar una puntuaci\u00f3n oficial.",
    exitRecordedBody: "\u00bfSeguro que quieres salir? Puedes perder tu intento si abandonas antes de terminar.",
    yesExit: "S\u00ed, salir",
    cancel: "Cancelar",
    runCompleted: "Partida completada",
    testRunOnly: "Solo prueba - puntuaci\u00f3n no registrada",
    runNotRecorded: "Partida completada - puntuaci\u00f3n no registrada",
    newBestTime: "\u00a1Nuevo mejor tiempo!",
    yourBest: "Tu mejor: {time}",
    rankLabel: "Puesto #{rank}",
    restartFreeTrial: "Reiniciar prueba gratis",
    exit: "Salir",
    useAttempt: "Usar intento",
    ok: "OK",
    resetPassword: "Restablecer contrase\u00f1a",
    resetSubtitle: "Te enviaremos un enlace de restablecimiento",
    resetSuccess: "Revisa tu correo para el enlace de restablecimiento.",
    done: "Listo",
    emailAddress: "Direcci\u00f3n de correo",
    emailPlaceholder: "tu@email.com",
    sendResetLink: "Enviar enlace",
    sending: "Enviando...",
    landingNotice: "El jugador con el mejor tiempo gana el art\u00edculo. \u00a1Reg\u00edstrate ahora!",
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
    noticeNeedAttempt: "Necesitas comprar un intento o ganarlo mediante referidos para jugar.",
    noticeMissingUrl: "Falta la URL jugable del juego. Contacta con soporte.",
    noticeAttemptPurchased: "\u00a1Intento comprado! Ya puedes jugar.",
    noticeUseAttemptFailed: "No se pudo usar el intento",
    errorPlayerSession: "Sesi\u00f3n de jugador no encontrada. Reg\u00edstrate primero.",
    errorRequiredFields: "Completa todos los campos obligatorios antes de continuar.",
    errorUsernameTaken: "El nombre de usuario ya est\u00e1 en uso. Elige otro.",
    errorRegistrationFailed: "Error en el registro. Int\u00e9ntalo de nuevo.",
    errorEnterEmail: "Introduce tu correo.",
    errorEnterPassword: "Introduce tu contrase\u00f1a.",
    errorAccessFailed: "Acceso fallido",
    errorResetFailed: "No se pudo enviar el correo de restablecimiento. Int\u00e9ntalo de nuevo.",
    sessionExpired: "Sesi\u00f3n expirada. Cierra sesi\u00f3n y vuelve a iniciar sesi\u00f3n para seguir jugando.",
    sessionExpiredShort: "Sesi\u00f3n expirada",
    askHostTitle: "Preguntar al anfitri\u00f3n",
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
    live: "Ao vivo",
    noVisuals: "Sem imagens",
    host: "Anfitri\u00e3o",
    seeMore: "Ver mais",
    verifiedSeller: "Vendedor verificado",
    theEvent: "O evento",
    feudId: "ID do Feud",
    entryFee: "Taxa de entrada",
    topScore: "Melhor pontua\u00e7\u00e3o",
    readFullDetails: "Ler todos os detalhes",
    next: "Pr\u00f3ximo",
    itemFallback: "Item",
    enterCompetition: "Entrar na competi\u00e7\u00e3o",
    secureEntryHint: "Entrada segura \u2022 Acesso instant\u00e2neo",
    activeChallenge: "Desafio ativo",
    challengeFallback: "O desafio",
    challengeDescriptionFallback: "Supere seus limites. Ven\u00e7a o rel\u00f3gio. Conquiste o pr\u00eamio.",
    startAttempt: "Iniciar tentativa",
    preparing: "Preparando...",
    registrationRequired: "Registro obrigat\u00f3rio",
    howToPlay: "Como jogar",
    registration: "Registro",
    registrationIntro: "Garanta sua vaga na competi\u00e7\u00e3o. Todas as inscri\u00e7\u00f5es s\u00e3o verificadas e monitoradas para jogo justo.",
    benefits: [
      { title: "Fair play verificado", desc: "Monitoramento anti-trapa\u00e7a ativo" },
      { title: "Transa\u00e7\u00f5es seguras", desc: "Processamento criptografado" },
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
    areYouBeingReferred: "Voc\u00ea est\u00e1 sendo indicado?",
    referralPlaceholder: "C\u00f3digo de indica\u00e7\u00e3o (opcional)",
    processing: "Processando...",
    register: "Registrar",
    youAreRegistered: "Voc\u00ea est\u00e1 registrado",
    welcomeUser: "Bem-vindo, {username}.",
    yourReferralCode: "Seu c\u00f3digo de indica\u00e7\u00e3o",
    referralHint: "Indique amigos para ganhar tentativas gr\u00e1tis",
    attemptsAvailable: "Tentativas dispon\u00edveis: {count}",
    yourBestScore: "Sua melhor pontua\u00e7\u00e3o",
    buyAttempt: "Comprar tentativa",
    freeTrial: "Teste gr\u00e1tis",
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
    noInstructions: "Ainda n\u00e3o h\u00e1 instru\u00e7\u00f5es dispon\u00edveis para este jogo.",
    important: "Importante",
    warningBody: "N\u00e3o feche a janela do jogo at\u00e9 terminar totalmente ou voc\u00ea perder\u00e1 sua tentativa.",
    understandStartAttempt: "Entendi, iniciar tentativa",
    restart: "Reiniciar",
    exitGame: "Sair do jogo",
    exitGameQuestion: "Sair do jogo?",
    exitTestBody: "Voc\u00ea est\u00e1 no modo teste gr\u00e1tis. Saia agora e compre uma tentativa quando quiser registrar uma pontua\u00e7\u00e3o oficial.",
    exitRecordedBody: "Tem certeza de que deseja sair? Voc\u00ea pode perder sua tentativa se sair antes de terminar.",
    yesExit: "Sim, sair",
    cancel: "Cancelar",
    runCompleted: "Partida conclu\u00edda",
    testRunOnly: "Apenas teste - pontua\u00e7\u00e3o n\u00e3o registrada",
    runNotRecorded: "Partida conclu\u00edda - pontua\u00e7\u00e3o n\u00e3o registrada",
    newBestTime: "Novo melhor tempo!",
    yourBest: "Seu melhor: {time}",
    rankLabel: "Posi\u00e7\u00e3o #{rank}",
    restartFreeTrial: "Reiniciar teste gr\u00e1tis",
    exit: "Sair",
    useAttempt: "Usar tentativa",
    ok: "OK",
    resetPassword: "Redefinir senha",
    resetSubtitle: "Enviaremos um link de redefini\u00e7\u00e3o",
    resetSuccess: "Verifique seu e-mail para o link de redefini\u00e7\u00e3o.",
    done: "Conclu\u00eddo",
    emailAddress: "Endere\u00e7o de e-mail",
    emailPlaceholder: "seu@email.com",
    sendResetLink: "Enviar link",
    sending: "Enviando...",
    landingNotice: "O jogador com o melhor tempo vence o item. Cadastre-se agora!",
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
    noticeNeedAttempt: "Voc\u00ea precisa comprar uma tentativa ou ganh\u00e1-la por indica\u00e7\u00f5es para jogar.",
    noticeMissingUrl: "O jogo n\u00e3o possui URL jog\u00e1vel. Entre em contato com o suporte.",
    noticeAttemptPurchased: "Tentativa comprada! Agora voc\u00ea pode jogar.",
    noticeUseAttemptFailed: "N\u00e3o foi poss\u00edvel usar a tentativa",
    errorPlayerSession: "Sess\u00e3o do jogador n\u00e3o encontrada. Registre-se primeiro.",
    errorRequiredFields: "Preencha todos os campos obrigat\u00f3rios antes de continuar.",
    errorUsernameTaken: "Nome de usu\u00e1rio j\u00e1 em uso. Escolha outro.",
    errorRegistrationFailed: "Falha no registro. Tente novamente.",
    errorEnterEmail: "Digite seu e-mail.",
    errorEnterPassword: "Digite sua senha.",
    errorAccessFailed: "Falha no acesso",
    errorResetFailed: "Falha ao enviar o e-mail de redefini\u00e7\u00e3o. Tente novamente.",
    sessionExpired: "Sess\u00e3o expirada. Saia e entre novamente para continuar jogando.",
    sessionExpiredShort: "Sess\u00e3o expirada",
    askHostTitle: "Perguntar ao anfitri\u00e3o",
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
    live: "Live",
    noVisuals: "Keine Medien",
    host: "Host",
    seeMore: "Mehr sehen",
    verifiedSeller: "Verifizierter Verk\u00e4ufer",
    theEvent: "Das Event",
    feudId: "Feud-ID",
    entryFee: "Startgeb\u00fchr",
    topScore: "Bestwert",
    readFullDetails: "Alle Details lesen",
    next: "Weiter",
    itemFallback: "Artikel",
    enterCompetition: "Wettbewerb betreten",
    secureEntryHint: "Sicherer Einstieg \u2022 Sofortiger Zugang",
    activeChallenge: "Aktive Herausforderung",
    challengeFallback: "Die Herausforderung",
    challengeDescriptionFallback: "Gehe an deine Grenzen. Schlage die Zeit. Hol dir den Preis.",
    startAttempt: "Versuch starten",
    preparing: "Vorbereitung...",
    registrationRequired: "Registrierung erforderlich",
    howToPlay: "Spielanleitung",
    registration: "Registrierung",
    registrationIntro: "Sichere dir deinen Platz im Wettbewerb. Alle Eintr\u00e4ge werden gepr\u00fcft und fair \u00fcberwacht.",
    benefits: [
      { title: "Fair Play gepr\u00fcft", desc: "Anti-Cheat-\u00dcberwachung aktiv" },
      { title: "Sichere Transaktionen", desc: "Verschl\u00fcsselte Zahlungsabwicklung" },
      { title: "Globales Ranking", desc: "Echtzeit-Bestenliste" },
      { title: "Kostenlose Registrierung", desc: "Sofort anmelden ohne versteckte Geb\u00fchren" },
      { title: "Unbegrenzte Gratis-Testl\u00e4ufe", desc: "Beliebig oft im Gratis-Modus \u00fcben" },
      { title: "Empfehlungspr\u00e4mien", desc: "Freunde einladen und einen Gratisversuch erhalten" },
      { title: "1 Gratisversuch", desc: "F\u00fcr einen Gratisversuch schreibe an support@feuds.ca. Antwort innerhalb von 48 bis 72 Stunden." },
    ],
    status: "Status",
    playerDetails: "Spielerdaten",
    active: "Aktiv",
    stepOneOfTwo: "Schritt 1 von 2",
    registerNewPlayer: "Neuen Spieler registrieren",
    alreadyRegistered: "Bereits registriert?",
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
    areYouBeingReferred: "Wurdest du eingeladen?",
    referralPlaceholder: "Empfehlungscode (optional)",
    processing: "Verarbeitung...",
    register: "Registrieren",
    youAreRegistered: "Du bist registriert",
    welcomeUser: "Willkommen, {username}.",
    yourReferralCode: "Dein Empfehlungscode",
    referralHint: "Lade Freunde ein und erhalte Gratisversuche",
    attemptsAvailable: "Verf\u00fcgbare Versuche: {count}",
    yourBestScore: "Dein bester Wert",
    buyAttempt: "Versuch kaufen",
    freeTrial: "Gratis-Test",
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
    noInstructions: "F\u00fcr dieses Spiel sind noch keine Anweisungen verf\u00fcgbar.",
    important: "Wichtig",
    warningBody: "Schlie\u00dfe das Spielfenster nicht, bevor du das Spiel vollst\u00e4ndig beendet hast, sonst verlierst du deinen Versuch.",
    understandStartAttempt: "Verstanden, Versuch starten",
    restart: "Neu starten",
    exitGame: "Spiel verlassen",
    exitGameQuestion: "Spiel verlassen?",
    exitTestBody: "Du bist im Gratis-Testmodus. Beende ihn jetzt und kaufe einen Versuch, wenn du einen offiziellen Score setzen willst.",
    exitRecordedBody: "M\u00f6chtest du wirklich beenden? Du k\u00f6nntest deinen Versuch verlieren, wenn du vor dem Abschluss gehst.",
    yesExit: "Ja, verlassen",
    cancel: "Abbrechen",
    runCompleted: "Lauf abgeschlossen",
    testRunOnly: "Nur Testlauf - Score nicht gespeichert",
    runNotRecorded: "Lauf abgeschlossen - Score nicht gespeichert",
    newBestTime: "Neue Bestzeit!",
    yourBest: "Deine Bestzeit: {time}",
    rankLabel: "Rang #{rank}",
    restartFreeTrial: "Gratis-Test neu starten",
    exit: "Beenden",
    useAttempt: "Versuch nutzen",
    ok: "OK",
    resetPassword: "Passwort zur\u00fccksetzen",
    resetSubtitle: "Wir senden dir einen Reset-Link",
    resetSuccess: "Pr\u00fcfe deine E-Mails f\u00fcr den Reset-Link.",
    done: "Fertig",
    emailAddress: "E-Mail-Adresse",
    emailPlaceholder: "dein@email.com",
    sendResetLink: "Link senden",
    sending: "Wird gesendet...",
    landingNotice: "Der Spieler mit der besten Zeit gewinnt den Artikel. Jetzt registrieren!",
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
    noticeNeedAttempt: "Du musst einen Versuch kaufen oder durch Empfehlungen verdienen, um zu spielen.",
    noticeMissingUrl: "F\u00fcr das Spiel fehlt eine spielbare URL. Bitte kontaktiere den Support.",
    noticeAttemptPurchased: "Versuch gekauft! Du kannst jetzt spielen.",
    noticeUseAttemptFailed: "Versuch konnte nicht verwendet werden",
    errorPlayerSession: "Spielersitzung nicht gefunden. Bitte zuerst registrieren.",
    errorRequiredFields: "Bitte f\u00fclle alle Pflichtfelder aus, bevor du fortf\u00e4hrst.",
    errorUsernameTaken: "Benutzername bereits vergeben. Bitte w\u00e4hle einen anderen.",
    errorRegistrationFailed: "Registrierung fehlgeschlagen. Bitte versuche es erneut.",
    errorEnterEmail: "Bitte gib deine E-Mail ein.",
    errorEnterPassword: "Bitte gib dein Passwort ein.",
    errorAccessFailed: "Zugriff fehlgeschlagen",
    errorResetFailed: "E-Mail zum Zur\u00fccksetzen konnte nicht gesendet werden. Bitte versuche es erneut.",
    sessionExpired: "Sitzung abgelaufen. Bitte abmelden und erneut anmelden, um weiterzuspielen.",
    sessionExpiredShort: "Sitzung abgelaufen",
    askHostTitle: "Frage an den Host",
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
    live: "Live",
    noVisuals: "Nessun contenuto visivo",
    host: "Host",
    seeMore: "Vedi di pi\u00f9",
    verifiedSeller: "Venditore verificato",
    theEvent: "L'evento",
    feudId: "ID Feud",
    entryFee: "Quota di ingresso",
    topScore: "Miglior punteggio",
    readFullDetails: "Leggi tutti i dettagli",
    next: "Avanti",
    itemFallback: "Articolo",
    enterCompetition: "Entra nella competizione",
    secureEntryHint: "Ingresso sicuro \u2022 Accesso immediato",
    activeChallenge: "Sfida attiva",
    challengeFallback: "La sfida",
    challengeDescriptionFallback: "Supera i tuoi limiti. Batti il tempo. Vinci il premio.",
    startAttempt: "Avvia tentativo",
    preparing: "Preparazione...",
    registrationRequired: "Registrazione richiesta",
    howToPlay: "Come si gioca",
    registration: "Registrazione",
    registrationIntro: "Assicurati il tuo posto nella competizione. Tutte le iscrizioni sono verificate e monitorate per garantire correttezza.",
    benefits: [
      { title: "Fair play verificato", desc: "Monitoraggio anti-cheat attivo" },
      { title: "Transazioni sicure", desc: "Pagamenti criptati" },
      { title: "Classifica globale", desc: "Leaderboard in tempo reale" },
      { title: "Registrazione gratuita", desc: "Iscriviti subito senza costi nascosti" },
      { title: "Prove gratuite illimitate", desc: "Allenati tutte le volte che vuoi" },
      { title: "Ricompense referral", desc: "Invita amici e ottieni un tentativo gratis" },
      { title: "1 tentativo gratis", desc: "Per richiedere un tentativo gratis, scrivi a support@feuds.ca. Risposta entro 48-72 ore." },
    ],
    status: "Stato",
    playerDetails: "Dettagli giocatore",
    active: "Attivo",
    stepOneOfTwo: "Passo 1 di 2",
    registerNewPlayer: "Registra nuovo giocatore",
    alreadyRegistered: "Gi\u00e0 registrato?",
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
    areYouBeingReferred: "Sei stato invitato?",
    referralPlaceholder: "Codice referral (opzionale)",
    processing: "Elaborazione...",
    register: "Registrati",
    youAreRegistered: "Sei registrato",
    welcomeUser: "Benvenuto, {username}.",
    yourReferralCode: "Il tuo codice referral",
    referralHint: "Invita amici per ottenere tentativi gratis",
    attemptsAvailable: "Tentativi disponibili: {count}",
    yourBestScore: "Il tuo miglior punteggio",
    buyAttempt: "Acquista tentativo",
    freeTrial: "Prova gratuita",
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
    noInstructions: "Nessuna istruzione disponibile per questo gioco.",
    important: "Importante",
    warningBody: "Non chiudere la finestra di gioco finch\u00e9 non hai finito completamente o perderai il tentativo.",
    understandStartAttempt: "Ho capito, avvia tentativo",
    restart: "Riavvia",
    exitGame: "Esci dal gioco",
    exitGameQuestion: "Uscire dal gioco?",
    exitTestBody: "Sei in modalit\u00e0 prova gratuita. Esci ora e acquista un tentativo quando sarai pronto a registrare un punteggio ufficiale.",
    exitRecordedBody: "Sei sicuro di voler uscire? Potresti perdere il tentativo se lasci prima di terminare.",
    yesExit: "S\u00ec, esci",
    cancel: "Annulla",
    runCompleted: "Partita completata",
    testRunOnly: "Solo prova - punteggio non registrato",
    runNotRecorded: "Partita completata - punteggio non registrato",
    newBestTime: "Nuovo miglior tempo!",
    yourBest: "Il tuo migliore: {time}",
    rankLabel: "Posizione #{rank}",
    restartFreeTrial: "Riavvia prova gratuita",
    exit: "Esci",
    useAttempt: "Usa tentativo",
    ok: "OK",
    resetPassword: "Reimposta password",
    resetSubtitle: "Ti invieremo un link di reset",
    resetSuccess: "Controlla la tua email per il link di reset.",
    done: "Fatto",
    emailAddress: "Indirizzo email",
    emailPlaceholder: "tu@email.com",
    sendResetLink: "Invia link",
    sending: "Invio...",
    landingNotice: "Il giocatore con il miglior tempo vince l'articolo. Registrati ora!",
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
    noticeNeedAttempt: "Devi acquistare un tentativo o guadagnarne uno tramite referral per giocare.",
    noticeMissingUrl: "Al gioco manca un URL giocabile. Contatta il supporto.",
    noticeAttemptPurchased: "Tentativo acquistato! Ora puoi giocare.",
    noticeUseAttemptFailed: "Impossibile usare il tentativo",
    errorPlayerSession: "Sessione giocatore non trovata. Registrati prima.",
    errorRequiredFields: "Compila tutti i campi obbligatori prima di continuare.",
    errorUsernameTaken: "Username gi\u00e0 in uso. Scegline un altro.",
    errorRegistrationFailed: "Registrazione non riuscita. Riprova.",
    errorEnterEmail: "Inserisci la tua email.",
    errorEnterPassword: "Inserisci la tua password.",
    errorAccessFailed: "Accesso non riuscito",
    errorResetFailed: "Invio email di reset non riuscito. Riprova.",
    sessionExpired: "Sessione scaduta. Effettua il logout e accedi di nuovo per continuare a giocare.",
    sessionExpiredShort: "Sessione scaduta",
    askHostTitle: "Chiedi all'host",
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
    live: "\u8fdb\u884c\u4e2d",
    noVisuals: "\u6682\u65e0\u56fe\u7247",
    host: "\u4e3b\u529e\u65b9",
    seeMore: "\u67e5\u770b\u66f4\u591a",
    verifiedSeller: "\u5df2\u9a8c\u8bc1\u5356\u5bb6",
    theEvent: "\u6d3b\u52a8",
    feudId: "Feud ID",
    entryFee: "\u53c2\u4e0e\u8d39",
    topScore: "\u6700\u9ad8\u6210\u7ee9",
    readFullDetails: "\u67e5\u770b\u5b8c\u6574\u8be6\u60c5",
    next: "\u4e0b\u4e00\u6b65",
    itemFallback: "\u7269\u54c1",
    enterCompetition: "\u53c2\u52a0\u6bd4\u8d5b",
    secureEntryHint: "\u5b89\u5168\u53c2\u4e0e \u2022 \u5373\u65f6\u8bbf\u95ee",
    activeChallenge: "\u5f53\u524d\u6311\u6218",
    challengeFallback: "\u6311\u6218",
    challengeDescriptionFallback: "\u6311\u6218\u6781\u9650\uff0c\u51fb\u8d25\u65f6\u95f4\uff0c\u8d62\u5f97\u5956\u54c1\u3002",
    startAttempt: "\u5f00\u59cb\u5c1d\u8bd5",
    preparing: "\u51c6\u5907\u4e2d...",
    registrationRequired: "\u9700\u8981\u6ce8\u518c",
    howToPlay: "\u73a9\u6cd5\u8bf4\u660e",
    registration: "\u6ce8\u518c",
    registrationIntro: "\u786e\u4fdd\u4f60\u5728\u6bd4\u8d5b\u4e2d\u7684\u4f4d\u7f6e\u3002\u6240\u6709\u53c2\u8d5b\u4fe1\u606f\u90fd\u4f1a\u7ecf\u8fc7\u9a8c\u8bc1\u548c\u76d1\u63a7\uff0c\u4ee5\u4fdd\u8bc1\u516c\u5e73\u7ade\u4e89\u3002",
    benefits: [
      { title: "\u516c\u5e73\u7ade\u6280\u5df2\u9a8c\u8bc1", desc: "\u53cd\u4f5c\u5f0a\u76d1\u63a7\u5df2\u542f\u7528" },
      { title: "\u5b89\u5168\u4ea4\u6613", desc: "\u52a0\u5bc6\u652f\u4ed8\u5904\u7406" },
      { title: "\u5168\u7403\u6392\u540d", desc: "\u5b9e\u65f6\u6392\u884c\u699c\u66f4\u65b0" },
      { title: "\u514d\u8d39\u6ce8\u518c", desc: "\u7acb\u5373\u6ce8\u518c\uff0c\u65e0\u9690\u85cf\u8d39\u7528" },
      { title: "\u65e0\u9650\u514d\u8d39\u8bd5\u73a9", desc: "\u53ef\u5728\u514d\u8d39\u8bd5\u73a9\u6a21\u5f0f\u4e0b\u65e0\u9650\u7ec3\u4e60" },
      { title: "\u63a8\u8350\u5956\u52b1", desc: "\u9080\u8bf7\u597d\u53cb\u5e76\u5728\u4ed6\u4eec\u9996\u6b21\u8d2d\u4e70\u5c1d\u8bd5\u540e\u83b7\u5f97\u4e00\u6b21\u514d\u8d39\u673a\u4f1a" },
      { title: "1 \u6b21\u514d\u8d39\u5c1d\u8bd5", desc: "\u5982\u9700\u7533\u8bf7\u514d\u8d39\u5c1d\u8bd5\uff0c\u8bf7\u53d1\u9001\u90ae\u4ef6\u81f3 support@feuds.ca\uff0c\u6211\u4eec\u5c06\u5728 48 \u81f3 72 \u5c0f\u65f6\u5185\u56de\u590d\u3002" },
    ],
    status: "\u72b6\u6001",
    playerDetails: "\u73a9\u5bb6\u4fe1\u606f",
    active: "\u6d3b\u8dc3",
    stepOneOfTwo: "\u7b2c 1 \u6b65\uff0c\u5171 2 \u6b65",
    registerNewPlayer: "\u6ce8\u518c\u65b0\u73a9\u5bb6",
    alreadyRegistered: "\u5df2\u7ecf\u6ce8\u518c\u8fc7\uff1f",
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
    areYouBeingReferred: "\u4f60\u662f\u5426\u901a\u8fc7\u9080\u8bf7\u52a0\u5165\uff1f",
    referralPlaceholder: "\u9080\u8bf7\u7801\uff08\u53ef\u9009\uff09",
    processing: "\u5904\u7406\u4e2d...",
    register: "\u6ce8\u518c",
    youAreRegistered: "\u4f60\u5df2\u6ce8\u518c",
    welcomeUser: "\u6b22\u8fce\uff0c{username}\u3002",
    yourReferralCode: "\u4f60\u7684\u9080\u8bf7\u7801",
    referralHint: "\u9080\u8bf7\u597d\u53cb\u53ef\u83b7\u5f97\u514d\u8d39\u5c1d\u8bd5",
    attemptsAvailable: "\u53ef\u7528\u5c1d\u8bd5\u6b21\u6570: {count}",
    yourBestScore: "\u4f60\u7684\u6700\u4f73\u6210\u7ee9",
    buyAttempt: "\u8d2d\u4e70\u5c1d\u8bd5",
    freeTrial: "\u514d\u8d39\u8bd5\u73a9",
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
    noInstructions: "\u8be5\u6e38\u620f\u6682\u65f6\u6ca1\u6709\u8bf4\u660e\u3002",
    important: "\u91cd\u8981",
    warningBody: "\u5728\u5b8c\u6574\u7ed3\u675f\u6e38\u620f\u524d\u4e0d\u8981\u5173\u95ed\u7a97\u53e3\uff0c\u5426\u5219\u4f60\u53ef\u80fd\u4f1a\u5931\u53bb\u672c\u6b21\u5c1d\u8bd5\u3002",
    understandStartAttempt: "\u6211\u5df2\u4e86\u89e3\uff0c\u5f00\u59cb\u5c1d\u8bd5",
    restart: "\u91cd\u65b0\u5f00\u59cb",
    exitGame: "\u9000\u51fa\u6e38\u620f",
    exitGameQuestion: "\u8981\u9000\u51fa\u6e38\u620f\u5417\uff1f",
    exitTestBody: "\u4f60\u5f53\u524d\u5904\u4e8e\u514d\u8d39\u8bd5\u73a9\u6a21\u5f0f\u3002\u73b0\u5728\u9000\u51fa\uff0c\u51c6\u5907\u597d\u8bb0\u5f55\u6b63\u5f0f\u6210\u7ee9\u65f6\u518d\u8d2d\u4e70\u5c1d\u8bd5\u3002",
    exitRecordedBody: "\u786e\u5b9a\u8981\u9000\u51fa\u5417\uff1f\u5982\u679c\u5728\u5b8c\u6210\u524d\u79bb\u5f00\uff0c\u4f60\u53ef\u80fd\u4f1a\u5931\u53bb\u672c\u6b21\u5c1d\u8bd5\u3002",
    yesExit: "\u662f\uff0c\u9000\u51fa",
    cancel: "\u53d6\u6d88",
    runCompleted: "\u672c\u8f6e\u5df2\u5b8c\u6210",
    testRunOnly: "\u4ec5\u8bd5\u73a9 - \u6210\u7ee9\u4e0d\u4f1a\u8bb0\u5f55",
    runNotRecorded: "\u672c\u8f6e\u5df2\u5b8c\u6210 - \u6210\u7ee9\u4e0d\u4f1a\u8bb0\u5f55",
    newBestTime: "\u65b0\u7684\u6700\u4f73\u65f6\u95f4\uff01",
    yourBest: "\u4f60\u7684\u6700\u4f73: {time}",
    rankLabel: "\u6392\u540d #{rank}",
    restartFreeTrial: "\u91cd\u65b0\u5f00\u59cb\u514d\u8d39\u8bd5\u73a9",
    exit: "\u9000\u51fa",
    useAttempt: "\u4f7f\u7528\u5c1d\u8bd5",
    ok: "\u786e\u5b9a",
    resetPassword: "\u91cd\u7f6e\u5bc6\u7801",
    resetSubtitle: "\u6211\u4eec\u4f1a\u5411\u4f60\u53d1\u9001\u91cd\u7f6e\u94fe\u63a5",
    resetSuccess: "\u8bf7\u68c0\u67e5\u4f60\u7684\u90ae\u7bb1\u4ee5\u83b7\u53d6\u5bc6\u7801\u91cd\u7f6e\u94fe\u63a5\u3002",
    done: "\u5b8c\u6210",
    emailAddress: "\u90ae\u7bb1\u5730\u5740",
    emailPlaceholder: "your@email.com",
    sendResetLink: "\u53d1\u9001\u91cd\u7f6e\u94fe\u63a5",
    sending: "\u53d1\u9001\u4e2d...",
    landingNotice: "\u5b8c\u6210\u65f6\u95f4\u6700\u5feb\u7684\u73a9\u5bb6\u5c06\u8d62\u5f97\u8be5\u7269\u54c1\u3002\u7acb\u5373\u6ce8\u518c\uff01",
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
    noticeNeedAttempt: "\u4f60\u9700\u8981\u8d2d\u4e70\u4e00\u6b21\u5c1d\u8bd5\uff0c\u6216\u901a\u8fc7\u63a8\u8350\u83b7\u5f97\u4e00\u6b21\u5c1d\u8bd5\u540e\u624d\u80fd\u5f00\u59cb\u6e38\u620f\u3002",
    noticeMissingUrl: "\u8be5\u6e38\u620f\u7f3a\u5c11\u53ef\u6e38\u73a9\u7684\u94fe\u63a5\u3002\u8bf7\u8054\u7cfb\u652f\u6301\u3002",
    noticeAttemptPurchased: "\u5c1d\u8bd5\u5df2\u8d2d\u4e70\uff01\u4f60\u73b0\u5728\u53ef\u4ee5\u5f00\u59cb\u6e38\u620f\u3002",
    noticeUseAttemptFailed: "\u65e0\u6cd5\u4f7f\u7528\u5c1d\u8bd5",
    errorPlayerSession: "\u672a\u627e\u5230\u73a9\u5bb6\u4f1a\u8bdd\u3002\u8bf7\u5148\u6ce8\u518c\u3002",
    errorRequiredFields: "\u8bf7\u5148\u586b\u5199\u6240\u6709\u5fc5\u586b\u9879\u3002",
    errorUsernameTaken: "\u7528\u6237\u540d\u5df2\u88ab\u5360\u7528\uff0c\u8bf7\u66f4\u6362\u3002",
    errorRegistrationFailed: "\u6ce8\u518c\u5931\u8d25\uff0c\u8bf7\u91cd\u8bd5\u3002",
    errorEnterEmail: "\u8bf7\u8f93\u5165\u4f60\u7684\u90ae\u7bb1\u3002",
    errorEnterPassword: "\u8bf7\u8f93\u5165\u4f60\u7684\u5bc6\u7801\u3002",
    errorAccessFailed: "\u8bbf\u95ee\u5931\u8d25",
    errorResetFailed: "\u53d1\u9001\u91cd\u7f6e\u90ae\u4ef6\u5931\u8d25\uff0c\u8bf7\u91cd\u8bd5\u3002",
    sessionExpired: "\u4f1a\u8bdd\u5df2\u8fc7\u671f\u3002\u8bf7\u9000\u51fa\u5e76\u91cd\u65b0\u767b\u5f55\u4ee5\u7ee7\u7eed\u6e38\u620f\u3002",
    sessionExpiredShort: "\u4f1a\u8bdd\u5df2\u8fc7\u671f",
    askHostTitle: "\u5411\u4e3b\u529e\u65b9\u63d0\u95ee",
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
    live: "\u30e9\u30a4\u30d6",
    noVisuals: "\u8868\u793a\u3067\u304d\u308b\u753b\u50cf\u304c\u3042\u308a\u307e\u305b\u3093",
    host: "\u30db\u30b9\u30c8",
    seeMore: "\u3082\u3063\u3068\u898b\u308b",
    verifiedSeller: "\u8a8d\u8a3c\u6e08\u307f\u8ca9\u58f2\u8005",
    theEvent: "\u30a4\u30d9\u30f3\u30c8",
    feudId: "Feud ID",
    entryFee: "\u53c2\u52a0\u8cbb",
    topScore: "\u30c8\u30c3\u30d7\u30b9\u30b3\u30a2",
    readFullDetails: "\u8a73\u7d30\u3092\u8aad\u3080",
    next: "\u6b21\u3078",
    itemFallback: "\u5546\u54c1",
    enterCompetition: "\u7af6\u6280\u306b\u53c2\u52a0",
    secureEntryHint: "\u5b89\u5168\u306a\u53c2\u52a0 \u2022 \u5373\u6642\u30a2\u30af\u30bb\u30b9",
    activeChallenge: "\u9032\u884c\u4e2d\u306e\u30c1\u30e3\u30ec\u30f3\u30b8",
    challengeFallback: "\u30c1\u30e3\u30ec\u30f3\u30b8",
    challengeDescriptionFallback: "\u9650\u754c\u306b\u6311\u3081\u3002\u30bf\u30a4\u30e0\u3092\u7834\u308c\u3002\u8cde\u54c1\u3092\u3064\u304b\u3081\u3002",
    startAttempt: "\u6311\u6226\u3092\u958b\u59cb",
    preparing: "\u6e96\u5099\u4e2d...",
    registrationRequired: "\u767b\u9332\u304c\u5fc5\u8981\u3067\u3059",
    howToPlay: "\u904a\u3073\u65b9",
    registration: "\u767b\u9332",
    registrationIntro: "\u7af6\u6280\u3078\u306e\u53c2\u52a0\u67a0\u3092\u78ba\u4fdd\u3057\u307e\u3057\u3087\u3046\u3002\u3059\u3079\u3066\u306e\u53c2\u52a0\u306f\u516c\u5e73\u6027\u306e\u305f\u3081\u306b\u78ba\u8a8d\u30fb\u76e3\u8996\u3055\u308c\u3066\u3044\u307e\u3059\u3002",
    benefits: [
      { title: "\u516c\u5e73\u6027\u3092\u78ba\u8a8d", desc: "\u4e0d\u6b63\u9632\u6b62\u76e3\u8996\u304c\u6709\u52b9\u3067\u3059" },
      { title: "\u5b89\u5168\u306a\u53d6\u5f15", desc: "\u6697\u53f7\u5316\u3055\u308c\u305f\u6c7a\u6e08\u51e6\u7406" },
      { title: "\u4e16\u754c\u30e9\u30f3\u30ad\u30f3\u30b0", desc: "\u30ea\u30a2\u30eb\u30bf\u30a4\u30e0\u306e\u30ea\u30fc\u30c0\u30fc\u30dc\u30fc\u30c9" },
      { title: "\u7121\u6599\u767b\u9332", desc: "\u96a0\u308c\u305f\u8cbb\u7528\u306a\u3057\u3067\u4eca\u3059\u3050\u767b\u9332" },
      { title: "\u7121\u5236\u9650\u306e\u7121\u6599\u8a66\u904a", desc: "\u7121\u6599\u30e2\u30fc\u30c9\u3067\u4f55\u5ea6\u3067\u3082\u7df4\u7fd2\u3067\u304d\u307e\u3059" },
      { title: "\u7d39\u4ecb\u5831\u916c", desc: "\u53cb\u9054\u3092\u7d39\u4ecb\u3057\u3066\u7121\u6599\u6311\u6226\u3092\u7372\u5f97" },
      { title: "\u7121\u6599\u6311\u6226 1 \u56de", desc: "\u7121\u6599\u6311\u6226\u3092\u5e0c\u671b\u3059\u308b\u5834\u5408\u306f support@feuds.ca \u306b\u9023\u7d61\u3057\u3066\u304f\u3060\u3055\u3044\u300248\u301c72\u6642\u9593\u4ee5\u5185\u306b\u8fd4\u4fe1\u3057\u307e\u3059\u3002" },
    ],
    status: "\u30b9\u30c6\u30fc\u30bf\u30b9",
    playerDetails: "\u30d7\u30ec\u30a4\u30e4\u30fc\u60c5\u5831",
    active: "\u6709\u52b9",
    stepOneOfTwo: "\u30b9\u30c6\u30c3\u30d7 1 / 2",
    registerNewPlayer: "\u65b0\u3057\u3044\u30d7\u30ec\u30a4\u30e4\u30fc\u3092\u767b\u9332",
    alreadyRegistered: "\u3059\u3067\u306b\u767b\u9332\u6e08\u307f\u3067\u3059\u304b\uff1f",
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
    areYouBeingReferred: "\u7d39\u4ecb\u3092\u53d7\u3051\u3066\u3044\u307e\u3059\u304b\uff1f",
    referralPlaceholder: "\u7d39\u4ecb\u30b3\u30fc\u30c9\uff08\u4efb\u610f\uff09",
    processing: "\u51e6\u7406\u4e2d...",
    register: "\u767b\u9332\u3059\u308b",
    youAreRegistered: "\u767b\u9332\u6e08\u307f\u3067\u3059",
    welcomeUser: "\u3088\u3046\u3053\u305d\u3001{username} \u3055\u3093\u3002",
    yourReferralCode: "\u3042\u306a\u305f\u306e\u7d39\u4ecb\u30b3\u30fc\u30c9",
    referralHint: "\u53cb\u9054\u3092\u7d39\u4ecb\u3057\u3066\u7121\u6599\u6311\u6226\u3092\u7372\u5f97\u3057\u307e\u3057\u3087\u3046",
    attemptsAvailable: "\u5229\u7528\u53ef\u80fd\u306a\u6311\u6226\u6570: {count}",
    yourBestScore: "\u3042\u306a\u305f\u306e\u30d9\u30b9\u30c8\u30b9\u30b3\u30a2",
    buyAttempt: "\u6311\u6226\u3092\u8cfc\u5165",
    freeTrial: "\u7121\u6599\u30c8\u30e9\u30a4\u30a2\u30eb",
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
    noInstructions: "\u3053\u306e\u30b2\u30fc\u30e0\u306e\u8aac\u660e\u306f\u307e\u3060\u3042\u308a\u307e\u305b\u3093\u3002",
    important: "\u91cd\u8981",
    warningBody: "\u30b2\u30fc\u30e0\u3092\u5b8c\u5168\u306b\u7d42\u3048\u308b\u307e\u3067\u30a6\u30a3\u30f3\u30c9\u30a6\u3092\u9589\u3058\u306a\u3044\u3067\u304f\u3060\u3055\u3044\u3002\u9589\u3058\u308b\u3068\u6311\u6226\u3092\u5931\u3046\u53ef\u80fd\u6027\u304c\u3042\u308a\u307e\u3059\u3002",
    understandStartAttempt: "\u7406\u89e3\u3057\u307e\u3057\u305f\u3002\u958b\u59cb\u3057\u307e\u3059",
    restart: "\u518d\u958b",
    exitGame: "\u30b2\u30fc\u30e0\u3092\u7d42\u4e86",
    exitGameQuestion: "\u30b2\u30fc\u30e0\u3092\u7d42\u4e86\u3057\u307e\u3059\u304b\uff1f",
    exitTestBody: "\u73fe\u5728\u306f\u7121\u6599\u30c8\u30e9\u30a4\u30a2\u30eb\u30e2\u30fc\u30c9\u3067\u3059\u3002\u516c\u5f0f\u30b9\u30b3\u30a2\u3092\u8a18\u9332\u3057\u305f\u3044\u3068\u304d\u306b\u6311\u6226\u3092\u8cfc\u5165\u3057\u3066\u304f\u3060\u3055\u3044\u3002",
    exitRecordedBody: "\u672c\u5f53\u306b\u7d42\u4e86\u3057\u307e\u3059\u304b\uff1f\u6700\u5f8c\u307e\u3067\u5b8c\u4e86\u3057\u306a\u3044\u3068\u6311\u6226\u3092\u5931\u3046\u53ef\u80fd\u6027\u304c\u3042\u308a\u307e\u3059\u3002",
    yesExit: "\u306f\u3044\u3001\u7d42\u4e86",
    cancel: "\u30ad\u30e3\u30f3\u30bb\u30eb",
    runCompleted: "\u30d7\u30ec\u30a4\u5b8c\u4e86",
    testRunOnly: "\u30c6\u30b9\u30c8\u30d7\u30ec\u30a4\u306e\u307f - \u30b9\u30b3\u30a2\u306f\u8a18\u9332\u3055\u308c\u307e\u305b\u3093",
    runNotRecorded: "\u30d7\u30ec\u30a4\u5b8c\u4e86 - \u30b9\u30b3\u30a2\u306f\u8a18\u9332\u3055\u308c\u307e\u305b\u3093",
    newBestTime: "\u65b0\u8a18\u9332\uff01",
    yourBest: "\u81ea\u5df1\u30d9\u30b9\u30c8: {time}",
    rankLabel: "\u9806\u4f4d #{rank}",
    restartFreeTrial: "\u7121\u6599\u30c8\u30e9\u30a4\u30a2\u30eb\u3092\u518d\u958b",
    exit: "\u7d42\u4e86",
    useAttempt: "\u6311\u6226\u3092\u4f7f\u3046",
    ok: "OK",
    resetPassword: "\u30d1\u30b9\u30ef\u30fc\u30c9\u3092\u30ea\u30bb\u30c3\u30c8",
    resetSubtitle: "\u30ea\u30bb\u30c3\u30c8\u30ea\u30f3\u30af\u3092\u9001\u4fe1\u3057\u307e\u3059",
    resetSuccess: "\u30d1\u30b9\u30ef\u30fc\u30c9\u30ea\u30bb\u30c3\u30c8\u7528\u30ea\u30f3\u30af\u3092\u30e1\u30fc\u30eb\u3067\u78ba\u8a8d\u3057\u3066\u304f\u3060\u3055\u3044\u3002",
    done: "\u5b8c\u4e86",
    emailAddress: "\u30e1\u30fc\u30eb\u30a2\u30c9\u30ec\u30b9",
    emailPlaceholder: "your@email.com",
    sendResetLink: "\u30ea\u30f3\u30af\u3092\u9001\u4fe1",
    sending: "\u9001\u4fe1\u4e2d...",
    landingNotice: "\u6700\u901f\u30bf\u30a4\u30e0\u306e\u30d7\u30ec\u30a4\u30e4\u30fc\u304c\u5546\u54c1\u3092\u7372\u5f97\u3057\u307e\u3059\u3002\u4eca\u3059\u3050\u767b\u9332\u3057\u307e\u3057\u3087\u3046\uff01",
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
    noticeNeedAttempt: "\u30d7\u30ec\u30a4\u3059\u308b\u306b\u306f\u6311\u6226\u3092\u8cfc\u5165\u3059\u308b\u304b\u3001\u7d39\u4ecb\u3067\u7372\u5f97\u3059\u308b\u5fc5\u8981\u304c\u3042\u308a\u307e\u3059\u3002",
    noticeMissingUrl: "\u30b2\u30fc\u30e0\u306e\u30d7\u30ec\u30a4 URL \u304c\u3042\u308a\u307e\u305b\u3093\u3002\u30b5\u30dd\u30fc\u30c8\u306b\u9023\u7d61\u3057\u3066\u304f\u3060\u3055\u3044\u3002",
    noticeAttemptPurchased: "\u6311\u6226\u3092\u8cfc\u5165\u3057\u307e\u3057\u305f\u3002\u30d7\u30ec\u30a4\u3067\u304d\u307e\u3059\u3002",
    noticeUseAttemptFailed: "\u6311\u6226\u3092\u4f7f\u7528\u3067\u304d\u307e\u305b\u3093\u3067\u3057\u305f",
    errorPlayerSession: "\u30d7\u30ec\u30a4\u30e4\u30fc\u30bb\u30c3\u30b7\u30e7\u30f3\u304c\u898b\u3064\u304b\u308a\u307e\u305b\u3093\u3002\u5148\u306b\u767b\u9332\u3057\u3066\u304f\u3060\u3055\u3044\u3002",
    errorRequiredFields: "\u7d9a\u884c\u3059\u308b\u524d\u306b\u5fc5\u9808\u9805\u76ee\u3092\u3059\u3079\u3066\u5165\u529b\u3057\u3066\u304f\u3060\u3055\u3044\u3002",
    errorUsernameTaken: "\u305d\u306e\u30e6\u30fc\u30b6\u30fc\u540d\u306f\u3059\u3067\u306b\u4f7f\u7528\u3055\u308c\u3066\u3044\u307e\u3059\u3002\u5225\u306e\u540d\u524d\u3092\u9078\u3093\u3067\u304f\u3060\u3055\u3044\u3002",
    errorRegistrationFailed: "\u767b\u9332\u306b\u5931\u6557\u3057\u307e\u3057\u305f\u3002\u3082\u3046\u4e00\u5ea6\u304a\u8a66\u3057\u304f\u3060\u3055\u3044\u3002",
    errorEnterEmail: "\u30e1\u30fc\u30eb\u30a2\u30c9\u30ec\u30b9\u3092\u5165\u529b\u3057\u3066\u304f\u3060\u3055\u3044\u3002",
    errorEnterPassword: "\u30d1\u30b9\u30ef\u30fc\u30c9\u3092\u5165\u529b\u3057\u3066\u304f\u3060\u3055\u3044\u3002",
    errorAccessFailed: "\u30a2\u30af\u30bb\u30b9\u306b\u5931\u6557\u3057\u307e\u3057\u305f",
    errorResetFailed: "\u30ea\u30bb\u30c3\u30c8\u30e1\u30fc\u30eb\u3092\u9001\u4fe1\u3067\u304d\u307e\u305b\u3093\u3067\u3057\u305f\u3002\u3082\u3046\u4e00\u5ea6\u304a\u8a66\u3057\u304f\u3060\u3055\u3044\u3002",
    sessionExpired: "\u30bb\u30c3\u30b7\u30e7\u30f3\u304c\u671f\u9650\u5207\u308c\u3067\u3059\u3002\u30ed\u30b0\u30a2\u30a6\u30c8\u3057\u3066\u518d\u5ea6\u30ed\u30b0\u30a4\u30f3\u3057\u3066\u304f\u3060\u3055\u3044\u3002",
    sessionExpiredShort: "\u30bb\u30c3\u30b7\u30e7\u30f3\u671f\u9650\u5207\u308c",
    askHostTitle: "\u30db\u30b9\u30c8\u306b\u8cea\u554f",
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
  const [rankChangesMap, setRankChangesMap] = useState(() => {
    try {
      const raw = localStorage.getItem(`feud_rank_changes_${slug}`);
      if (!raw) return {};
      return JSON.parse(raw);
    } catch (_) { return {}; }
  });
  const [leaderboardMeta, setLeaderboardMeta] = useState({ total: 0 });
  const [loading, setLoading] = useState(true);
  const [leaderboardLoading, setLeaderboardLoading] = useState(true);
  const [error, setError] = useState(null);
  // Add state for exit confirmation modal (must be inside component)
  const [showExitConfirm, setShowExitConfirm] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [game, setGame] = useState(null);
  const [registration, setRegistration] = useState({
    name: "",
    email: "",
    address: "",
    phone: "",
    phone_country: "+1",
    username: "",
    password: "",
    referral_code: "",
  });
  const [registrationError, setRegistrationError] = useState(null);
  const [registrationSubmitting, setRegistrationSubmitting] = useState(false);
  const [registrationSummary, setRegistrationSummary] = useState(null);
  const [showReturningAccess, setShowReturningAccess] = useState(false);
  const [returningEmail, setReturningEmail] = useState("");
  const [returningPassword, setReturningPassword] = useState("");
  const [returningLoading, setReturningLoading] = useState(false);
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
  const wasPlayVisibleRef = useRef(false);
  const [isTestPlay, setIsTestPlay] = useState(false);
  const [gameKey, setGameKey] = useState(0);
  const [instructionsOpen, setInstructionsOpen] = useState(false);
  const playUrl = useMemo(() => getPlayUrl(game), [game]);
  const [isMobilePortraitGame, setIsMobilePortraitGame] = useState(false);
  const [pendingPlayType, setPendingPlayType] = useState(null);
  const [consumingAttempt, setConsumingAttempt] = useState(false);
  const [gameResult, setGameResult] = useState(null);
  const [showGameResult, setShowGameResult] = useState(false);
  const [descriptionModalOpen, setDescriptionModalOpen] = useState(false);
  const [aboutModalOpen, setAboutModalOpen] = useState(false);
  const [registrationModalOpen, setRegistrationModalOpen] = useState(false);
  const [showReferralInfoModal, setShowReferralInfoModal] = useState(false);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [itemSpecificsPage, setItemSpecificsPage] = useState(0);
  const [fullscreenOpen, setFullscreenOpen] = useState(false);
  const fetchedPlayerRef = useRef(null);
  const loggedOutRef = useRef(false);
  const gameFrameRef = useRef(null);
  const galleryTouchStartRef = useRef({ x: 0, y: 0 });
  const suppressMediaClickRef = useRef(false);
  const suppressMediaClickTimerRef = useRef(null);
  const [showSpamNotice, setShowSpamNotice] = useState(false);
  const [showLandingNotice, setShowLandingNotice] = useState(false);
  const [bestTimeMs, setBestTimeMs] = useState(null);
  const [sessionExpired, setSessionExpired] = useState(false);
  const [similarFeuds, setSimilarFeuds] = useState([]);
  const [similarFeudsLoading, setSimilarFeudsLoading] = useState(false);
  const [comments, setComments] = useState([]);
  const [commentsLoading, setCommentsLoading] = useState(false);
  const [commentsError, setCommentsError] = useState(null);
  const [commentSubmitting, setCommentSubmitting] = useState(false);
  const [replySubmittingCommentId, setReplySubmittingCommentId] = useState(null);
  const [followupSubmittingCommentId, setFollowupSubmittingCommentId] = useState(null);
  const [highlightedCommentId, setHighlightedCommentId] = useState(null);
  const commentSectionRef = useRef(null);
  const commentItemRefs = useRef({});
  const commentHighlightTimerRef = useRef(null);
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

  const highlightedCommentIdFromSearch = useMemo(() => {
    const params = new URLSearchParams(location.search);
    const value = params.get("commentId");
    return value ? String(value) : null;
  }, [location.search]);

  const attemptsAvailable = Math.max(0, Number(registrationSummary?.attempts_available ?? 0));
  const consumeAttempt = useCallback(async () => {
    const playerId = registrationSummary?.player_id;
    if (!playerId) {
      throw new Error(t("errorPlayerSession"));
    }

    const res = await feudGamingPlatformFeudFeudIdPlayerPlayerIdUseRetryPOST({
      pathParams: { feud_id: feud?.id, player_id: playerId },
    });

    if (!res?.success) {
      throw new Error(res?.message || t("noticeUseAttemptFailed"));
    }

    setRegistrationSummary((prev) => ({
      ...prev,
      attempts_available: Math.max(
        0,
        Number(res?.attempts_remaining ?? ((prev?.attempts_available ?? 1) - 1))
      ),
    }));

    return res;
  }, [feud?.id, registrationSummary?.player_id, t]);
  const shouldRotateGameForMobile = playVisible && isMobilePortraitGame;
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
    setConsumingAttempt(false);
    setShowReturningAccess(false);
    setRegistration({
      name: "",
      email: "",
      address: "",
      phone: "",
      phone_country: "+1",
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
    if (!feud?.id) return;
    const params = new URLSearchParams(window.location.search);
    const paymentStatus = params.get("payment_status");
    const returnedPlayerId = params.get("player_id");
    if (paymentStatus !== "success" || !returnedPlayerId) return;
    const cleanUrl = window.location.pathname + window.location.hash;
    window.history.replaceState({}, "", cleanUrl);
    let cancelled = false;
    (async () => {
      try {
        const res = await feudGamingPlatformFeudFeudIdPlayerPlayerIdGET({
          pathParams: { feud_id: feud.id, player_id: returnedPlayerId },
        });
        if (cancelled) return;
        if (res) {
          // Recover session_token from localStorage if prev state lost it
          let recoveredToken = null;
          try {
            recoveredToken = localStorage.getItem(`feud_st_${returnedPlayerId}`) || null;
          } catch (_) {}
          if (!recoveredToken) {
            try {
              const raw = localStorage.getItem(storageKey);
              recoveredToken = raw ? JSON.parse(raw)?.session_token : null;
            } catch (_) {}
          }
          setRegistrationSummary((prev) => ({
            ...(prev || {}),
            player_id: Number(returnedPlayerId),
            name: res.full_name ?? prev?.name ?? "",
            email: res.email ?? prev?.email ?? "",
            username: res.username ?? prev?.username ?? "",
            attempts_available: res.attempts_available ?? ((prev?.attempts_available ?? 0) + 1),
            session_token: prev?.session_token || recoveredToken,
          }));
        } else {
          let recoveredToken = null;
          try {
            recoveredToken = localStorage.getItem(`feud_st_${returnedPlayerId}`) || null;
          } catch (_) {}
          if (!recoveredToken) {
            try {
              const raw = localStorage.getItem(storageKey);
              recoveredToken = raw ? JSON.parse(raw)?.session_token : null;
            } catch (_) {}
          }
          setRegistrationSummary((prev) => ({
            ...(prev || {}),
            player_id: Number(returnedPlayerId),
            attempts_available: (prev?.attempts_available ?? 0) + 1,
            session_token: prev?.session_token || recoveredToken,
          }));
        }
        setCheckoutOpen(false);
        setPlayNotice(t("noticeAttemptPurchased"));
      } catch (_) {
        if (!cancelled) {
          let recoveredTokenErr = null;
          try {
            recoveredTokenErr = localStorage.getItem(`feud_st_${returnedPlayerId}`) || null;
          } catch (_) {}
          if (!recoveredTokenErr) {
            try {
              const raw = localStorage.getItem(storageKey);
              recoveredTokenErr = raw ? JSON.parse(raw)?.session_token : null;
            } catch (_) {}
          }
          setRegistrationSummary((prev) => ({
            ...(prev || {}),
            player_id: Number(returnedPlayerId),
            attempts_available: (prev?.attempts_available ?? 0) + 1,
            session_token: prev?.session_token || recoveredTokenErr,
          }));
          setCheckoutOpen(false);
          setPlayNotice(t("noticeAttemptPurchased"));
        }
      }
    })();
    return () => { cancelled = true; };
  }, [feud?.id, t, storageKey]);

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
          address: res.address ?? prev.address,
          phone: res.phone ?? prev.phone,
          referral_code_self: res.referral_code ?? prev.referral_code_self,
          referrer_code_used: res.referrer_code_used ?? prev.referrer_code_used,
          attempts_available: res.attempts_available ?? prev.attempts_available,
        }));
        // Initialize best time from player's existing score
        if (res.score_time_ms != null && res.score_time_ms > 0) {
          setBestTimeMs((prev) => prev === null ? res.score_time_ms : Math.min(prev, res.score_time_ms));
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
    const data = await feudGetByRef(slug);
    setFeud(data);
    return data;
  }, [slug]);

  const fetchLeaderboard = useCallback(async (refOverride) => {
    setLeaderboardLoading(true);
    const feudRef = refOverride ?? feud?.slug ?? slug;
    if (!feudRef) {
      setLeaderboardLoading(false);
      return;
    }
    try {
      const res = await feudGetTopPlayers(feudRef, { limit: 100 });
      const list = Array.isArray(res) ? res : [];
      leaderboardRef.current = list;
      setLeaderboard(list);
      setLeaderboardMeta({ total: list.length });
    } finally {
      setLeaderboardLoading(false);
    }
  }, [feud?.slug, slug]);

  const fetchComments = useCallback(async () => {
    const feudRef = feud?.slug ?? slug;
    if (!feudRef) return;

    setCommentsLoading(true);
    setCommentsError(null);
    try {
      const response = await feudGamingPlatformFeudFeudRefCommentsGET({
        pathParams: { feud_ref: feudRef },
        query: { page: 1, per_page: 100 },
      });

      if (response?.status && response?.message) {
        throw new Error(response.message);
      }

      const items = Array.isArray(response?.items)
        ? response.items
        : Array.isArray(response)
          ? response
          : [];

      setComments(items);
    } catch (err) {
      setComments([]);
      setCommentsError(err?.message || "Unable to load Ask the Host comments.");
    } finally {
      setCommentsLoading(false);
    }
  }, [feud?.slug, slug]);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const feudData = await fetchFeud();
        if (!cancelled) {
          await fetchLeaderboard(feudData?.slug);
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
  }, [fetchFeud, fetchLeaderboard]);

  useEffect(() => {
    fetchComments();
  }, [fetchComments]);

  const handleCommentSubmit = useCallback(async (message) => {
    const trimmedMessage = String(message || "").trim();

    if (!registrationSummary?.player_id) {
      setCommentsError("Only registered players can post public comments.");
      return;
    }

    if (!trimmedMessage) return;

    setCommentSubmitting(true);
    setCommentsError(null);

    try {
      await feudGamingPlatformFeudFeudIdPlayerPlayerIdCommentsPOST({
        pathParams: {
          feud_id: feud?.id,
          player_id: registrationSummary.player_id,
        },
        data: { message: trimmedMessage },
      });

      await fetchComments();
    } catch (err) {
      setCommentsError(err?.message || "Unable to send your comment.");
    } finally {
      setCommentSubmitting(false);
    }
  }, [feud?.id, fetchComments, registrationSummary?.player_id]);

  const handleCommentReply = useCallback(async (commentId, message) => {
    const trimmedMessage = String(message || "").trim();
    const authenticatedUserId = user?.id;
    const feudOwnerId = feud?.user_id ?? feud?.seller_public?.id ?? feud?.seller_user?.user?.id ?? feud?.seller_user?.id ?? feud?.user?.id ?? null;
    const canReplyAsHost = authenticatedUserId != null && feudOwnerId != null && String(authenticatedUserId) === String(feudOwnerId);

    if (!canReplyAsHost) {
      setCommentsError("Only the authenticated feud host can reply to comments.");
      return;
    }

    if (!feud?.id || !commentId || !trimmedMessage) return;

    setReplySubmittingCommentId(String(commentId));
    setCommentsError(null);

    try {
      await feudGamingPlatformFeudFeudIdCommentsCommentIdReplyPOST({
        pathParams: {
          feud_id: feud.id,
          comment_id: commentId,
        },
        data: { message: trimmedMessage },
      });

      await fetchComments();
    } catch (err) {
      setCommentsError(err?.message || "Unable to send your reply.");
    } finally {
      setReplySubmittingCommentId(null);
    }
  }, [
    feud?.id,
    feud?.seller_public?.id,
    feud?.seller_user?.id,
    feud?.seller_user?.user?.id,
    feud?.user?.id,
    feud?.user_id,
    fetchComments,
    user?.id,
  ]);

  const handleFollowupSubmit = useCallback(async (commentId, message) => {
    const trimmedMessage = String(message || "").trim();
    const playerId = registrationSummary?.player_id;
    if (!playerId || !feud?.id || !commentId || !trimmedMessage) return;

    setFollowupSubmittingCommentId(String(commentId));
    setCommentsError(null);

    try {
      await feudGamingPlatformFeudFeudIdCommentsCommentIdFollowupPOST({
        pathParams: { feud_id: feud.id, comment_id: commentId },
        data: { player_id: playerId, message: trimmedMessage },
      });
      await fetchComments();
    } catch (err) {
      setCommentsError(err?.message || "Unable to send your follow-up.");
    } finally {
      setFollowupSubmittingCommentId(null);
    }
  }, [feud?.id, fetchComments, registrationSummary?.player_id]);

  useEffect(() => {
    return () => {
      if (commentHighlightTimerRef.current) {
        clearTimeout(commentHighlightTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!highlightedCommentIdFromSearch || commentsLoading || comments.length === 0) return;

    const targetId = String(highlightedCommentIdFromSearch);

    // Set highlighted state immediately so AskTheHost can auto-expand paginated comments
    setHighlightedCommentId(targetId);

    // Retry until the DOM element is available (AskTheHost may need a render cycle to expand)
    let attempts = 0;
    const maxAttempts = 15;
    let retryTimer = null;

    const tryScroll = () => {
      const targetElement = commentItemRefs.current[targetId];
      if (targetElement) {
        targetElement.scrollIntoView({ behavior: "smooth", block: "center" });

        if (commentHighlightTimerRef.current) {
          clearTimeout(commentHighlightTimerRef.current);
        }
        commentHighlightTimerRef.current = setTimeout(() => {
          setHighlightedCommentId(null);
        }, 2600);
        return;
      }

      attempts++;
      if (attempts < maxAttempts) {
        retryTimer = setTimeout(tryScroll, 200);
      } else {
        // Final fallback: scroll to the comment section itself
        commentSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    };

    // Initial delay to let the page layout settle on fresh loads
    retryTimer = setTimeout(tryScroll, 300);

    return () => {
      if (retryTimer) clearTimeout(retryTimer);
    };
  }, [comments, commentsLoading, highlightedCommentIdFromSearch]);

  useEffect(() => {
    if (!feud?.slug || feud.status !== "active") return undefined;
    const intervalId = setInterval(() => {
      fetchLeaderboard(feud.slug).catch(() => {});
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

      let isNewBest = false;
      let scoreRecorded = false;
      let resolvedBestTime = bestTimeMs;
      let submitErrorMsg = null;
      let freshLeaderboard = null;

      if (!isTestPlay) {
        // Submit attempt to backend (which keeps best time automatically)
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
              data: { time_ms: roundedTime, player_token: token },
            });
            scoreRecorded = true;

            const serverBest = Number(submitRes?.best_time_ms);
            const nextBest = Number.isFinite(serverBest) && serverBest > 0
              ? Math.round(serverBest)
              : roundedTime;
            const priorBest = resolvedBestTime;
            if (priorBest === null || nextBest < priorBest) {
              resolvedBestTime = nextBest;
              setBestTimeMs(nextBest);
            }
            isNewBest = roundedTime === nextBest && (priorBest === null || roundedTime < priorBest);

            // Fetch fresh leaderboard and compute rank from the updated data
            try {
              const feudRef = feud?.slug;
              if (feudRef) {
                const freshRes = await feudGetTopPlayers(feudRef, { limit: 100 });
                freshLeaderboard = Array.isArray(freshRes) ? freshRes : [];
                const prevForDelta = leaderboardRef.current;
                prevLeaderboardRef.current = prevForDelta;
                leaderboardRef.current = freshLeaderboard;
                // Compute and persist rank changes so they survive page reloads
                if (prevForDelta.length > 0) {
                  const sortFnDelta = (a, b) => Number(a?.best_time_ms ?? a?.score_time_ms ?? 0) - Number(b?.best_time_ms ?? b?.score_time_ms ?? 0);
                  const prevSorted2 = [...prevForDelta].sort(sortFnDelta);
                  const newChanges = {};
                  [...freshLeaderboard].sort(sortFnDelta).forEach((entry, idx) => {
                    const prevIdx = prevSorted2.findIndex((p) => p.id != null ? p.id === entry.id : p.username === entry.username);
                    if (prevIdx !== -1) {
                      const delta = prevIdx - idx;
                      if (delta !== 0) {
                        const key = entry.id != null ? `id_${entry.id}` : `un_${entry.username}`;
                        newChanges[key] = delta;
                      }
                    }
                  });
                  try { localStorage.setItem(`feud_rank_changes_${slug}`, JSON.stringify(newChanges)); } catch (_) {}
                  setRankChangesMap(newChanges);
                }
                setLeaderboard(freshLeaderboard);
                setLeaderboardMeta({ total: freshLeaderboard.length });
              }
            } catch (_) {}
          } catch (submitErr) {
            console.error("Attempt submission failed:", submitErr);
            const errMsg = submitErr?.message || "Unknown error";
            // Detect session token mismatch and flag it
            if (/session.?token/i.test(errMsg)) {
              setSessionExpired(true);
            }
            submitErrorMsg = errMsg;
          }
        } else {
          console.warn("[Attempt] Skipped — missing playerId or feudId:", { playerId, feudId: feud?.id });
          submitErrorMsg = "Missing player or feud ID";
        }
      }

      const rankSource = freshLeaderboard || leaderboard;
      const playerRank = rankSource.findIndex((p) => p.id === registrationSummary?.player_id) + 1;

      // Always close the games overlay once a run is completed.
      setShowExitConfirm(false);
      setPlayVisible(false);

      setGameResult({
        completionTime: roundedTime,
        bestTime: resolvedBestTime,
        isNewBest,
        isTestRun: isTestPlay,
        isRecorded: scoreRecorded,
        rank: playerRank > 0 ? playerRank : null,
        username: registrationSummary?.username,
        errorDetail: submitErrorMsg,
      });
      setShowGameResult(true);
    };

    window.addEventListener("message", handleGameMessage);
    return () => window.removeEventListener("message", handleGameMessage);
  }, [leaderboard, registrationSummary, feud?.id, feud?.slug, bestTimeMs, isTestPlay, fetchLeaderboard, storageKey, slug]);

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

  const itemSpecificPages = useMemo(() => {
    const specs = Array.isArray(feud?.item_specifics) ? feud.item_specifics : [];
    if (!specs.length) return [];
    const pages = [];
    for (let i = 0; i < specs.length; i += 4) {
      pages.push(specs.slice(i, i + 4));
    }
    return pages;
  }, [feud?.item_specifics]);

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

  const playersCount = useMemo(() => {
    if (leaderboardMeta.total) return leaderboardMeta.total;
    if (typeof feud?.players_count === "number") return feud.players_count;
    if (typeof feud?.participants_count === "number") return feud.participants_count;
    return leaderboard.length;
  }, [leaderboardMeta.total, leaderboard.length, feud?.players_count, feud?.participants_count]);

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

  const [showGameWarning, setShowGameWarning] = useState(false);
  const [pendingPlay, setPendingPlay] = useState(false);
  const openWarningForRecordedPlay = () => {
    if (!registrationSummary) {
      setPlayNotice(t("noticeRegisterBeforePlay"));
      registrationSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }

    if (attemptsAvailable <= 0) {
      setPlayNotice(t("noticeNeedAttempt"));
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

  const openWarningForTestPlay = () => {
    if (!playUrl) {
      setPlayNotice(t("noticeMissingUrl"));
      return;
    }

    setPlayNotice("");
    setIsTestPlay(true);
    setPendingPlayType(null);
    setShowGameWarning(false);
    setPendingPlay(false);
    setPlayVisible(true);
  };

  const handlePlayNowClick = () => {
    openWarningForRecordedPlay();
  };

  const handleConfirmStartGame = async () => {
    if (pendingPlayType === "attempt") {
      if (consumingAttempt) return;
      setConsumingAttempt(true);
      try {
        setPlayNotice("");

        // Verify session token is still valid BEFORE consuming the attempt
        const playerId = registrationSummary?.player_id;
        if (playerId && feud?.id) {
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
            // Network errors should not block the player — only flag on definitive rejection
            console.warn("[Session verify] Network error, proceeding anyway:", verifyErr?.message);
          }
        }

        await consumeAttempt();
        setIsTestPlay(false);
        setShowGameWarning(false);
        setPendingPlay(false);
        setPendingPlayType(null);
        setPlayVisible(true);
      } catch (err) {
        setPlayNotice(err?.message || t("noticeUseAttemptFailed"));
        setShowGameWarning(false);
        setPendingPlay(false);
        setPendingPlayType(null);
      } finally {
        setConsumingAttempt(false);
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
    const missing = ["name", "email", "address", "phone", "password"].filter((field) => !registration[field]?.trim());
    if (missing.length > 0) {
      setRegistrationError(new Error(t("errorRequiredFields")));
      return false;
    }
    return true;
  };

  const handleRegistrationSubmit = async (event) => {
    event.preventDefault();
    setRegistrationError(null);
    setPlayNotice("");
    if (!validateRegistrationFields()) return;
    const referralCode = String(registration.referral_code || "").trim();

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
      const playerRes = await feudGamingPlatformFeudFeudIdRegisterPlayerPOST({
        pathParams: { feud_id: feud?.id },
        data: {
          full_name: registration.name,
          email: registration.email,
          address: registration.address,
          phone: registration.phone,
          username: registration.username,
          password: registration.password,
          referrer_code_used: referralCode || null,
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
        referrer_code_used: referralCode || null,
        session_token: sessionToken,
        password: undefined,
      };
      loggedOutRef.current = false;
      setSessionExpired(false);
      setRegistrationSummary(summary);
      setRegistrationError(null);
      
      // Process referral if provided
      try {
        if (referralCode) {
          await feudGamingPlatformReferralPOST({
            data: { referral_code: referralCode, referred_username: registration.username, feud_id: feud?.id },
          });
        }
      } catch (_) {
        // Referral tracking is optional
      }
    } catch (err) {
      setRegistrationError(new Error(err?.message || t("errorRegistrationFailed")));
    } finally {
      setRegistrationSubmitting(false);
    }
  };

  const handlePurchaseSuccess = async () => {
    const playerId = registrationSummary?.player_id;
    if (playerId && feud?.id) {
      try {
        const res = await feudGamingPlatformFeudFeudIdPlayerPlayerIdGET({
          pathParams: { feud_id: feud.id, player_id: playerId },
        });
        if (res) {
          setRegistrationSummary((prev) => ({
            ...prev,
            attempts_available: res.attempts_available ?? ((prev?.attempts_available ?? 0) + 1),
          }));
        } else {
          setRegistrationSummary((prev) => ({
            ...prev,
            attempts_available: (prev?.attempts_available ?? 0) + 1,
          }));
        }
      } catch (_) {
        setRegistrationSummary((prev) => ({
          ...prev,
          attempts_available: (prev?.attempts_available ?? 0) + 1,
        }));
      }
    } else {
      setRegistrationSummary((prev) => ({
        ...prev,
        attempts_available: (prev?.attempts_available ?? 0) + 1,
      }));
    }
    setCheckoutOpen(false);
    setPlayNotice(t("noticeAttemptPurchased"));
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
    setConsumingAttempt(false);
    setShowGameWarning(false);
    setPendingPlay(false);
    fetchedPlayerRef.current = null;
    setShowSpamNotice(false);
    setBestTimeMs(null);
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
      setRegistrationSummary({
        player_id: payload.id,
        username: payload.username,
        email: payload.email || returningEmail,
        name: payload.full_name || "",
        address: payload.address || "",
        phone: payload.phone || "",
        attempts_available: payload.attempts_available ?? 0,
        referral_code_self: payload.referral_code || payload.username,
        referrer_code_used: payload.referrer_code_used,
        session_token: payload.session_token || null,
      });
      // Initialize best time from login response
      if (payload.score_time_ms != null && payload.score_time_ms > 0) {
        setBestTimeMs(payload.score_time_ms);
      }
      setShowReturningAccess(false);
      setReturningEmail("");
      setReturningPassword("");
    } catch (err) {
      console.error("Login error:", err);
      setReturningError(err?.message || t("errorAccessFailed"));
    } finally {
      setReturningLoading(false);
    }
  };

  const handleForgotPasswordSubmit = async (e) => {
    e && e.preventDefault();
    setForgotPasswordError(null);
    setForgotPasswordSuccess(false);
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
      if (!res.ok) throw new Error(t("errorResetFailed"));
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
    const feudStatusLocal = String(feud?.status || "").toLowerCase();
    const feudEndTimeMsLocal = feud?.end_time ? parseTimestampMs(feud.end_time) : null;
    const isClosed = feudStatusLocal === "completed" || feudStatusLocal === "cancelled" || feudStatusLocal === "closed" || feudStatusLocal === "ended" || (feudEndTimeMsLocal != null && feudEndTimeMsLocal <= Date.now());
    if (!isClosed) return;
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
               <div className="h-4 w-px bg-black/10 hidden sm:block" />
               <span className="text-xs font-medium tracking-[0.2em] text-neutral-500 uppercase hidden sm:block">{t("officialEvent")}</span>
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
                          <img
                            src={sellerProfile?.avatar || "/default-avatar.png"}
                            alt={sellerProfile?.username || "@seller"}
                            className="w-16 h-16 rounded-full object-cover ring-2 ring-black"
                            onError={(event) => {
                              event.currentTarget.onerror = null;
                              event.currentTarget.src = "/default-avatar.png";
                            }}
                          />
                           <div className="absolute -bottom-1 -right-1 flex items-center justify-center w-4 h-4 bg-emerald-500 rounded-full ring-2 ring-black text-white">
                              <Check className="w-2.5 h-2.5 stroke-[3]" />
                           </div>
                         </div>
                         <div className="flex-1">
                           <div className="text-[10px] uppercase tracking-widest text-neutral-500 mb-0.5">{t("host")}</div>
                            <div className="text-sm font-medium text-neutral-900">{sellerProfile?.username}</div>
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

           <div className="grid grid-cols-2 gap-px bg-black/10 rounded-lg overflow-hidden border border-black/10 mb-10">
             <div className="flex flex-col items-center justify-center p-6 text-center bg-white/85 transition-colors hover:bg-white">
               <span className="block w-full text-center text-xs uppercase tracking-widest text-neutral-500 mb-2">{t("entryFee")}</span>
               <span className="block w-full text-center text-3xl font-light text-neutral-900">{formatMoney(feud.entry_fee_amount, feud.entry_fee_currency)}</span>
             </div>
             <div className="flex flex-col items-center justify-center p-6 text-center bg-white/85 transition-colors hover:bg-white">
               <span className="block w-full text-center text-xs uppercase tracking-widest text-neutral-500 mb-2">{t("topScore")}</span>
               <span className="block w-full text-center text-3xl font-light text-neutral-900">{bestEntry ? formatTimeMs(bestEntry.best_time_ms) : "--"}</span>
             </div>
           </div>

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

                  {/* Winner row â€” shown whenever a winner exists */}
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
                          document.getElementById("similar-feuds-scroll")?.scrollBy({ left: -300, behavior: "smooth" });
                        }}
                        className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-black/10 bg-white shadow-sm transition hover:border-orange-200 hover:bg-orange-50 hover:text-orange-500"
                        aria-label="Scroll left"
                      >
                        <ChevronLeft className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          document.getElementById("similar-feuds-scroll")?.scrollBy({ left: 300, behavior: "smooth" });
                        }}
                        className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-black/10 bg-white shadow-sm transition hover:border-orange-200 hover:bg-orange-50 hover:text-orange-500"
                        aria-label="Scroll right"
                      >
                        <ChevronRight className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  {similarFeudsLoading ? (
                    <div className="flex gap-5 overflow-hidden">
                      {[...Array(4)].map((_, i) => (
                        <div key={i} className="w-[78vw] max-w-[280px] shrink-0 sm:w-[300px] rounded-2xl bg-neutral-100 animate-pulse" style={{ height: 320 }} />
                      ))}
                    </div>
                  ) : similarFeuds.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-neutral-200 bg-neutral-50 px-6 py-10 text-sm text-neutral-500">
                      No active Feuds at this time.
                    </div>
                  ) : (
                    <div
                      id="similar-feuds-scroll"
                      className="overflow-x-auto pb-4 pt-1 px-1 -mx-1 scroll-smooth"
                      style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
                    >
                      <div className="flex min-w-max gap-5">
                        {similarFeuds.map((raw) => {
                          const itemImage = resolveImageUrl(raw.primary_image || raw.item_media || raw.image) || "";
                          const itemTitle = raw.title || "Untitled";
                          const itemSlug = raw.slug || raw.ref || raw.id;
                          const itemBuy = raw.buy_attempt_price ?? raw.entry_fee_amount ?? 0;
                          const itemCurrency = (raw.buy_attempt_currency || raw.entry_fee_currency || "usd").toLowerCase();
                          const itemStatus = String(raw.status || "").toLowerCase();
                          const isLive = itemStatus === "active" || itemStatus === "live";
                          const sellerName = raw.seller_name || raw?.seller?.username || raw?.user?.username || "";
                          const sellerAvatar = resolveImageUrl(raw.seller_profile_picture || raw?.seller?.profile_picture) || "";
                          const bestMs = Number(raw.best_completion_time ?? raw.best_time_ms ?? 0) || null;
                          const bestLabel = bestMs ? `${Math.floor(bestMs / 60000)}m ${String(Math.floor((bestMs % 60000) / 1000)).padStart(2, "0")}s` : "--";
                          return (
                            <div key={raw.id} className="w-[78vw] max-w-[280px] shrink-0 sm:w-[300px]">
                              <Link to={`/feud/${encodeURIComponent(itemSlug)}`} className="group block focus:outline-none">
                                <motion.article
                                  initial={{ opacity: 0, scale: 0.98 }}
                                  whileInView={{ opacity: 1, scale: 1 }}
                                  viewport={{ once: true, margin: "-40px" }}
                                  whileHover={{ y: -5, scale: 1.02 }}
                                  transition={{ type: "spring", stiffness: 300, damping: 20 }}
                                  className="relative flex flex-col overflow-hidden rounded-2xl bg-white border border-neutral-200 shadow-lg group-focus-visible:ring-2 group-focus-visible:ring-orange-500"
                                >
                                  <div className="relative w-full h-44 sm:h-52 overflow-hidden bg-neutral-50">
                                    {itemImage ? (
                                      <img src={itemImage} alt={itemTitle} className="h-full w-full object-cover" />
                                    ) : (
                                      <div className="flex h-full items-center justify-center text-[10px] font-bold uppercase tracking-widest text-neutral-400">No image</div>
                                    )}
                                    <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/30 to-transparent" />
                                    <div className="absolute left-3 top-3">
                                      <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-widest backdrop-blur-md border shadow-sm ${isLive ? "bg-emerald-500/90 text-white border-emerald-400/30" : "bg-black/60 text-white border-white/10"}`}>
                                        {isLive ? "Live" : "Ended"}
                                      </span>
                                    </div>
                                    <div className="absolute bottom-0 left-0 w-full p-4">
                                      <h3 className="line-clamp-2 text-[15px] font-bold leading-snug text-white drop-shadow">
                                        {itemTitle}
                                      </h3>
                                    </div>
                                  </div>
                                  <div className="p-4">
                                    <div className="flex items-center gap-2 mb-3">
                                      {sellerAvatar ? (
                                        <img src={sellerAvatar} alt={sellerName} className="h-6 w-6 rounded-full object-cover border border-neutral-200" />
                                      ) : (
                                        <div className="flex h-6 w-6 items-center justify-center rounded-full bg-neutral-100 text-[10px] font-medium text-neutral-500 border border-neutral-200">
                                          {(sellerName || "?").charAt(0).toUpperCase()}
                                        </div>
                                      )}
                                      <span className="text-[11px] font-medium text-neutral-700 truncate max-w-[120px]">@{sellerName || "seller"}</span>
                                    </div>
                                    <div className="h-px w-full bg-neutral-100 mb-3" />
                                    <div className="flex justify-between">
                                      <div className="flex flex-col">
                                        <span className="text-[14px] font-semibold text-gray-900">{formatMoney(itemBuy, itemCurrency)}</span>
                                        <span className="text-[9px] font-semibold uppercase tracking-wider text-neutral-500">Entry</span>
                                      </div>
                                      <div className="flex flex-col items-end">
                                        <span className="text-[14px] font-semibold text-gray-900">{bestLabel}</span>
                                        <span className="text-[9px] font-semibold uppercase tracking-wider text-neutral-500">Best time</span>
                                      </div>
                                    </div>
                                  </div>
                                </motion.article>
                              </Link>
                            </div>
                          );
                        })}
                      </div>
                    </div>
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
                  <h2 className="text-3xl sm:text-6xl font-sans font-medium text-neutral-900 mb-4 sm:mb-6">
                    {game?.title || t("challengeFallback")}
                  </h2>
                  <p className="max-w-[92%] sm:max-w-xl text-neutral-600 text-sm sm:text-lg font-light leading-relaxed mb-6 sm:mb-10">
                    {game?.description || t("challengeDescriptionFallback")}
                  </p>
                  
                  <div className="w-full max-w-xs sm:w-auto sm:max-w-none flex flex-col sm:flex-row items-center gap-3 sm:gap-6">
                  {registrationSummary ? (
                    <button
                      onClick={handlePlayNowClick}
                      disabled={attemptsAvailable <= 0 || consumingAttempt}
                      className="group relative inline-flex w-full sm:w-auto justify-center items-center gap-4 px-10 py-4 rounded-full overflow-hidden transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100 disabled:shadow-none disabled:bg-neutral-400 bg-orange-500 text-white hover:bg-orange-400 hover:scale-105 hover:shadow-[0_0_28px_6px_rgba(249,115,22,0.55)] active:scale-100"
                    >
                      <span className="relative z-10 text-sm font-bold uppercase tracking-widest">
                        {consumingAttempt ? t("preparing") : t("startAttempt")}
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

          {/* REGISTRATION & LEADERBOARD */}
          <section className="relative z-10 w-full py-24 lg:py-32 bg-[#f7f7f4]">
            <div className="max-w-6xl mx-auto px-6">
              <div ref={registrationSectionRef} className="grid gap-10 xl:grid-cols-2 xl:items-start">
                <div className="order-2 xl:order-1">
                  <div className="flex items-end justify-between mb-8">
                    <h3 className="text-3xl font-light text-neutral-900">{t("leaderboard")}</h3>
                    <div className="text-right">
                      <div className="text-[10px] uppercase tracking-widest text-neutral-500">{t("totalEntries")}</div>
                      <div className="text-xl font-medium text-neutral-900">{playersCount}</div>
                    </div>
                  </div>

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
                            const prevSorted = [...prevLeaderboardRef.current].sort(sortFn);
                            const useLiveDelta = prevLeaderboardRef.current.length > 0;
                            return [...leaderboard]
                              .sort(sortFn)
                              .map((entry, idx) => {
                                const playerKey = entry.id != null ? `id_${entry.id}` : `un_${entry.username}`;
                                let rankDelta, rankChange;
                                if (useLiveDelta) {
                                  const prevIdx = prevSorted.findIndex((p) => p.id != null ? p.id === entry.id : p.username === entry.username);
                                  const hasPrev = prevIdx !== -1;
                                  rankDelta = hasPrev ? prevIdx - idx : 0;
                                  rankChange = !hasPrev ? null : rankDelta > 0 ? "up" : rankDelta < 0 ? "down" : null;
                                } else {
                                  const storedDelta = rankChangesMap[playerKey];
                                  rankDelta = storedDelta ?? 0;
                                  rankChange = storedDelta == null ? null : storedDelta > 0 ? "up" : storedDelta < 0 ? "down" : null;
                                }
                                return (
                            <tr key={entry.id || idx} className="border-b border-black/10 transition-colors">
                              <td className="py-4 px-6 text-sm font-medium text-black">
                                <div className="flex items-center gap-2.5">
                                  <span className={`text-[11px] font-bold w-6 text-center shrink-0 ${idx === 0 ? "text-yellow-500" : idx === 1 ? "text-neutral-400" : idx === 2 ? "text-amber-700" : "text-neutral-400"}`}>
                                    {idx === 0 ? "1st" : idx === 1 ? "2nd" : idx === 2 ? "3rd" : `${idx + 1}th`}
                                  </span>
                                  <BeanheadAvatar seed={entry.id || entry.username} size={28} />
                                  <span className={
                                    registrationSummary && (entry.username || entry.full_name) &&
                                    (entry.username || entry.full_name) === registrationSummary.username
                                      ? "text-orange-500 font-semibold"
                                      : ""
                                  }>
                                    {entry.username || entry.full_name || t("anonymous")}
                                  </span>
                                  {rankChange === "up" && (
                                    <span className="text-green-500 leading-none text-[10.5px] font-semibold whitespace-nowrap" title="Moved up">▲ +{rankDelta}</span>
                                  )}
                                  {rankChange === "down" && (
                                    <span className="text-red-500 leading-none text-[10.5px] font-semibold whitespace-nowrap" title="Moved down">▼ {rankDelta}</span>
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

                  {!registrationSummary && (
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

                  {showReturningAccess && (
                    <form onSubmit={handleReturningAccessSubmit} className="space-y-6 animate-in fade-in slide-in-from-top-2 duration-300" autoComplete="off">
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
                          <input
                            type="password"
                            name="returning_password_noautofill"
                            autoComplete="new-password"
                            value={returningPassword}
                            onChange={(e) => setReturningPassword(e.target.value)}
                            className="w-full bg-white border border-black/15 p-3 text-neutral-900 text-sm focus:border-neutral-500 focus:outline-none transition-colors"
                            required
                          />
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

                  {!registrationSummary && !showReturningAccess && (
                    <form onSubmit={handleRegistrationSubmit} className="space-y-6" autoComplete="off">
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
                        <div className="col-span-2">
                          <label className="block text-[10px] uppercase tracking-widest text-neutral-500 mb-2">{t("address")}</label>
                          <input
                            ref={(el) => (registrationInputRefs.current.address = el)}
                            type="text"
                            autoComplete="off"
                            value={registration.address}
                            onChange={(e) => setRegistration((r) => ({ ...r, address: e.target.value }))}
                            className="w-full bg-white border border-black/15 p-3 text-neutral-900 text-sm focus:border-neutral-500 focus:outline-none transition-colors"
                            required
                          />
                          <p className="mt-2 text-[10px] text-neutral-500">{t("addressHelp")}</p>
                        </div>
                        <div className="col-span-2 flex gap-3">
                          <div className="w-24">
                            <label className="block text-[10px] uppercase tracking-widest text-neutral-500 mb-2">{t("code")}</label>
                            <select
                              value={registration.phone_country}
                              onChange={(e) => setRegistration((r) => ({ ...r, phone_country: e.target.value }))}
                              className="w-full bg-white border border-black/15 p-3 text-neutral-900 text-sm focus:border-neutral-500 focus:outline-none"
                            >
                              {["+1", "+44", "+33", "+49", "+39", "+34", "+31", "+91", "+61", "+81"].map((c) => (
                                <option key={c} value={c}>{c}</option>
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
                          <input
                            ref={(el) => (registrationInputRefs.current.password = el)}
                            type="password"
                            autoComplete="new-password"
                            value={registration.password}
                            onChange={(e) => setRegistration((r) => ({ ...r, password: e.target.value }))}
                            className="w-full bg-white border border-black/15 p-3 text-neutral-900 text-sm focus:border-neutral-500 focus:outline-none transition-colors"
                            required
                          />
                        </div>
                        <div className="col-span-2">
                          <p className="block text-[10px] uppercase tracking-widest text-neutral-500 mb-2">{t("areYouBeingReferred")}</p>
                          <input
                            type="text"
                            value={registration.referral_code}
                            onChange={(e) => setRegistration((r) => ({ ...r, referral_code: e.target.value }))}
                            className="w-full bg-white border border-black/15 p-3 text-neutral-900 text-sm focus:border-neutral-500 focus:outline-none transition-colors"
                            placeholder={t("referralPlaceholder")}
                          />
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
                    <div className="text-center py-4 sm:py-8 space-y-4">
                      <div className="mx-auto flex items-center justify-center">
                        <BeanheadAvatar seed={registrationSummary.player_id || registrationSummary.username} size={72} />
                      </div>
                      <h4 className="text-neutral-900 text-lg">{t("youAreRegistered")}</h4>
                      <p className="text-neutral-600 text-sm">{t("welcomeUser", { username: registrationSummary.username })}</p>
                      <div className="mx-auto w-full max-w-xs border-t border-black/10" />
                      {registrationSummary.referral_code_self && (
                        <div className="pt-2">
                          <div className="text-[10px] uppercase tracking-widest text-neutral-500">{t("yourReferralCode")}</div>
                          <div className="mt-1 inline-flex items-center justify-center px-3 py-1.5 bg-neutral-100 border border-black/10 text-xs font-mono text-neutral-700">
                            {registrationSummary.referral_code_self}
                          </div>
                          <div className="flex flex-col items-center gap-2">
                            <p className="text-neutral-500 text-[10px] uppercase tracking-widest pt-2">{t("referralHint")}</p>
                            <button
                              onClick={() => setShowReferralInfoModal(true)}
                              className="text-[10px] text-orange-500 hover:text-orange-600 uppercase tracking-widest font-semibold transition-colors"
                            >
                              Learn More
                            </button>
                          </div>
                          <div className="mx-auto mt-2 w-full max-w-xs border-t border-black/10" />
                        </div>
                      )}
                      <p className="text-neutral-500 text-xs">{t("attemptsAvailable", { count: attemptsAvailable })}</p>
                      {sessionExpired && (
                        <div className="mx-auto w-full max-w-xs px-3 py-2 bg-amber-100 border border-amber-300 text-amber-800 text-[11px] mb-2">
                          {t("sessionExpired")}
                        </div>
                      )}
                      <button
                        onClick={handlePlayNowClick}
                        disabled={attemptsAvailable <= 0 || consumingAttempt || sessionExpired}
                        className="w-full max-w-xs mx-auto px-8 py-3 text-white text-xs font-bold uppercase tracking-widest transition-all duration-300 disabled:bg-neutral-400 disabled:opacity-50 disabled:cursor-not-allowed disabled:shadow-none bg-orange-500 hover:bg-orange-400 hover:shadow-[0_0_24px_6px_rgba(249,115,22,0.5)] hover:scale-[1.02] active:scale-100"
                      >
                        {sessionExpired ? t("sessionExpiredShort") : consumingAttempt ? t("preparing") : t("startAttempt")}
                      </button>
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
                      <div className="flex flex-col sm:flex-row items-center justify-center gap-3 mt-4">
                        <button
                          onClick={() => setCheckoutOpen(true)}
                          className="px-8 py-3 bg-neutral-900 text-white text-xs font-bold uppercase tracking-widest hover:bg-neutral-800"
                        >
                          {t("buyAttempt")}
                        </button>
                        <button
                          onClick={openWarningForTestPlay}
                          className="px-8 py-3 bg-transparent border border-black/20 text-neutral-900 text-xs font-bold uppercase tracking-widest hover:bg-black/5"
                        >
                          {t("freeTrial")}
                        </button>
                      </div>
                      <button
                        onClick={handlePlayerLogout}
                        className="mt-8 text-xs uppercase tracking-widest text-neutral-500 transition hover:text-neutral-900"
                      >
                        {t("logOut")}
                      </button>
                    </div>
                  )}
                  </div>
                </div>
              </div>

            </div>
          </section>

          <section id="ask-host" ref={commentSectionRef} className="relative z-10 w-full pb-24 lg:pb-32">
            <div className="max-w-6xl mx-auto px-6">
              <AskTheHost
                copy={copy}
                hostUser={hostDisplayUser}
                comments={comments}
                loading={commentsLoading}
                error={commentsError}
                canComment={Boolean(registrationSummary?.player_id)}
                canReply={isAuthenticatedHost}
                onSubmitComment={handleCommentSubmit}
                onSubmitReply={handleCommentReply}
                replySubmittingCommentId={replySubmittingCommentId}
                submitting={commentSubmitting}
                highlightedCommentId={highlightedCommentId}
                commentRefs={commentItemRefs}
                currentPlayerId={registrationSummary?.player_id ?? null}
                onSubmitFollowup={handleFollowupSubmit}
                followupSubmittingCommentId={followupSubmittingCommentId}
              />
            </div>
          </section>
            </>
          )}

          {/* Footer */}
          <footer className="py-12 border-t border-black/10 bg-white text-center">
            <div className="flex items-center justify-center gap-2 mb-6 opacity-40">
               <img src="/feud-logo.png" alt="Feud" className="h-8 sm:h-10 w-auto" />
            </div>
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
        {showReferralInfoModal && (
          <div 
             className="fixed inset-0 z-[100] flex items-center justify-center bg-black/90 px-6 backdrop-blur-sm" 
             onClick={() => setShowReferralInfoModal(false)}
          >
             <motion.div 
               initial={{ opacity: 0, scale: 0.95 }}
               animate={{ opacity: 1, scale: 1 }}
               exit={{ opacity: 0, scale: 0.95 }}
               className="bg-white p-8 sm:p-12 max-w-2xl w-full border border-black/10 relative shadow-2xl" 
               onClick={e => e.stopPropagation()}
             >
                <button 
                   onClick={() => setShowReferralInfoModal(false)}
                   className="absolute top-6 right-6 text-neutral-500 hover:text-neutral-900 transition-colors"
                >
                   <X className="w-6 h-6" />
                </button>
                <h3 className="text-2xl font-light text-neutral-900 mb-6 uppercase tracking-wide">How Our Referral System Works</h3>
                <div className="text-neutral-700 leading-relaxed font-light space-y-4 max-h-[60vh] overflow-y-auto pr-4 custom-scrollbar">
                   <p>
                     Our referral system rewards both you and your friends for joining the Feud community. Here's how it works:
                   </p>
                   <div className="space-y-3 pl-4 border-l-2 border-orange-500">
                     <div>
                       <h4 className="font-semibold text-neutral-900 mb-1">1. Share Your Referral Code</h4>
                       <p>Once registered, you receive a unique referral code displayed in your player profile. Share this code with your friends so they can use it during registration.</p>
                     </div>
                     <div>
                       <h4 className="font-semibold text-neutral-900 mb-1">2. They Register with Your Code</h4>
                       <p>Your friends enter your referral code in the "Are you being referred?" field when creating their account.</p>
                     </div>
                     <div>
                       <h4 className="font-semibold text-neutral-900 mb-1">3. They Buy Their First Attempt</h4>
                       <p>After registration, they need to purchase their first attempt to trigger the referral reward. This is the key step that activates the reward system.</p>
                     </div>
                     <div>
                       <h4 className="font-semibold text-neutral-900 mb-1">4. You Get Rewarded</h4>
                       <p><strong>You (the referrer)</strong> automatically receive 1 free attempt as a token of our appreciation for bringing new players into the community.</p>
                     </div>
                   </div>
                   <p className="text-sm text-neutral-500 italic pt-4">
                     This way, everyone wins! You help grow our community while earning rewards, and your friends get bonus attempts to enjoy the Feud experience.
                   </p>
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
          if (consumingAttempt) return;
          setShowGameWarning(false);
          setPendingPlay(false);
          setPendingPlayType(null);
        }}>
          <div className="relative w-full max-w-md rounded-sm border border-white/10 bg-[#0A0A0A] p-8 text-center text-white shadow-2xl" onClick={e => e.stopPropagation()}>
            <h3 className="text-xl font-bold mb-4">{t("important")}</h3>
            <p className="text-base font-light mb-6">{t("warningBody")}</p>
            <button
              className="mt-2 px-6 py-2 rounded-full bg-white text-black font-bold uppercase tracking-widest text-xs hover:bg-neutral-200 transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
              onClick={handleConfirmStartGame}
              disabled={consumingAttempt}
            >
              {consumingAttempt ? t("preparing") : t("understandStartAttempt")}
            </button>
          </div>
        </div>
      )}

      {/* Game Modal */}
      {playVisible && playUrl && (
        <div className="fixed inset-0 z-[150] bg-black overflow-hidden">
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
            </div>
          </div>
          <div className="absolute inset-0 overflow-hidden">
            <iframe
              key={gameKey}
              ref={gameFrameRef}
              src={gameIframeSrc}
              className={
                shouldRotateGameForMobile
                  ? "absolute left-1/2 top-1/2 border-none bg-black"
                  : "w-full h-full border-none bg-black"
              }
              style={
                shouldRotateGameForMobile
                  ? {
                      width: "100vh",
                      height: "100vw",
                      transform: "translate(-50%, -50%) rotate(90deg) scale(0.88)",
                      transformOrigin: "center center",
                    }
                  : undefined
              }
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              title={t("gameFallback")}
              onLoad={() => {
                const frame = gameFrameRef.current;
                if (!frame) return;
                try {
                  frame.focus();
                  frame.contentWindow?.focus();
                } catch (_) {
                  // Ignore focus errors from cross-origin frames
                }
              }}
            />
          </div>
          <div className="pointer-events-none absolute bottom-2 left-2 sm:bottom-3 sm:left-3 md:bottom-4 md:left-4 z-[160] select-none">
            <img
              src="/feud-logo.png"
              alt="Feud"
              className="h-7 sm:h-9 md:h-11 lg:h-14 xl:h-16 w-auto opacity-25 sm:opacity-35 md:opacity-40"
              draggable={false}
              aria-hidden="true"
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
                  {isTestPlay && (
                    <button
                      className="px-6 py-2 rounded-full bg-white/10 border border-white/20 text-white font-bold uppercase tracking-widest text-xs hover:bg-white/20 transition-colors"
                      onClick={() => {
                        setShowExitConfirm(false);
                        setPlayVisible(false);
                        setIsTestPlay(false);
                        setCheckoutOpen(true);
                      }}
                    >
                      {t("buyAttempt")}
                    </button>
                  )}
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
             className="bg-[#0A0A0A] border border-white/10 p-6 sm:p-10 md:p-12 text-center max-w-lg w-full rounded-sm max-h-[90vh] overflow-y-auto"
           >
              <div className="mx-auto w-12 h-12 sm:w-16 sm:h-16 rounded-full bg-emerald-500/20 flex items-center justify-center text-emerald-400 mb-4 sm:mb-6">
                 <Trophy className="w-6 h-6 sm:w-8 sm:h-8" />
              </div>
              <h2 className="text-2xl sm:text-3xl font-light text-white mb-2">{t("runCompleted")}</h2>
              <div className="text-4xl sm:text-5xl font-mono text-white mb-4 tracking-tight">{formatTimeMs(gameResult.completionTime)}</div>
              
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
              ) : gameResult.isNewBest ? (
                <div className="inline-block px-4 py-1 bg-emerald-500/20 border border-emerald-500/30 rounded-full text-xs uppercase tracking-widest text-emerald-400 mb-4">
                  {t("newBestTime")}
                </div>
              ) : (
                <div className="text-sm text-white/50 mb-4">
                  {t("yourBest", { time: formatTimeMs(gameResult.bestTime) })}
                </div>
              )}

              {gameResult.rank && (
                 <div className="inline-block px-4 py-1 bg-white/5 border border-white/5 rounded-full text-xs uppercase tracking-widest text-white/60 mb-6 sm:mb-8">
                    {t("rankLabel", { rank: gameResult.rank })}
                 </div>
              )}
              
              <div className="grid gap-3">
                 {gameResult.isTestRun && (
                   <>
                     {/* 1. Restart Free Trial â€” orange primary */}
                     <button
                       onClick={() => {
                         setShowGameResult(false);
                         setIsTestPlay(true);
                         setPlayVisible(true);
                         setGameKey((k) => k + 1);
                       }}
                       className="w-full py-3 sm:py-4 bg-orange-500 text-white text-xs font-bold uppercase tracking-widest hover:bg-orange-400 transition-colors flex items-center justify-center gap-2"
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
                       className="w-full py-3 sm:py-4 bg-white text-black text-xs font-bold uppercase tracking-widest hover:bg-neutral-200 transition-colors"
                     >
                       {t("exit")}
                     </button>

                     {/* Divider */}
                     <div className="border-t border-white/10 my-1" />

                     {/* Attempts available display */}
                     <p className="text-[11px] uppercase tracking-widest text-white/45 text-center">
                       {t("attemptsAvailable", { count: attemptsAvailable })}
                     </p>

                     {/* 3. Use Attempt + Buy Attempt side by side */}
                     <div className="grid grid-cols-2 gap-3">
                       <button
                         disabled={attemptsAvailable <= 0}
                         onClick={() => {
                           setShowGameResult(false);
                           handlePlayNowClick();
                         }}
                         className={`w-full py-3 sm:py-4 text-xs font-bold uppercase tracking-widest transition-colors flex items-center justify-center gap-1.5 ${
                           attemptsAvailable > 0
                             ? "bg-orange-500 text-white hover:bg-orange-400"
                             : "bg-white/10 text-white/30 cursor-not-allowed"
                         }`}
                       >
                         {t("startAttempt")}
                       </button>
                       <button
                         onClick={() => {
                           setShowGameResult(false);
                           setCheckoutOpen(true);
                         }}
                         className="w-full py-3 sm:py-4 bg-orange-500 text-white text-xs font-bold uppercase tracking-widest hover:bg-orange-400 transition-colors flex items-center justify-center gap-1.5"
                       >
                         {t("buyAttempt")}
                       </button>
                     </div>
                   </>
                 )}

                 {/* Non-test-run result */}
                 {!gameResult.isTestRun && (
                   <>
                     <button
                       onClick={() => {
                         closeGameWindow();
                         fetchLeaderboard();
                       }}
                       className="w-full py-3 sm:py-4 bg-white text-black text-xs font-bold uppercase tracking-widest hover:bg-neutral-200 transition-colors"
                     >
                       {t("ok")}
                     </button>

                     {/* Divider */}
                     <div className="border-t border-white/10 my-1" />

                     {/* Attempts available display */}
                     <p className="text-[11px] uppercase tracking-widest text-white/45 text-center">
                       {t("attemptsAvailable", { count: attemptsAvailable })}
                     </p>

                     {/* Use Attempt + Buy Attempt side by side */}
                     <div className="grid grid-cols-2 gap-3">
                       <button
                         disabled={attemptsAvailable <= 0}
                         onClick={() => {
                           setShowGameResult(false);
                           handlePlayNowClick();
                         }}
                         className={`w-full py-3 sm:py-4 text-xs font-bold uppercase tracking-widest transition-colors flex items-center justify-center gap-1.5 ${
                           attemptsAvailable > 0
                             ? "bg-orange-500 text-white hover:bg-orange-400"
                             : "bg-white/10 text-white/30 cursor-not-allowed"
                         }`}
                       >
                         {t("useAttempt")}
                       </button>
                       <button
                         onClick={() => {
                           setShowGameResult(false);
                           setCheckoutOpen(true);
                         }}
                         className="w-full py-3 sm:py-4 bg-orange-500 text-white text-xs font-bold uppercase tracking-widest hover:bg-orange-400 transition-colors flex items-center justify-center gap-1.5"
                       >
                         {t("buyAttempt")}
                       </button>
                     </div>
                   </>
                 )}
              </div>
           </motion.div>
        </div>
      )}

      <FeudCheckoutModal
        open={checkoutOpen}
        onClose={() => setCheckoutOpen(false)}
        feudId={feud?.id}
        entryFee={feud?.entry_fee_amount}
        entryFeeCurrency={feud?.entry_fee_currency}
        registrationDetails={{
            name: registrationSummary?.name || registration.name,
            email: registrationSummary?.email || registration.email,
            address: registrationSummary?.address || registration.address,
            phone: registrationSummary?.phone || registration.phone,
            username: registrationSummary?.username || registration.username,
            referral_code: registrationSummary?.referrer_code_used || registration.referral_code,
            // Use player_id from registrationSummary (set after free registration)
            player_id: registrationSummary?.player_id || registration.player_id 
        }}
        onPurchased={handlePurchaseSuccess}
      />

      {/* Forgot Password Modal */}
      {forgotPasswordOpen && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 px-4"
          onClick={() => setForgotPasswordOpen(false)}
        >
          <div
            className="relative w-full max-w-md rounded-sm border border-black/10 bg-white p-8 text-left text-neutral-900 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 mb-6">
              <div>
                <h3 className="text-xl font-light">{t("resetPassword")}</h3>
                <p className="mt-1 text-xs text-neutral-500">{t("resetSubtitle")}</p>
              </div>
              <button
                type="button"
                onClick={() => setForgotPasswordOpen(false)}
                className="text-neutral-500 hover:text-neutral-900 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {forgotPasswordSuccess ? (
              <div className="text-center py-4">
                <div className="mx-auto w-12 h-12 rounded-full bg-emerald-500/20 flex items-center justify-center text-emerald-400 mb-4">
                  <Check className="w-6 h-6" />
                </div>
                <p className="text-neutral-700">{t("resetSuccess")}</p>
                <button
                  onClick={() => {
                    setForgotPasswordOpen(false);
                    setForgotPasswordSuccess(false);
                  }}
                  className="mt-4 px-6 py-2 bg-neutral-900 text-white text-xs font-bold uppercase tracking-widest hover:bg-neutral-800"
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

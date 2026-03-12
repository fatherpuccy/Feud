// ...existing code...
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useParams } from "react-router-dom";
import { X, Trophy, Gamepad2, Play, Lock, ChevronLeft, ChevronRight, Check, RotateCcw, ArrowRight } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { ErrorAlert } from "../components/ErrorAlert";
import { Loading } from "../components/Loading";
import FeudCheckoutModal from "../components/FeudCheckoutModal";
import {
  feudGetByRef,
  feudGetTopPlayers,
  gameLibraryGetById,
} from "../api/feudMarketplaceService";
import {
  feudGamingPlatformReferralPOST,
  feudGamingPlatformCheckUsernamePOST,
  feudGamingPlatformFeudFeudIdCommentsCommentIdReplyPOST,
  feudGamingPlatformFeudFeudIdRegisterPlayerPOST,
  feudGamingPlatformFeudFeudIdPlayerLoginPOST,
  feudGamingPlatformFeudFeudIdPlayerPlayerIdCommentsPOST,
  feudGamingPlatformFeudFeudIdPlayerPlayerIdGET,
  feudGamingPlatformFeudFeudIdPlayerPlayerIdUseRetryPOST,
  feudGamingPlatformFeudFeudIdPlayerPlayerIdAttemptPOST,
  feudGamingPlatformFeudFeudRefCommentsGET,
} from "../api/feudgamingplatformService";
import { emailMessageFeudHostPOST } from "../api/emailService";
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
    secureEntryHint: "Secure entry • Instant access",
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
      { title: "1 Free Attempt", desc: "To request a free attempt, email support@feudgames.com. Response within 48 to 72 hours." },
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
    copyright: "© 2026 Feud Platform. All rights reserved.",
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
  },
  fr: {
    ended: "Terminé",
    endsIn: "Se termine dans :",
    officialEvent: "Événement officiel",
    live: "Live",
    noVisuals: "Aucun visuel",
    host: "Hôte",
    seeMore: "Voir plus",
    verifiedSeller: "Vendeur vérifié",
    theEvent: "L'événement",
    feudId: "ID du Feud",
    entryFee: "Frais d'entrée",
    topScore: "Meilleur score",
    readFullDetails: "Lire tous les détails",
    next: "Suivant",
    itemFallback: "Article",
    enterCompetition: "Entrer dans la compétition",
    secureEntryHint: "Entrée sécurisée • Accès instantané",
    activeChallenge: "Défi actif",
    challengeFallback: "Le défi",
    challengeDescriptionFallback: "Repoussez vos limites. Battez le chrono. Gagnez le prix.",
    startAttempt: "Commencer la tentative",
    preparing: "Préparation...",
    registrationRequired: "Inscription requise",
    howToPlay: "Comment jouer",
    registration: "Inscription",
    registrationIntro: "Réservez votre place dans la compétition. Toutes les inscriptions sont vérifiées et surveillées pour garantir l'équité.",
    benefits: [
      { title: "Fair-play vérifié", desc: "Surveillance anti-triche active" },
      { title: "Transactions sécurisées", desc: "Paiement chiffré" },
      { title: "Classement mondial", desc: "Classement en temps réel" },
      { title: "Inscription gratuite", desc: "Inscrivez-vous instantanément sans frais cachés" },
      { title: "Essais gratuits illimités", desc: "Entraînez-vous autant que vous voulez en mode essai gratuit" },
      { title: "Récompenses de parrainage", desc: "Parrainez des amis et gagnez une tentative gratuite" },
      { title: "1 tentative gratuite", desc: "Pour demander une tentative gratuite, écrivez à support@feudgames.com. Réponse sous 48 à 72 heures." },
    ],
    status: "Statut",
    playerDetails: "Détails du joueur",
    active: "Actif",
    stepOneOfTwo: "Étape 1 sur 2",
    registerNewPlayer: "Inscrire un nouveau joueur",
    alreadyRegistered: "Déjà inscrit ?",
    yourEmail: "Votre e-mail",
    password: "Mot de passe",
    accessEntry: "Accéder à l'entrée",
    checking: "Vérification...",
    forgotPassword: "Mot de passe oublié ?",
    fullName: "Nom complet",
    email: "E-mail",
    username: "Nom d'utilisateur",
    address: "Adresse",
    addressHelp: "L'adresse est requise pour la livraison.",
    code: "Code",
    phone: "Téléphone",
    areYouBeingReferred: "Êtes-vous parrainé ?",
    referralPlaceholder: "Code de parrainage (optionnel)",
    processing: "Traitement...",
    register: "S'inscrire",
    youAreRegistered: "Vous êtes inscrit",
    welcomeUser: "Bienvenue, {username}.",
    yourReferralCode: "Votre code de parrainage",
    referralHint: "Parrainez des amis pour gagner des tentatives gratuites",
    attemptsAvailable: "Tentatives disponibles : {count}",
    yourBestScore: "Votre meilleur score",
    buyAttempt: "Acheter une tentative",
    freeTrial: "Essai gratuit",
    logOut: "Se déconnecter",
    leaderboard: "Classement",
    totalEntries: "Total des entrées",
    loadingData: "Chargement des données...",
    noEntriesRecorded: "Aucune entrée enregistrée",
    rank: "Rang",
    playerName: "Nom du joueur",
    time: "Temps",
    anonymous: "Anonyme",
    copyright: "© 2026 Plateforme Feud. Tous droits réservés.",
    aboutHost: "À propos de {host}",
    instructions: "Instructions",
    gameFallback: "Jeu",
    noInstructions: "Aucune instruction n'est encore disponible pour ce jeu.",
    important: "Important",
    warningBody: "Ne fermez pas la fenêtre du jeu avant d'avoir terminé, sinon vous perdrez votre tentative.",
    understandStartAttempt: "J'ai compris, commencer",
    restart: "Redémarrer",
    exitGame: "Quitter le jeu",
    exitGameQuestion: "Quitter le jeu ?",
    exitTestBody: "Vous êtes en mode essai gratuit. Quittez maintenant et achetez une tentative quand vous serez prêt à enregistrer un score officiel.",
    exitRecordedBody: "Voulez-vous vraiment quitter ? Vous pouvez perdre votre tentative si vous partez avant la fin.",
    yesExit: "Oui, quitter",
    cancel: "Annuler",
    runCompleted: "Partie terminée",
    testRunOnly: "Essai uniquement - score non enregistré",
    runNotRecorded: "Partie terminée - score non enregistré",
    newBestTime: "Nouveau meilleur temps !",
    yourBest: "Votre meilleur : {time}",
    rankLabel: "Rang #{rank}",
    restartFreeTrial: "Recommencer l'essai gratuit",
    exit: "Quitter",
    useAttempt: "Utiliser une tentative",
    ok: "OK",
    resetPassword: "Réinitialiser le mot de passe",
    resetSubtitle: "Nous vous enverrons un lien de réinitialisation",
    resetSuccess: "Vérifiez votre e-mail pour le lien de réinitialisation.",
    done: "Terminé",
    emailAddress: "Adresse e-mail",
    emailPlaceholder: "votre@email.com",
    sendResetLink: "Envoyer le lien",
    sending: "Envoi...",
    landingNotice: "Le joueur avec le meilleur temps remporte l'objet. Inscrivez-vous maintenant !",
    spamNotice: "Vérifiez votre dossier spam pour les futures communications de l'hôte. Vous pourriez être le gagnant.",
    closeNotice: "Fermer l'avis",
    close: "Fermer",
    previous: "Précédent",
    nextMedia: "Suivant",
    goToMedia: "Aller au média {index}",
    thumbnail: "Miniature {index}",
    closedCancelledTitle: "Ce Feud a été annulé",
    closedEndedTitle: "Ce Feud est terminé",
    closedCancelledBody: "Cet événement a été annulé par l'hôte et n'accepte plus de participants.",
    closedEndedBody: "Cet événement est terminé et n'accepte plus de participants.",
    startFeudCta: "Envie de lancer un Feud ?",
    noticeRegisterBeforePlay: "Veuillez vous inscrire ci-dessous pour participer à ce Feud avant de jouer.",
    noticeNeedAttempt: "Vous devez acheter une tentative ou en gagner une via les parrainages pour jouer.",
    noticeMissingUrl: "Le jeu n'a pas d'URL jouable. Veuillez contacter le support.",
    noticeAttemptPurchased: "Tentative achetée ! Vous pouvez maintenant jouer.",
    noticeUseAttemptFailed: "Impossible d'utiliser la tentative",
    errorPlayerSession: "Session joueur introuvable. Veuillez d'abord vous inscrire.",
    errorRequiredFields: "Veuillez remplir tous les champs requis avant de continuer.",
    errorUsernameTaken: "Nom d'utilisateur déjà pris. Veuillez en choisir un autre.",
    errorRegistrationFailed: "Échec de l'inscription. Veuillez réessayer.",
    errorEnterEmail: "Veuillez entrer votre e-mail.",
    errorEnterPassword: "Veuillez entrer votre mot de passe.",
    errorAccessFailed: "Accès refusé",
    errorResetFailed: "Impossible d'envoyer l'e-mail de réinitialisation. Veuillez réessayer.",
  },
  es: {
    ended: "Finalizado",
    endsIn: "Termina en:",
    officialEvent: "Evento oficial",
    live: "En vivo",
    noVisuals: "Sin visuales",
    host: "Anfitrión",
    seeMore: "Ver más",
    verifiedSeller: "Vendedor verificado",
    theEvent: "El evento",
    feudId: "ID del Feud",
    entryFee: "Costo de entrada",
    topScore: "Mejor puntuación",
    readFullDetails: "Leer todos los detalles",
    next: "Siguiente",
    itemFallback: "Artículo",
    enterCompetition: "Entrar a la competencia",
    secureEntryHint: "Entrada segura • Acceso instantáneo",
    activeChallenge: "Desafío activo",
    challengeFallback: "El desafío",
    challengeDescriptionFallback: "Supera tus límites. Vence al reloj. Gana el premio.",
    startAttempt: "Comenzar intento",
    preparing: "Preparando...",
    registrationRequired: "Registro requerido",
    howToPlay: "Cómo jugar",
    registration: "Registro",
    registrationIntro: "Asegura tu lugar en la competencia. Todas las entradas se verifican y supervisan para un juego limpio.",
    benefits: [
      { title: "Juego limpio verificado", desc: "Monitoreo antitrampas activo" },
      { title: "Transacciones seguras", desc: "Procesamiento cifrado" },
      { title: "Ranking global", desc: "Clasificación en tiempo real" },
      { title: "Registro gratuito", desc: "Regístrate al instante sin costos ocultos" },
      { title: "Pruebas gratuitas ilimitadas", desc: "Practica todo lo que quieras en modo gratuito" },
      { title: "Recompensas por referidos", desc: "Refiere amigos y gana un intento gratis" },
      { title: "1 intento gratis", desc: "Para solicitar un intento gratis, escribe a support@feudgames.com. Responderemos en 48 a 72 horas." },
    ],
    status: "Estado",
    playerDetails: "Datos del jugador",
    active: "Activo",
    stepOneOfTwo: "Paso 1 de 2",
    registerNewPlayer: "Registrar nuevo jugador",
    alreadyRegistered: "¿Ya estás registrado?",
    yourEmail: "Tu correo",
    password: "Contraseña",
    accessEntry: "Acceder",
    checking: "Verificando...",
    forgotPassword: "¿Olvidaste tu contraseña?",
    fullName: "Nombre completo",
    email: "Correo",
    username: "Usuario",
    address: "Dirección",
    addressHelp: "La dirección es necesaria para la entrega.",
    code: "Código",
    phone: "Teléfono",
    areYouBeingReferred: "¿Te están refiriendo?",
    referralPlaceholder: "Código de referido (opcional)",
    processing: "Procesando...",
    register: "Registrarse",
    youAreRegistered: "Ya estás registrado",
    welcomeUser: "Bienvenido, {username}.",
    yourReferralCode: "Tu código de referido",
    referralHint: "Refiere amigos para ganar intentos gratis",
    attemptsAvailable: "Intentos disponibles: {count}",
    yourBestScore: "Tu mejor puntuación",
    buyAttempt: "Comprar intento",
    freeTrial: "Prueba gratis",
    logOut: "Cerrar sesión",
    leaderboard: "Clasificación",
    totalEntries: "Entradas totales",
    loadingData: "Cargando datos...",
    noEntriesRecorded: "No hay entradas registradas",
    rank: "Posición",
    playerName: "Nombre del jugador",
    time: "Tiempo",
    anonymous: "Anónimo",
    copyright: "© 2026 Plataforma Feud. Todos los derechos reservados.",
    aboutHost: "Acerca de {host}",
    instructions: "Instrucciones",
    gameFallback: "Juego",
    noInstructions: "Aún no hay instrucciones disponibles para este juego.",
    important: "Importante",
    warningBody: "No cierres la ventana del juego hasta terminar por completo o perderás tu intento.",
    understandStartAttempt: "Entiendo, comenzar intento",
    restart: "Reiniciar",
    exitGame: "Salir del juego",
    exitGameQuestion: "¿Salir del juego?",
    exitTestBody: "Estás en modo prueba gratis. Sal ahora y compra un intento cuando quieras registrar una puntuación oficial.",
    exitRecordedBody: "¿Seguro que quieres salir? Puedes perder tu intento si abandonas antes de terminar.",
    yesExit: "Sí, salir",
    cancel: "Cancelar",
    runCompleted: "Partida completada",
    testRunOnly: "Solo prueba - puntuación no registrada",
    runNotRecorded: "Partida completada - puntuación no registrada",
    newBestTime: "¡Nuevo mejor tiempo!",
    yourBest: "Tu mejor: {time}",
    rankLabel: "Puesto #{rank}",
    restartFreeTrial: "Reiniciar prueba gratis",
    exit: "Salir",
    useAttempt: "Usar intento",
    ok: "OK",
    resetPassword: "Restablecer contraseña",
    resetSubtitle: "Te enviaremos un enlace de restablecimiento",
    resetSuccess: "Revisa tu correo para el enlace de restablecimiento.",
    done: "Listo",
    emailAddress: "Dirección de correo",
    emailPlaceholder: "tu@email.com",
    sendResetLink: "Enviar enlace",
    sending: "Enviando...",
    landingNotice: "El jugador con el mejor tiempo gana el artículo. ¡Regístrate ahora!",
    spamNotice: "Revisa tu carpeta de spam para futuras comunicaciones del anfitrión. Podrías ser el ganador.",
    closeNotice: "Cerrar aviso",
    close: "Cerrar",
    previous: "Anterior",
    nextMedia: "Siguiente",
    goToMedia: "Ir al medio {index}",
    thumbnail: "Miniatura {index}",
    closedCancelledTitle: "Este Feud fue cancelado",
    closedEndedTitle: "Este Feud ha finalizado",
    closedCancelledBody: "Este evento fue cancelado por el anfitrión y ya no acepta participantes.",
    closedEndedBody: "Este evento ha finalizado y ya no acepta participantes.",
    startFeudCta: "¿Quieres iniciar un Feud?",
    noticeRegisterBeforePlay: "Regístrate abajo para participar en este Feud antes de jugar.",
    noticeNeedAttempt: "Necesitas comprar un intento o ganarlo mediante referidos para jugar.",
    noticeMissingUrl: "Falta la URL jugable del juego. Contacta con soporte.",
    noticeAttemptPurchased: "¡Intento comprado! Ya puedes jugar.",
    noticeUseAttemptFailed: "No se pudo usar el intento",
    errorPlayerSession: "Sesión de jugador no encontrada. Regístrate primero.",
    errorRequiredFields: "Completa todos los campos obligatorios antes de continuar.",
    errorUsernameTaken: "El nombre de usuario ya está en uso. Elige otro.",
    errorRegistrationFailed: "Error en el registro. Inténtalo de nuevo.",
    errorEnterEmail: "Introduce tu correo.",
    errorEnterPassword: "Introduce tu contraseña.",
    errorAccessFailed: "Acceso fallido",
    errorResetFailed: "No se pudo enviar el correo de restablecimiento. Inténtalo de nuevo.",
  },
  pt: {
    ended: "Encerrado",
    endsIn: "Termina em:",
    officialEvent: "Evento oficial",
    live: "Ao vivo",
    noVisuals: "Sem imagens",
    host: "Anfitrião",
    seeMore: "Ver mais",
    verifiedSeller: "Vendedor verificado",
    theEvent: "O evento",
    feudId: "ID do Feud",
    entryFee: "Taxa de entrada",
    topScore: "Melhor pontuação",
    readFullDetails: "Ler todos os detalhes",
    next: "Próximo",
    itemFallback: "Item",
    enterCompetition: "Entrar na competição",
    secureEntryHint: "Entrada segura • Acesso instantâneo",
    activeChallenge: "Desafio ativo",
    challengeFallback: "O desafio",
    challengeDescriptionFallback: "Supere seus limites. Vença o relógio. Conquiste o prêmio.",
    startAttempt: "Iniciar tentativa",
    preparing: "Preparando...",
    registrationRequired: "Registro obrigatório",
    howToPlay: "Como jogar",
    registration: "Registro",
    registrationIntro: "Garanta sua vaga na competição. Todas as inscrições são verificadas e monitoradas para jogo justo.",
    benefits: [
      { title: "Fair play verificado", desc: "Monitoramento anti-trapaça ativo" },
      { title: "Transações seguras", desc: "Processamento criptografado" },
      { title: "Ranking global", desc: "Placar em tempo real" },
      { title: "Registro gratuito", desc: "Cadastre-se instantaneamente sem taxas ocultas" },
      { title: "Testes grátis ilimitados", desc: "Pratique quantas vezes quiser no modo gratuito" },
      { title: "Recompensas por indicação", desc: "Indique amigos e ganhe uma tentativa grátis" },
      { title: "1 tentativa grátis", desc: "Para solicitar uma tentativa grátis, envie mensagem para support@feudgames.com. Resposta em 48 a 72 horas." },
    ],
    status: "Status",
    playerDetails: "Dados do jogador",
    active: "Ativo",
    stepOneOfTwo: "Etapa 1 de 2",
    registerNewPlayer: "Registrar novo jogador",
    alreadyRegistered: "Já registrado?",
    yourEmail: "Seu e-mail",
    password: "Senha",
    accessEntry: "Acessar entrada",
    checking: "Verificando...",
    forgotPassword: "Esqueceu sua senha?",
    fullName: "Nome completo",
    email: "E-mail",
    username: "Nome de usuário",
    address: "Endereço",
    addressHelp: "O endereço é obrigatório para entrega.",
    code: "Código",
    phone: "Telefone",
    areYouBeingReferred: "Você está sendo indicado?",
    referralPlaceholder: "Código de indicação (opcional)",
    processing: "Processando...",
    register: "Registrar",
    youAreRegistered: "Você está registrado",
    welcomeUser: "Bem-vindo, {username}.",
    yourReferralCode: "Seu código de indicação",
    referralHint: "Indique amigos para ganhar tentativas grátis",
    attemptsAvailable: "Tentativas disponíveis: {count}",
    yourBestScore: "Sua melhor pontuação",
    buyAttempt: "Comprar tentativa",
    freeTrial: "Teste grátis",
    logOut: "Sair",
    leaderboard: "Classificação",
    totalEntries: "Total de entradas",
    loadingData: "Carregando dados...",
    noEntriesRecorded: "Nenhuma entrada registrada",
    rank: "Posição",
    playerName: "Nome do jogador",
    time: "Tempo",
    anonymous: "Anônimo",
    copyright: "© 2026 Plataforma Feud. Todos os direitos reservados.",
    aboutHost: "Sobre {host}",
    instructions: "Instruções",
    gameFallback: "Jogo",
    noInstructions: "Ainda não há instruções disponíveis para este jogo.",
    important: "Importante",
    warningBody: "Não feche a janela do jogo até terminar totalmente ou você perderá sua tentativa.",
    understandStartAttempt: "Entendi, iniciar tentativa",
    restart: "Reiniciar",
    exitGame: "Sair do jogo",
    exitGameQuestion: "Sair do jogo?",
    exitTestBody: "Você está no modo teste grátis. Saia agora e compre uma tentativa quando quiser registrar uma pontuação oficial.",
    exitRecordedBody: "Tem certeza de que deseja sair? Você pode perder sua tentativa se sair antes de terminar.",
    yesExit: "Sim, sair",
    cancel: "Cancelar",
    runCompleted: "Partida concluída",
    testRunOnly: "Apenas teste - pontuação não registrada",
    runNotRecorded: "Partida concluída - pontuação não registrada",
    newBestTime: "Novo melhor tempo!",
    yourBest: "Seu melhor: {time}",
    rankLabel: "Posição #{rank}",
    restartFreeTrial: "Reiniciar teste grátis",
    exit: "Sair",
    useAttempt: "Usar tentativa",
    ok: "OK",
    resetPassword: "Redefinir senha",
    resetSubtitle: "Enviaremos um link de redefinição",
    resetSuccess: "Verifique seu e-mail para o link de redefinição.",
    done: "Concluído",
    emailAddress: "Endereço de e-mail",
    emailPlaceholder: "seu@email.com",
    sendResetLink: "Enviar link",
    sending: "Enviando...",
    landingNotice: "O jogador com o melhor tempo vence o item. Cadastre-se agora!",
    spamNotice: "Verifique sua pasta de spam para futuras comunicações do anfitrião. Você pode ser o vencedor.",
    closeNotice: "Fechar aviso",
    close: "Fechar",
    previous: "Anterior",
    nextMedia: "Próximo",
    goToMedia: "Ir para mídia {index}",
    thumbnail: "Miniatura {index}",
    closedCancelledTitle: "Este Feud foi cancelado",
    closedEndedTitle: "Este Feud terminou",
    closedCancelledBody: "Este evento foi cancelado pelo anfitrião e não aceita mais participantes.",
    closedEndedBody: "Este evento terminou e não aceita mais participantes.",
    startFeudCta: "Quer iniciar um Feud?",
    noticeRegisterBeforePlay: "Registre-se abaixo para participar deste Feud antes de jogar.",
    noticeNeedAttempt: "Você precisa comprar uma tentativa ou ganhá-la por indicações para jogar.",
    noticeMissingUrl: "O jogo não possui URL jogável. Entre em contato com o suporte.",
    noticeAttemptPurchased: "Tentativa comprada! Agora você pode jogar.",
    noticeUseAttemptFailed: "Não foi possível usar a tentativa",
    errorPlayerSession: "Sessão do jogador não encontrada. Registre-se primeiro.",
    errorRequiredFields: "Preencha todos os campos obrigatórios antes de continuar.",
    errorUsernameTaken: "Nome de usuário já em uso. Escolha outro.",
    errorRegistrationFailed: "Falha no registro. Tente novamente.",
    errorEnterEmail: "Digite seu e-mail.",
    errorEnterPassword: "Digite sua senha.",
    errorAccessFailed: "Falha no acesso",
    errorResetFailed: "Falha ao enviar o e-mail de redefinição. Tente novamente.",
  },
  de: {
    ended: "Beendet",
    endsIn: "Endet in:",
    officialEvent: "Offizielles Event",
    live: "Live",
    noVisuals: "Keine Medien",
    host: "Host",
    seeMore: "Mehr sehen",
    verifiedSeller: "Verifizierter Verkäufer",
    theEvent: "Das Event",
    feudId: "Feud-ID",
    entryFee: "Startgebühr",
    topScore: "Bestwert",
    readFullDetails: "Alle Details lesen",
    next: "Weiter",
    itemFallback: "Artikel",
    enterCompetition: "Wettbewerb betreten",
    secureEntryHint: "Sicherer Einstieg • Sofortiger Zugang",
    activeChallenge: "Aktive Herausforderung",
    challengeFallback: "Die Herausforderung",
    challengeDescriptionFallback: "Gehe an deine Grenzen. Schlage die Zeit. Hol dir den Preis.",
    startAttempt: "Versuch starten",
    preparing: "Vorbereitung...",
    registrationRequired: "Registrierung erforderlich",
    howToPlay: "Spielanleitung",
    registration: "Registrierung",
    registrationIntro: "Sichere dir deinen Platz im Wettbewerb. Alle Einträge werden geprüft und fair überwacht.",
    benefits: [
      { title: "Fair Play geprüft", desc: "Anti-Cheat-Überwachung aktiv" },
      { title: "Sichere Transaktionen", desc: "Verschlüsselte Zahlungsabwicklung" },
      { title: "Globales Ranking", desc: "Echtzeit-Bestenliste" },
      { title: "Kostenlose Registrierung", desc: "Sofort anmelden ohne versteckte Gebühren" },
      { title: "Unbegrenzte Gratis-Testläufe", desc: "Beliebig oft im Gratis-Modus üben" },
      { title: "Empfehlungsprämien", desc: "Freunde einladen und einen Gratisversuch erhalten" },
      { title: "1 Gratisversuch", desc: "Für einen Gratisversuch schreibe an support@feudgames.com. Antwort innerhalb von 48 bis 72 Stunden." },
    ],
    status: "Status",
    playerDetails: "Spielerdaten",
    active: "Aktiv",
    stepOneOfTwo: "Schritt 1 von 2",
    registerNewPlayer: "Neuen Spieler registrieren",
    alreadyRegistered: "Bereits registriert?",
    yourEmail: "Deine E-Mail",
    password: "Passwort",
    accessEntry: "Zugang öffnen",
    checking: "Prüfung...",
    forgotPassword: "Passwort vergessen?",
    fullName: "Vollständiger Name",
    email: "E-Mail",
    username: "Benutzername",
    address: "Adresse",
    addressHelp: "Die Adresse ist für die Lieferung erforderlich.",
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
    attemptsAvailable: "Verfügbare Versuche: {count}",
    yourBestScore: "Dein bester Wert",
    buyAttempt: "Versuch kaufen",
    freeTrial: "Gratis-Test",
    logOut: "Abmelden",
    leaderboard: "Bestenliste",
    totalEntries: "Gesamteinträge",
    loadingData: "Daten werden geladen...",
    noEntriesRecorded: "Keine Einträge vorhanden",
    rank: "Rang",
    playerName: "Spielername",
    time: "Zeit",
    anonymous: "Anonym",
    copyright: "© 2026 Feud-Plattform. Alle Rechte vorbehalten.",
    aboutHost: "Über {host}",
    instructions: "Anweisungen",
    gameFallback: "Spiel",
    noInstructions: "Für dieses Spiel sind noch keine Anweisungen verfügbar.",
    important: "Wichtig",
    warningBody: "Schließe das Spielfenster nicht, bevor du das Spiel vollständig beendet hast, sonst verlierst du deinen Versuch.",
    understandStartAttempt: "Verstanden, Versuch starten",
    restart: "Neu starten",
    exitGame: "Spiel verlassen",
    exitGameQuestion: "Spiel verlassen?",
    exitTestBody: "Du bist im Gratis-Testmodus. Beende ihn jetzt und kaufe einen Versuch, wenn du einen offiziellen Score setzen willst.",
    exitRecordedBody: "Möchtest du wirklich beenden? Du könntest deinen Versuch verlieren, wenn du vor dem Abschluss gehst.",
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
    resetPassword: "Passwort zurücksetzen",
    resetSubtitle: "Wir senden dir einen Reset-Link",
    resetSuccess: "Prüfe deine E-Mails für den Reset-Link.",
    done: "Fertig",
    emailAddress: "E-Mail-Adresse",
    emailPlaceholder: "dein@email.com",
    sendResetLink: "Link senden",
    sending: "Wird gesendet...",
    landingNotice: "Der Spieler mit der besten Zeit gewinnt den Artikel. Jetzt registrieren!",
    spamNotice: "Prüfe deinen Spam-Ordner auf künftige Nachrichten des Hosts. Vielleicht bist du der Gewinner.",
    closeNotice: "Hinweis schließen",
    close: "Schließen",
    previous: "Zurück",
    nextMedia: "Weiter",
    goToMedia: "Zu Medium {index}",
    thumbnail: "Vorschaubild {index}",
    closedCancelledTitle: "Dieses Feud wurde abgebrochen",
    closedEndedTitle: "Dieses Feud ist beendet",
    closedCancelledBody: "Dieses Event wurde vom Host abgesagt und nimmt keine Teilnehmer mehr an.",
    closedEndedBody: "Dieses Event ist beendet und nimmt keine Teilnehmer mehr an.",
    startFeudCta: "Möchtest du ein Feud starten?",
    noticeRegisterBeforePlay: "Bitte registriere dich unten, bevor du an diesem Feud teilnimmst.",
    noticeNeedAttempt: "Du musst einen Versuch kaufen oder durch Empfehlungen verdienen, um zu spielen.",
    noticeMissingUrl: "Für das Spiel fehlt eine spielbare URL. Bitte kontaktiere den Support.",
    noticeAttemptPurchased: "Versuch gekauft! Du kannst jetzt spielen.",
    noticeUseAttemptFailed: "Versuch konnte nicht verwendet werden",
    errorPlayerSession: "Spielersitzung nicht gefunden. Bitte zuerst registrieren.",
    errorRequiredFields: "Bitte fülle alle Pflichtfelder aus, bevor du fortfährst.",
    errorUsernameTaken: "Benutzername bereits vergeben. Bitte wähle einen anderen.",
    errorRegistrationFailed: "Registrierung fehlgeschlagen. Bitte versuche es erneut.",
    errorEnterEmail: "Bitte gib deine E-Mail ein.",
    errorEnterPassword: "Bitte gib dein Passwort ein.",
    errorAccessFailed: "Zugriff fehlgeschlagen",
    errorResetFailed: "E-Mail zum Zurücksetzen konnte nicht gesendet werden. Bitte versuche es erneut.",
  },
  it: {
    ended: "Terminato",
    endsIn: "Termina tra:",
    officialEvent: "Evento ufficiale",
    live: "Live",
    noVisuals: "Nessun contenuto visivo",
    host: "Host",
    seeMore: "Vedi di più",
    verifiedSeller: "Venditore verificato",
    theEvent: "L'evento",
    feudId: "ID Feud",
    entryFee: "Quota di ingresso",
    topScore: "Miglior punteggio",
    readFullDetails: "Leggi tutti i dettagli",
    next: "Avanti",
    itemFallback: "Articolo",
    enterCompetition: "Entra nella competizione",
    secureEntryHint: "Ingresso sicuro • Accesso immediato",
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
      { title: "1 tentativo gratis", desc: "Per richiedere un tentativo gratis, scrivi a support@feudgames.com. Risposta entro 48-72 ore." },
    ],
    status: "Stato",
    playerDetails: "Dettagli giocatore",
    active: "Attivo",
    stepOneOfTwo: "Passo 1 di 2",
    registerNewPlayer: "Registra nuovo giocatore",
    alreadyRegistered: "Già registrato?",
    yourEmail: "La tua email",
    password: "Password",
    accessEntry: "Accedi",
    checking: "Controllo...",
    forgotPassword: "Hai dimenticato la password?",
    fullName: "Nome completo",
    email: "Email",
    username: "Username",
    address: "Indirizzo",
    addressHelp: "L'indirizzo è richiesto per la consegna.",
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
    copyright: "© 2026 Piattaforma Feud. Tutti i diritti riservati.",
    aboutHost: "Informazioni su {host}",
    instructions: "Istruzioni",
    gameFallback: "Gioco",
    noInstructions: "Nessuna istruzione disponibile per questo gioco.",
    important: "Importante",
    warningBody: "Non chiudere la finestra di gioco finché non hai finito completamente o perderai il tentativo.",
    understandStartAttempt: "Ho capito, avvia tentativo",
    restart: "Riavvia",
    exitGame: "Esci dal gioco",
    exitGameQuestion: "Uscire dal gioco?",
    exitTestBody: "Sei in modalità prova gratuita. Esci ora e acquista un tentativo quando sarai pronto a registrare un punteggio ufficiale.",
    exitRecordedBody: "Sei sicuro di voler uscire? Potresti perdere il tentativo se lasci prima di terminare.",
    yesExit: "Sì, esci",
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
    closedCancelledTitle: "Questo Feud è stato annullato",
    closedEndedTitle: "Questo Feud è terminato",
    closedCancelledBody: "Questo evento è stato annullato dall'host e non accetta più partecipanti.",
    closedEndedBody: "Questo evento è terminato e non accetta più partecipanti.",
    startFeudCta: "Vuoi iniziare un Feud?",
    noticeRegisterBeforePlay: "Registrati qui sotto per partecipare a questo Feud prima di giocare.",
    noticeNeedAttempt: "Devi acquistare un tentativo o guadagnarne uno tramite referral per giocare.",
    noticeMissingUrl: "Al gioco manca un URL giocabile. Contatta il supporto.",
    noticeAttemptPurchased: "Tentativo acquistato! Ora puoi giocare.",
    noticeUseAttemptFailed: "Impossibile usare il tentativo",
    errorPlayerSession: "Sessione giocatore non trovata. Registrati prima.",
    errorRequiredFields: "Compila tutti i campi obbligatori prima di continuare.",
    errorUsernameTaken: "Username già in uso. Scegline un altro.",
    errorRegistrationFailed: "Registrazione non riuscita. Riprova.",
    errorEnterEmail: "Inserisci la tua email.",
    errorEnterPassword: "Inserisci la tua password.",
    errorAccessFailed: "Accesso non riuscito",
    errorResetFailed: "Invio email di reset non riuscito. Riprova.",
  },
  zh: {
    ended: "已结束",
    endsIn: "结束于:",
    officialEvent: "官方活动",
    live: "进行中",
    noVisuals: "暂无图片",
    host: "主办方",
    seeMore: "查看更多",
    verifiedSeller: "已验证卖家",
    theEvent: "活动",
    feudId: "Feud ID",
    entryFee: "参与费",
    topScore: "最高成绩",
    readFullDetails: "查看完整详情",
    next: "下一步",
    itemFallback: "物品",
    enterCompetition: "参加比赛",
    secureEntryHint: "安全参与 • 即时访问",
    activeChallenge: "当前挑战",
    challengeFallback: "挑战",
    challengeDescriptionFallback: "挑战极限，击败时间，赢得奖品。",
    startAttempt: "开始尝试",
    preparing: "准备中...",
    registrationRequired: "需要注册",
    howToPlay: "玩法说明",
    registration: "注册",
    registrationIntro: "确保你在比赛中的位置。所有参赛信息都会经过验证和监控，以保证公平竞争。",
    benefits: [
      { title: "公平竞技已验证", desc: "反作弊监控已启用" },
      { title: "安全交易", desc: "加密支付处理" },
      { title: "全球排名", desc: "实时排行榜更新" },
      { title: "免费注册", desc: "立即注册，无隐藏费用" },
      { title: "无限免费试玩", desc: "可在免费试玩模式下无限练习" },
      { title: "推荐奖励", desc: "邀请好友并在他们首次购买尝试后获得一次免费机会" },
      { title: "1 次免费尝试", desc: "如需申请免费尝试，请发送邮件至 support@feudgames.com，我们将在 48 至 72 小时内回复。" },
    ],
    status: "状态",
    playerDetails: "玩家信息",
    active: "活跃",
    stepOneOfTwo: "第 1 步，共 2 步",
    registerNewPlayer: "注册新玩家",
    alreadyRegistered: "已经注册过？",
    yourEmail: "你的邮箱",
    password: "密码",
    accessEntry: "进入参赛信息",
    checking: "检查中...",
    forgotPassword: "忘记密码？",
    fullName: "姓名",
    email: "邮箱",
    username: "用户名",
    address: "地址",
    addressHelp: "为了配送，需要填写地址。",
    code: "区号",
    phone: "电话",
    areYouBeingReferred: "你是否通过邀请加入？",
    referralPlaceholder: "邀请码（可选）",
    processing: "处理中...",
    register: "注册",
    youAreRegistered: "你已注册",
    welcomeUser: "欢迎，{username}。",
    yourReferralCode: "你的邀请码",
    referralHint: "邀请好友可获得免费尝试",
    attemptsAvailable: "可用尝试次数: {count}",
    yourBestScore: "你的最佳成绩",
    buyAttempt: "购买尝试",
    freeTrial: "免费试玩",
    logOut: "退出登录",
    leaderboard: "排行榜",
    totalEntries: "总参赛数",
    loadingData: "正在加载数据...",
    noEntriesRecorded: "暂无记录",
    rank: "排名",
    playerName: "玩家名",
    time: "时间",
    anonymous: "匿名",
    copyright: "© 2026 Feud Platform. 保留所有权利。",
    aboutHost: "关于 {host}",
    instructions: "说明",
    gameFallback: "游戏",
    noInstructions: "该游戏暂时没有说明。",
    important: "重要",
    warningBody: "在完整结束游戏前不要关闭窗口，否则你可能会失去本次尝试。",
    understandStartAttempt: "我已了解，开始尝试",
    restart: "重新开始",
    exitGame: "退出游戏",
    exitGameQuestion: "要退出游戏吗？",
    exitTestBody: "你当前处于免费试玩模式。现在退出，准备好记录正式成绩时再购买尝试。",
    exitRecordedBody: "确定要退出吗？如果在完成前离开，你可能会失去本次尝试。",
    yesExit: "是，退出",
    cancel: "取消",
    runCompleted: "本轮已完成",
    testRunOnly: "仅试玩 - 成绩不会记录",
    runNotRecorded: "本轮已完成 - 成绩不会记录",
    newBestTime: "新的最佳时间！",
    yourBest: "你的最佳: {time}",
    rankLabel: "排名 #{rank}",
    restartFreeTrial: "重新开始免费试玩",
    exit: "退出",
    useAttempt: "使用尝试",
    ok: "确定",
    resetPassword: "重置密码",
    resetSubtitle: "我们会向你发送重置链接",
    resetSuccess: "请检查你的邮箱以获取密码重置链接。",
    done: "完成",
    emailAddress: "邮箱地址",
    emailPlaceholder: "your@email.com",
    sendResetLink: "发送重置链接",
    sending: "发送中...",
    landingNotice: "完成时间最快的玩家将赢得该物品。立即注册！",
    spamNotice: "请检查垃圾邮件文件夹，以免错过主办方的后续通知。你可能就是赢家。",
    closeNotice: "关闭通知",
    close: "关闭",
    previous: "上一张",
    nextMedia: "下一张",
    goToMedia: "跳转到媒体 {index}",
    thumbnail: "缩略图 {index}",
    closedCancelledTitle: "该 Feud 已取消",
    closedEndedTitle: "该 Feud 已结束",
    closedCancelledBody: "该活动已被主办方取消，不再接受参与者。",
    closedEndedBody: "该活动已结束，不再接受参与者。",
    startFeudCta: "想创建一个 Feud 吗？",
    noticeRegisterBeforePlay: "请先在下方注册，然后再参与此 Feud。",
    noticeNeedAttempt: "你需要购买一次尝试，或通过推荐获得一次尝试后才能开始游戏。",
    noticeMissingUrl: "该游戏缺少可游玩的链接。请联系支持。",
    noticeAttemptPurchased: "尝试已购买！你现在可以开始游戏。",
    noticeUseAttemptFailed: "无法使用尝试",
    errorPlayerSession: "未找到玩家会话。请先注册。",
    errorRequiredFields: "请先填写所有必填项。",
    errorUsernameTaken: "用户名已被占用，请更换。",
    errorRegistrationFailed: "注册失败，请重试。",
    errorEnterEmail: "请输入你的邮箱。",
    errorEnterPassword: "请输入你的密码。",
    errorAccessFailed: "访问失败",
    errorResetFailed: "发送重置邮件失败，请重试。",
  },
  ja: {
    ended: "終了",
    endsIn: "終了まで:",
    officialEvent: "公式イベント",
    live: "ライブ",
    noVisuals: "表示できる画像がありません",
    host: "ホスト",
    seeMore: "もっと見る",
    verifiedSeller: "認証済み販売者",
    theEvent: "イベント",
    feudId: "Feud ID",
    entryFee: "参加費",
    topScore: "トップスコア",
    readFullDetails: "詳細を読む",
    next: "次へ",
    itemFallback: "商品",
    enterCompetition: "競技に参加",
    secureEntryHint: "安全な参加 • 即時アクセス",
    activeChallenge: "進行中のチャレンジ",
    challengeFallback: "チャレンジ",
    challengeDescriptionFallback: "限界に挑め。タイムを破れ。賞品をつかめ。",
    startAttempt: "挑戦を開始",
    preparing: "準備中...",
    registrationRequired: "登録が必要です",
    howToPlay: "遊び方",
    registration: "登録",
    registrationIntro: "競技への参加枠を確保しましょう。すべての参加は公平性のために確認・監視されています。",
    benefits: [
      { title: "公平性を確認", desc: "不正防止監視が有効です" },
      { title: "安全な取引", desc: "暗号化された決済処理" },
      { title: "世界ランキング", desc: "リアルタイムのリーダーボード" },
      { title: "無料登録", desc: "隠れた費用なしで今すぐ登録" },
      { title: "無制限の無料試遊", desc: "無料モードで何度でも練習できます" },
      { title: "紹介報酬", desc: "友達を紹介して無料挑戦を獲得" },
      { title: "無料挑戦 1 回", desc: "無料挑戦を希望する場合は support@feudgames.com に連絡してください。48〜72時間以内に返信します。" },
    ],
    status: "ステータス",
    playerDetails: "プレイヤー情報",
    active: "有効",
    stepOneOfTwo: "ステップ 1 / 2",
    registerNewPlayer: "新しいプレイヤーを登録",
    alreadyRegistered: "すでに登録済みですか？",
    yourEmail: "メールアドレス",
    password: "パスワード",
    accessEntry: "参加情報へアクセス",
    checking: "確認中...",
    forgotPassword: "パスワードをお忘れですか？",
    fullName: "氏名",
    email: "メール",
    username: "ユーザー名",
    address: "住所",
    addressHelp: "配送のため住所が必要です。",
    code: "国番号",
    phone: "電話番号",
    areYouBeingReferred: "紹介を受けていますか？",
    referralPlaceholder: "紹介コード（任意）",
    processing: "処理中...",
    register: "登録する",
    youAreRegistered: "登録済みです",
    welcomeUser: "ようこそ、{username} さん。",
    yourReferralCode: "あなたの紹介コード",
    referralHint: "友達を紹介して無料挑戦を獲得しましょう",
    attemptsAvailable: "利用可能な挑戦数: {count}",
    yourBestScore: "あなたのベストスコア",
    buyAttempt: "挑戦を購入",
    freeTrial: "無料トライアル",
    logOut: "ログアウト",
    leaderboard: "リーダーボード",
    totalEntries: "参加総数",
    loadingData: "データを読み込み中...",
    noEntriesRecorded: "まだ記録がありません",
    rank: "順位",
    playerName: "プレイヤー名",
    time: "タイム",
    anonymous: "匿名",
    copyright: "© 2026 Feud Platform. All rights reserved.",
    aboutHost: "{host} について",
    instructions: "説明",
    gameFallback: "ゲーム",
    noInstructions: "このゲームの説明はまだありません。",
    important: "重要",
    warningBody: "ゲームを完全に終えるまでウィンドウを閉じないでください。閉じると挑戦を失う可能性があります。",
    understandStartAttempt: "理解しました。開始します",
    restart: "再開",
    exitGame: "ゲームを終了",
    exitGameQuestion: "ゲームを終了しますか？",
    exitTestBody: "現在は無料トライアルモードです。公式スコアを記録したいときに挑戦を購入してください。",
    exitRecordedBody: "本当に終了しますか？最後まで完了しないと挑戦を失う可能性があります。",
    yesExit: "はい、終了",
    cancel: "キャンセル",
    runCompleted: "プレイ完了",
    testRunOnly: "テストプレイのみ - スコアは記録されません",
    runNotRecorded: "プレイ完了 - スコアは記録されません",
    newBestTime: "新記録！",
    yourBest: "自己ベスト: {time}",
    rankLabel: "順位 #{rank}",
    restartFreeTrial: "無料トライアルを再開",
    exit: "終了",
    useAttempt: "挑戦を使う",
    ok: "OK",
    resetPassword: "パスワードをリセット",
    resetSubtitle: "リセットリンクを送信します",
    resetSuccess: "パスワードリセット用リンクをメールで確認してください。",
    done: "完了",
    emailAddress: "メールアドレス",
    emailPlaceholder: "your@email.com",
    sendResetLink: "リンクを送信",
    sending: "送信中...",
    landingNotice: "最速タイムのプレイヤーが商品を獲得します。今すぐ登録しましょう！",
    spamNotice: "今後の連絡のため、ホストからのメールが迷惑メールフォルダに入っていないか確認してください。あなたが勝者かもしれません。",
    closeNotice: "通知を閉じる",
    close: "閉じる",
    previous: "前へ",
    nextMedia: "次へ",
    goToMedia: "メディア {index} へ移動",
    thumbnail: "サムネイル {index}",
    closedCancelledTitle: "この Feud はキャンセルされました",
    closedEndedTitle: "この Feud は終了しました",
    closedCancelledBody: "このイベントはホストによりキャンセルされ、参加を受け付けていません。",
    closedEndedBody: "このイベントは終了し、参加を受け付けていません。",
    startFeudCta: "Feud を始めますか？",
    noticeRegisterBeforePlay: "プレイする前に、下のフォームからこの Feud に登録してください。",
    noticeNeedAttempt: "プレイするには挑戦を購入するか、紹介で獲得する必要があります。",
    noticeMissingUrl: "ゲームのプレイ URL がありません。サポートに連絡してください。",
    noticeAttemptPurchased: "挑戦を購入しました。プレイできます。",
    noticeUseAttemptFailed: "挑戦を使用できませんでした",
    errorPlayerSession: "プレイヤーセッションが見つかりません。先に登録してください。",
    errorRequiredFields: "続行する前に必須項目をすべて入力してください。",
    errorUsernameTaken: "そのユーザー名はすでに使用されています。別の名前を選んでください。",
    errorRegistrationFailed: "登録に失敗しました。もう一度お試しください。",
    errorEnterEmail: "メールアドレスを入力してください。",
    errorEnterPassword: "パスワードを入力してください。",
    errorAccessFailed: "アクセスに失敗しました",
    errorResetFailed: "リセットメールを送信できませんでした。もう一度お試しください。",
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
  return (
    <span className="px-3 py-1 rounded bg-white/85 text-neutral-900 text-xs font-bold tracking-widest border border-black/10 ml-4 flex items-center gap-1 shadow-sm">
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
  const [showMessageModal, setShowMessageModal] = useState(false);
  const [messageFormData, setMessageFormData] = useState({ email: "", message: "" });
  const [messageSending, setMessageSending] = useState(false);
  const [messageSendError, setMessageSendError] = useState(null);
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
  const [comments, setComments] = useState([]);
  const [commentsLoading, setCommentsLoading] = useState(false);
  const [commentsError, setCommentsError] = useState(null);
  const [commentDraft, setCommentDraft] = useState("");
  const [commentSubmitting, setCommentSubmitting] = useState(false);
  const [replyDrafts, setReplyDrafts] = useState({});
  const [replySubmittingCommentId, setReplySubmittingCommentId] = useState(null);
  const [expandedReplies, setExpandedReplies] = useState({});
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
          setRegistrationSummary((prev) => ({
            ...(prev || {}),
            player_id: Number(returnedPlayerId),
            name: res.full_name ?? prev?.name ?? "",
            email: res.email ?? prev?.email ?? "",
            username: res.username ?? prev?.username ?? "",
            attempts_available: res.attempts_available ?? ((prev?.attempts_available ?? 0) + 1),
          }));
        } else {
          setRegistrationSummary((prev) => ({
            ...(prev || {}),
            player_id: Number(returnedPlayerId),
            attempts_available: (prev?.attempts_available ?? 0) + 1,
          }));
        }
        setCheckoutOpen(false);
        setPlayNotice(t("noticeAttemptPurchased"));
      } catch (_) {
        if (!cancelled) {
          setRegistrationSummary((prev) => ({
            ...(prev || {}),
            player_id: Number(returnedPlayerId),
            attempts_available: (prev?.attempts_available ?? 0) + 1,
          }));
          setCheckoutOpen(false);
          setPlayNotice(t("noticeAttemptPurchased"));
        }
      }
    })();
    return () => { cancelled = true; };
  }, [feud?.id, t]);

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
      const res = await feudGetTopPlayers(feudRef, { limit: 10 });
      const list = Array.isArray(res) ? res : [];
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

  useEffect(() => {
    return () => {
      if (commentHighlightTimerRef.current) {
        clearTimeout(commentHighlightTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!highlightedCommentIdFromSearch || commentsLoading) return;

    const targetId = String(highlightedCommentIdFromSearch);
    const targetElement = commentItemRefs.current[targetId];

    if (!targetElement) {
      if (comments.length > 0) {
        commentSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      }
      return;
    }

    commentSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    targetElement.scrollIntoView({ behavior: "smooth", block: "center" });
    setHighlightedCommentId(targetId);

    if (commentHighlightTimerRef.current) {
      clearTimeout(commentHighlightTimerRef.current);
    }

    commentHighlightTimerRef.current = setTimeout(() => {
      setHighlightedCommentId(null);
    }, 2600);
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

      if (!isTestPlay) {
        // Submit attempt to backend (which keeps best time automatically)
        const playerId = registrationSummary?.player_id;
        if (playerId && feud?.id) {
          try {
            const submitRes = await feudGamingPlatformFeudFeudIdPlayerPlayerIdAttemptPOST({
              pathParams: { feud_id: feud.id, player_id: playerId },
              data: { time_ms: roundedTime },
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

            fetchLeaderboard(feud?.slug).catch(() => {});
          } catch (_) {
            // Don't block the result modal if submission fails.
            // Keep previous best and mark this run as not recorded.
          }
        }
      }

      const playerRank = leaderboard.findIndex((p) => p.id === registrationSummary?.player_id) + 1;

      // Always close the game overlay once a run is completed.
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
      });
      setShowGameResult(true);
    };

    window.addEventListener("message", handleGameMessage);
    return () => window.removeEventListener("message", handleGameMessage);
  }, [leaderboard, registrationSummary, feud?.id, feud?.slug, bestTimeMs, isTestPlay, fetchLeaderboard]);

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

  const bestEntry = leaderboard.length ? leaderboard[0] : null;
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

  const canReplyAsHost = useMemo(() => {
    if (!user?.id || !feud) return false;
    const feudUserId = typeof feud?.user_id === "object" ? feud?.user_id?.id : feud?.user_id;
    const sellerId = sellerProfile?.id ?? feudUserId;
    return Number(user.id) === Number(sellerId);
  }, [user?.id, feud, sellerProfile?.id]);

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
        const res = await feudGamingPlatformCheckUsernamePOST({ data: { username: desiredUsername } });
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
          referral_code: referralCode || null,
        },
      });
      
      const playerId = playerRes?.id || playerRes?.result?.id || playerRes?.player?.id;
      
      // Registration is free; set summary immediately
      const summary = {
        ...registration,
        referral_code_self: registration.username,
        player_id: playerId,
        attempts_available: 0,
        referrer_code_used: referralCode || null,
        password: undefined,
      };
      loggedOutRef.current = false;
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
    setRegistrationSummary(null);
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
      const res = await fetch(`${process.env.REACT_APP_API_BASE_URL || ''}/feud/${feud?.id}/player/forgot_password`, {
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

  const handleCommentSubmit = useCallback(async (event) => {
    event.preventDefault();
    const message = String(commentDraft || "").trim();

    if (!registrationSummary?.player_id) {
      setCommentsError("Only registered players can post public comments.");
      return;
    }

    if (!message) return;

    setCommentSubmitting(true);
    setCommentsError(null);
    try {
      const response = await feudGamingPlatformFeudFeudIdPlayerPlayerIdCommentsPOST({
        pathParams: {
          feud_id: feud?.id,
          player_id: registrationSummary.player_id,
        },
        data: { message },
      });

      if (response?.status && response?.message) {
        throw new Error(response.message);
      }

      setCommentDraft("");
      await fetchComments();
    } catch (err) {
      setCommentsError(err?.message || "Unable to send your comment.");
    } finally {
      setCommentSubmitting(false);
    }
  }, [commentDraft, feud?.id, registrationSummary?.player_id, fetchComments]);

  const handleHostReplySubmit = useCallback(async (commentId) => {
    const replyMessage = String(replyDrafts[String(commentId)] || "").trim();
    if (!replyMessage || !canReplyAsHost) return;

    setReplySubmittingCommentId(commentId);
    setCommentsError(null);
    try {
      const response = await feudGamingPlatformFeudFeudIdCommentsCommentIdReplyPOST({
        pathParams: {
          feud_id: feud?.id,
          comment_id: commentId,
        },
        data: { message: replyMessage },
      });

      if (response?.status && response?.message) {
        throw new Error(response.message);
      }

      setReplyDrafts((prev) => ({ ...prev, [String(commentId)]: "" }));
      setExpandedReplies((prev) => ({ ...prev, [String(commentId)]: true }));
      await fetchComments();
    } catch (err) {
      setCommentsError(err?.message || "Unable to send host reply.");
    } finally {
      setReplySubmittingCommentId(null);
    }
  }, [replyDrafts, canReplyAsHost, feud?.id, fetchComments]);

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
  const isClosedFeud = feudStatus === "completed" || feudStatus === "cancelled" || feudStatus === "closed";
  if (isClosedFeud) {
    const isCancelled = feudStatus === "cancelled";
    return (
      <div className="min-h-screen flex items-center justify-center bg-white text-neutral-900 px-6 py-10">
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
            <div className="pt-2">
              <a
                href="/"
                className="inline-flex items-center justify-center rounded-lg bg-orange-500 px-4 py-2 text-sm font-semibold text-white shadow-md transition hover:bg-orange-600"
              >
                {t("startFeudCta")}
              </a>
            </div>
          </div>
        </div>
      </div>
    );
  }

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

                {/* Message Host Button */}
                <div className="mt-4 flex justify-center">
                  <motion.button
                    onClick={() => setShowMessageModal(true)}
                    className="group text-orange-500 text-sm font-semibold flex items-center gap-2 hover:text-orange-600 transition-colors py-3 px-1"
                    whileHover="hover"
                    initial="rest"
                  >
                    Message Host
                    <motion.div
                      variants={{
                        rest: { x: 0 },
                        hover: { x: 4 }
                      }}
                      transition={{ duration: 0.3 }}
                    >
                      <ArrowRight size={18} />
                    </motion.div>
                  </motion.button>
                </div>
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
                       onClick={handlePlayNowClick}
                       className="w-full py-5 bg-neutral-900 text-white text-sm font-bold uppercase tracking-[0.15em] hover:bg-neutral-800 transition-colors rounded-sm"
                     >
                       {t("enterCompetition")}
                     </button>
                     <p className="text-center text-[10px] text-neutral-500 mt-4 uppercase tracking-wider">
                       {t("secureEntryHint")}
                     </p>
                   </div>
                 </motion.div>
               </div>
             </div>
          </section>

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

                  <div className="border border-black/10 rounded-sm overflow-x-auto bg-white shadow-sm">
                    {leaderboardLoading ? (
                      <div className="py-20 text-center text-neutral-500 text-sm uppercase tracking-widest">{t("loadingData")}</div>
                    ) : leaderboard.length === 0 ? (
                      <div className="py-20 text-center text-neutral-500 text-sm uppercase tracking-widest">{t("noEntriesRecorded")}</div>
                    ) : (
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="border-b border-black/10 bg-neutral-50">
                            <th className="py-4 px-6 text-[10px] uppercase tracking-widest text-neutral-500 font-medium w-full">{t("playerName")}</th>
                            <th className="py-4 px-6 text-[10px] uppercase tracking-widest text-neutral-500 font-medium text-right">{t("time")}</th>
                          </tr>
                        </thead>
                        <tbody>
                          {[...leaderboard]
                            .sort((left, right) => Number(left?.best_time_ms || 0) - Number(right?.best_time_ms || 0))
                            .slice(0, 5)
                            .map((entry, idx) => (
                            <tr key={entry.id || idx} className="border-b border-black/10 transition-colors">
                              <td className="py-4 px-6 text-sm font-medium text-black">
                                {entry.username || t("anonymous")}
                              </td>
                              <td className="py-4 px-6 text-right">
                                <span
                                  className={`font-mono ${idx === 0 ? "text-2xl text-emerald-600 font-semibold" : "text-sm text-black"}`}
                                >
                                  {formatTimeMs(entry.best_time_ms)}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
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
                      <div className="mx-auto w-12 h-12 rounded-full bg-emerald-500/20 flex items-center justify-center text-emerald-400">
                        <Trophy className="w-6 h-6" />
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
                      <button
                        onClick={handlePlayNowClick}
                        disabled={attemptsAvailable <= 0 || consumingAttempt}
                        className="w-full max-w-xs mx-auto px-8 py-3 text-white text-xs font-bold uppercase tracking-widest transition-all duration-300 disabled:bg-neutral-400 disabled:opacity-50 disabled:cursor-not-allowed disabled:shadow-none bg-orange-500 hover:bg-orange-400 hover:shadow-[0_0_24px_6px_rgba(249,115,22,0.5)] hover:scale-[1.02] active:scale-100"
                      >
                        {consumingAttempt ? t("preparing") : t("startAttempt")}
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

          <section id="ask-host" ref={commentSectionRef} className="relative z-10 w-full pb-24 lg:pb-32 bg-[#f7f7f4]">
            <div className="max-w-6xl mx-auto px-6">
              <div className="rounded-sm border border-black/10 bg-white p-6 shadow-sm sm:p-8 lg:p-10">
                <div className="flex flex-col gap-3 border-b border-black/10 pb-6 sm:flex-row sm:items-end sm:justify-between">
                  <div>
                    <h3 className="text-3xl font-light text-neutral-900">Ask the Host</h3>
                    <p className="mt-2 max-w-2xl text-sm text-neutral-500">
                      Public questions from registered players appear here. Everyone can read them, and only the authenticated host of this Feud can reply.
                    </p>
                  </div>
                  <div className="text-[10px] uppercase tracking-widest text-neutral-400">
                    {comments.length} public comment{comments.length === 1 ? "" : "s"}
                  </div>
                </div>

                <div className="mt-8 space-y-8">
                  {registrationSummary ? (
                    <form onSubmit={handleCommentSubmit} className="space-y-4 rounded-sm border border-black/10 bg-neutral-50 p-4 sm:p-5">
                      <div className="text-[10px] font-bold uppercase tracking-widest text-neutral-500">
                        Ask publicly as {registrationSummary.username || registrationSummary.full_name || "player"}
                      </div>
                      <textarea
                        value={commentDraft}
                        onChange={(event) => setCommentDraft(event.target.value)}
                        rows="4"
                        placeholder="Write your public question to the host..."
                        className="w-full resize-none border border-black/15 bg-white p-4 text-sm text-neutral-900 outline-none transition-colors focus:border-neutral-500"
                      />
                      <div className="flex items-center justify-between gap-4">
                        <p className="text-xs text-neutral-500">
                          Your message will be visible to every visitor on this page.
                        </p>
                        <button
                          type="submit"
                          disabled={commentSubmitting || !commentDraft.trim()}
                          className="px-5 py-3 bg-neutral-900 text-white text-xs font-bold uppercase tracking-widest transition-colors hover:bg-neutral-800 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          {commentSubmitting ? "Sending..." : "Send Comment"}
                        </button>
                      </div>
                    </form>
                  ) : (
                    <div className="rounded-sm border border-dashed border-black/15 bg-neutral-50 px-5 py-4 text-sm text-neutral-500">
                      Register as a player on this Feud to post a public question to the host.
                    </div>
                  )}

                  {commentsError && (
                    <div className="rounded-sm border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                      {commentsError}
                    </div>
                  )}

                  <div className="space-y-4">
                    {commentsLoading ? (
                      <div className="rounded-sm border border-black/10 px-6 py-12 text-center text-sm uppercase tracking-widest text-neutral-400">
                        Loading comments...
                      </div>
                    ) : comments.length === 0 ? (
                      <div className="rounded-sm border border-black/10 px-6 py-12 text-center text-sm text-neutral-500">
                        No public questions yet. Be the first registered player to ask the host something.
                      </div>
                    ) : (
                      comments.map((comment) => {
                        const commentId = String(comment?.id ?? "");
                        const hasReply = String(comment?.host_reply_message || "").trim() !== "";
                        const isReplyOpen = Boolean(expandedReplies[commentId]);
                        const isHighlighted = highlightedCommentId === commentId;

                        return (
                          <article
                            key={commentId || `${comment?.feud_player_id}-${comment?.created_at}`}
                            ref={(element) => {
                              if (element && commentId) {
                                commentItemRefs.current[commentId] = element;
                              }
                            }}
                            className={`rounded-sm border px-5 py-5 transition-all duration-300 ${
                              isHighlighted
                                ? "border-orange-400 bg-orange-50 shadow-[0_0_0_1px_rgba(249,115,22,0.28)]"
                                : "border-black/10 bg-white"
                            }`}
                          >
                            <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                              <div className="min-w-0 flex-1">
                                <div className="text-sm font-semibold text-neutral-900">
                                  {comment?.player_username_snapshot || "Player"}: <span className="font-normal text-neutral-700">{comment?.message}</span>
                                </div>
                              </div>
                              <div className="text-[10px] uppercase tracking-widest text-neutral-400">
                                {comment?.created_at ? new Date(comment.created_at).toLocaleString() : ""}
                              </div>
                            </div>

                            {hasReply && (
                              <div className="mt-4">
                                <button
                                  type="button"
                                  onClick={() => setExpandedReplies((prev) => ({ ...prev, [commentId]: !prev[commentId] }))}
                                  className="text-[10px] font-bold uppercase tracking-widest text-orange-600 transition-colors hover:text-orange-500"
                                >
                                  {isReplyOpen ? "Hide host reply" : "See host's reply"}
                                </button>

                                {isReplyOpen && (
                                  <div className="mt-3 rounded-sm border border-orange-100 bg-orange-50 px-4 py-3 text-sm text-neutral-700">
                                    <span className="font-semibold text-orange-700">
                                      @{String(comment?.host_username_snapshot || sellerProfile?.username || "host").replace(/^@/, "")}
                                    </span>
                                    : <em>{comment?.host_reply_message}</em>
                                  </div>
                                )}
                              </div>
                            )}

                            {canReplyAsHost && !hasReply && (
                              <div className="mt-4 rounded-sm border border-black/10 bg-neutral-50 p-4">
                                <label className="block text-[10px] font-bold uppercase tracking-widest text-neutral-500 mb-2">
                                  Host reply
                                </label>
                                <textarea
                                  value={replyDrafts[commentId] || ""}
                                  onChange={(event) => setReplyDrafts((prev) => ({ ...prev, [commentId]: event.target.value }))}
                                  rows="3"
                                  placeholder="Write your public reply..."
                                  className="w-full resize-none border border-black/15 bg-white p-3 text-sm text-neutral-900 outline-none transition-colors focus:border-neutral-500"
                                />
                                <div className="mt-3 flex justify-end">
                                  <button
                                    type="button"
                                    onClick={() => handleHostReplySubmit(comment.id)}
                                    disabled={replySubmittingCommentId === comment.id || !String(replyDrafts[commentId] || "").trim()}
                                    className="px-4 py-2 bg-neutral-900 text-white text-[10px] font-bold uppercase tracking-widest transition-colors hover:bg-neutral-800 disabled:cursor-not-allowed disabled:opacity-50"
                                  >
                                    {replySubmittingCommentId === comment.id ? "Replying..." : "Reply as host"}
                                  </button>
                                </div>
                              </div>
                            )}
                          </article>
                        );
                      })
                    )}
                  </div>
                </div>
              </div>
            </div>
          </section>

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
        {showMessageModal && (
          <div 
             className="fixed inset-0 z-[100] flex items-center justify-center bg-black/90 px-6 backdrop-blur-sm" 
             onClick={() => setShowMessageModal(false)}
          >
             <motion.div 
               initial={{ opacity: 0, scale: 0.95 }}
               animate={{ opacity: 1, scale: 1 }}
               exit={{ opacity: 0, scale: 0.95 }}
               className="bg-white p-8 sm:p-12 max-w-2xl w-full border border-black/10 relative shadow-2xl" 
               onClick={e => e.stopPropagation()}
             >
                <button 
                   onClick={() => {
                     setShowMessageModal(false);
                     setMessageSendError(null);
                   }}
                   className="absolute top-6 right-6 text-neutral-500 hover:text-neutral-900 transition-colors"
                >
                   <X className="w-6 h-6" />
                </button>
                <h3 className="text-2xl font-light text-neutral-900 mb-2 uppercase tracking-wide">Message Host</h3>
                <p className="text-neutral-600 text-sm mb-6">Send a message to {sellerProfile?.username || "the host"} about this FEUD</p>
                
                {messageSendError && (
                  <div className="mb-4 p-3 bg-red-100 border border-red-300 rounded-sm text-red-700 text-sm">
                    {messageSendError}
                  </div>
                )}
                
                <form className="space-y-4">
                  <div>
                    <label className="block text-[10px] uppercase tracking-widest text-neutral-500 mb-2">Your Email</label>
                    <input
                      type="email"
                      value={messageFormData.email}
                      onChange={(e) => setMessageFormData(prev => ({ ...prev, email: e.target.value }))}
                      placeholder="your@email.com"
                      className="w-full px-4 py-3 border border-black/10 rounded-sm font-light text-neutral-900 placeholder-neutral-400 focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                    />
                  </div>
                  
                  <div>
                    <label className="block text-[10px] uppercase tracking-widest text-neutral-500 mb-2">Message</label>
                    <textarea
                      value={messageFormData.message}
                      onChange={(e) => setMessageFormData(prev => ({ ...prev, message: e.target.value }))}
                      placeholder="Write your message here..."
                      rows="6"
                      className="w-full px-4 py-3 border border-black/10 rounded-sm font-light text-neutral-900 placeholder-neutral-400 focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent resize-none"
                    />
                  </div>
                  
                  <div className="flex gap-3 pt-4">
                    <button
                      type="button"
                      onClick={() => {
                        setShowMessageModal(false);
                        setMessageSendError(null);
                      }}
                      className="flex-1 px-6 py-3 border border-black/20 text-neutral-900 text-xs font-bold uppercase tracking-widest hover:bg-black/5 transition-colors rounded-sm"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        if (!messageFormData.message.trim()) {
                          setMessageSendError("Message cannot be empty");
                          return;
                        }

                        setMessageSending(true);
                        setMessageSendError(null);

                        try {
                          const response = await emailMessageFeudHostPOST({
                            data: {
                              feud_id: feud?.id,
                              message: messageFormData.message,
                            }
                          });

                          if (response?.ok) {
                            setShowMessageModal(false);
                            setMessageFormData({ email: "", message: "" });
                          } else {
                            setMessageSendError(response?.message || "Failed to send message");
                          }
                        } catch (error) {
                          setMessageSendError(error?.message || "An error occurred while sending the message");
                        } finally {
                          setMessageSending(false);
                        }
                      }}
                      disabled={messageSending}
                      className="flex-1 px-6 py-3 bg-orange-500 text-white text-xs font-bold uppercase tracking-widest hover:bg-orange-600 transition-colors rounded-sm disabled:bg-orange-300 disabled:cursor-not-allowed"
                    >
                      {messageSending ? "Sending..." : "Send Message"}
                    </button>
                  </div>
                </form>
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
                  {t("runNotRecorded")}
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
                     {/* 1. Restart Free Trial — orange primary */}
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
        {showLandingNotice && (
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
        {showSpamNotice && (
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

import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, PlusCircle, X } from 'lucide-react';
import { useNavigate, useParams, useLocation } from 'react-router-dom';
import { ErrorAlert } from '../components/ErrorAlert';
import { Loading } from '../components/Loading';
import { StarRatingDisplay } from '../components/StarRating';
import { PrizeIncludesInput } from '../components/PrizeIncludesInput';
import { CountryRestrictionPicker } from '../components/CountryRestrictionPicker';
import { feudCreate, feudGetById, feudUpdate, gameLibraryList, uploadFile } from '../api/feudMarketplaceService';
import { useAuth } from '../hooks/useAuth';
import resolveImageUrl from '../lib/resolveImageUrl';
import { SHIPS_FROM_COUNTRIES } from '../constants/shipsFromCountries';
import { ITEM_CATEGORIES } from '../constants/itemCategories';
import {
  createRequiredSpecifics,
  getRequiredSpecificKey,
  getRequiredSpecificMeta,
  REQUIRED_ITEM_SPECIFICS,
} from '../constants/requiredItemSpecifics';
import { clearQuickStartDraft, readQuickStartDraft } from '../lib/feudDraft';
import {
  Stepper,
  StepperDescription,
  StepperIndicator,
  StepperItem,
  StepperNav,
  StepperSeparator,
  StepperTitle,
  StepperTrigger,
} from '../components/ui/stepper';

const FEUD_MAX_DURATION_DAYS = 60;
const FEUD_MAX_DURATION_MS = FEUD_MAX_DURATION_DAYS * 24 * 60 * 60 * 1000;
const FEUD_MIN_DURATION_HOURS = 72;
const FEUD_MIN_DURATION_MS = FEUD_MIN_DURATION_HOURS * 60 * 60 * 1000;
const FEUD_MIN_WINNERS = 1;
const FEUD_MAX_WINNERS = 10;

// Only games that sell boosts (individually or as a combo) can host a feud.
const gameHasBoosts = (game) => Boolean(game?.boosts?.length > 0 || game?.boost_combo);

// Boost prices come from the API in minor units, per the boost_type schema.
const formatBoostPrice = (cents, currency) => {
  const amount = Number(cents);
  if (!Number.isFinite(amount)) return '--';
  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: (currency || 'usd').toUpperCase(),
    }).format(amount / 100);
  } catch (_) {
    return `$${(amount / 100).toFixed(2)}`;
  }
};

const clampWinnersCount = (value) => {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return FEUD_MIN_WINNERS;
  return Math.min(FEUD_MAX_WINNERS, Math.max(FEUD_MIN_WINNERS, Math.round(parsed)));
};

const buildEndTimestamp = (dateValue) => {
  if (!dateValue) return null;
  return new Date(dateValue);
};

const toDateTimeInputValue = (dateValue) => {
  if (!(dateValue instanceof Date) || Number.isNaN(dateValue.getTime())) return '';
  return dateValue.toISOString().slice(0, 16);
};

const getMaxEndTime = (startAt) => {
  if (!(startAt instanceof Date) || Number.isNaN(startAt.getTime())) return null;
  return new Date(startAt.getTime() + FEUD_MAX_DURATION_MS);
};

const getMinEndTime = (startAt) => {
  if (!(startAt instanceof Date) || Number.isNaN(startAt.getTime())) return null;
  return new Date(startAt.getTime() + FEUD_MIN_DURATION_MS);
};

const VIDEO_EXTENSION = /\.(mp4|m4v|mov|webm|ogv|3gp)(?:[?#]|$)/i;
// Uploads carry a full MIME ("video/quicktime") in `type` or `mime`, or just
// the kind ("video"); the file extension is the last resort.
function isVideoAttachment(attachment) {
  if (!attachment) return false;
  const kinds = [attachment.type, attachment.mime].map((v) => String(v || '').toLowerCase());
  if (kinds.some((k) => k === 'video' || k.startsWith('video/'))) return true;
  if (kinds.some((k) => k.startsWith('image/') || k === 'image')) return false;
  const name = [attachment.name, attachment.path, attachment.url].find((v) => typeof v === 'string' && v);
  return Boolean(name && VIDEO_EXTENSION.test(name));
}

function resolveVideoUrl(urlOrObj) {
  if (typeof urlOrObj === 'string') return urlOrObj;
  if (urlOrObj?.path) return resolveImageUrl(urlOrObj);
  if (urlOrObj?.url) return urlOrObj.url;
  return null;
}

const normalizeDescription = (value = '') =>
  value
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>/gi, '\n')
    .replace(/<[^>]*>/g, '')
    .replace(/&nbsp;/g, ' ')
    .trim();

const resolveRecordedAttemptCount = (feud) => {
  if (!feud || typeof feud !== 'object') return 0;
  const candidates = [
    feud.attempts_count,
    feud.recorded_attempts_count,
    feud.feud_attempts_count,
  ];
  for (const candidate of candidates) {
    const parsed = Number(candidate);
    if (Number.isFinite(parsed) && parsed >= 0) return parsed;
  }
  if (feud.has_recorded_attempts === true) return 1;
  return 0;
};

const normalizeAttachment = (attachment) => {
  if (!attachment || typeof attachment !== 'object') return null;
  const next = { ...attachment };
  if (next.size != null) {
    const rawSize = String(next.size).replace(/,/g, '').trim();
    const sizeValue = Number(rawSize);
    next.size = Number.isFinite(sizeValue) ? sizeValue : 0;
  }
  return next;
};

const ITEM_CATEGORIES_NORMALIZED = ITEM_CATEGORIES.map((category) => category.toLowerCase());
const SHIPS_FROM_COUNTRIES_NORMALIZED = SHIPS_FROM_COUNTRIES.map((country) => country.toLowerCase());

const isAllowedCategory = (value = '') =>
  ITEM_CATEGORIES_NORMALIZED.includes(String(value).trim().toLowerCase());
const isAllowedShipsFromCountry = (value = '') =>
  SHIPS_FROM_COUNTRIES_NORMALIZED.includes(String(value).trim().toLowerCase());

// The stored "Includes" list as plain trimmed strings ([] when missing).
const normalizePrizeIncludes = (value) =>
  (Array.isArray(value) ? value : [])
    .map((entry) => String(entry ?? '').trim())
    .filter(Boolean);

// "1st", "2nd", "3rd", "4th"... for a winning place.
const placeOrdinal = (place) => {
  const tens = place % 100;
  if (tens >= 11 && tens <= 13) return `${place}th`;
  const suffix = { 1: 'st', 2: 'nd', 3: 'rd' }[place % 10] || 'th';
  return `${place}${suffix}`;
};

// Exactly `count` lists, one per winning place, keeping what's already typed.
const resizeIncludesByPlace = (places, count) =>
  Array.from({ length: count }, (_, index) => places[index] ?? []);

// One "Includes" list per winning place, 1st first. Feuds from before
// per-place lists only stored one list, which every winner was shown, so
// each place starts from that list.
const normalizeIncludesByPlace = (data, count) => {
  const stored = Array.isArray(data?.prize_includes_by_place)
    ? data.prize_includes_by_place.map(normalizePrizeIncludes)
    : [];
  if (stored.some((list) => list.length > 0)) return resizeIncludesByPlace(stored, count);
  const legacy = normalizePrizeIncludes(data?.prize_includes);
  return Array.from({ length: count }, () => [...legacy]);
};

const normalizeSpecificsForForm = (specifics) => {
  const raw = Array.isArray(specifics) ? specifics : [];
  const requiredRowsByKey = {};
  const optionalRows = [];
  raw.forEach((item, index) => {
    const row = {
      id: item?.id ?? index + 1,
      label: item?.label ?? '',
      value: item?.value ?? '',
    };
    const key = getRequiredSpecificKey(row.label);
    if (!key) {
      optionalRows.push(row);
      return;
    }
    const requiredMeta = REQUIRED_ITEM_SPECIFICS.find((spec) => spec.key === key);
    if (!requiredMeta) {
      optionalRows.push(row);
      return;
    }
    const existing = requiredRowsByKey[key];
    if (!existing) {
      requiredRowsByKey[key] = { ...row, label: requiredMeta.label };
      return;
    }
    const existingValue = String(existing.value ?? '').trim();
    const candidateValue = String(row.value ?? '').trim();
    if (!existingValue && candidateValue) {
      existing.value = row.value ?? '';
    }
  });
  const rows = REQUIRED_ITEM_SPECIFICS.map((required) => {
    const existing = requiredRowsByKey[required.key];
    if (existing) return { ...existing, label: required.label };
    return { id: 0, label: required.label, value: '' };
  });
  rows.push(...optionalRows);

  let nextId = 1;
  rows.forEach((row) => {
    const parsed = Number(row.id);
    if (Number.isFinite(parsed) && parsed > 0) {
      nextId = Math.max(nextId, parsed + 1);
      row.id = parsed;
      return;
    }
    row.id = nextId;
    nextId += 1;
  });

  rows.forEach((row) => {
    const key = getRequiredSpecificKey(row.label);
    if (key === 'category' && !isAllowedCategory(row.value)) {
      row.value = '';
    }
    if (key === 'ships_from_country' && !isAllowedShipsFromCountry(row.value)) {
      row.value = '';
    }
  });

  return {
    rows: rows.length ? rows : createRequiredSpecifics(),
    nextId: Math.max(1, nextId - 1),
  };
};

export default function CreateFeud() {
  const { user } = useAuth();
  const { feudId } = useParams();
  const isEditing = Boolean(feudId);
  const navigate = useNavigate();
  const location = useLocation();
  const cloneFrom = location.state?.cloneFrom || null;
  const imageInputRef = useRef(null);
  const videoInputRef = useRef(null);
  const itemSpecificIdRef = useRef(REQUIRED_ITEM_SPECIFICS.length);

  const [saving, setSaving] = useState(false);
  const [games, setGames] = useState([]);
  // Game ids whose Boost catalogue is expanded. A Set rather than a single id so
  // two games' catalogues can be compared side by side while picking.
  const [openBoostGameIds, setOpenBoostGameIds] = useState(() => new Set());

  const toggleBoosts = (gameId) => {
    setOpenBoostGameIds((prev) => {
      const next = new Set(prev);
      if (next.has(gameId)) next.delete(gameId);
      else next.add(gameId);
      return next;
    });
  };
  const [loadingGames, setLoadingGames] = useState(true);
  const [loadingFeud, setLoadingFeud] = useState(false);
  const [recordedAttemptsCount, setRecordedAttemptsCount] = useState(0);
  const [error, setError] = useState(null);
  const [step, setStep] = useState(0);
  const [acceptedTerms, setAcceptedTerms] = useState(false);

  // Step 0: Listing
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [itemSpecifics, setItemSpecifics] = useState(createRequiredSpecifics);
  // What each winning place gets, 1st first, one entry per item. Every
  // place needs at least one entry.
  const [prizeIncludesByPlace, setPrizeIncludesByPlace] = useState([[]]);
  const [imageFiles, setImageFiles] = useState([]);
  const [videoFiles, setVideoFiles] = useState([]);
  const [existingMedia, setExistingMedia] = useState([]);
  const [imagePreviews, setImagePreviews] = useState([]);
  const [videoPreviews, setVideoPreviews] = useState([]);

  // Step 1: Game selection
  const [gameId, setGameId] = useState('');

  // Step 2: Schedule
  const [startDateAnchor, setStartDateAnchor] = useState(() => new Date());
  const [endDate, setEndDate] = useState('');
  const [initialEndDate, setInitialEndDate] = useState('');
  const [isPrivateFeud, setIsPrivateFeud] = useState(false);
  // Countries the feud is open to, as ISO codes. Empty means everywhere.
  const [allowedCountries, setAllowedCountries] = useState([]);
  const [winnersCount, setWinnersCount] = useState(FEUD_MIN_WINNERS);

  // One "Includes" list per winner: changing the count adds or drops places,
  // keeping what was already typed for the rest.
  useEffect(() => {
    setPrizeIncludesByPlace((prev) =>
      prev.length === winnersCount ? prev : resizeIncludesByPlace(prev, winnersCount)
    );
  }, [winnersCount]);

  // Step 3: (Template selection removed)


  useEffect(() => {
    let cancelled = false;
    async function loadGames() {
      setLoadingGames(true);
      setError(null);
      try {
        const res = await gameLibraryList({ page: 1, per_page: 100, include_stats: true });
        const list = Array.isArray(res) ? res : res?.items ?? [];
        if (!cancelled) setGames(list);
      } catch (e) {
        if (!cancelled) setError(e);
      } finally {
        if (!cancelled) setLoadingGames(false);
      }
    }
    loadGames();
    return () => {
      cancelled = true;
    };
  }, []);

  // Prefill form when cloning an existing feud (create new with same data)
  useEffect(() => {
    if (isEditing) return;
    if (!cloneFrom) return;
    setRecordedAttemptsCount(0);
    const data = cloneFrom;
    const startAnchor = new Date();
    const maxAllowedEnd = getMaxEndTime(startAnchor);
    setTitle(data?.title ?? '');
    setDescription(normalizeDescription(data?.description ?? ''));
    setGameId(data?.game_id ? String(data.game_id) : '');
    const parsedEndRaw = data?.end_time ? new Date(data.end_time) : null;
    const parsedEnd =
      parsedEndRaw && !Number.isNaN(parsedEndRaw.getTime()) ? parsedEndRaw : null;
    const constrainedEnd =
      parsedEnd && maxAllowedEnd && parsedEnd > maxAllowedEnd ? maxAllowedEnd : parsedEnd;
    const endValue = toDateTimeInputValue(constrainedEnd);
    setStartDateAnchor(startAnchor);
    setEndDate(endValue);
    setInitialEndDate('');

    const specifics = Array.isArray(data?.item_specifics) ? data.item_specifics : [];
    const normalizedSpecifics = normalizeSpecificsForForm(specifics);
    setItemSpecifics(normalizedSpecifics.rows);
    itemSpecificIdRef.current = normalizedSpecifics.nextId;
    const clonedWinners = clampWinnersCount(data?.winners_count ?? FEUD_MIN_WINNERS);
    setPrizeIncludesByPlace(normalizeIncludesByPlace(data, clonedWinners));

    const media = Array.isArray(data?.item_media) ? data.item_media : [];
    setExistingMedia(media.map(normalizeAttachment).filter(Boolean));
    setImageFiles([]);
    setVideoFiles([]);
    setIsPrivateFeud(false);
    setAllowedCountries(Array.isArray(data?.allowed_countries) ? data.allowed_countries : []);
    setWinnersCount(clonedWinners);
    
    setStep(0);
  }, [cloneFrom, isEditing]);

  // Pick up the listing a visitor started from the marketplace quick-start teaser.
  // The draft is consumed once so a later visit to /create starts clean.
  useEffect(() => {
    if (isEditing || cloneFrom) return;
    const draft = readQuickStartDraft();
    if (!draft) return;
    clearQuickStartDraft();

    if (draft.title) setTitle(draft.title);
    if (draft.description) setDescription(draft.description);

    const normalizedSpecifics = normalizeSpecificsForForm(draft.itemSpecifics);
    setItemSpecifics(normalizedSpecifics.rows);
    itemSpecificIdRef.current = normalizedSpecifics.nextId;

    if (draft.imageFiles.length > 0) setImageFiles(draft.imageFiles);
    setStep(0);
  }, [cloneFrom, isEditing]);

  useEffect(() => {
    if (!isEditing) return;
    let cancelled = false;
    async function loadFeud() {
      setLoadingFeud(true);
      setError(null);
      try {
        const data = await feudGetById(feudId);
        if (cancelled) return;
        setRecordedAttemptsCount(resolveRecordedAttemptCount(data));
        setTitle(data?.title ?? '');
        setDescription(normalizeDescription(data?.description ?? ''));
        setGameId(data?.game_id ? String(data.game_id) : '');
        const parsedStartRaw = data?.start_time ? new Date(data.start_time) : null;
        const parsedStart =
          parsedStartRaw && !Number.isNaN(parsedStartRaw.getTime()) ? parsedStartRaw : new Date();
        const parsedEndRaw = data?.end_time ? new Date(data.end_time) : null;
        const parsedEnd =
          parsedEndRaw && !Number.isNaN(parsedEndRaw.getTime()) ? parsedEndRaw : null;
        const endValue = toDateTimeInputValue(parsedEnd);
        setStartDateAnchor(parsedStart);
        setEndDate(endValue);
        setInitialEndDate(endValue);
        setIsPrivateFeud(Boolean(data?.is_private));
        setAllowedCountries(Array.isArray(data?.allowed_countries) ? data.allowed_countries : []);
        const loadedWinners = clampWinnersCount(data?.winners_count ?? FEUD_MIN_WINNERS);
        setWinnersCount(loadedWinners);
        setImageFiles([]);
        setVideoFiles([]);

        const specifics = Array.isArray(data?.item_specifics) ? data.item_specifics : [];
        const normalizedSpecifics = normalizeSpecificsForForm(specifics);
        setItemSpecifics(normalizedSpecifics.rows);
        itemSpecificIdRef.current = normalizedSpecifics.nextId;
        setPrizeIncludesByPlace(normalizeIncludesByPlace(data, loadedWinners));

        const media = Array.isArray(data?.item_media) ? data.item_media : [];
        setExistingMedia(media.map(normalizeAttachment).filter(Boolean));

        setStep(0);
      } catch (e) {
        if (!cancelled) setError(e);
      } finally {
        if (!cancelled) setLoadingFeud(false);
      }
    }
    loadFeud();
    return () => {
      cancelled = true;
    };
  }, [feudId, isEditing]);

  useEffect(() => {
    if (!isEditing) {
      setRecordedAttemptsCount(0);
    }
  }, [isEditing]);

  const hasRecordedAttempts = recordedAttemptsCount > 0;
  const lockGameSelection = isEditing && hasRecordedAttempts;

  const steps = useMemo(() => {
    const nextSteps = [{ id: 1, label: 'Listing', description: 'Prize details + media' }];
    if (!lockGameSelection) {
      nextSteps.push({ id: 2, label: 'Game selection', description: 'Choose a game' });
    }
    nextSteps.push({ id: 3, label: 'Schedule', description: 'Set timing' });
    return nextSteps;
  }, [lockGameSelection]);

  const gameStepIndex = lockGameSelection ? -1 : 1;
  const scheduleStepIndex = lockGameSelection ? 1 : 2;

  const descriptionText = useMemo(() => normalizeDescription(description), [description]);

  const validItemSpecifics = useMemo(() => {
    const hasAllRequired = REQUIRED_ITEM_SPECIFICS.every((required) =>
      itemSpecifics.some(
        (item) =>
          getRequiredSpecificKey(item.label) === required.key &&
          item.value.trim() !== '' &&
          (required.key !== 'category' || isAllowedCategory(item.value)) &&
          (required.key !== 'ships_from_country' || isAllowedShipsFromCountry(item.value))
      )
    );
    const allRowsComplete =
      itemSpecifics.length > 0 && itemSpecifics.every((item) => item.label.trim() && item.value.trim());
    return hasAllRequired && allRowsComplete;
  }, [itemSpecifics]);

  const existingImageEntries = useMemo(() => {
    return existingMedia
      .map((item, index) => ({ item, index }))
      .filter(({ item }) => !isVideoAttachment(item));
  }, [existingMedia]);

  const existingVideoEntries = useMemo(() => {
    return existingMedia
      .map((item, index) => ({ item, index }))
      .filter(({ item }) => isVideoAttachment(item));
  }, [existingMedia]);

  // At least one piece of media is required: a photo or a video, either will do.
  const totalMedia = useMemo(
    () => imageFiles.length + existingImageEntries.length + videoFiles.length + existingVideoEntries.length,
    [imageFiles.length, existingImageEntries.length, videoFiles.length, existingVideoEntries.length]
  );

  // Every winning place lists at least one thing it gets.
  const everyPlaceHasIncludes = useMemo(
    () => resizeIncludesByPlace(prizeIncludesByPlace, winnersCount).every((list) => list.length > 0),
    [prizeIncludesByPlace, winnersCount]
  );

  const canProceedListing = useMemo(() => {
    return title.trim() && descriptionText && validItemSpecifics && everyPlaceHasIncludes && totalMedia > 0;
  }, [title, descriptionText, validItemSpecifics, everyPlaceHasIncludes, totalMedia]);

  const canProceedGame = useMemo(() => {
    if (!gameId) return false;
    const game = games.find((g) => String(g.id) === String(gameId));
    // Games may still be loading; the Choose buttons already block boost-less games.
    return !game || gameHasBoosts(game);
  }, [gameId, games]);

  const maxEndTime = isEditing ? getMaxEndTime(startDateAnchor) : getMaxEndTime(new Date());
  const minEndTime = isEditing ? getMinEndTime(startDateAnchor) : getMinEndTime(new Date());
  const maxEndTimeLabel = useMemo(
    () => (maxEndTime && !Number.isNaN(maxEndTime.getTime()) ? maxEndTime.toLocaleString() : null),
    [maxEndTime]
  );
  const minEndTimeInputValue = useMemo(
    () => (minEndTime && !Number.isNaN(minEndTime.getTime()) ? toDateTimeInputValue(minEndTime) : ''),
    [minEndTime]
  );
  const startTimeLabel = useMemo(() => {
    if (!isEditing) return 'Starts now';
    if (!(startDateAnchor instanceof Date) || Number.isNaN(startDateAnchor.getTime())) return 'Starts now';
    return startDateAnchor.toLocaleString();
  }, [isEditing, startDateAnchor]);
  const endTimeLimitLabel = useMemo(() => {
    if (!maxEndTimeLabel) return `End time must be within ${FEUD_MAX_DURATION_DAYS} days of start time.`;
    return `End time must be within ${FEUD_MAX_DURATION_DAYS} days of start time (latest: ${maxEndTimeLabel}).`;
  }, [maxEndTimeLabel]);
  const isEndTimeEdited = useMemo(() => !isEditing || endDate !== initialEndDate, [endDate, initialEndDate, isEditing]);
  const isEndTimeWithinCap = useMemo(() => {
    if (!isEndTimeEdited) return true;
    if (!endDate) return false;
    const endTimestamp = buildEndTimestamp(endDate);
    if (!endTimestamp || Number.isNaN(endTimestamp.getTime())) return false;
    if (!maxEndTime || Number.isNaN(maxEndTime.getTime())) return true;
    return endTimestamp <= maxEndTime;
  }, [endDate, isEndTimeEdited, maxEndTime]);
  const isEndTimeAboveMin = useMemo(() => {
    if (!endDate) return false;
    const endTimestamp = buildEndTimestamp(endDate);
    if (!endTimestamp || Number.isNaN(endTimestamp.getTime())) return false;
    if (!minEndTime || Number.isNaN(minEndTime.getTime())) return true;
    return endTimestamp >= minEndTime;
  }, [endDate, minEndTime]);
  const showEndTimeCapError = useMemo(
    () => Boolean(endDate) && isEndTimeEdited && !isEndTimeWithinCap,
    [endDate, isEndTimeEdited, isEndTimeWithinCap]
  );
  const showEndTimeMinError = useMemo(
    () => Boolean(endDate) && !isEndTimeAboveMin,
    [endDate, isEndTimeAboveMin]
  );

  const canProceedSchedule = useMemo(() => {
    return Boolean(endDate) && acceptedTerms && isEndTimeWithinCap && isEndTimeAboveMin;
  }, [acceptedTerms, endDate, isEndTimeAboveMin, isEndTimeWithinCap]);

  const maxStepAllowed = useMemo(() => {
    if (!canProceedListing) return 1;
    if (lockGameSelection) return 2;
    if (!canProceedGame) return 1;
    if (!canProceedSchedule) return 2;
    return 3;
  }, [canProceedGame, canProceedListing, canProceedSchedule, lockGameSelection]);

  const canSubmit = useMemo(() => {
    return Boolean(endDate) && acceptedTerms && isEndTimeWithinCap && !saving;
  }, [acceptedTerms, endDate, isEndTimeWithinCap, saving]);

  const handleImageFiles = (event) => {
    const next = Array.from(event.target.files || []);
    setImageFiles((prev) => [...prev, ...next]);
    event.target.value = '';
  };

  const handleVideoFiles = (event) => {
    const next = Array.from(event.target.files || []);
    setVideoFiles((prev) => [...prev, ...next]);
    event.target.value = '';
  };

  useEffect(() => {
    const previews = imageFiles.map((file) => ({
      file,
      url: URL.createObjectURL(file),
    }));
    setImagePreviews(previews);
    return () => {
      previews.forEach((preview) => URL.revokeObjectURL(preview.url));
    };
  }, [imageFiles]);

  useEffect(() => {
    const previews = videoFiles.map((file) => ({
      file,
      url: URL.createObjectURL(file),
    }));
    setVideoPreviews(previews);
    return () => {
      previews.forEach((preview) => URL.revokeObjectURL(preview.url));
    };
  }, [videoFiles]);

  const removeImage = (index) => {
    setImageFiles((prev) => prev.filter((_, idx) => idx !== index));
  };

  const removeVideo = (index) => {
    setVideoFiles((prev) => prev.filter((_, idx) => idx !== index));
  };

  const removeExistingMedia = (index) => {
    setExistingMedia((prev) => prev.filter((_, idx) => idx !== index));
  };

  const updateItemSpecific = (index, field, value) => {
    setItemSpecifics((prev) =>
      prev.map((item, idx) => (idx === index ? { ...item, [field]: value } : item))
    );
  };

  const addItemSpecific = () => {
    const nextId = itemSpecificIdRef.current + 1;
    itemSpecificIdRef.current = nextId;
    setItemSpecifics((prev) => [...prev, { id: nextId, label: '', value: '' }]);
  };

  const removeItemSpecific = (index) => {
    setItemSpecifics((prev) => {
      const target = prev[index];
      if (!target) return prev;
      if (getRequiredSpecificMeta(target.label)) return prev;
      return prev.filter((_, idx) => idx !== index);
    });
  };

  const goNext = () => {
    if (step === 0 && !canProceedListing) return;
    if (step === gameStepIndex && !canProceedGame) return;
    if (step === scheduleStepIndex && !canProceedSchedule) return;
    setStep((prev) => Math.min(prev + 1, steps.length - 1));
  };

  const goBack = () => {
    setStep((prev) => Math.max(prev - 1, 0));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (step < steps.length - 1) return;
    if (!user) {
      navigate('/login');
      return;
    }
    if (!canProceedListing) {
      setError(new Error('Please complete the listing details and prize specifics (including what the prize includes), and add at least one photo or video.'));
      setStep(0);
      return;
    }
    if (!canProceedGame) {
      setError(new Error('Please select a game to continue.'));
      setStep(lockGameSelection ? scheduleStepIndex : gameStepIndex);
      return;
    }
    if (!acceptedTerms) {
      setError(new Error('Please accept the Terms & Conditions to continue.'));
      setStep(scheduleStepIndex);
      return;
    }
    // TEMP: payout check disabled for testing
    // if (!payoutReady) {
    //   setError(new Error('Payout setup is required before publishing a feud.'));
    //   setStep(scheduleStepIndex);
    //   return;
    // }
    const endTimestamp = buildEndTimestamp(endDate);
    if (!endTimestamp || Number.isNaN(endTimestamp.getTime()) || endTimestamp <= new Date()) {
      setError(new Error('Please choose a future end time.'));
      setStep(2);
      return;
    }
    const effectiveMaxEndTime = isEditing ? maxEndTime : getMaxEndTime(new Date());
    const effectiveMaxEndTimeLabel =
      effectiveMaxEndTime && !Number.isNaN(effectiveMaxEndTime.getTime())
        ? effectiveMaxEndTime.toLocaleString()
        : maxEndTimeLabel;
    if (isEndTimeEdited && effectiveMaxEndTime && endTimestamp > effectiveMaxEndTime) {
      const cutoffMessage = effectiveMaxEndTimeLabel
        ? `End time cannot be later than ${effectiveMaxEndTimeLabel}.`
        : `End time cannot exceed ${FEUD_MAX_DURATION_DAYS} days from feud start time.`;
      setError(new Error(cutoffMessage));
      setStep(scheduleStepIndex);
      return;
    }
    const effectiveMinEndTime = isEditing ? minEndTime : getMinEndTime(new Date());
    if (effectiveMinEndTime && endTimestamp < effectiveMinEndTime) {
      setError(new Error(`End time must be at least ${FEUD_MIN_DURATION_HOURS} hours from the feud start time.`));
      setStep(scheduleStepIndex);
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const filesToUpload = [...imageFiles, ...videoFiles];
      let uploadedMedia = [];
      if (filesToUpload.length > 0) {
        const uploads = await Promise.all(
          filesToUpload.map(async (file) => {
            const res = await uploadFile(file);
            const attachment = res?.path ? res : res?.data?.path ? res.data : res;
            if (!attachment) return null;
            return normalizeAttachment({
              ...attachment,
              type: attachment.type || file.type || attachment.mime || 'application/octet-stream',
            });
          })
        );
        uploadedMedia = uploads.filter(Boolean);
      }

      const includesByPlace = resizeIncludesByPlace(prizeIncludesByPlace, winnersCount);
      const payload = {
        title: title.trim(),
        description: description,
        game_id: Number(gameId),
        is_private: isPrivateFeud,
        // ["*"] means "open everywhere". The server can't tell an empty list
        // from a field that wasn't sent, so clearing every country on an edit
        // needs a placeholder; it is dropped and stored as [] (see the
        // server's utils/json_input_sent).
        allowed_countries: allowedCountries.length > 0 ? allowedCountries : ["*"],
        item_specifics: itemSpecifics.map((item) => ({
          label: item.label.trim(),
          value: item.value.trim(),
        })),
        // prize_includes stays the 1st-place list for anything that reads it.
        prize_includes: includesByPlace[0] || [],
        prize_includes_by_place: includesByPlace,
        item_media: [...existingMedia, ...uploadedMedia].map(normalizeAttachment).filter(Boolean),
      };

      if (!isEditing) {
        payload.winners_count = clampWinnersCount(winnersCount);
      }

      if (!isEditing || isEndTimeEdited) {
        payload.end_time = endTimestamp.toISOString();
      }

      if (isEditing) {
        await feudUpdate(feudId, payload);
        navigate('/profile');
      } else {
        await feudCreate(payload);
        // Navigate to active feuds after successful creation
        navigate('/profile?tab=active');
      }
    } catch (e) {
      setError(e);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className='min-h-screen bg-white'>
      <div className='max-w-7xl mx-0 px-4 sm:px-6 lg:px-8 py-10'>

        {/* Horizontal stepper — mobile only */}
        <div className='lg:hidden mb-6 -mx-4 sm:-mx-6 px-4 sm:px-6 pt-4 pb-3 bg-white border-b border-gray-100 sticky top-0 z-10'>
          <Stepper
            orientation='horizontal'
            value={step + 1}
            onValueChange={(value) => setStep(Math.max(0, value - 1))}
          >
            <StepperNav className='gap-0'>
              {steps.map((item, index) => {
                const stepNumber = index + 1;
                const isCompleted = stepNumber < step + 1;
                const isDisabled = stepNumber > maxStepAllowed;

                return (
                  <StepperItem
                    key={item.id}
                    step={stepNumber}
                    completed={isCompleted}
                    disabled={isDisabled}
                  >
                    <StepperTrigger className='flex-col items-center gap-1.5 px-2 py-1'>
                      <StepperIndicator className='bg-gray-100 text-gray-500 data-[state=active]:bg-neutral-900 data-[state=active]:text-white data-[state=completed]:bg-emerald-500 data-[state=completed]:text-white'>
                        {isCompleted ? <Check className='h-4 w-4' /> : stepNumber}
                      </StepperIndicator>
                      <StepperTitle className='text-[11px] font-medium text-center leading-tight text-gray-900 data-[state=inactive]:text-gray-400 data-[state=completed]:text-gray-900'>
                        {item.label}
                      </StepperTitle>
                    </StepperTrigger>
                    {index < steps.length - 1 && (
                      <StepperSeparator className='data-[state=active]:bg-emerald-500 data-[state=completed]:bg-emerald-500 data-[state=inactive]:bg-gray-200' />
                    )}
                  </StepperItem>
                );
              })}
            </StepperNav>
          </Stepper>
        </div>

      <div className='mt-8 grid gap-10 lg:grid-cols-[260px_minmax(0,1fr)]'>
        {/* Vertical stepper — desktop only */}
        <div className='hidden lg:block'>
          <Stepper
            orientation='vertical'
            value={step + 1}
            onValueChange={(value) => setStep(Math.max(0, value - 1))}
            className='sticky top-24'
          >
            <StepperNav className='gap-7'>
              {steps.map((item, index) => {
                const stepNumber = index + 1;
                const isCompleted = stepNumber < step + 1;
                const isDisabled = stepNumber > maxStepAllowed;

                return (
                  <StepperItem
                    key={item.id}
                    step={stepNumber}
                    completed={isCompleted}
                    disabled={isDisabled}
                    className='items-start'
                  >
                    <StepperTrigger className='items-start gap-3'>
                      <StepperIndicator className='bg-white text-gray-500 data-[state=active]:bg-neutral-900 data-[state=active]:text-white data-[state=completed]:bg-emerald-500 data-[state=completed]:text-white'>
                        {isCompleted ? <Check className='h-4 w-4' /> : stepNumber}
                      </StepperIndicator>
                      <div className='space-y-1'>
                        <StepperTitle className='text-gray-900 data-[state=inactive]:text-gray-700 data-[state=completed]:text-gray-900'>
                          {item.label}
                        </StepperTitle>
                        <StepperDescription className='text-gray-500'>{item.description}</StepperDescription>
                      </div>
                    </StepperTrigger>
                    {index < steps.length - 1 && (
                      <StepperSeparator className='ml-[11px] data-[state=active]:bg-emerald-500 data-[state=completed]:bg-emerald-500 data-[state=inactive]:bg-white' />
                    )}
                  </StepperItem>
                );
              })}
            </StepperNav>
          </Stepper>
        </div>

        <div>
          <h1 className='mt-2 flex items-center gap-3 text-3xl font-bold text-orange-700'>
            <span>Create a</span>
            <img src='/feud-logo.png' alt='Feud' className='h-24 w-auto' />
          </h1>
          <p className='text-sm text-gray-600 mt-2'>
            Complete each step to publish your Feud. All listing details and media are required before continuing.
          </p>
          {lockGameSelection && (
            <p className='mt-2 text-xs text-amber-700'>
              Game selection is locked for this feud because at least one recorded player attempt already exists.
            </p>
          )}

          {loadingFeud && (
            <div className='mb-6'>
              <Loading />
            </div>
          )}
          {error && (
            <div className='mb-6'>
              <ErrorAlert error={error} />
            </div>
          )}

          <form onSubmit={handleSubmit} className='mt-6 space-y-6'>
            {cloneFrom && !isEditing && (
              <div className='mb-4 rounded-md bg-yellow-50 border-l-4 border-yellow-400 p-3'>
                <div className='text-sm text-yellow-800'>
                  Cloned from: <span className='font-semibold text-yellow-900'>{cloneFrom.title || 'Untitled'}</span>
                </div>
              </div>
            )}
            {step === 0 && (<div className='space-y-6'>
            <div>
              <label className='block text-sm font-medium text-gray-700'>Feud title</label>
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className='mt-1 w-full rounded-md border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-orange-400 focus:border-orange-400'
                placeholder='Celebrating 100K on Instagram!! New Feud for y&#39;all'
                required
              />
              <p className='mt-1 text-xs text-gray-500'>
                Name the event, not just the item: "£5,000 worth of goods up for grabs!" works as well as a product name.
              </p>
            </div>

            <div>
              <label className='block text-sm font-medium text-gray-700'>Prize description</label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder='Describe the prize, its condition, and delivery details.'
                className='mt-2 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-orange-400 focus:border-orange-400'
                rows={6}
              />
            </div>

            <div>
              <label className='block text-sm font-medium text-gray-700'>Number of winners</label>
              <select
                value={winnersCount}
                onChange={(e) => setWinnersCount(clampWinnersCount(e.target.value))}
                disabled={isEditing}
                className='mt-1 w-full rounded-md border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-orange-400 focus:border-orange-400 sm:max-w-xs disabled:bg-gray-100 disabled:text-gray-500 disabled:cursor-not-allowed'
              >
                {Array.from({ length: FEUD_MAX_WINNERS }, (_, index) => index + FEUD_MIN_WINNERS).map((count) => (
                  <option key={count} value={count}>
                    {count === 1 ? '1 winner' : `${count} winners`}
                  </option>
                ))}
              </select>
              {isEditing ? (
                <p className='mt-1 text-xs text-amber-700'>
                  Number of winners is locked once a feud is created and can't be changed.
                </p>
              ) : (
                <p className='mt-1 text-xs text-gray-500'>
                  When the feud ends, the top {winnersCount === 1 ? 'player' : `${winnersCount} players`} on the
                  leaderboard {winnersCount === 1 ? 'wins' : 'win'}. This can't be changed after the feud is created.
                </p>
              )}
            </div>

            <div>
              <div>
                <label className='block text-sm font-medium text-gray-700'>Prize specifics</label>
              </div>
              <p className='mt-2 text-xs text-gray-500'>
                Required specifics: Includes{winnersCount > 1 ? ' for each winning place' : ''}, Category, and Ships-from country.
              </p>
              {/* Required: a prize is often a bundle, so players see every item in it,
                  and with several winners, what each place gets. */}
              {resizeIncludesByPlace(prizeIncludesByPlace, winnersCount).map((entries, index) => {
                const label = winnersCount === 1 ? 'Includes' : `${placeOrdinal(index + 1)} place includes`;
                return (
                  <div key={index} className='mt-3 grid gap-3 sm:grid-cols-[1fr_1fr_auto]'>
                    <input
                      value={label}
                      readOnly
                      aria-label={label}
                      className='h-10 w-full rounded-md border border-gray-300 bg-gray-100 px-3 py-2 text-sm text-gray-600'
                    />
                    <div className='sm:col-span-2'>
                      <PrizeIncludesInput
                        entries={entries}
                        onChange={(next) =>
                          setPrizeIncludesByPlace((prev) =>
                            resizeIncludesByPlace(prev, winnersCount).map((list, i) => (i === index ? next : list))
                          )
                        }
                        placeholder={index === 0 ? 'e.g. iPhone 17, then press Enter' : 'e.g. AirPods, then press Enter'}
                      />
                      {index === 0 && (
                        <p className='mt-1 text-xs text-gray-500'>
                          {winnersCount === 1
                            ? 'List everything the winner gets, one item per entry.'
                            : 'List what each winning place gets, one item per entry.'}
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
              <div className='mt-3 space-y-3'>
                {itemSpecifics.map((item, index) => (
                  <div key={item.id} className='grid gap-3 sm:grid-cols-[1fr_1fr_auto]'>
                    {(() => {
                      const requiredMeta = getRequiredSpecificMeta(item.label);
                      const isRequired = Boolean(requiredMeta);
                      return (
                        <>
                          <input
                            value={isRequired ? requiredMeta.label : item.label}
                            onChange={(e) => updateItemSpecific(index, 'label', e.target.value)}
                            className={`w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400 focus:border-orange-400 ${isRequired ? 'bg-gray-100 text-gray-600' : ''}`}
                            placeholder='Specific label'
                            readOnly={isRequired}
                            required
                          />
                          {requiredMeta?.key === 'category' || requiredMeta?.key === 'ships_from_country' ? (
                            <select
                              value={item.value}
                              onChange={(e) => updateItemSpecific(index, 'value', e.target.value)}
                              className='w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400 focus:border-orange-400'
                              required
                            >
                              <option value=''>{requiredMeta.valuePlaceholder}</option>
                              {(requiredMeta.key === 'category' ? ITEM_CATEGORIES : SHIPS_FROM_COUNTRIES).map((optionValue) => (
                                <option key={optionValue} value={optionValue}>
                                  {optionValue}
                                </option>
                              ))}
                            </select>
                          ) : (
                            <input
                              value={item.value}
                              onChange={(e) => updateItemSpecific(index, 'value', e.target.value)}
                              className='w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400 focus:border-orange-400'
                              placeholder={requiredMeta?.valuePlaceholder || 'Specific value'}
                              required
                            />
                          )}
                          <button
                            type='button'
                            onClick={() => removeItemSpecific(index)}
                            className='inline-flex h-10 w-10 items-center justify-center rounded-full text-gray-500 hover:bg-white disabled:opacity-40'
                            disabled={isRequired}
                            aria-label='Remove prize specific'
                          >
                            <X className='h-4 w-4' />
                          </button>
                        </>
                      );
                    })()}
                  </div>
                ))}
              </div>
              <button
                type='button'
                onClick={addItemSpecific}
                className='mt-3 inline-flex h-10 w-10 items-center justify-center rounded-full text-orange-700 hover:bg-orange-50'
                aria-label='Add another prize specific'
              >
                <PlusCircle className='h-5 w-5' />
              </button>
            </div>

            <div>
              <label className='block text-sm font-medium text-gray-700'>Prize photos</label>
              <div className='mt-2 rounded-md border border-gray-300 px-3 py-6'>
                <div className='flex flex-col items-center justify-center gap-3 text-center'>
                  <button
                    type='button'
                    onClick={() => imageInputRef.current?.click()}
                    className='inline-flex h-10 w-10 items-center justify-center rounded-full bg-orange-600 text-white shadow-sm hover:bg-orange-700'
                    aria-label='Add pictures'
                  >
                    <PlusCircle className='h-5 w-5' />
                  </button>
                  <p className='text-xs text-gray-500'>PNG, JPG, or GIF. Add at least one photo or video.</p>
                </div>
                <input
                  ref={imageInputRef}
                  type='file'
                  accept='image/*'
                  multiple
                  onChange={handleImageFiles}
                  className='hidden'
                />
                {(existingImageEntries.length > 0 || imagePreviews.length > 0) && (
                  <div className='mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3'>
                    {existingImageEntries.map(({ item, index }) => {
                      const url = resolveImageUrl(item);
                      return (
                        <div key={item.path || item.url || item.name || `existing-${index}`} className='relative overflow-hidden rounded-lg border border-gray-200'>
                          {url ? (
                            <img src={url} alt={item.name || 'Existing image'} className='h-24 w-full object-cover' />
                          ) : (
                            <div className='flex h-24 w-full items-center justify-center text-xs text-gray-400'>
                              Image
                            </div>
                          )}
                          <button
                            type='button'
                            onClick={() => removeExistingMedia(index)}
                            className='absolute right-2 top-2 inline-flex h-7 w-7 items-center justify-center rounded-full bg-white/90 text-gray-600 shadow hover:bg-white'
                            aria-label='Remove existing image'
                          >
                            <X className='h-4 w-4' />
                          </button>
                        </div>
                      );
                    })}
                    {imagePreviews.map((preview, index) => (
                      <div key={preview.url} className='relative overflow-hidden rounded-lg border border-gray-200'>
                        <img
                          src={preview.url}
                          alt={preview.file.name}
                          className='h-24 w-full object-cover'
                        />
                        <button
                          type='button'
                          onClick={() => removeImage(index)}
                          className='absolute right-2 top-2 inline-flex h-7 w-7 items-center justify-center rounded-full bg-white/90 text-gray-600 shadow hover:bg-white'
                          aria-label={`Remove ${preview.file.name}`}
                        >
                          <X className='h-4 w-4' />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div>
              <label className='block text-sm font-medium text-gray-700'>Prize videos</label>
              <div className='mt-2 rounded-md border border-gray-300 px-3 py-6'>
                <div className='flex flex-col items-center justify-center gap-3 text-center'>
                  <button
                    type='button'
                    onClick={() => videoInputRef.current?.click()}
                    className='inline-flex h-10 w-10 items-center justify-center rounded-full border border-orange-200 text-orange-700 hover:bg-orange-50'
                    aria-label='Add videos'
                  >
                    <PlusCircle className='h-5 w-5' />
                  </button>
                  <p className='text-xs text-gray-500'>MP4 or MOV. Add at least one photo or video.</p>
                </div>
                <input
                  ref={videoInputRef}
                  type='file'
                  accept='video/*'
                  multiple
                  onChange={handleVideoFiles}
                  className='hidden'
                />
                {(existingVideoEntries.length > 0 || videoPreviews.length > 0) && (
                  <div className='mt-4 grid gap-3 sm:grid-cols-2'>
                    {existingVideoEntries.map(({ item, index }) => {
                      const url = resolveImageUrl(item);
                      return (
                        <div key={item.path || item.url || item.name || `existing-video-${index}`} className='relative overflow-hidden rounded-lg border border-gray-200'>
                          {url ? (
                            <video
                              src={url}
                              className='h-28 w-full object-cover'
                              muted
                              playsInline
                              loop
                              autoPlay
                              controls
                              preload='metadata'
                              onLoadedMetadata={(event) => {
                                event.currentTarget.play().catch(() => {});
                              }}
                            />
                          ) : (
                            <div className='flex h-28 w-full items-center justify-center text-xs text-gray-400'>
                              Video
                            </div>
                          )}
                          <button
                            type='button'
                            onClick={() => removeExistingMedia(index)}
                            className='absolute right-2 top-2 inline-flex h-7 w-7 items-center justify-center rounded-full bg-white/90 text-gray-600 shadow hover:bg-white'
                            aria-label='Remove existing video'
                          >
                            <X className='h-4 w-4' />
                          </button>
                        </div>
                      );
                    })}
                    {videoPreviews.map((preview, index) => (
                      <div key={preview.url} className='relative overflow-hidden rounded-lg border border-gray-200'>
                        <video
                          src={preview.url}
                          className='h-28 w-full object-cover'
                          muted
                          playsInline
                          loop
                          autoPlay
                          controls
                          preload='metadata'
                          onLoadedMetadata={(event) => {
                            event.currentTarget.play().catch(() => {});
                          }}
                        />
                        <button
                          type='button'
                          onClick={() => removeVideo(index)}
                          className='absolute right-2 top-2 inline-flex h-7 w-7 items-center justify-center rounded-full bg-white/90 text-gray-600 shadow hover:bg-white'
                          aria-label={`Remove ${preview.file.name}`}
                        >
                          <X className='h-4 w-4' />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
          )}

            {!lockGameSelection && step === gameStepIndex && (<div className='space-y-4'>
            <div className='flex items-center justify-between'>
              <div>
                <h2 className='text-lg font-semibold text-gray-900'>Choose a game</h2>
                <p className='text-sm text-gray-600'>Pick a game from your active library.</p>
              </div>
              {loadingGames && <Loading />}
            </div>

            {!loadingGames && (
              <div className='max-h-[560px] overflow-y-auto rounded-xl border border-gray-200 w-full'>
                {games.map((game) => {
                  const selected = String(game.id) === String(gameId);
                  const selectable = gameHasBoosts(game);
                  const previewUrl = resolveVideoUrl(game.preview_video);
                  return (
                    <div
                      key={game.id}
                      className={`flex flex-col gap-4 border-b border-gray-200 p-5 sm:flex-row sm:items-center sm:justify-between ${
                        selected ? 'bg-orange-50' : 'bg-white'
                      }`}
                    >
                      <div className='flex flex-1 gap-4'>
                        <div className='h-28 w-44 overflow-hidden rounded-lg border border-gray-200 bg-white'>
                          {previewUrl ? (
                            <video
                              src={previewUrl}
                              className='h-full w-full object-cover'
                              muted
                              autoPlay
                              loop
                              preload='metadata'
                              playsInline
                              onLoadedMetadata={(event) => {
                                const vid = event.currentTarget;
                                const playPromise = vid.play();
                                if (playPromise?.catch) {
                                  playPromise.catch(() => {});
                                }
                              }}
                            />
                          ) : (
                            <div className='flex h-full w-full items-center justify-center text-xs text-gray-400'>
                              Preview
                            </div>
                          )}
                        </div>
                        <div>
                          <div className='text-lg font-semibold text-gray-900'>{game.title}</div>
                          {/* Players' all-time rating; the library is sorted by it. */}
                          {Number(game.rating_count) > 0 ? (
                            <div className='mb-1 flex items-center gap-1.5 text-xs text-gray-500'>
                              <StarRatingDisplay
                                value={Number(game.rating_avg) || 0}
                                size={14}
                                emptyColor='#9ca3af'
                                label={`Rated ${(Number(game.rating_avg) || 0).toFixed(1)} out of 5`}
                              />
                              <span className='font-semibold text-gray-800'>{(Number(game.rating_avg) || 0).toFixed(1)}</span>
                              <span>
                                ({game.rating_count} {Number(game.rating_count) === 1 ? 'rating' : 'ratings'})
                              </span>
                            </div>
                          ) : (
                            <div className='mb-1 flex items-center gap-1.5 text-xs text-gray-400'>
                              <StarRatingDisplay value={0} size={14} emptyColor='#9ca3af' label='No ratings yet' />
                              <span>No ratings yet</span>
                            </div>
                          )}
                          <p className='text-sm text-gray-600 max-w-xl'>{game.description}</p>
                          <div className='mt-2 flex flex-wrap gap-4 text-xs text-gray-500'>
                            <span>
                              <span className='font-semibold text-gray-700'>Levels:</span>{' '}
                              {game.levels_count ?? '--'}
                            </span>
                            <span>
                              <span className='font-semibold text-gray-700'>Avg duration:</span>{' '}
                              {game.avg_duration_minutes ?? '--'} min
                            </span>
                            <span>
                              <span className='font-semibold text-gray-700'>Feuds with this game:</span>{' '}
                              {game.feuds_count ?? '--'}
                            </span>
                          </div>

                          {/* Boost catalogue players will be offered on a feud
                              using this game. A game with none renders nothing. */}
                          {selectable && (
                            <div className='mt-3'>
                              <button
                                type='button'
                                onClick={() => toggleBoosts(game.id)}
                                aria-expanded={openBoostGameIds.has(game.id)}
                                className='-ml-2 inline-flex items-center gap-1.5 rounded-md px-2 py-1.5 text-xs font-semibold text-gray-700 hover:bg-gray-100 hover:text-gray-900'
                              >
                                <ChevronDown
                                  className={`h-4 w-4 transition-transform ${
                                    openBoostGameIds.has(game.id) ? 'rotate-180' : ''
                                  }`}
                                />
                                Boosts players can buy
                              </button>
                              {openBoostGameIds.has(game.id) && (
                                <div className='mt-1.5 flex flex-wrap gap-1.5'>
                                  {(game.boosts ?? []).map((boost) => (
                                    <span
                                      key={boost.boost_key}
                                      className='inline-flex items-center gap-1.5 rounded-full border border-gray-200 bg-gray-50 px-2.5 py-1 text-xs'
                                    >
                                      <span className='font-medium text-gray-800'>{boost.name}</span>
                                    </span>
                                  ))}
                                  {game.boost_combo && (
                                    <span className='inline-flex items-center gap-1.5 rounded-full border border-orange-200 bg-orange-50 px-2.5 py-1 text-xs'>
                                      <span className='font-medium text-orange-800'>
                                        {game.boost_combo.name}
                                      </span>
                                      <span className='text-orange-700'>
                                        {game.boost_combo.bundle_size} of each for{' '}
                                        {formatBoostPrice(
                                          game.boost_combo.bundle_price_cents,
                                          game.boost_combo.currency
                                        )}
                                      </span>
                                    </span>
                                  )}
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                      <button
                        type='button'
                        onClick={() => setGameId(String(game.id))}
                        disabled={!selectable}
                        title={selectable ? undefined : 'This game has no boosts yet'}
                        className={`inline-flex items-center rounded-lg px-4 py-2 text-sm font-semibold ${
                          selected
                            ? 'bg-orange-600 text-white'
                            : selectable
                              ? 'border border-orange-200 text-orange-700 hover:bg-orange-50'
                              : 'cursor-not-allowed border border-gray-200 text-gray-400'
                        }`}
                      >
                        {selected ? 'Selected' : selectable ? 'Choose' : 'Unavailable'}
                      </button>
                    </div>
                  );
                })}
                {games.length === 0 && (
                  <div className='p-6 text-sm text-gray-600'>No active games found.</div>
                )}
              </div>
            )}
          </div>
          )}

            {step === scheduleStepIndex && (<div className='space-y-6'>
            <div>
              <h2 className='text-lg font-semibold text-gray-900'>Schedule</h2>
              <p className='text-sm text-gray-600'>
                Feud duration is capped at {FEUD_MAX_DURATION_DAYS} days from the feud start time.
              </p>
            </div>

            <div className='grid gap-4 sm:grid-cols-2'>
              <div>
                <label className='block text-sm font-medium text-gray-700'>Start</label>
                <div className='mt-1 w-full rounded-md border border-gray-200 bg-white px-3 py-2 text-sm text-gray-700'>
                  {startTimeLabel}
                </div>
                <p className='mt-1 text-xs text-gray-500'>
                  {isEditing ? 'This is the original start time.' : 'Feuds go live immediately.'}
                </p>
              </div>
              <div>
                <label className='block text-sm font-medium text-gray-700'>End time</label>
                <input
                  type='datetime-local'
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  min={minEndTimeInputValue}
                  className='mt-1 w-full rounded-md border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-orange-400 focus:border-orange-400'
                  required
                />
                <p className='mt-1 text-xs text-gray-500'>{endTimeLimitLabel}</p>
                {showEndTimeMinError && (
                  <p className='mt-1 text-xs text-red-600'>
                    End time must be at least {FEUD_MIN_DURATION_HOURS} hours from the feud start time.
                  </p>
                )}
                {showEndTimeCapError && (
                  <p className='mt-1 text-xs text-red-600'>
                    End time cannot exceed {FEUD_MAX_DURATION_DAYS} days from the feud start time.
                  </p>
                )}
              </div>
            </div>

            <div>
              <div className='flex items-start gap-3'>
                <button
                  type='button'
                  role='switch'
                  aria-checked={isPrivateFeud}
                  onClick={() => setIsPrivateFeud((v) => !v)}
                  className={`relative mt-0.5 inline-flex h-5 w-9 flex-shrink-0 cursor-pointer items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-orange-400 focus:ring-offset-1 ${isPrivateFeud ? 'bg-orange-600' : 'bg-gray-200'}`}
                >
                  <span
                    className={`inline-block h-4 w-4 rounded-full bg-white shadow transition-transform ${isPrivateFeud ? 'translate-x-[18px]' : 'translate-x-0.5'}`}
                  />
                </button>
                <div className='flex-1'>
                  <div className='flex items-center gap-1.5'>
                    <span className='text-sm font-medium text-gray-700'>Private Feud</span>
                    <div className='group relative'>
                      <span className='flex h-4 w-4 cursor-default items-center justify-center rounded-full bg-gray-200 text-[10px] font-bold text-gray-600 select-none'>i</span>
                      <div className='pointer-events-none absolute bottom-full left-1/2 z-20 mb-2 w-56 -translate-x-1/2 rounded-md bg-gray-900 px-3 py-2 text-xs text-white opacity-0 shadow-lg transition-opacity group-hover:opacity-100'>
                        A Private Feud is not listed on the Marketplace. Only players with the direct link can access it.
                        <div className='absolute left-1/2 top-full -translate-x-1/2 border-4 border-transparent border-t-gray-900' />
                      </div>
                    </div>
                  </div>
                  <p className='mt-0.5 text-xs text-gray-500'>Not displayed on the Marketplace — accessible only via direct link.</p>
                </div>
              </div>
            </div>

            <CountryRestrictionPicker value={allowedCountries} onChange={setAllowedCountries} />

            <div className='border-t border-gray-200 pt-4'>
              <label className='inline-flex items-center gap-2 text-sm text-gray-700'>
                <input
                  type='checkbox'
                  checked={acceptedTerms}
                  onChange={(e) => setAcceptedTerms(e.target.checked)}
                  className='h-4 w-4'
                  required
                />
                <span>I agree to the Terms &amp; Conditions of Feud.</span>
              </label>
            </div>
          </div>
        )}

            <div className='flex items-center justify-between'>
          <button
            type='button'
            onClick={goBack}
            disabled={step === 0}
            className='rounded-lg border border-gray-200 px-4 py-2 text-sm font-semibold text-gray-600 disabled:opacity-40'
          >
            Back
          </button>

              <div className='flex items-center gap-3'>
                {isEditing && (
                  <button
                    type='button'
                    onClick={() => navigate('/profile')}
                    className='rounded-lg border border-gray-200 px-4 py-2 text-sm font-semibold text-gray-600 hover:bg-gray-50'
                  >
                    Cancel changes
                  </button>
                )}
                {step < steps.length - 1 ? (
                  <button
                    type='button'
                    onClick={(event) => {
                      event.preventDefault();
                      goNext();
                    }}
                    disabled={
                      (step === 0 && !canProceedListing) ||
                      (step === gameStepIndex && !canProceedGame) ||
                      (step === scheduleStepIndex && !canProceedSchedule)
                    }
                    className='inline-flex items-center rounded-lg bg-orange-600 px-5 py-2 text-sm font-semibold text-white shadow-sm hover:bg-orange-700 disabled:opacity-50'
                  >
                    Next
                  </button>
              ) : (
                // If editing keep submit behavior; otherwise create new feud
                isEditing ? (
                  <button
                    type='submit'
                    disabled={!canSubmit}
                    className='inline-flex items-center rounded-lg bg-orange-600 px-5 py-2 text-sm font-semibold text-white shadow-sm hover:bg-orange-700 disabled:opacity-50'
                  >
                    {saving ? (isEditing ? 'Saving...' : 'Creating...') : 'Save changes'}
                  </button>
                ) : (
                  <button
                    type='submit'
                    disabled={!canSubmit}
                    className='inline-flex items-center rounded-lg bg-orange-600 px-5 py-2 text-sm font-semibold text-white shadow-sm hover:bg-orange-700 disabled:opacity-50'
                  >
                    {saving ? 'Creating...' : 'Create Feud'}
                  </button>
                )
              )}
              </div>
            </div>
          </form>
        </div>
      </div>
      </div>
    </div>
  );
}

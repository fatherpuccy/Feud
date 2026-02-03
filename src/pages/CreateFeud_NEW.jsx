import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, PlusCircle, X } from 'lucide-react';
import { useNavigate, useParams, useLocation } from 'react-router-dom';
import { ErrorAlert } from '../components/ErrorAlert';
import { Loading } from '../components/Loading';
import { feudCreate, feudGetById, feudUpdate, gameLibraryList, uploadFile } from '../api/feudMarketplaceService';
import { paymentStripeConnectOnboardingPOST, paymentStripeConnectStatusGET } from '../api/paymentService';
import { useAuth } from '../hooks/useAuth';
import resolveImageUrl from '../lib/resolveImageUrl';
import { DEFAULT_CURRENCY, currencyHasMinorUnits, formatMoney, normalizeCurrency } from '../lib/money';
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

const buildEndTimestamp = (dateValue) => {
  if (!dateValue) return null;
  return new Date(dateValue);
};

function isVideoAttachment(attachment) {
  if (!attachment) return false;
  const t = attachment.type || attachment.mime || '';
  return t.startsWith('video/');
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

const templates = [
  {
    id: 'classic',
    name: 'Classic',
    description: 'Balanced gallery layout with item details. Perfect for most listings.',
  },
  {
    id: 'showcase',
    name: 'Showcase',
    description: 'Bold hero media layout that puts your item front and center.',
  },
  {
    id: 'minimal',
    name: 'Minimal',
    description: 'Clean, text-forward design for a sophisticated look.',
  },
  {
    id: 'premium',
    name: 'Premium',
    description: 'Luxury layout with elegant spacing and premium feel.',
  }
];

export default function CreateFeud() {
  const { user } = useAuth();
  const { feudId } = useParams();
  const isEditing = Boolean(feudId);
  const navigate = useNavigate();
  const location = useLocation();
  const cloneFrom = location.state?.cloneFrom || null;
  const imageInputRef = useRef(null);
  const videoInputRef = useRef(null);
  const itemSpecificIdRef = useRef(1);

  const [saving, setSaving] = useState(false);
  const [games, setGames] = useState([]);
  const [loadingGames, setLoadingGames] = useState(true);
  const [loadingFeud, setLoadingFeud] = useState(false);
  const [error, setError] = useState(null);
  const [step, setStep] = useState(0);
  const [acceptedTerms, setAcceptedTerms] = useState(false);

  // Step 0: Listing
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [itemSpecifics, setItemSpecifics] = useState([{ id: 1, label: '', value: '' }]);
  const [imageFiles, setImageFiles] = useState([]);
  const [videoFiles, setVideoFiles] = useState([]);
  const [existingMedia, setExistingMedia] = useState([]);
  const [imagePreviews, setImagePreviews] = useState([]);
  const [videoPreviews, setVideoPreviews] = useState([]);

  // Step 1: Game selection
  const [gameId, setGameId] = useState('');

  // Step 2: Schedule & entry fee
  const [endDate, setEndDate] = useState('');
  const [entryFee, setEntryFee] = useState('');
  const [entryFeeCurrency, setEntryFeeCurrency] = useState(DEFAULT_CURRENCY);

  // Step 3: Template selection
  const [selectedTemplate, setSelectedTemplate] = useState('classic');

  const [connectStatus, setConnectStatus] = useState(null);
  const [connectLoading, setConnectLoading] = useState(false);
  const [connectError, setConnectError] = useState(null);
  const [connectTouched, setConnectTouched] = useState(false);
  const [connectCompleted, setConnectCompleted] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function loadGames() {
      setLoadingGames(true);
      setError(null);
      try {
        const res = await gameLibraryList({ page: 1, per_page: 100 });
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

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    async function loadConnectStatus() {
      setConnectLoading(true);
      setConnectError(null);
      try {
        const status = await paymentStripeConnectStatusGET();
        if (!cancelled) setConnectStatus(status || { connected: false });
      } catch (e) {
        if (!cancelled) setConnectError(e);
      } finally {
        if (!cancelled) setConnectLoading(false);
      }
    }
    loadConnectStatus();
    return () => {
      cancelled = true;
    };
  }, [user]);

  useEffect(() => {
    if (connectStatus?.connected) {
      setConnectCompleted(true);
    }
  }, [connectStatus]);

  const buildDraft = (overrides = {}) => ({
    step,
    title,
    description,
    itemSpecifics,
    gameId,
    endDate,
    entryFee,
    entryFeeCurrency,
    existingMedia,
    selectedTemplate,
    ...overrides,
  });

  const saveDraftToSession = (draft) => {
    sessionStorage.setItem('feudCreateDraft', JSON.stringify(draft));
    sessionStorage.setItem('feudConnectReturn', '1');
  };

  // Prefill form when cloning an existing feud (create new with same data)
  useEffect(() => {
    if (isEditing) return;
    if (!cloneFrom) return;
    const data = cloneFrom;
    setTitle(data?.title ?? '');
    setDescription(normalizeDescription(data?.description ?? ''));
    setGameId(data?.game_id ? String(data.game_id) : '');
    const parsedEnd = data?.end_time ? new Date(data.end_time) : null;
    const endValue = parsedEnd && !Number.isNaN(parsedEnd.getTime()) ? parsedEnd.toISOString().slice(0, 16) : '';
    setEndDate(endValue);
    const feeAmount = data?.entry_fee_amount;
    setEntryFee(feeAmount != null ? String(feeAmount) : '');
    setEntryFeeCurrency(normalizeCurrency(data?.entry_fee_currency || DEFAULT_CURRENCY));

    const specifics = Array.isArray(data?.item_specifics) ? data.item_specifics : [];
    const normalizedSpecifics =
      specifics.length > 0
        ? specifics.map((item, index) => ({ id: item?.id ?? index + 1, label: item?.label ?? '', value: item?.value ?? '' }))
        : [{ id: 1, label: '', value: '' }];
    setItemSpecifics(normalizedSpecifics);
    itemSpecificIdRef.current = normalizedSpecifics.reduce((maxId, item) => Math.max(maxId, item.id || 0), 1);

    const media = Array.isArray(data?.item_media) ? data.item_media : [];
    setExistingMedia(media);
    setImageFiles([]);
    setVideoFiles([]);
    
    const template = data?.appearance?.template || data?.appearance_config?.template || 'classic';
    setSelectedTemplate(template);
    
    setStep(0);
  }, [cloneFrom, isEditing]);

  // Restore draft if returning from Stripe Connect onboarding
  useEffect(() => {
    const shouldRestore = sessionStorage.getItem('feudConnectReturn') === '1';
    if (!shouldRestore) return;
    const raw = sessionStorage.getItem('feudCreateDraft');
    if (raw) {
      try {
        const draft = JSON.parse(raw);
        if (draft) {
          setTitle(draft.title || '');
          setDescription(normalizeDescription(draft.description || ''));
          setItemSpecifics(Array.isArray(draft.itemSpecifics) && draft.itemSpecifics.length > 0 ? draft.itemSpecifics : [{ id: 1, label: '', value: '' }]);
          setGameId(draft.gameId || '');
          setEndDate(draft.endDate || '');
          setEntryFee(draft.entryFee || '');
          setEntryFeeCurrency(normalizeCurrency(draft.entryFeeCurrency || DEFAULT_CURRENCY));
          setExistingMedia(Array.isArray(draft.existingMedia) ? draft.existingMedia : []);
          setSelectedTemplate(draft.selectedTemplate || 'classic');
          setStep(Number.isInteger(draft.step) ? draft.step : 0);
        }
      } catch (e) {
        // Ignore malformed draft state.
      }
    }
    sessionStorage.removeItem('feudCreateDraft');
    sessionStorage.removeItem('feudConnectReturn');
    setConnectCompleted(true);
    paymentStripeConnectStatusGET()
      .then((status) => {
        setConnectStatus(status || { connected: false });
      })
      .catch((e) => {
        setConnectError(e);
        setConnectStatus({ connected: false });
      });
  }, []);

  useEffect(() => {
    if (!isEditing) return;
    let cancelled = false;
    async function loadFeud() {
      setLoadingFeud(true);
      setError(null);
      try {
        const data = await feudGetById(feudId);
        if (cancelled) return;
        setTitle(data?.title ?? '');
        setDescription(normalizeDescription(data?.description ?? ''));
        setGameId(data?.game_id ? String(data.game_id) : '');
        const parsedEnd = data?.end_time ? new Date(data.end_time) : null;
        const endValue =
          parsedEnd && !Number.isNaN(parsedEnd.getTime()) ? parsedEnd.toISOString().slice(0, 16) : '';
        setEndDate(endValue);
        const feeAmount = data?.entry_fee_amount;
        setEntryFee(feeAmount != null ? String(feeAmount) : '');
        setEntryFeeCurrency(normalizeCurrency(data?.entry_fee_currency || DEFAULT_CURRENCY));
        setImageFiles([]);
        setVideoFiles([]);

        const specifics = Array.isArray(data?.item_specifics) ? data.item_specifics : [];
        const normalizedSpecifics =
          specifics.length > 0
            ? specifics.map((item, index) => ({
                id: item?.id ?? index + 1,
                label: item?.label ?? '',
                value: item?.value ?? '',
              }))
            : [{ id: 1, label: '', value: '' }];
        setItemSpecifics(normalizedSpecifics);
        itemSpecificIdRef.current = normalizedSpecifics.reduce(
          (maxId, item) => Math.max(maxId, item.id || 0),
          1
        );

        const media = Array.isArray(data?.item_media) ? data.item_media : [];
        setExistingMedia(media);

        const ap = data?.appearance || data?.appearance_config || null;
        if (ap?.template) {
          setSelectedTemplate(ap.template);
        }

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

  const steps = [
    { id: 1, label: 'Listing', description: 'Item details + media' },
    { id: 2, label: 'Game selection', description: 'Choose a game' },
    { id: 3, label: 'Schedule & entry fee', description: 'Set timing + fee' },
    { id: 4, label: 'Template', description: 'Choose your design' },
  ];

  const descriptionText = useMemo(() => normalizeDescription(description), [description]);

  const validItemSpecifics = useMemo(() => {
    return itemSpecifics.length > 0 && itemSpecifics.every((item) => item.label.trim() && item.value.trim());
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

  const totalImages = useMemo(() => imageFiles.length + existingImageEntries.length, [
    imageFiles.length,
    existingImageEntries.length,
  ]);

  const canProceedListing = useMemo(() => {
    return title.trim() && descriptionText && validItemSpecifics && totalImages > 0;
  }, [title, descriptionText, validItemSpecifics, totalImages]);

  const canProceedGame = useMemo(() => {
    return Boolean(gameId);
  }, [gameId]);

  const entryFeeValue = Number(entryFee);
  const entryFeeCurrencyNormalized = useMemo(
    () => normalizeCurrency(entryFeeCurrency || DEFAULT_CURRENCY),
    [entryFeeCurrency]
  );
  const requiresIntegerFee = useMemo(
    () => !currencyHasMinorUnits(entryFeeCurrencyNormalized),
    [entryFeeCurrencyNormalized]
  );
  const isEntryFeeValid =
    Number.isFinite(entryFeeValue) &&
    entryFeeValue > 0 &&
    (!requiresIntegerFee || Number.isInteger(entryFeeValue));

  const requiresPayout = !isEditing && !cloneFrom;
  const payoutReady = connectCompleted;
  const payoutDisplayComplete = requiresPayout ? connectCompleted : true;

  const canProceedSchedule = useMemo(() => {
    const payoutOk = requiresPayout ? payoutReady : true;
    return Boolean(endDate) && isEntryFeeValid && payoutOk && acceptedTerms;
  }, [acceptedTerms, endDate, isEntryFeeValid, payoutReady, requiresPayout]);

  const maxStepAllowed = useMemo(() => {
    if (canProceedListing && canProceedGame && canProceedSchedule) return 4;
    if (canProceedListing && canProceedGame) return 3;
    if (canProceedListing) return 2;
    return 1;
  }, [canProceedListing, canProceedGame, canProceedSchedule]);

  const handleEntryFeeChange = (event) => {
    const nextValue = event.target.value;
    if (requiresIntegerFee && nextValue.includes('.')) {
      setEntryFee(nextValue.split('.')[0]);
      return;
    }
    setEntryFee(nextValue);
  };

  const canSubmit = useMemo(() => {
    const payoutOk = requiresPayout ? payoutReady : true;
    return Boolean(endDate) && isEntryFeeValid && payoutOk && acceptedTerms && !saving;
  }, [acceptedTerms, endDate, isEntryFeeValid, payoutReady, requiresPayout, saving]);
  const entryFeeErrorMessage = useMemo(() => {
    if (requiresIntegerFee) {
      return `Please enter a whole-number entry fee greater than 0 (${entryFeeCurrencyNormalized.toUpperCase()}).`;
    }
    return `Please enter a valid entry fee greater than ${formatMoney(0, entryFeeCurrencyNormalized)}.`;
  }, [entryFeeCurrencyNormalized, requiresIntegerFee]);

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

  const handleConnectPayouts = async () => {
    setConnectLoading(true);
    setConnectError(null);
    try {
      setConnectTouched(true);
      let updatedMedia = existingMedia;
      if (imageFiles.length > 0 || videoFiles.length > 0) {
        const filesToUpload = [...imageFiles, ...videoFiles];
        const uploads = await Promise.all(
          filesToUpload.map(async (file) => {
            const res = await uploadFile(file);
            const attachment = res?.path ? res : res?.data?.path ? res.data : res;
            if (!attachment) return null;
            return {
              ...attachment,
              type: attachment.type || file.type || attachment.mime || 'application/octet-stream',
            };
          })
        );
        const uploadedMedia = uploads.filter(Boolean);
        updatedMedia = [...existingMedia, ...uploadedMedia];
        setExistingMedia(updatedMedia);
        setImageFiles([]);
        setVideoFiles([]);
      }

      saveDraftToSession(buildDraft({ existingMedia: updatedMedia }));
      const href = window.location.href;
      const res = await paymentStripeConnectOnboardingPOST({
        data: { return_url: href, refresh_url: href },
      });
      const url =
        res?.url ||
        res?.account_link?.response?.result?.url ||
        res?.account_link?.response?.url ||
        res?.account_link?.url;
      if (!url) throw new Error('Unable to start Stripe onboarding.');
      window.location.href = url;
    } catch (e) {
      setConnectError(e);
      setConnectLoading(false);
    }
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
    setItemSpecifics((prev) => prev.filter((_, idx) => idx !== index));
  };

  const goNext = () => {
    if (step === 0 && !canProceedListing) return;
    if (step === 1 && !canProceedGame) return;
    if (step === 2 && !canProceedSchedule) return;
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
      setError(new Error('Please complete the listing details, item specifics, and add at least one photo.'));
      setStep(0);
      return;
    }
    if (!canProceedGame) {
      setError(new Error('Please select a game to continue.'));
      setStep(1);
      return;
    }
    if (!isEntryFeeValid) {
      setError(new Error(entryFeeErrorMessage));
      setStep(2);
      return;
    }
    if (requiresPayout && !payoutReady) {
      setError(new Error('Please connect your payout account to continue.'));
      setStep(2);
      return;
    }
    if (!acceptedTerms) {
      setError(new Error('Please accept the Terms & Conditions to continue.'));
      setStep(2);
      return;
    }
    const endTimestamp = buildEndTimestamp(endDate);
    if (!endTimestamp || Number.isNaN(endTimestamp.getTime()) || endTimestamp <= new Date()) {
      setError(new Error('Please choose a future end time.'));
      setStep(2);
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
            return {
              ...attachment,
              type: attachment.type || file.type || attachment.mime || 'application/octet-stream',
            };
          })
        );
        uploadedMedia = uploads.filter(Boolean);
      }

      const payload = {
        title: title.trim(),
        description: description,
        game_id: Number(gameId),
        entry_fee_amount: entryFeeValue,
        entry_fee_currency: entryFeeCurrencyNormalized,
        start_time: new Date().toISOString(),
        end_time: endTimestamp.toISOString(),
        item_specifics: itemSpecifics,
        item_media: [...existingMedia, ...uploadedMedia],
        appearance: {
          template: selectedTemplate
        },
        appearance_config: {
          template: selectedTemplate
        },
      };

      if (isEditing) {
        await feudUpdate(feudId, payload);
        navigate('/profile');
      } else {
        await feudCreate({ ...payload, status: 'active' });
        navigate('/profile?tab=active');
      }
    } catch (e) {
      setError(e);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className='max-w-7xl mx-0 px-4 sm:px-6 lg:px-8 py-10 bg-white'>
      <div className='mt-8 grid gap-10 lg:grid-cols-[260px_minmax(0,1fr)]'>
        <div>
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
          <h1 className='mt-2 flex items-center gap-3 text-3xl font-bold text-orange-600'>
            <span>Create a</span>
            <img src='/feud-logo.png' alt='Feud' className='h-24 w-auto' />
          </h1>
          <p className='text-sm text-gray-600 mt-2'>
            Complete each step to publish your Feud. All listing details and media are required before you can choose a game.
          </p>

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

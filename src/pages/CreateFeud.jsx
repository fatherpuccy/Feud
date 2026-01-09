import { useEffect, useMemo, useRef, useState } from 'react';
import { PlusCircle, X } from 'lucide-react';
import { useNavigate, useParams, useLocation } from 'react-router-dom';
import { ErrorAlert } from '../components/ErrorAlert';
import { Loading } from '../components/Loading';
import { feudCreate, feudGetById, feudUpdate, gameLibraryList, uploadFile } from '../api/feudMarketplaceService';
import { paymentStripeConnectOnboardingPOST, paymentStripeConnectStatusGET } from '../api/paymentService';
import { useAuth } from '../hooks/useAuth';
import resolveImageUrl from '../lib/resolveImageUrl';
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

export default function CreateFeud() {
  const { user } = useAuth();
  const { feudId } = useParams();
  const isEditing = Boolean(feudId);
  const navigate = useNavigate();
  const location = useLocation();
  const cloneFrom = location.state?.cloneFrom || null;
  const imageInputRef = useRef(null);
  const videoInputRef = useRef(null);
  const descriptionRef = useRef(null);
  const itemSpecificIdRef = useRef(1);
  const isDescriptionFocusedRef = useRef(false);

  const [saving, setSaving] = useState(false);
  const [games, setGames] = useState([]);
  const [loadingGames, setLoadingGames] = useState(true);
  const [loadingFeud, setLoadingFeud] = useState(false);
  const [error, setError] = useState(null);
  const [step, setStep] = useState(0);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [showTermsModal, setShowTermsModal] = useState(false);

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
  const [entryFeeTooHigh, setEntryFeeTooHigh] = useState(false);

  // Step 3: Customize (appearance)
  const [template, setTemplate] = useState('classic');
  const [layout, setLayout] = useState('gallery-left');
  const [accent, setAccent] = useState('#FF6B35');
  const [background, setBackground] = useState('#FFFFFF');
  const [textColor, setTextColor] = useState('#333333');
  const [typography, setTypography] = useState('inter');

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
    existingMedia,
    template,
    layout,
    accent,
    background,
    textColor,
    typography,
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
    setDescription(data?.description ?? '');
    setGameId(data?.game_id ? String(data.game_id) : '');
    const parsedEnd = data?.end_time ? new Date(data.end_time) : null;
    const endValue = parsedEnd && !Number.isNaN(parsedEnd.getTime()) ? parsedEnd.toISOString().slice(0, 16) : '';
    setEndDate(endValue);
    setEntryFee(data?.entry_fee_usd != null ? String(data.entry_fee_usd) : '');
    setEntryFeeTooHigh(false);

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
          setDescription(draft.description || '');
          setItemSpecifics(Array.isArray(draft.itemSpecifics) && draft.itemSpecifics.length > 0 ? draft.itemSpecifics : [{ id: 1, label: '', value: '' }]);
          setGameId(draft.gameId || '');
          setEndDate(draft.endDate || '');
          setEntryFee(draft.entryFee || '');
          setExistingMedia(Array.isArray(draft.existingMedia) ? draft.existingMedia : []);
          setTemplate(draft.template || 'classic');
          setLayout(draft.layout || 'gallery-left');
          setAccent(draft.accent || '#f97316');
          setBackground(draft.background || '#ffffff');
          setTextColor(draft.textColor || '#111827');
          setTypography(draft.typography || 'inter');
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
        setDescription(data?.description ?? '');
        setGameId(data?.game_id ? String(data.game_id) : '');
        const parsedEnd = data?.end_time ? new Date(data.end_time) : null;
        const endValue =
          parsedEnd && !Number.isNaN(parsedEnd.getTime()) ? parsedEnd.toISOString().slice(0, 16) : '';
        setEndDate(endValue);
        setEntryFee(data?.entry_fee_usd != null ? String(data.entry_fee_usd) : '');
        setEntryFeeTooHigh(false);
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

        // Hydrate appearance so edits don't overwrite saved settings with defaults
        const ap = data?.appearance || data?.appearance_config || null;
        if (ap) {
          setTemplate(ap.template || 'classic');
          setLayout(ap.layout || 'gallery-left');
          setAccent(ap.accent || '#f97316');
          setBackground(ap.background || '#ffffff');
          setTextColor(ap.textColor || '#111827');
          setTypography(ap.typography || 'inter');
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
    { id: 4, label: 'Customize', description: 'Design your appearance' },
  ];

  const stripHtml = (value) => {
    if (!value) return '';
    return value.replace(/<[^>]*>/g, '').replace(/&nbsp;/g, ' ').trim();
  };

  const descriptionText = useMemo(() => stripHtml(description), [description]);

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

  const maxStepAllowed = useMemo(() => {
    if (canProceedListing && canProceedGame) return 4;
    if (canProceedListing) return 2;
    return 1;
  }, [canProceedListing, canProceedGame]);

  const entryFeeValue = Number(entryFee);
  const isEntryFeeValid = !Number.isNaN(entryFeeValue) && entryFeeValue > 0 && entryFeeValue <= 20;

  const handleEntryFeeChange = (event) => {
    const nextValue = event.target.value;
    const numericValue = Number(nextValue);
    if (!Number.isNaN(numericValue) && numericValue > 20) {
      setEntryFee('');
      setEntryFeeTooHigh(true);
      return;
    }
    setEntryFee(nextValue);
    if (entryFeeTooHigh) setEntryFeeTooHigh(false);
  };

  const payoutReady = connectCompleted;

  const canSubmit = useMemo(() => {
    const payoutOk = isEditing ? true : payoutReady;
    const termsOk = isEditing ? true : acceptedTerms;
    return Boolean(endDate) && isEntryFeeValid && payoutOk && termsOk && !saving;
  }, [acceptedTerms, endDate, isEditing, isEntryFeeValid, payoutReady, saving]);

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

  const handleDescriptionInput = (event) => {
    setDescription(event.currentTarget.innerHTML);
  };

  const formatDescription = (command, value) => {
    if (!descriptionRef.current) return;
    descriptionRef.current.focus();
    document.execCommand(command, false, value || null);
    setDescription(descriptionRef.current.innerHTML);
  };

  const applyListStyle = (styleType) => {
    if (!descriptionRef.current) return;
    descriptionRef.current.focus();
    document.execCommand(styleType);
    setDescription(descriptionRef.current.innerHTML);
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

  useEffect(() => {
    if (!descriptionRef.current) return;
    if (isDescriptionFocusedRef.current) return;
    if (descriptionRef.current.innerHTML !== description) {
      descriptionRef.current.innerHTML = description || '';
    }
  }, [description, step]);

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
      setError(new Error('Please enter a valid entry fee (max $20).'));
      setStep(2);
      return;
    }
    if (!isEditing && !payoutReady) {
      setError(new Error('Please connect your payout account to continue.'));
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
        entry_fee_usd: entryFeeValue,
        start_time: new Date().toISOString(),
        end_time: endTimestamp.toISOString(),
        item_specifics: itemSpecifics,
        item_media: [...existingMedia, ...uploadedMedia],
        appearance: {
          template,
          layout,
          accent,
          background,
          textColor,
          typography,
        },
        appearance_config: {
          template,
          layout,
          accent,
          background,
          textColor,
          typography,
        },
      };

      if (isEditing) {
        await feudUpdate(feudId, payload);
        navigate('/profile');
      } else {
        await feudCreate({ ...payload, status: 'active' });
        // Navigate to active feuds after successful creation
        navigate('/profile?tab=active');
      }
    } catch (e) {
      setError(e);
    } finally {
      setSaving(false);
    }
  };

  const submitAfterAcceptance = async () => {
    // call existing handleSubmit with a fake event
    try {
      await handleSubmit({ preventDefault: () => {} });
    } catch (e) {
      // errors handled in handleSubmit
    }
  };

  // Computed font family for preview
  const previewFontFamily = typography === 'inter' 
    ? 'Inter, sans-serif' 
    : typography === 'georgia' 
    ? 'Georgia, serif' 
    : 'Vollkorn, serif';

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
                        {isCompleted ? '✓' : stepNumber}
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
            {step === 0 && (<div className='space-y-6'>
            <div>
              <label className='block text-sm font-medium text-gray-700'>Item title</label>
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className='mt-1 w-full rounded-md border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-orange-400 focus:border-orange-400'
                placeholder='PlayStation 5 bundle'
                required
              />
            </div>

            <div>
              <label className='block text-sm font-medium text-gray-700'>Item description</label>
              <div className='mt-2 rounded-md border border-gray-300'>
                <div className='flex flex-wrap items-center gap-2 border-b border-gray-200 px-3 py-2 text-sm text-gray-600'>
                  <button
                    type='button'
                    onClick={() => formatDescription('bold')}
                    className='rounded px-2 py-1 font-semibold text-gray-700 hover:bg-gray-100'
                    aria-label='Bold'
                  >
                    B
                  </button>
                  <button
                    type='button'
                    onClick={() => formatDescription('underline')}
                    className='rounded px-2 py-1 text-gray-700 hover:bg-gray-100'
                    aria-label='Underline'
                  >
                    U
                  </button>
                  <button
                    type='button'
                    onClick={() => formatDescription('italic')}
                    className='rounded px-2 py-1 italic text-gray-700 hover:bg-gray-100'
                    aria-label='Italic'
                  >
                    I
                  </button>
                  <button
                    type='button'
                    onClick={() => applyListStyle('insertUnorderedList')}
                    className='rounded px-2 py-1 text-gray-700 hover:bg-gray-100'
                    aria-label='Bulleted list'
                  >
                    •
                  </button>
                  <button
                    type='button'
                    onClick={() => applyListStyle('insertOrderedList')}
                    className='rounded px-2 py-1 text-gray-700 hover:bg-gray-100'
                    aria-label='Numbered list'
                  >
                    1.
                  </button>
                  <select
                    onChange={(e) => formatDescription('fontName', e.target.value)}
                    className='rounded border border-gray-200 bg-white px-2 py-1 text-xs text-gray-700'
                    defaultValue=''
                  >
                    <option value='' disabled>
                      Font
                    </option>
                    <option value='Georgia, serif'>Georgia</option>
                    <option value='Times New Roman, serif'>Times</option>
                    <option value='Arial, sans-serif'>Arial</option>
                    <option value='Verdana, sans-serif'>Verdana</option>
                  </select>
                  <select
                    onChange={(e) => formatDescription('fontSize', e.target.value)}
                    className='rounded border border-gray-200 bg-white px-2 py-1 text-xs text-gray-700'
                    defaultValue=''
                  >
                    <option value='' disabled>
                      Size
                    </option>
                    <option value='2'>Small</option>
                    <option value='3'>Normal</option>
                    <option value='4'>Large</option>
                    <option value='5'>XL</option>
                  </select>
                  <input
                    type='color'
                    onChange={(e) => formatDescription('foreColor', e.target.value)}
                    className='h-7 w-7 rounded border border-gray-200 p-0'
                    aria-label='Text color'
                  />
                </div>
                <div className='relative'>
                  {descriptionText.length === 0 && (
                    <div className='pointer-events-none absolute left-3 top-3 text-sm text-gray-400'>
                      Describe condition, included items, and delivery details.
                    </div>
                  )}
                  <div
                    ref={descriptionRef}
                    contentEditable
                    onInput={handleDescriptionInput}
                    onFocus={() => {
                      isDescriptionFocusedRef.current = true;
                    }}
                    onBlur={() => {
                      isDescriptionFocusedRef.current = false;
                    }}
                    className='min-h-[140px] w-full px-3 py-2 text-sm text-gray-800 focus:outline-none'
                  />
                </div>
              </div>
            </div>

            <div>
              <div className='flex items-center justify-between'>
                <label className='block text-sm font-medium text-gray-700'>Item specifics</label>
                <button
                  type='button'
                  onClick={addItemSpecific}
                  className='inline-flex h-10 w-10 items-center justify-center rounded-full text-orange-600 hover:bg-orange-50'
                  aria-label='Add another item specific'
                >
                  <PlusCircle className='h-5 w-5' />
                </button>
              </div>
              <div className='mt-3 space-y-3'>
                {itemSpecifics.map((item, index) => (
                  <div key={item.id} className='grid gap-3 sm:grid-cols-[1fr_1fr_auto]'>
                    <input
                      value={item.label}
                      onChange={(e) => updateItemSpecific(index, 'label', e.target.value)}
                      className='w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400 focus:border-orange-400'
                      placeholder='Condition'
                      required
                    />
                    <input
                      value={item.value}
                      onChange={(e) => updateItemSpecific(index, 'value', e.target.value)}
                      className='w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400 focus:border-orange-400'
                      placeholder='Like new'
                      required
                    />
                    <button
                      type='button'
                      onClick={() => removeItemSpecific(index)}
                      className='inline-flex h-10 w-10 items-center justify-center rounded-full text-gray-500 hover:bg-white'
                      disabled={itemSpecifics.length === 1}
                      aria-label='Remove item specific'
                    >
                      <X className='h-4 w-4' />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <label className='block text-sm font-medium text-gray-700'>Item photos</label>
              <div className='mt-2 rounded-md border border-gray-300 px-3 py-6'>
                <div className='flex flex-col items-center justify-center gap-3 text-center'>
                  <button
                    type='button'
                    onClick={() => imageInputRef.current?.click()}
                    className='inline-flex h-10 w-10 items-center justify-center rounded-full bg-orange-500 text-white shadow-sm hover:bg-orange-600'
                    aria-label='Add pictures'
                  >
                    <PlusCircle className='h-5 w-5' />
                  </button>
                  <p className='text-xs text-gray-500'>PNG, JPG, or GIF. At least one image is required.</p>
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
              <label className='block text-sm font-medium text-gray-700'>Item videos</label>
              <div className='mt-2 rounded-md border border-gray-300 px-3 py-6'>
                <div className='flex flex-col items-center justify-center gap-3 text-center'>
                  <button
                    type='button'
                    onClick={() => videoInputRef.current?.click()}
                    className='inline-flex h-10 w-10 items-center justify-center rounded-full border border-orange-200 text-orange-600 hover:bg-orange-50'
                    aria-label='Add videos'
                  >
                    <PlusCircle className='h-5 w-5' />
                  </button>
                  <p className='text-xs text-gray-500'>MP4 or MOV (optional).</p>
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

            {step === 1 && (<div className='space-y-4'>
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
                              loop
                              playsInline
                            />
                          ) : (
                            <div className='flex h-full w-full items-center justify-center text-xs text-gray-400'>
                              Preview
                            </div>
                          )}
                        </div>
                        <div>
                          <div className='text-lg font-semibold text-gray-900'>{game.title}</div>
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
                          </div>
                        </div>
                      </div>
                      <button
                        type='button'
                        onClick={() => setGameId(String(game.id))}
                        className={`inline-flex items-center rounded-lg px-4 py-2 text-sm font-semibold ${
                          selected
                            ? 'bg-orange-500 text-white'
                            : 'border border-orange-200 text-orange-600 hover:bg-orange-50'
                        }`}
                      >
                        {selected ? 'Selected' : 'Choose'}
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

            {step === 2 && (<div className='space-y-6'>
            <div>
              <h2 className='text-lg font-semibold text-gray-900'>Schedule & entry fee</h2>
              <p className='text-sm text-gray-600'>Feuds start immediately. Pick an end time (you can edit it later).</p>
            </div>

            <div className='grid gap-4 sm:grid-cols-2'>
              <div>
                <label className='block text-sm font-medium text-gray-700'>Start</label>
                <div className='mt-1 w-full rounded-md border border-gray-200 bg-white px-3 py-2 text-sm text-gray-700'>
                  Starts now
                </div>
                <p className='mt-1 text-xs text-gray-500'>Feuds go live immediately.</p>
              </div>
              <div>
                <label className='block text-sm font-medium text-gray-700'>End time</label>
                <input
                  type='datetime-local'
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className='mt-1 w-full rounded-md border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-orange-400 focus:border-orange-400'
                  required
                />
                <p className='mt-1 text-xs text-gray-500'>Choose when this Feud ends (editable later).</p>
              </div>
            </div>

            <div>
              <label className='block text-sm font-medium text-gray-700'>Entry fee (USD)</label>
              <input
                type='number'
                min='1'
                max='20'
                step='0.01'
                value={entryFee}
                onChange={handleEntryFeeChange}
                className='mt-1 w-full rounded-md border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-orange-400 focus:border-orange-400'
                required
              />
              <p className={`mt-1 text-xs ${entryFeeTooHigh ? 'text-red-500' : 'text-gray-500'}`}>
                Maximum entry fee is $20.00.
              </p>
            </div>

            <div className='border-t border-gray-200 pt-4'>
              <div className='flex flex-wrap items-center justify-between gap-3'>
                <div>
                  <div className='flex items-center gap-2 text-sm font-semibold text-gray-800'>
                    <span>Payout account</span>
                    {connectCompleted && (
                      <span className='inline-flex h-5 w-5 items-center justify-center rounded-full bg-emerald-500 text-xs text-white'>
                        ✓
                      </span>
                    )}
                  </div>
                  <div className='mt-1 text-sm text-gray-600'>
                    We use Stripe Connect as an escrow. Funds are released to you after the winner confirms receipt.
                    Click the button to connect your Stripe account and start onboarding.
                  </div>
                  {!payoutReady && (
                    <div className='mt-1 text-xs text-red-500'>Connect a payout account to continue.</div>
                  )}
                </div>
                <button
                  type='button'
                  onClick={handleConnectPayouts}
                  className='inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-60'
                  style={{ backgroundColor: '#635BFF' }}
                  disabled={connectLoading}
                >
                  <span>
                    {connectLoading
                      ? 'Opening...'
                      : connectStatus?.connected
                      ? 'Update payout details'
                      : 'Connect payout account'}
                  </span>
                </button>
              </div>
              {connectError && connectTouched && (
                <div className='mt-2 text-xs text-red-500'>
                  {connectError.message || 'Unable to load Stripe Connect status.'}
                </div>
              )}

              <div className='mt-4'>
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
          </div>
        )}

            {step === 3 && (<div className='space-y-6'>
              <div>
                <h2 className='text-lg font-semibold text-gray-900'>Customize your FEUD</h2>
                <p className='text-sm text-gray-600'>Design how your FEUD looks to players.</p>
                </div>

              <div className='space-y-8'>
              {/* Controls */}
              <div className='space-y-4'>
                <div className='flex flex-col gap-4 lg:flex-row lg:items-end lg:gap-6'>
                  <div className='flex-1'>
                    <label className='text-sm font-semibold text-gray-800'>Template</label>
                    <select
                      value={template}
                      onChange={(e) => setTemplate(e.target.value)}
                      className='mt-1 w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-orange-400 focus:outline-none focus:ring-2 focus:ring-orange-200'
                    >
                      <option value='classic'>Classic (balanced gallery)</option>
                      <option value='showcase'>Showcase (hero media)</option>
                      <option value='minimal'>Minimal (text forward)</option>
                    </select>
                  </div>

                  <div className='flex-1'>
                    <label className='text-sm font-semibold text-gray-800'>Layout</label>
                    <select
                      value={layout}
                      onChange={(e) => setLayout(e.target.value)}
                      className='mt-1 w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-orange-400 focus:outline-none focus:ring-2 focus:ring-orange-200'
                    >
                      <option value='gallery-left'>Gallery left</option>
                      <option value='gallery-right'>Gallery right</option>
                      <option value='gallery-top'>Gallery top</option>
                    </select>
                  </div>

                  <div className='flex-1'>
                    <label className='text-sm font-semibold text-gray-800'>Typography</label>
                    <select
                      value={typography}
                      onChange={(e) => setTypography(e.target.value)}
                      className='mt-1 w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-orange-400 focus:outline-none focus:ring-2 focus:ring-orange-200'
                    >
                      <option value='inter'>Inter (modern)</option>
                      <option value='georgia'>Georgia (serif)</option>
                      <option value='vollkorn'>Vollkorn (serif display)</option>
                    </select>
                  </div>
                </div>

                <div className='flex flex-col gap-4 lg:flex-row lg:items-end lg:gap-6'>
                  <div className='flex-1'>
                    <label className='text-sm font-semibold text-gray-800'>Accent color</label>
                    <input
                      type='color'
                      value={accent}
                      onChange={(e) => setAccent(e.target.value)}
                      className='mt-1 h-10 w-full rounded-lg border border-gray-200 cursor-pointer'
                    />
                  </div>
                  <div className='flex-1'>
                    <label className='text-sm font-semibold text-gray-800'>Background color</label>
                    <input
                      type='color'
                      value={background}
                      onChange={(e) => setBackground(e.target.value)}
                      className='mt-1 h-10 w-full rounded-lg border border-gray-200 cursor-pointer'
                    />
                  </div>
                  <div className='flex-1'>
                    <label className='text-sm font-semibold text-gray-800'>Text color</label>
                    <input
                      type='color'
                      value={textColor}
                      onChange={(e) => setTextColor(e.target.value)}
                      className='mt-1 h-10 w-full rounded-lg border border-gray-200 cursor-pointer'
                    />
                  </div>
                </div>
              </div>

              {/* Live preview */}
              <div className='rounded-2xl border border-gray-200 bg-[#f7f7f9] p-4 shadow-sm'>
                <div className='mb-3 flex items-center gap-2'>
                  <span className='h-3 w-3 rounded-full bg-red-400' aria-hidden='true' />
                  <span className='h-3 w-3 rounded-full bg-amber-300' aria-hidden='true' />
                  <span className='h-3 w-3 rounded-full bg-emerald-400' aria-hidden='true' />
                </div>
                <div
                  className='rounded-xl border border-gray-200 p-6'
                  style={{ fontFamily: previewFontFamily, backgroundColor: background, color: textColor }}
                >
                  <div className={`grid gap-6 ${layout === 'gallery-top' ? '' : 'lg:grid-cols-[1.2fr_0.8fr]'}`}>
                  {/* Media */}
                  <div className={`${layout === 'gallery-right' ? 'lg:order-2' : ''}`}>
                    <div className='grid grid-cols-2 gap-3'>
                      {existingImageEntries.slice(0, 4).map(({ item, index }) => {
                        const url = resolveImageUrl(item);
                        return (
                          <div key={item.path || item.url || index} className='overflow-hidden rounded-lg border border-gray-200'>
                            {url ? (
                              <img src={url} alt={`Media ${index + 1}`} className='h-32 w-full object-cover' />
                            ) : (
                              <div className='h-32 w-full flex items-center justify-center text-xs text-gray-400 bg-gray-50'>Media</div>
                            )}
                          </div>
                        );
                      })}
                      {imagePreviews.slice(0, 4).map((preview, index) => (
                        <div key={preview.url} className='overflow-hidden rounded-lg border border-gray-200'>
                          <img src={preview.url} alt={`New media ${index + 1}`} className='h-32 w-full object-cover' />
                        </div>
                      ))}
                      {(existingImageEntries.length + imagePreviews.length) === 0 && (
                        <div className='col-span-2 h-40 rounded-lg border border-dashed border-gray-300 flex items-center justify-center text-xs text-gray-500'>
                          No media yet
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Details */}
                  <div>
                    <div className='inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-semibold' style={{ backgroundColor: `${accent}1A`, color: accent, border: `1px solid ${accent}55` }}>
                      FEUD Preview
                    </div>
                    <h2 className='mt-3 text-2xl font-bold' style={{ color: textColor }}>{title || 'Your FEUD Title'}</h2>
                    <div className='mt-2 text-sm' style={{ color: textColor, opacity: 0.8 }}>{description ? <div dangerouslySetInnerHTML={{ __html: description }} /> : <div style={{ color: textColor, opacity: 0.6 }}>Your item description will appear here</div>}</div>
                    
                    {/* Item specifics */}
                    {itemSpecifics.some(item => item.label.trim()) && (
                      <div className='mt-4 space-y-2'>
                        {itemSpecifics.map((item) => {
                          if (!item.label.trim()) return null;
                          return (
                            <div key={item.id} className='flex text-xs gap-2'>
                              <span style={{ color: accent, fontWeight: 600 }}>{item.label}:</span>
                              <span style={{ color: textColor, opacity: 0.7 }}>{item.value || '—'}</span>
                            </div>
                          );
                        })}
                      </div>
                    )}
                    
                    <div className='mt-4'>
                      <button type='button' className='rounded-lg px-4 py-2 text-sm font-semibold text-white' style={{ backgroundColor: accent }}>
                        Buy pass
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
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

              {step < steps.length - 1 ? (
                <button
                  type='button'
                  onClick={(event) => {
                    event.preventDefault();
                    goNext();
                  }}
                  disabled={(step === 0 && !canProceedListing) || (step === 1 && !canProceedGame)}
                  className='inline-flex items-center rounded-lg bg-orange-500 px-5 py-2 text-sm font-semibold text-white shadow-sm hover:bg-orange-600 disabled:opacity-50'
                >
                  Next
                </button>
              ) : (
                // If editing keep submit behavior, otherwise open T&C modal first
                isEditing ? (
                  <button
                    type='submit'
                    disabled={!canSubmit}
                    className='inline-flex items-center rounded-lg bg-orange-500 px-5 py-2 text-sm font-semibold text-white shadow-sm hover:bg-orange-600 disabled:opacity-50'
                  >
                    {saving ? (isEditing ? 'Saving...' : 'Creating...') : 'Save changes'}
                  </button>
                ) : (
                  <>
                    <button
                      type='button'
                      onClick={() => setShowTermsModal(true)}
                      disabled={!canSubmit}
                      className='inline-flex items-center rounded-lg bg-orange-500 px-5 py-2 text-sm font-semibold text-white shadow-sm hover:bg-orange-600 disabled:opacity-50'
                    >
                      {saving ? 'Creating...' : 'Create Feud'}
                    </button>

                    {showTermsModal && (
                      <div className='fixed inset-0 z-50 flex items-center justify-center'>
                        <div className='fixed inset-0 bg-black/40' onClick={() => { setShowTermsModal(false); setAcceptedTerms(false); }} />
                        <div className='relative z-50 max-w-3xl w-full mx-4 bg-white rounded-lg shadow-lg overflow-auto max-h-[80vh]'>
                          <div className='flex items-start justify-between p-6 border-b'>
                            <h3 className='text-lg font-semibold'>Terms & Conditions</h3>
                            <button
                              aria-label='Close'
                              className='text-gray-500 hover:text-gray-700'
                              onClick={() => { setShowTermsModal(false); setAcceptedTerms(false); }}
                            >
                              ×
                            </button>
                          </div>
                          <div className='p-6'>
                            {/* Reuse the disclaimer content component */}
                            <div className='prose max-w-none'>
                              {/* Lazy import-like render by requiring the component inline to avoid hoisting issues */}
                              <div>
                                {/* Disclaimer content markup copied for isolation */}
                                <div className='flex items-center gap-4'>
                                  <img src='/feud-logo.png' alt='FEUD' className='h-16 w-auto' />
                                  <h4 className='text-xl font-bold'>DISCLAIMER</h4>
                                </div>

                                <ul className='mt-4 list-disc pl-6 space-y-3 text-sm text-neutral-700'>
                              <li>FEUD maintains strict standards for acceptable content. Any listing that contains unlawful, abusive, hateful, sexually explicit, exploitative, or otherwise unethical material will be removed. Users who post such content may have their accounts suspended or permanently banned; enforcement actions will be taken in accordance with FEUD’s Terms of Service and applicable law.</li>
                              <li>Gross revenues from each FEUD are held in escrow until the winner confirms receipt of the prize. After receipt is confirmed, the proceeds will be released to the FEUD creator’s configured Stripe payout account.</li>
                              <li>FEUD retains a 6% platform fee from the gross revenue of every FEUD; 94% of gross revenue is payable to the FEUD creator.</li>
                              <li>If a FEUD is cancelled while active, all purchasers who bought access passes for that FEUD will receive a full refund of their ticket price.</li>
                              <li>Every FEUD starts immediately when created. The end time is chosen by the creator and can be adjusted while the FEUD is active.</li>
                              <li>FEUD creators are required to provide tracking information for shipped prizes. Tracking numbers must be uploaded to verify delivery to the winner and to support release of escrowed funds.</li>
                              <li className='text-red-600 font-semibold'>All FEUD games are 100% skill-based; outcomes do not depend on randomness, chance, or gambling.</li>
                            </ul>
                          </div>
                        </div>

                        <div className='mt-6'>
                          <label className='inline-flex items-center gap-2'>
                            <input
                              type='checkbox'
                              checked={acceptedTerms}
                              onChange={(e) => setAcceptedTerms(e.target.checked)}
                              className='h-4 w-4'
                            />
                            <span className='text-sm'>I have read and understood the terms and condition</span>
                          </label>
                        </div>
                      </div>
                      <div className='flex items-center justify-end gap-3 p-4 border-t'>
                        <button
                          type='button'
                          className='rounded-lg border px-4 py-2 text-sm text-gray-700'
                          onClick={() => { setShowTermsModal(false); setAcceptedTerms(false); }}
                        >
                          Cancel
                        </button>
                        <button
                          type='button'
                          disabled={!acceptedTerms}
                          onClick={async () => await submitAfterAcceptance()}
                          className='rounded-lg bg-orange-500 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50'
                        >
                          Create
                        </button>
                      </div>
                    </div>
                  </div>
                )}
                      {/* Removed TocDialog-based trigger and stray Button — Create flow uses modal above */}
              </>
            )
          )}
        </div>
          </form>
        </div>
      </div>
    </div>
  );
}

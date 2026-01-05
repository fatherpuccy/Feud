import { useEffect, useMemo, useRef, useState } from "react";
import { PlusCircle, X } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { ErrorAlert } from "../components/ErrorAlert";
import { Loading } from "../components/Loading";
import { gameLibraryList, feudCreate, uploadFile } from "../api/feudMarketplaceService";
import { useAuth } from "../hooks/useAuth";
import resolveImageUrl from "../lib/resolveImageUrl";
import {
  Stepper,
  StepperDescription,
  StepperIndicator,
  StepperItem,
  StepperNav,
  StepperSeparator,
  StepperTitle,
  StepperTrigger,
} from "../components/ui/stepper";

const DEFAULT_START_TIME = "12:00:00";

const resolveVideoUrl = (video) => {
  if (!video) return null;
  if (typeof video === "string") return resolveImageUrl(video);
  return resolveImageUrl(video?.url || video?.path || video?.src);
};

const formatDateInputValue = (date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const buildFixedStart = (dateValue) => {
  if (!dateValue) return null;
  return new Date(`${dateValue}T${DEFAULT_START_TIME}`);
};

export default function CreateFeud() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [step, setStep] = useState(0);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const itemSpecificIdRef = useRef(1);
  const [itemSpecifics, setItemSpecifics] = useState([{ id: 1, label: "", value: "" }]);
  const [imageFiles, setImageFiles] = useState([]);
  const [videoFiles, setVideoFiles] = useState([]);
  const [videoPreviews, setVideoPreviews] = useState([]);
  const [imagePreviews, setImagePreviews] = useState([]);
  const imageInputRef = useRef(null);
  const videoInputRef = useRef(null);

  const [startDate, setStartDate] = useState("");
  const [entryFee, setEntryFee] = useState("6");
  const [entryFeeTooHigh, setEntryFeeTooHigh] = useState(false);

  const [gameId, setGameId] = useState("");
  const [games, setGames] = useState([]);
  const [loadingGames, setLoadingGames] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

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

  const steps = [
    { id: 1, label: "Listing", description: "Item details + media" },
    { id: 2, label: "Game selection", description: "Choose a game" },
    { id: 3, label: "Schedule & entry fee", description: "Set timing + fee" },
  ];

  const minStartDate = useMemo(() => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    return formatDateInputValue(tomorrow);
  }, []);

  const endDateLabel = useMemo(() => {
    const start = buildFixedStart(startDate);
    if (!start || Number.isNaN(start.getTime())) return "";
    const end = new Date(start.getTime() + 24 * 60 * 60 * 1000);
    return `${formatDateInputValue(end)} ${DEFAULT_START_TIME}`;
  }, [startDate]);

  const validItemSpecifics = useMemo(() => {
    return itemSpecifics.length > 0 && itemSpecifics.every((item) => item.label.trim() && item.value.trim());
  }, [itemSpecifics]);

  const canProceedListing = useMemo(() => {
    return title.trim() && description.trim() && validItemSpecifics && imageFiles.length > 0;
  }, [title, description, validItemSpecifics, imageFiles]);

  const canProceedGame = useMemo(() => {
    return Boolean(gameId);
  }, [gameId]);

  const maxStepAllowed = useMemo(() => {
    if (canProceedListing && canProceedGame) return 3;
    if (canProceedListing) return 2;
    return 1;
  }, [canProceedListing, canProceedGame]);

  const entryFeeValue = Number(entryFee);
  const isEntryFeeValid = !Number.isNaN(entryFeeValue) && entryFeeValue > 0 && entryFeeValue <= 20;

  const handleEntryFeeChange = (event) => {
    const nextValue = event.target.value;
    const numericValue = Number(nextValue);
    if (!Number.isNaN(numericValue) && numericValue > 20) {
      setEntryFee("");
      setEntryFeeTooHigh(true);
      return;
    }
    setEntryFee(nextValue);
    if (entryFeeTooHigh) setEntryFeeTooHigh(false);
  };

  const canSubmit = useMemo(() => {
    return Boolean(startDate) && isEntryFeeValid && !saving;
  }, [startDate, isEntryFeeValid, saving]);

  const handleImageFiles = (event) => {
    const next = Array.from(event.target.files || []);
    setImageFiles((prev) => [...prev, ...next]);
    event.target.value = "";
  };

  const handleVideoFiles = (event) => {
    const next = Array.from(event.target.files || []);
    setVideoFiles((prev) => [...prev, ...next]);
    event.target.value = "";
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

  const updateItemSpecific = (index, field, value) => {
    setItemSpecifics((prev) =>
      prev.map((item, idx) => (idx === index ? { ...item, [field]: value } : item))
    );
  };

  const addItemSpecific = () => {
    const nextId = itemSpecificIdRef.current + 1;
    itemSpecificIdRef.current = nextId;
    setItemSpecifics((prev) => [...prev, { id: nextId, label: "", value: "" }]);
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
    if (!user) {
      navigate("/login");
      return;
    }
    if (!canSubmit) return;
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
              type: attachment.type || file.type || attachment.mime || "application/octet-stream",
            };
          })
        );
        uploadedMedia = uploads.filter(Boolean);
      }

      const payload = {
        title: title.trim(),
        description: description.trim(),
        game_id: Number(gameId),
        entry_fee_usd: entryFeeValue,
        start_time: buildFixedStart(startDate).toISOString(),
        item_specifics: itemSpecifics,
        item_media: uploadedMedia.length > 0 ? uploadedMedia : undefined,
      };

      await feudCreate(payload);
      navigate("/profile");
    } catch (e) {
      setError(e);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-7xl mx-0 px-4 sm:px-6 lg:px-8 py-10 bg-white">
      <div className="mt-8 grid gap-10 lg:grid-cols-[260px_minmax(0,1fr)]">
        <div>
          <Stepper
            orientation="vertical"
            value={step + 1}
            onValueChange={(value) => setStep(Math.max(0, value - 1))}
            className="sticky top-24"
          >
            <StepperNav className="gap-7">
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
                    className="items-start"
                  >
                    <StepperTrigger className="items-start gap-3">
                      <StepperIndicator className="bg-white text-gray-500 data-[state=active]:bg-neutral-900 data-[state=active]:text-white data-[state=completed]:bg-emerald-500 data-[state=completed]:text-white">
                        {isCompleted ? "✓" : stepNumber}
                      </StepperIndicator>
                      <div className="space-y-1">
                        <StepperTitle className="text-gray-900 data-[state=inactive]:text-gray-700 data-[state=completed]:text-gray-900">
                          {item.label}
                        </StepperTitle>
                        <StepperDescription className="text-gray-500">{item.description}</StepperDescription>
                      </div>
                    </StepperTrigger>
                    {index < steps.length - 1 && (
                      <StepperSeparator className="ml-[11px] data-[state=active]:bg-emerald-500 data-[state=completed]:bg-emerald-500 data-[state=inactive]:bg-white" />
                    )}
                  </StepperItem>
                );
              })}
            </StepperNav>
          </Stepper>
        </div>

        <div>
          <h1 className="mt-2 flex items-center gap-3 text-3xl font-bold text-orange-600">
            <span>Create a</span>
            <img src="/feud-logo.png" alt="Feud" className="h-24 w-auto" />
          </h1>
          <p className="text-sm text-gray-600 mt-2">
            Complete each step to publish your Feud. All listing details and media are required before you can choose a game.
          </p>

          {error && (
            <div className="mb-6">
              <ErrorAlert error={error} />
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-6">
        {step === 0 && (
          <div className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-gray-700">Item title</label>
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-orange-400 focus:border-orange-400"
                placeholder="PlayStation 5 bundle"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700">Item description</label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={5}
                className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-orange-400 focus:border-orange-400"
                placeholder="Describe condition, included items, and delivery details."
                required
              />
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label className="block text-sm font-medium text-gray-700">Item specifics</label>
                <button
                  type="button"
                  onClick={addItemSpecific}
                  className="inline-flex h-8 w-8 items-center justify-center text-orange-600 hover:bg-orange-50 rounded-full"
                  aria-label="Add another item specific"
                >
                  <PlusCircle className="h-5 w-5" />
                </button>
              </div>
              <div className="mt-3 space-y-3">
                {itemSpecifics.map((item, index) => (
                  <div key={item.id} className="grid gap-3 sm:grid-cols-[1fr_1fr_auto]">
                    <input
                      value={item.label}
                      onChange={(e) => updateItemSpecific(index, "label", e.target.value)}
                      className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400 focus:border-orange-400"
                      placeholder="Condition"
                      required
                    />
                    <input
                      value={item.value}
                      onChange={(e) => updateItemSpecific(index, "value", e.target.value)}
                      className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400 focus:border-orange-400"
                      placeholder="Like new"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => removeItemSpecific(index)}
                      className="inline-flex h-10 w-10 items-center justify-center rounded-full text-gray-500 hover:bg-white"
                      disabled={itemSpecifics.length === 1}
                      aria-label="Remove item specific"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700">Item photos</label>
              <div className="mt-2 rounded-md border border-gray-300 px-3 py-6">
                <div className="flex flex-col items-center justify-center gap-3 text-center">
                  <button
                    type="button"
                    onClick={() => imageInputRef.current?.click()}
                    className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-orange-500 text-white shadow-sm hover:bg-orange-600"
                    aria-label="Add pictures"
                  >
                    <PlusCircle className="h-5 w-5" />
                  </button>
                  <p className="text-xs text-gray-500">PNG, JPG, or GIF. At least one image is required.</p>
                </div>
                <input
                  ref={imageInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handleImageFiles}
                  className="hidden"
                />
                {imagePreviews.length > 0 && (
                  <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
                    {imagePreviews.map((preview, index) => (
                      <div key={preview.url} className="relative overflow-hidden rounded-lg border border-gray-200">
                        <img
                          src={preview.url}
                          alt={preview.file.name}
                          className="h-24 w-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={() => removeImage(index)}
                          className="absolute right-2 top-2 inline-flex h-7 w-7 items-center justify-center rounded-full bg-white/90 text-gray-600 shadow hover:bg-white"
                          aria-label={`Remove ${preview.file.name}`}
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700">Item videos</label>
              <div className="mt-2 rounded-md border border-gray-300 px-3 py-6">
                <div className="flex flex-col items-center justify-center gap-3 text-center">
                  <button
                    type="button"
                    onClick={() => videoInputRef.current?.click()}
                    className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-orange-200 text-orange-600 hover:bg-orange-50"
                    aria-label="Add videos"
                  >
                    <PlusCircle className="h-5 w-5" />
                  </button>
                  <p className="text-xs text-gray-500">MP4 or MOV (optional).</p>
                </div>
                <input
                  ref={videoInputRef}
                  type="file"
                  accept="video/*"
                  multiple
                  onChange={handleVideoFiles}
                  className="hidden"
                />
                {videoPreviews.length > 0 && (
                  <div className="mt-4 grid gap-3 sm:grid-cols-2">
                    {videoPreviews.map((preview, index) => (
                      <div key={preview.url} className="relative overflow-hidden rounded-lg border border-gray-200">
                        <video
                          src={preview.url}
                          className="h-28 w-full object-cover"
                          muted
                          playsInline
                          loop
                          autoPlay
                          controls
                          preload="metadata"
                          onLoadedMetadata={(event) => {
                            event.currentTarget.play().catch(() => {});
                          }}
                        />
                        <button
                          type="button"
                          onClick={() => removeVideo(index)}
                          className="absolute right-2 top-2 inline-flex h-7 w-7 items-center justify-center rounded-full bg-white/90 text-gray-600 shadow hover:bg-white"
                          aria-label={`Remove ${preview.file.name}`}
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {step === 1 && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-semibold text-gray-900">Choose a game</h2>
                <p className="text-sm text-gray-600">Pick a game from your active library.</p>
              </div>
              {loadingGames && <Loading />}
            </div>

            {!loadingGames && (
              <div className="max-h-[560px] overflow-y-auto rounded-xl border border-gray-200 w-full">
                {games.map((game) => {
                  const selected = String(game.id) === String(gameId);
                  const previewUrl = resolveVideoUrl(game.preview_video);
                  return (
                    <div
                      key={game.id}
                      className={`flex flex-col gap-4 border-b border-gray-200 p-5 sm:flex-row sm:items-center sm:justify-between ${
                        selected ? "bg-orange-50" : "bg-white"
                      }`}
                    >
                      <div className="flex flex-1 gap-4">
                        <div className="h-28 w-44 overflow-hidden rounded-lg border border-gray-200 bg-white">
                          {previewUrl ? (
                            <video
                              src={previewUrl}
                              className="h-full w-full object-cover"
                              muted
                              loop
                              playsInline
                            />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center text-xs text-gray-400">
                              Preview
                            </div>
                          )}
                        </div>
                        <div>
                          <div className="text-lg font-semibold text-gray-900">{game.title}</div>
                          <p className="text-sm text-gray-600 max-w-xl">{game.description}</p>
                          <div className="mt-2 flex flex-wrap gap-4 text-xs text-gray-500">
                            <span>
                              <span className="font-semibold text-gray-700">Levels:</span>{" "}
                              {game.levels_count ?? "--"}
                            </span>
                            <span>
                              <span className="font-semibold text-gray-700">Avg duration:</span>{" "}
                              {game.avg_duration_minutes ?? "--"} min
                            </span>
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setGameId(String(game.id))}
                        className={`inline-flex items-center rounded-lg px-4 py-2 text-sm font-semibold ${
                          selected
                            ? "bg-orange-500 text-white"
                            : "border border-orange-200 text-orange-600 hover:bg-orange-50"
                        }`}
                      >
                        {selected ? "Selected" : "Choose"}
                      </button>
                    </div>
                  );
                })}
                {games.length === 0 && (
                  <div className="p-6 text-sm text-gray-600">No active games found.</div>
                )}
              </div>
            )}
          </div>
        )}

        {step === 2 && (
          <div className="space-y-6">
            <div>
              <h2 className="text-lg font-semibold text-gray-900">Schedule & entry fee</h2>
              <p className="text-sm text-gray-600">Start time is fixed at 12:00:00 and the Feud runs for 24 hours.</p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-sm font-medium text-gray-700">Start date (future only)</label>
                <input
                  type="date"
                  min={minStartDate}
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-orange-400 focus:border-orange-400"
                  required
                />
                <p className="mt-1 text-xs text-gray-500">Start time is fixed at {DEFAULT_START_TIME}.</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">End time</label>
                <div className="mt-1 w-full rounded-md border border-gray-200 bg-white px-3 py-2 text-sm text-gray-700">
                  {endDateLabel || "Select a start date"}
                </div>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700">Entry fee (USD)</label>
              <input
                type="number"
                min="1"
                max="20"
                step="0.01"
                value={entryFee}
                onChange={handleEntryFeeChange}
                className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-orange-400 focus:border-orange-400"
                required
              />
              <p className={`mt-1 text-xs ${entryFeeTooHigh ? "text-red-500" : "text-gray-500"}`}>
                Maximum entry fee is $20.00.
              </p>
            </div>
          </div>
        )}

        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={goBack}
            disabled={step === 0}
            className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-semibold text-gray-600 disabled:opacity-40"
          >
            Back
          </button>

          {step < steps.length - 1 ? (
            <button
              type="button"
              onClick={goNext}
              disabled={(step === 0 && !canProceedListing) || (step === 1 && !canProceedGame)}
              className="inline-flex items-center rounded-lg bg-orange-500 px-5 py-2 text-sm font-semibold text-white shadow-sm hover:bg-orange-600 disabled:opacity-50"
            >
              Next
            </button>
          ) : (
            <button
              type="submit"
              disabled={!canSubmit}
              className="inline-flex items-center rounded-lg bg-orange-500 px-5 py-2 text-sm font-semibold text-white shadow-sm hover:bg-orange-600 disabled:opacity-50"
            >
              {saving ? "Creating..." : "Create Feud"}
            </button>
          )}
        </div>
          </form>
        </div>
      </div>
    </div>
  );
}

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Camera } from "lucide-react";

export const PROFILE_PICTURE_MAX_BYTES = 5 * 1024 * 1024;
export const PROFILE_PICTURE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];

/** The error to show for a picked file, or null when it can be uploaded. */
export function profilePictureError(file, copy) {
  if (!PROFILE_PICTURE_TYPES.includes(file.type)) return copy.errorPhotoType;
  if (file.size > PROFILE_PICTURE_MAX_BYTES) return copy.errorPhotoTooLarge;
  return null;
}

/**
 * Circular photo picker used during player registration. Holds no upload logic:
 * it validates the chosen file and hands it to `onChange` (null when removed).
 *
 * `copy` needs: choosePhoto, changePhoto, removePhoto, errorPhotoType, errorPhotoTooLarge.
 */
export function ProfilePicturePicker({ file, onChange, copy, size = 64, layout = "row", disabled = false }) {
  const inputRef = useRef(null);
  const [error, setError] = useState(null);
  const preview = useMemo(() => (file ? URL.createObjectURL(file) : null), [file]);

  useEffect(() => () => {
    if (preview) URL.revokeObjectURL(preview);
  }, [preview]);

  const openPicker = () => {
    if (!disabled) inputRef.current?.click();
  };

  const handleFile = (event) => {
    const picked = event.target.files?.[0];
    // Cleared so picking the same file again still fires onChange.
    event.target.value = "";
    if (!picked) return;
    const problem = profilePictureError(picked, copy);
    setError(problem);
    if (!problem) onChange(picked);
  };

  const stacked = layout === "stacked";

  return (
    <div className={stacked ? "flex flex-col items-center gap-3" : "flex items-center gap-4"}>
      <button
        type="button"
        onClick={openPicker}
        disabled={disabled}
        aria-label={file ? copy.changePhoto : copy.choosePhoto}
        className="shrink-0 overflow-hidden rounded-full transition hover:opacity-90 disabled:opacity-50"
        style={{ width: size, height: size }}
      >
        {preview ? (
          <img src={preview} alt="" className="h-full w-full object-cover" />
        ) : (
          <span className="flex h-full w-full items-center justify-center rounded-full border border-dashed border-[color:var(--k-border)] bg-[color:var(--k-surface)] text-[color:var(--k-muted)]">
            <Camera className="h-1/3 w-1/3" aria-hidden="true" />
          </span>
        )}
      </button>
      <div className={stacked ? "flex flex-col items-center gap-1" : "min-w-0 space-y-1"}>
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={openPicker}
            disabled={disabled}
            className="text-xs font-semibold uppercase tracking-wider text-[color:var(--k-fg)] transition hover:opacity-70 disabled:opacity-50"
          >
            {file ? copy.changePhoto : copy.choosePhoto}
          </button>
          {file && (
            <button
              type="button"
              onClick={() => {
                setError(null);
                onChange(null);
              }}
              disabled={disabled}
              className="text-xs font-semibold uppercase tracking-wider text-[color:var(--k-muted)] transition hover:text-[color:var(--k-fg)] disabled:opacity-50"
            >
              {copy.removePhoto}
            </button>
          )}
        </div>
        {error && <p className="text-[11px] text-[color:var(--k-danger)]">{error}</p>}
      </div>
      <input
        ref={inputRef}
        type="file"
        accept={PROFILE_PICTURE_TYPES.join(",")}
        className="hidden"
        onChange={handleFile}
      />
    </div>
  );
}

export default ProfilePicturePicker;

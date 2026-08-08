// Draft handed off from the marketplace quick-start teaser to the full create page.
// Text fields go through sessionStorage so they survive the signup navigation; the
// selected File objects cannot be serialized, so they are kept in memory instead and
// are lost on a hard reload (the visitor simply re-picks their photos).

const DRAFT_KEY = 'feudQuickStartDraft';

let draftImageFiles = [];

const getStorage = () => {
  if (typeof window === 'undefined') return null;
  try {
    return window.sessionStorage;
  } catch (_) {
    // Storage can throw when cookies/site data are blocked.
    return null;
  }
};

export function saveQuickStartDraft({ title = '', description = '', itemSpecifics = [], imageFiles = [] } = {}) {
  draftImageFiles = Array.isArray(imageFiles) ? imageFiles : [];
  const storage = getStorage();
  if (!storage) return;
  try {
    storage.setItem(DRAFT_KEY, JSON.stringify({ title, description, itemSpecifics }));
  } catch (_) {
    // Quota or private-mode failure: the draft just won't be restored.
  }
}

export function readQuickStartDraft() {
  const storage = getStorage();
  let parsed = null;
  if (storage) {
    try {
      const raw = storage.getItem(DRAFT_KEY);
      parsed = raw ? JSON.parse(raw) : null;
    } catch (_) {
      parsed = null;
    }
  }
  if (!parsed && draftImageFiles.length === 0) return null;
  return {
    title: typeof parsed?.title === 'string' ? parsed.title : '',
    description: typeof parsed?.description === 'string' ? parsed.description : '',
    itemSpecifics: Array.isArray(parsed?.itemSpecifics) ? parsed.itemSpecifics : [],
    imageFiles: draftImageFiles,
  };
}

export function clearQuickStartDraft() {
  draftImageFiles = [];
  const storage = getStorage();
  if (!storage) return;
  try {
    storage.removeItem(DRAFT_KEY);
  } catch (_) {
    // Nothing to do — the draft is already unreachable.
  }
}

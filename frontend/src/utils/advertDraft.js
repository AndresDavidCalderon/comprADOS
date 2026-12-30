// Front-end only draft persistence for the advert editor.
// Only a single draft is ever kept; writing a new one overrides the previous.

const DRAFT_STORAGE_KEY = "advertDraft";

export const readAdvertDraft = () => {
  try {
    const raw = localStorage.getItem(DRAFT_STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    // Corrupted draft: treat as if there were none.
    return null;
  }
};

export const hasAdvertDraft = () => readAdvertDraft() !== null;

export const saveAdvertDraft = (draft) => {
  try {
    localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(draft));
  } catch {
    // Storage may be full or unavailable; drafting is best-effort.
  }
};

export const clearAdvertDraft = () => {
  try {
    localStorage.removeItem(DRAFT_STORAGE_KEY);
  } catch {
    // Ignore: nothing else we can do.
  }
};

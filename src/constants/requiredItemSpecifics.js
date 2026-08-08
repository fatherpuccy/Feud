// Item specifics every listing must provide. Shared by the full create flow and the
// marketplace quick-start teaser so both render the same required rows.
export const REQUIRED_ITEM_SPECIFICS = [
  { key: 'category', label: 'Category', valuePlaceholder: 'Select category' },
  { key: 'ships_from_country', label: 'Ships-from country', valuePlaceholder: 'Select country' },
  { key: 'condition', label: 'Condition', valuePlaceholder: 'Select condition' },
];

export const getRequiredSpecificKey = (label = '') => {
  const l = String(label).toLowerCase();
  if (l.includes('category')) return 'category';
  if (l.includes('condition')) return 'condition';
  if (l.includes('ship') && l.includes('country')) return 'ships_from_country';
  return null;
};

export const getRequiredSpecificMeta = (label = '') => {
  const key = getRequiredSpecificKey(label);
  if (!key) return null;
  return REQUIRED_ITEM_SPECIFICS.find((item) => item.key === key) || null;
};

export const createRequiredSpecifics = () =>
  REQUIRED_ITEM_SPECIFICS.map((item, index) => ({ id: index + 1, label: item.label, value: '' }));

# Template Selection Implementation Guide

## Changes Made:
1. ✅ Changed state variable in CreateFeud from multiple vars to `selectedTemplate`
2. ✅ Updated `buildDraft` function
3. ✅ Created template selection UI code
4. ✅ Created templates array with 4 options

## Manual Steps Required:

### Step 1: Replace Lines 204-210 in CreateFeud.jsx
**FIND:**
```javascript
setTemplate(draft.template || 'classic');
setLayout(draft.layout || 'gallery-left');
setAccent(draft.accent || '#f97316');
setBackground(draft.background || '#ffffff');
setTextColor(draft.textColor || '#111827');
setTypography(draft.typography || 'inter');
```

**REPLACE WITH:**
```javascript
setSelectedTemplate(draft.selectedTemplate || 'classic');
```

### Step 2: Replace Lines 268-277 in CreateFeud.jsx
**FIND:**
```javascript
const ap = data?.appearance || data?.appearance_config || null;
if (ap) {
  setTemplate(ap.template || 'classic');
  setLayout(ap.layout || 'gallery-left');
  setAccent(ap.accent || '#f97316');
  setBackground(ap.background || '#ffffff');
  setTextColor(ap.textColor || '#111827');
  setTypography(ap.typography || 'inter');
}
```

**REPLACE WITH:**
```javascript
const ap = data?.appearance || data?.appearance_config || null;
if (ap?.template) {
  setSelectedTemplate(ap.template);
}
```

### Step 3: Update steps array (Line 292-297)
**FIND:**
```javascript
const steps = [
  { id: 1, label: 'Listing', description: 'Item details + media' },
  { id: 2, label: 'Game selection', description: 'Choose a game' },
  { id: 3, label: 'Schedule & entry fee', description: 'Set timing + fee' },
  { id: 4, label: 'Customize', description: 'Design your appearance' },
];
```

**REPLACE WITH:**
```javascript
const steps = [
  { id: 1, label: 'Listing', description: 'Item details + media' },
  { id: 2, label: 'Game selection', description: 'Choose a game' },
  { id: 3, label: 'Schedule & entry fee', description: 'Set timing + fee' },
  { id: 4, label: 'Template', description: 'Choose your design' },
];
```

### Step 4: Add templates array BEFORE export default function CreateFeud() (around line 46)
```javascript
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
```

### Step 5: Update payload in handleSubmit (Lines 550-566)
**FIND:**
```javascript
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
```

**REPLACE WITH:**
```javascript
appearance: {
  template: selectedTemplate
},
appearance_config: {
  template: selectedTemplate
},
```

### Step 6: Remove Lines 583-588 (previewFontFamily)
**DELETE THIS:**
```javascript
const previewFontFamily = typography === 'inter' 
  ? 'Inter, sans-serif' 
  : typography === 'georgia' 
  ? 'Georgia, serif' 
  : 'Vollkorn, serif';
```

### Step 7: Replace step 3 content (Lines 1071-1226)
**FIND:** The entire section starting with `{step === 3 && (<div className='space-y-6'>` through the closing `)}` before the navigation buttons

**REPLACE WITH THE CONTENT FROM:** `TEMPLATE_STEP_REPLACEMENT.txt`

### Step 8: Update cloneFrom effect (around line 183)
**ADD AFTER line 185:**
```javascript
const template = data?.appearance?.template || data?.appearance_config?.template || 'classic';
setSelectedTemplate(template);
```

## Files Created:
- `TEMPLATE_STEP_REPLACEMENT.txt` - Contains the new step 3 template selection UI
- `CreateFeud_NEW.jsx` - Partial updated file for reference

## Next Steps After Manual Changes:
1. Test the template selection in create feud flow
2. Update FeudPublic.jsx to read and render based on selected template
3. Create the 3 additional template layouts
4. Update the backend table schema if needed

## Template Descriptions:
- **Classic**: Current FeudPublic layout (balanced, gallery-based)
- **Showcase**: Hero media at top, larger images, bold presentation
- **Minimal**: Text-forward, smaller media, clean and sophisticated
- **Premium**: Luxury spacing, elegant typography, premium feel

All templates will keep the neon aurora background as requested.

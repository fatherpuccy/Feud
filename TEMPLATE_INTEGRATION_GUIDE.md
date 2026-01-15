# FeudPublic Template Integration Guide

## Templates Created:
✅ **ClassicTemplate.jsx** - Current default layout (balanced gallery)
✅ **ShowcaseTemplate.jsx** - Hero media at top, bold presentation  
✅ **MinimalTemplate.jsx** - Text-forward, clean and sophisticated
✅ **PremiumTemplate.jsx** - Luxury layout with elegant spacing

All templates are located in: `src/components/`

## Integration Steps for FeudPublic.jsx:

### Step 1: Add imports at the top (after existing imports, around line 22)
```javascript
import ClassicTemplate from '../components/ClassicTemplate';
import ShowcaseTemplate from '../components/ShowcaseTemplate';
import MinimalTemplate from '../components/MinimalTemplate';
import PremiumTemplate from '../components/PremiumTemplate';
```

### Step 2: Add template selector function (around line 450, after sellerProfile useMemo)
```javascript
const selectedTemplate = useMemo(() => {
  const template = feud?.appearance?.template || feud?.appearance_config?.template || 'classic';
  return template;
}, [feud?.appearance, feud?.appearance_config]);

const templateProps = {
  feud,
  sellerProfile,
  mediaItems,
  activeMediaIndex,
  setActiveMediaIndex,
  formatDateTime,
  SpinningText,
  canConfirm,
};
```

### Step 3: Replace the main content section (Lines 611-897)
**FIND:** The section starting with `{!loading && feud && (` through the closing item listing `</section>`

**REPLACE WITH:**
```javascript
      {!loading && feud && (
        <>
          {/* Render template based on selection */}
          {selectedTemplate === 'showcase' && <ShowcaseTemplate {...templateProps} />}
          {selectedTemplate === 'minimal' && <MinimalTemplate {...templateProps} />}
          {selectedTemplate === 'premium' && <PremiumTemplate {...templateProps} />}
          {(selectedTemplate === 'classic' || !selectedTemplate) && <ClassicTemplate {...templateProps} />}

          <div className="flex items-center gap-3 text-gray-500 uppercase text-xs tracking-[0.28em] px-1 mt-10">
            <span className="text-gray-500">Game</span>
            <div className="flex-1 border-t border-gray-200" />
          </div>

          {/* Game section continues unchanged... */}
```

### Step 4: Keep all other sections unchanged
The following sections remain exactly as they are:
- Game section (starting around line 903)
- Registration section  
- Leaderboard section
- FeudCheckoutModal
- Play modal
- Footer

## What Each Template Shows:

### Classic (Default - Current Layout)
- Seller avatar + username (small, top left)
- Title and meta info
- Two-column layout: Media left, Details right
- Thumbnail strip below main image
- Traditional gallery feel

### Showcase
- Large seller avatar + username (prominent)
- Massive title (4xl-5xl)
- Hero image at 600px height
- Thumbnail strip with 6 columns
- Two-column description/details below
- Bold, attention-grabbing

### Minimal
- Centered, text-forward design
- Clean seller avatar (centered top)
- Light typography (font-light)
- Compact 400px media
- Dot pagination instead of thumbnails
- Maximum whitespace and breathing room
- Sophisticated, editorial feel

### Premium
- Luxury aesthetic with serif fonts
- Large 24x24 seller avatar with shadow
- Three-column elegant layout
- Rounded-3xl media with rings
- Gradient background cards
- Elegant thumbnail carousel
- High-end, premium presentation

## All Templates Include:
✅ Same neon aurora background (inherited from parent)
✅ Responsive design
✅ Media carousel with navigation
✅ All feud data (title, description, specifics, status)
✅ Seller profile information
✅ Spinning "BEST SCORE WINS IT!" badge

## Testing:
1. Create a feud and select each template at step 4
2. View the created feud public page
3. Verify the correct template renders
4. Test media navigation in each template
5. Verify responsive behavior on mobile

## Fallback:
If no template is specified or an invalid template is selected, the Classic template will render by default.

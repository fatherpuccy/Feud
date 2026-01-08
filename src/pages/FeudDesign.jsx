import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { feudGetById, feudUpdate } from "../api/feudMarketplaceService";
import resolveImageUrl from "../lib/resolveImageUrl";
import { Loading } from "../components/Loading";
import { ErrorAlert } from "../components/ErrorAlert";

const TEMPLATES = [
  { id: "classic", name: "Classic", desc: "Balanced card layout with gallery left" },
  { id: "showcase", name: "Showcase", desc: "Large media hero with details below" },
  { id: "minimal", name: "Minimal", desc: "Clean, text-forward layout" },
];

const LAYOUTS = [
  { id: "gallery-left", name: "Gallery Left" },
  { id: "gallery-right", name: "Gallery Right" },
  { id: "gallery-top", name: "Gallery Top" },
];

const TYPOGRAPHY = [
  { id: "inter", name: "Inter" },
  { id: "georgia", name: "Georgia" },
  { id: "vollkorn", name: "Vollkorn" },
];

export default function FeudDesign() {
  const navigate = useNavigate();
  const { feudId } = useParams();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [feud, setFeud] = useState(null);

  // Appearance settings
  const [template, setTemplate] = useState("classic");
  const [layout, setLayout] = useState("gallery-left");
  const [accent, setAccent] = useState("#f97316");
  const [background, setBackground] = useState("#ffffff");
  const [textColor, setTextColor] = useState("#111827");
  const [typography, setTypography] = useState("inter");

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const data = await feudGetById(feudId);
        if (cancelled) return;
        setFeud(data);
        // hydrate existing appearance if present
        const ap = data?.appearance || data?.appearance_config || null;
        if (ap) {
          setTemplate(ap.template || "classic");
          setLayout(ap.layout || "gallery-left");
          setAccent(ap.accent || "#f97316");
          setBackground(ap.background || "#ffffff");
          setTextColor(ap.textColor || "#111827");
          setTypography(ap.typography || "inter");
        }
      } catch (e) {
        if (!cancelled) setError(e);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [feudId]);

  const media = useMemo(() => {
    const list = Array.isArray(feud?.item_media) ? feud.item_media : [];
    return list.map(resolveImageUrl).filter(Boolean);
  }, [feud]);

  const title = feud?.title || "Untitled FEUD";
  const description = feud?.description || "No description";

  const appearancePayload = useMemo(() => ({
    template,
    layout,
    accent,
    background,
    textColor,
    typography,
  }), [template, layout, accent, background, textColor, typography]);

  const handleSaveDraft = async () => {
    try {
      setError(null);
      await feudUpdate(feudId, { appearance: appearancePayload, appearance_config: appearancePayload });
    } catch (e) {
      setError(e);
    }
  };

  const handlePublish = async () => {
    try {
      setError(null);
      await feudUpdate(feudId, { appearance: appearancePayload, appearance_config: appearancePayload, status: "active", start_time: new Date().toISOString() });
      navigate("/profile?tab=active");
    } catch (e) {
      setError(e);
    }
  };

  if (loading) return <div className="px-4 sm:px-6 lg:px-8 py-8"><Loading /></div>;

  return (
    <div className="mx-0 w-full px-4 sm:px-6 lg:px-8 py-10" style={{ background: background, color: textColor }}>
      {error && (
        <div className="mb-4"><ErrorAlert error={error} /></div>
      )}
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold" style={{ color: textColor }}>Design your FEUD</h1>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleSaveDraft}
            className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-white"
          >
            Save draft
          </button>
          <button
            type="button"
            onClick={handlePublish}
            className="rounded-lg bg-green-600 px-4 py-2 text-sm font-semibold text-white hover:bg-green-700"
          >
            Publish
          </button>
        </div>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-[360px_minmax(0,1fr)]">
        {/* Controls */}
        <div className="space-y-6">
          <div>
            <div className="text-sm font-semibold mb-2">Template</div>
            <div className="grid gap-3">
              {TEMPLATES.map(t => (
                <label key={t.id} className={`flex items-center justify-between rounded-lg border p-3 ${template === t.id ? 'border-orange-400 bg-orange-50' : 'border-gray-200 bg-white'}`}>
                  <div>
                    <div className="text-sm font-semibold">{t.name}</div>
                    <div className="text-xs text-gray-500">{t.desc}</div>
                  </div>
                  <input type="radio" name="template" checked={template === t.id} onChange={() => setTemplate(t.id)} />
                </label>
              ))}
            </div>
          </div>

          <div>
            <div className="text-sm font-semibold mb-2">Layout</div>
            <div className="grid gap-3">
              {LAYOUTS.map(l => (
                <label key={l.id} className={`flex items-center justify-between rounded-lg border p-3 ${layout === l.id ? 'border-orange-400 bg-orange-50' : 'border-gray-200 bg-white'}`}>
                  <div className="text-sm font-semibold">{l.name}</div>
                  <input type="radio" name="layout" checked={layout === l.id} onChange={() => setLayout(l.id)} />
                </label>
              ))}
            </div>
          </div>

          <div>
            <div className="text-sm font-semibold mb-2">Colors</div>
            <div className="grid gap-3">
              <label className="text-xs text-gray-600">Accent</label>
              <input type="color" value={accent} onChange={(e) => setAccent(e.target.value)} />
              <label className="text-xs text-gray-600">Background</label>
              <input type="color" value={background} onChange={(e) => setBackground(e.target.value)} />
              <label className="text-xs text-gray-600">Text</label>
              <input type="color" value={textColor} onChange={(e) => setTextColor(e.target.value)} />
            </div>
          </div>

          <div>
            <div className="text-sm font-semibold mb-2">Typography</div>
            <div className="grid gap-3">
              {TYPOGRAPHY.map(tp => (
                <label key={tp.id} className={`flex items-center justify-between rounded-lg border p-3 ${typography === tp.id ? 'border-orange-400 bg-orange-50' : 'border-gray-200 bg-white'}`}>
                  <div className="text-sm font-semibold">{tp.name}</div>
                  <input type="radio" name="typography" checked={typography === tp.id} onChange={() => setTypography(tp.id)} />
                </label>
              ))}
            </div>
          </div>
        </div>

        {/* Live preview */}
        <div className="rounded-xl border border-gray-200 bg-white p-6" style={{ fontFamily: typography === 'inter' ? 'Inter, sans-serif' : typography === 'georgia' ? 'Georgia, serif' : '\'Vollkorn\', serif' }}>
          <div className={`grid gap-6 ${layout === 'gallery-top' ? '' : 'lg:grid-cols-[1.2fr_0.8fr]'}`}>
            {/* Media */}
            <div className={`${layout === 'gallery-right' ? 'lg:order-2' : ''}`}>
              <div className="grid grid-cols-2 gap-3">
                {media.slice(0,4).map((m, i) => (
                  <div key={m + i} className="overflow-hidden rounded-lg border border-gray-200">
                    <img src={m} alt={`Media ${i+1}`} className="h-32 w-full object-cover" />
                  </div>
                ))}
                {media.length === 0 && (
                  <div className="col-span-2 h-40 rounded-lg border border-dashed border-gray-300 flex items-center justify-center text-xs text-gray-500">
                    No media yet
                  </div>
                )}
              </div>
            </div>

            {/* Details */}
            <div>
              <div className="inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-semibold" style={{ backgroundColor: `${accent}1A`, color: accent, border: `1px solid ${accent}55` }}>
                FEUD Preview
              </div>
              <h2 className="mt-3 text-2xl font-bold" style={{ color: textColor }}>{title}</h2>
              <div className="mt-2 text-sm text-gray-600" dangerouslySetInnerHTML={{ __html: description }} />
              <div className="mt-4">
                <button type="button" className="rounded-lg px-4 py-2 text-sm font-semibold text-white" style={{ backgroundColor: accent }}>
                  Buy pass
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom publish CTA for mobile */}
      <div className="mt-8 flex items-center justify-end gap-2">
        <button
          type="button"
          onClick={handleSaveDraft}
          className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-white"
        >
          Save draft
        </button>
        <button
          type="button"
          onClick={handlePublish}
          className="rounded-lg bg-green-600 px-4 py-2 text-sm font-semibold text-white hover:bg-green-700"
        >
          Publish
        </button>
      </div>
    </div>
  );
}

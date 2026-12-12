import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  Image as ImageIcon,
  Loader2,
  Save,
  Trash2,
  Upload,
} from 'lucide-react';
import { isRtlLanguage, THUMBNAIL_PRESETS, WORLD_LANGUAGES } from '../lib/constants';
import { aiApi, ThumbnailLabResponse } from '../services/api';
import { useWorkspace } from '../hooks/useWorkspace';

export const ThumbnailLabPage: React.FC = () => {
  const { profile, thumbnails, addThumbnail, removeThumbnail, recordAiRequest, recordExport } =
    useWorkspace();

  const [topic, setTopic] = useState('How AI Is Transforming Solo YouTube Channels in 2026');
  const [language, setLanguage] = useState(profile.preferredLanguage || 'English');
  const [aspectRatio, setAspectRatio] = useState<'16:9' | '9:16'>('16:9');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [concepts, setConcepts] = useState<ThumbnailLabResponse['concepts']>([]);
  const [activeConceptIdx, setActiveConceptIdx] = useState(0);

  // Interactive Canvas Controls
  const [headline, setHeadline] = useState('AI CHANNEL ENGINE');
  const [subheadline, setSubheadline] = useState('ZERO TO 100K BLUEPRINT');
  const [presetId, setPresetId] = useState<string>(THUMBNAIL_PRESETS[0].id);
  const [accentColor, setAccentColor] = useState('#22D3EE');
  const [fontSizeScale, setFontSizeScale] = useState(100);
  const [customBgUrl, setCustomBgUrl] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [copiedPrompt, setCopiedPrompt] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const activePreset =
    THUMBNAIL_PRESETS.find((p) => p.id === presetId) || THUMBNAIL_PRESETS[0];

  const drawCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const isVertical = aspectRatio === '9:16';
    const W = isVertical ? 720 : 1280;
    const H = isVertical ? 1280 : 720;
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const renderForeground = () => {
      // Measured dark contrast scrim for crisp readability
      const grad = ctx.createLinearGradient(0, 0, W, H);
      grad.addColorStop(0, 'rgba(9, 13, 26, 0.72)');
      grad.addColorStop(0.5, 'rgba(9, 13, 26, 0.38)');
      grad.addColorStop(1, 'rgba(9, 13, 26, 0.82)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);

      // Subtle frame line
      ctx.strokeStyle = `${accentColor}55`;
      ctx.lineWidth = 4;
      ctx.strokeRect(26, 26, W - 52, H - 52);

      const rtl = isRtlLanguage(language);
      ctx.direction = rtl ? 'rtl' : 'ltr';
      ctx.textAlign = isVertical ? 'center' : rtl ? 'right' : 'left';
      const anchorX = isVertical ? W / 2 : rtl ? W - 90 : 90;
      const maxTextW = isVertical ? W - 120 : W - 220;

      // Subheadline kicker
      const subSize = Math.round((isVertical ? 34 : 30) * (fontSizeScale / 100));
      ctx.font = `700 ${subSize}px "Plus Jakarta Sans", "Noto Sans Devanagari", "Noto Sans Arabic", sans-serif`;
      ctx.fillStyle = accentColor;
      ctx.fillText(subheadline.trim() || 'CREATOR STUDIO', anchorX, isVertical ? H * 0.36 : H * 0.34, maxTextW);

      // Main headline wrapped cleanly
      const mainSize = Math.round((isVertical ? 78 : 94) * (fontSizeScale / 100));
      ctx.font = `800 ${mainSize}px "Plus Jakarta Sans", "Noto Sans Devanagari", "Noto Sans Arabic", sans-serif`;
      ctx.fillStyle = '#FFFFFF';
      ctx.shadowColor = 'rgba(0, 0, 0, 0.75)';
      ctx.shadowBlur = 18;
      ctx.shadowOffsetY = 6;

      const words = (headline.trim() || 'YOUR HEADLINE').split(/\s+/);
      const lines: string[] = [];
      let current = '';
      for (const word of words) {
        const test = current ? `${current} ${word}` : word;
        if (ctx.measureText(test).width > maxTextW && current) {
          lines.push(current);
          current = word;
        } else {
          current = test;
        }
      }
      if (current) lines.push(current);

      const lineHeight = mainSize * 1.14;
      let startY = isVertical ? H * 0.46 : H * 0.49;
      lines.slice(0, 3).forEach((line, idx) => {
        ctx.fillText(line, anchorX, startY + idx * lineHeight, maxTextW);
      });

      // Reset shadow and draw accent underline bar
      ctx.shadowBlur = 0;
      ctx.shadowOffsetY = 0;
      ctx.fillStyle = accentColor;
      const barW = isVertical ? 180 : 220;
      const barX = isVertical ? (W - barW) / 2 : rtl ? anchorX - barW : anchorX;
      ctx.fillRect(barX, startY + Math.min(3, lines.length) * lineHeight - mainSize * 0.55, barW, 10);
    };

    // Fallback base gradient
    const bgGrad = ctx.createLinearGradient(0, 0, W, H);
    bgGrad.addColorStop(0, '#090D1A');
    bgGrad.addColorStop(1, '#1E1B4B');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const imgRatio = img.width / img.height;
      const canvasRatio = W / H;
      let sx = 0;
      let sy = 0;
      let sw = img.width;
      let sh = img.height;
      if (imgRatio > canvasRatio) {
        sw = img.height * canvasRatio;
        sx = (img.width - sw) / 2;
      } else {
        sh = img.width / canvasRatio;
        sy = (img.height - sh) / 2;
      }
      ctx.drawImage(img, sx, sy, sw, sh, 0, 0, W, H);
      renderForeground();
    };
    img.onerror = () => renderForeground();
    img.src = customBgUrl || activePreset.bgImage;
  }, [aspectRatio, headline, subheadline, accentColor, fontSizeScale, language, customBgUrl, activePreset]);

  useEffect(() => {
    drawCanvas();
  }, [drawCanvas]);

  const handleGenerateConcepts = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSavedNotice(null);
    try {
      const { result } = await aiApi.thumbnails({ topic, language, aspectRatio });
      const list = result.concepts || [];
      setConcepts(list);
      if (list.length > 0) {
        applyConcept(list[0], 0);
      }
      await recordAiRequest();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Thumbnail concept generation failed.');
    } finally {
      setLoading(false);
    }
  };

  const applyConcept = (concept: ThumbnailLabResponse['concepts'][number], idx: number) => {
    setActiveConceptIdx(idx);
    setHeadline(concept.headline);
    setSubheadline(concept.subheadline);
    if (/^#[0-9a-fA-F]{6}$/.test(concept.paletteAccent)) {
      setAccentColor(concept.paletteAccent);
    }
    setPresetId(THUMBNAIL_PRESETS[idx % THUMBNAIL_PRESETS.length].id);
  };

  const handleDownloadPng = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `super-ai-thumbnail-${aspectRatio.replace(':', 'x')}.png`;
    a.click();
    recordExport();
  };

  const handleSaveDesign = async () => {
    const currentConcept = concepts[activeConceptIdx];
    await addThumbnail({
      projectTitle: topic,
      headline,
      subheadline,
      aspectRatio,
      language,
      visualStyle: currentConcept?.styleName || activePreset.name,
      themeId: presetId,
      promptText: currentConcept?.detailedImagePrompt || `Studio thumbnail for ${topic}`,
      abHypothesis: currentConcept?.abTestHypothesis || 'Compare high-contrast text vs minimal hook',
    });
    setSavedNotice('Thumbnail concept saved to your Thumbnail Library.');
  };

  const handleBgUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (customBgUrl) URL.revokeObjectURL(customBgUrl);
    setCustomBgUrl(URL.createObjectURL(file));
  };

  const activeConcept = concepts[activeConceptIdx];

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11182C] p-6 space-y-5">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
            Thumbnail Lab
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Generate 3 distinct AI thumbnail concepts per video with A/B hypotheses, customize text
            in Hindi, Urdu, Arabic, English, or any UTF-8 script on a live 16:9 / 9:16 canvas, and
            download high-resolution PNG files instantly.
          </p>
        </div>

        <form onSubmit={handleGenerateConcepts} className="grid grid-cols-1 lg:grid-cols-12 gap-3">
          <div className="lg:col-span-6">
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Video Topic or Title
            </label>
            <input
              type="text"
              required
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/80 px-4 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div className="lg:col-span-3">
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Thumbnail Text Language
            </label>
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/80 px-3 py-2.5 text-sm text-slate-900 dark:text-white"
            >
              {WORLD_LANGUAGES.map((l) => (
                <option key={l.code} value={l.name}>
                  {l.name} ({l.nativeName})
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-3">
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Layout Aspect Ratio
            </label>
            <div className="grid grid-cols-2 p-1 rounded-xl bg-slate-100 dark:bg-slate-900 h-[42px]">
              {(['16:9', '9:16'] as const).map((ratio) => (
                <button
                  key={ratio}
                  type="button"
                  onClick={() => setAspectRatio(ratio)}
                  className={`text-xs font-semibold rounded-lg transition-colors ${
                    aspectRatio === ratio
                      ? 'bg-indigo-600 text-white'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {ratio} {ratio === '16:9' ? 'Long' : 'Shorts'}
                </button>
              ))}
            </div>
          </div>

          <div className="lg:col-span-12 flex flex-wrap items-center gap-3 pt-1">
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[44px] rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 text-white text-sm font-semibold"
            >
              {loading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <ImageIcon className="w-4 h-4" />
              )}
              <span>{loading ? 'Generating 3 Concepts...' : 'Generate 3 Thumbnail Concepts'}</span>
            </button>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Free launch mode uses the built-in HD Canvas renderer + detailed AI image prompts
              (paid cloud image-model API not required).
            </span>
          </div>
        </form>

        {error && (
          <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-3.5 text-sm text-rose-700 dark:text-rose-300">
            {error}
          </div>
        )}
      </div>

      {/* 3 Concept Selector Cards */}
      {concepts.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {concepts.map((c, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => applyConcept(c, idx)}
              className={`text-left rounded-2xl border p-4 transition-colors space-y-2 ${
                activeConceptIdx === idx
                  ? 'border-indigo-500 bg-indigo-50/70 dark:bg-indigo-500/10'
                  : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11182C] hover:border-slate-300 dark:hover:border-slate-700'
              }`}
            >
              <div className="text-xs font-medium text-indigo-600 dark:text-cyan-400">
                Concept {idx + 1} · {c.styleName}
              </div>
              <div
                className="font-display font-bold text-base text-slate-900 dark:text-white"
                dir={isRtlLanguage(language) ? 'rtl' : 'ltr'}
              >
                {c.headline}
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2">
                A/B Test: {c.abTestHypothesis}
              </p>
            </button>
          ))}
        </div>
      )}

      {/* Live Canvas Editor & Controls */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11182C] p-5 space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Live {aspectRatio} Render Preview ({aspectRatio === '16:9' ? '1280×720' : '720×1280'}{' '}
              PNG)
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleSaveDesign}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Save</span>
              </button>
              <button
                type="button"
                onClick={handleDownloadPng}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download PNG</span>
              </button>
            </div>
          </div>

          {savedNotice && (
            <div className="text-xs text-emerald-600 dark:text-emerald-400 font-medium">
              {savedNotice}
            </div>
          )}

          <div className="flex justify-center bg-slate-950/60 rounded-xl p-3">
            <canvas
              ref={canvasRef}
              className={`rounded-lg border border-slate-800 ${
                aspectRatio === '9:16' ? 'max-h-[440px] w-auto' : 'w-full h-auto'
              }`}
            />
          </div>
        </div>

        <div className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11182C] p-5 space-y-4">
          <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Editable Typography & Backdrop
          </h3>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Headline Text (UTF-8 / RTL Supported)
            </label>
            <input
              type="text"
              dir={isRtlLanguage(language) ? 'rtl' : 'ltr'}
              value={headline}
              onChange={(e) => setHeadline(e.target.value)}
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/80 px-3.5 py-2 text-sm text-slate-900 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Subheadline / Top Kicker
            </label>
            <input
              type="text"
              dir={isRtlLanguage(language) ? 'rtl' : 'ltr'}
              value={subheadline}
              onChange={(e) => setSubheadline(e.target.value)}
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/80 px-3.5 py-2 text-sm text-slate-900 dark:text-white"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Accent Color
              </label>
              <input
                type="color"
                value={accentColor}
                onChange={(e) => setAccentColor(e.target.value)}
                className="w-full h-10 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent cursor-pointer"
              />
            </div>
            <div>
              <div className="flex justify-between text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                <span>Text Scale</span>
                <span className="font-mono tabular-nums">{fontSizeScale}%</span>
              </div>
              <input
                type="range"
                min={65}
                max={135}
                value={fontSizeScale}
                onChange={(e) => setFontSizeScale(Number(e.target.value))}
                className="w-full accent-indigo-600 mt-2"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Studio Backdrop Preset
            </div>
            <div className="grid grid-cols-3 gap-2">
              {THUMBNAIL_PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    setCustomBgUrl(null);
                    setPresetId(p.id);
                    setAccentColor(p.accent);
                  }}
                  className={`px-2.5 py-2 rounded-xl border text-xs font-medium transition-colors ${
                    presetId === p.id && !customBgUrl
                      ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-500/15 text-indigo-700 dark:text-cyan-300'
                      : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {p.name}
                </button>
              ))}
            </div>
          </div>

          <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800">
            <Upload className="w-3.5 h-3.5" />
            <span>Upload Custom Photo Backdrop</span>
            <input type="file" accept="image/*" onChange={handleBgUpload} className="hidden" />
          </label>

          {activeConcept && (
            <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-indigo-600 dark:text-cyan-400">
                  AI Image Generation Prompt
                </span>
                <button
                  type="button"
                  onClick={async () => {
                    await navigator.clipboard.writeText(activeConcept.detailedImagePrompt);
                    setCopiedPrompt(true);
                    setTimeout(() => setCopiedPrompt(false), 1800);
                  }}
                  className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-indigo-500"
                >
                  {copiedPrompt ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedPrompt ? 'Copied' : 'Copy Prompt'}</span>
                </button>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                {activeConcept.detailedImagePrompt}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                A/B Test Suggestion: {activeConcept.abTestHypothesis}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Saved Thumbnails Library */}
      {thumbnails.length > 0 && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11182C] p-6 space-y-4">
          <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            Saved Thumbnail Concepts ({thumbnails.length})
          </h3>
          <div className="divide-y divide-slate-200 dark:divide-slate-800">
            {thumbnails.map((t) => (
              <div key={t.id} className="py-3 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                    {t.headline} — {t.projectTitle}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    {t.aspectRatio} · {t.language} · {t.visualStyle}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setHeadline(t.headline);
                      setSubheadline(t.subheadline);
                      setAspectRatio(t.aspectRatio);
                      setLanguage(t.language);
                      setPresetId(t.themeId);
                    }}
                    className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200"
                  >
                    Load
                  </button>
                  <button
                    type="button"
                    onClick={() => removeThumbnail(t.id)}
                    aria-label="Delete saved thumbnail"
                    className="p-1.5 text-slate-400 hover:text-rose-500"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

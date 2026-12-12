import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Camera,
  CheckCircle2,
  Cpu,
  Download,
  Loader2,
  Music,
  Scissors,
  Smartphone,
  Upload,
} from 'lucide-react';
import { FFmpeg } from '@ffmpeg/ffmpeg';
import { fetchFile, toBlobURL } from '@ffmpeg/util';
import { aiApi, SmartEditorAnalysis } from '../services/api';
import { useWorkspace } from '../hooks/useWorkspace';

interface SilenceSegment {
  start: number;
  end: number;
  duration: number;
}

interface VideoTelemetry {
  fileName: string;
  fileSizeMb: number;
  mimeType: string;
  durationSeconds: number;
  width: number;
  height: number;
  silenceSegments: SilenceSegment[];
  openingEnergy: number;
  averageEnergy: number;
  audioScanned: boolean;
  audioNote: string;
}

interface ProcessedArtifact {
  url: string;
  fileName: string;
  mimeType: string;
  sizeMb: string;
  kind: 'video' | 'audio' | 'image';
  label: string;
}

const ACCEPTED_EXT = /\.(mp4|mov|webm)$/i;
const MAX_UPLOAD_MB = 500;
const MAX_AUDIO_DECODE_MB = 85;
const MAX_WASM_MB = 150;

const FFMPEG_CORE_CDNS = [
  'https://cdn.jsdelivr.net/npm/@ffmpeg/core@0.12.6/dist/esm',
  'https://unpkg.com/@ffmpeg/core@0.12.6/dist/esm',
];

function formatSec(sec: number): string {
  const safe = Math.max(0, Number.isFinite(sec) ? sec : 0);
  const m = Math.floor(safe / 60);
  const s = (safe % 60).toFixed(1).padStart(4, '0');
  return `${String(m).padStart(2, '0')}:${s}`;
}

function getSafeBaseName(name: string): string {
  return name.replace(/\.[^.]+$/, '').replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 48) || 'video';
}

export const SmartEditorPage: React.FC = () => {
  const { recordAiRequest, recordExport } = useWorkspace();

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const ffmpegRef = useRef<FFmpeg | null>(null);

  const [sourceFile, setSourceFile] = useState<File | null>(null);
  const [objectUrl, setObjectUrl] = useState<string | null>(null);
  const [telemetry, setTelemetry] = useState<VideoTelemetry | null>(null);
  const [creatorGoal, setCreatorGoal] = useState(
    'Tighten dead air, strengthen the opening 5 seconds, and maximize viewer retention'
  );
  const [scanningFile, setScanningFile] = useState(false);
  const [analyzingAi, setAnalyzingAi] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<SmartEditorAnalysis | null>(null);

  // FFmpeg.wasm local browser processing state
  const [ffmpegLoaded, setFfmpegLoaded] = useState(false);
  const [ffmpegLoading, setFfmpegLoading] = useState(false);
  const [processingOp, setProcessingOp] = useState<string | null>(null);
  const [progressPct, setProgressPct] = useState<number>(0);
  const [wasmStatus, setWasmStatus] = useState<string>('');
  const [wasmError, setWasmError] = useState<string | null>(null);
  const [trimStart, setTrimStart] = useState<string>('0');
  const [trimEnd, setTrimEnd] = useState<string>('15');
  const [artifact, setArtifact] = useState<ProcessedArtifact | null>(null);

  useEffect(() => {
    return () => {
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [objectUrl]);

  useEffect(() => {
    return () => {
      if (artifact?.url) URL.revokeObjectURL(artifact.url);
    };
  }, [artifact]);

  const ensureFfmpegLoaded = async (): Promise<FFmpeg> => {
    if (ffmpegRef.current && ffmpegLoaded) {
      return ffmpegRef.current;
    }

    setFfmpegLoading(true);
    setWasmError(null);
    setWasmStatus('Loading free FFmpeg.wasm engine into browser memory (~30 MB, cached locally)...');

    const ffmpeg = ffmpegRef.current || new FFmpeg();
    ffmpeg.on('progress', ({ progress }) => {
      const pct = Math.min(100, Math.max(0, Math.round((progress || 0) * 100)));
      setProgressPct(pct);
    });

    let lastErr: unknown = null;
    for (const baseUrl of FFMPEG_CORE_CDNS) {
      try {
        const coreURL = await toBlobURL(`${baseUrl}/ffmpeg-core.js`, 'text/javascript');
        const wasmURL = await toBlobURL(`${baseUrl}/ffmpeg-core.wasm`, 'application/wasm');
        await ffmpeg.load({ coreURL, wasmURL });
        ffmpegRef.current = ffmpeg;
        setFfmpegLoaded(true);
        setFfmpegLoading(false);
        setWasmStatus('FFmpeg.wasm ready (100% browser-local processing, $0 server cost).');
        return ffmpeg;
      } catch (err) {
        lastErr = err;
      }
    }

    setFfmpegLoading(false);
    const reason =
      lastErr instanceof Error
        ? lastErr.message
        : 'Could not download FFmpeg WebAssembly core. Ensure you are online for the initial load.';
    throw new Error(reason);
  };

  const analyzeAudioTrack = async (
    file: File
  ): Promise<{
    silenceSegments: SilenceSegment[];
    openingEnergy: number;
    averageEnergy: number;
    audioScanned: boolean;
    audioNote: string;
  }> => {
    if (file.size > MAX_AUDIO_DECODE_MB * 1024 * 1024) {
      return {
        silenceSegments: [],
        openingEnergy: 0,
        averageEnergy: 0,
        audioScanned: false,
        audioNote: `File exceeds ${MAX_AUDIO_DECODE_MB} MB browser audio-decode threshold; duration & resolution were measured cleanly.`,
      };
    }

    try {
      const arrayBuf = await file.arrayBuffer();
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      const decoded = await ctx.decodeAudioData(arrayBuf.slice(0));
      const channel = decoded.getChannelData(0);
      const sampleRate = decoded.sampleRate;
      const windowSamples = Math.max(1, Math.floor(sampleRate * 0.25));

      const rmsWindows: number[] = [];
      for (let i = 0; i < channel.length; i += windowSamples) {
        let sumSq = 0;
        const end = Math.min(channel.length, i + windowSamples);
        for (let j = i; j < end; j++) {
          sumSq += channel[j] * channel[j];
        }
        rmsWindows.push(Math.sqrt(sumSq / Math.max(1, end - i)));
      }

      const avg = rmsWindows.reduce((a, b) => a + b, 0) / Math.max(1, rmsWindows.length);
      const openingSlice = rmsWindows.slice(0, Math.min(20, rmsWindows.length));
      const openingAvg = openingSlice.reduce((a, b) => a + b, 0) / Math.max(1, openingSlice.length);

      const silenceThreshold = Math.max(0.008, avg * 0.22);
      const silenceSegments: SilenceSegment[] = [];
      let silentStart: number | null = null;

      for (let i = 0; i < rmsWindows.length; i++) {
        const t = i * 0.25;
        if (rmsWindows[i] < silenceThreshold) {
          if (silentStart === null) silentStart = t;
        } else if (silentStart !== null) {
          const dur = t - silentStart;
          if (dur >= 0.75) {
            silenceSegments.push({
              start: Number(silentStart.toFixed(2)),
              end: Number(t.toFixed(2)),
              duration: Number(dur.toFixed(2)),
            });
          }
          silentStart = null;
        }
      }
      if (silentStart !== null) {
        const endT = rmsWindows.length * 0.25;
        const dur = endT - silentStart;
        if (dur >= 0.75) {
          silenceSegments.push({
            start: Number(silentStart.toFixed(2)),
            end: Number(endT.toFixed(2)),
            duration: Number(dur.toFixed(2)),
          });
        }
      }

      await ctx.close();
      return {
        silenceSegments: silenceSegments.slice(0, 30),
        openingEnergy: openingAvg,
        averageEnergy: avg,
        audioScanned: true,
        audioNote: `Measured via browser Web Audio API (${decoded.numberOfChannels}ch, ${sampleRate} Hz).`,
      };
    } catch {
      return {
        silenceSegments: [],
        openingEnergy: 0,
        averageEnergy: 0,
        audioScanned: false,
        audioNote:
          'Audio track codec could not be decoded in this browser; duration and resolution were verified.',
      };
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setWasmError(null);
    setAnalysis(null);
    if (artifact?.url) URL.revokeObjectURL(artifact.url);
    setArtifact(null);

    const sizeMb = file.size / (1024 * 1024);
    if (!ACCEPTED_EXT.test(file.name) && !file.type.startsWith('video/')) {
      setError('Unsupported file format. Please upload an MP4, MOV, or WebM video.');
      return;
    }
    if (sizeMb > MAX_UPLOAD_MB) {
      setError(`File size (${sizeMb.toFixed(1)} MB) exceeds the ${MAX_UPLOAD_MB} MB browser limit.`);
      return;
    }

    setSourceFile(file);
    setScanningFile(true);
    if (objectUrl) URL.revokeObjectURL(objectUrl);
    const nextUrl = URL.createObjectURL(file);
    setObjectUrl(nextUrl);

    try {
      const videoMeta = await new Promise<{ duration: number; width: number; height: number }>(
        (resolve, reject) => {
          const v = document.createElement('video');
          v.preload = 'metadata';
          v.onloadedmetadata = () => {
            resolve({
              duration: Number.isFinite(v.duration) ? v.duration : 0,
              width: v.videoWidth || 0,
              height: v.videoHeight || 0,
            });
          };
          v.onerror = () => reject(new Error('Could not read video metadata in this browser.'));
          v.src = nextUrl;
        }
      );

      const audioStats = await analyzeAudioTrack(file);
      setTelemetry({
        fileName: file.name,
        fileSizeMb: Number(sizeMb.toFixed(2)),
        mimeType: file.type || 'video/mp4',
        durationSeconds: videoMeta.duration,
        width: videoMeta.width,
        height: videoMeta.height,
        ...audioStats,
      });
      setTrimStart('0');
      setTrimEnd(String(Math.max(1, Math.min(30, Math.floor(videoMeta.duration || 15)))));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to inspect video file.');
    } finally {
      setScanningFile(false);
    }
  };

  const runFfmpegAction = async (
    action: 'trim' | 'audio' | 'shorts916' | 'frame'
  ) => {
    if (!sourceFile || !telemetry) return;
    if (telemetry.fileSizeMb > MAX_WASM_MB && action !== 'frame') {
      setWasmError(
        `This file is ${telemetry.fileSizeMb} MB. Browser FFmpeg.wasm works reliably up to ${MAX_WASM_MB} MB to avoid mobile RAM limits. Use Keyframe Capture or export the AI Cut Sheet for desktop editors.`
      );
      return;
    }

    // Instant zero-WASM canvas fallback for single frame capture at current playhead
    if (action === 'frame' && videoRef.current && videoRef.current.videoWidth > 0) {
      try {
        const video = videoRef.current;
        const canvas = document.createElement('canvas');
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('Canvas 2D context unavailable.');
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const blob = await new Promise<Blob | null>((resolve) =>
          canvas.toBlob(resolve, 'image/png')
        );
        if (!blob) throw new Error('Failed to capture video frame.');
        if (artifact?.url) URL.revokeObjectURL(artifact.url);
        const url = URL.createObjectURL(blob);
        setArtifact({
          url,
          fileName: `${getSafeBaseName(telemetry.fileName)}-frame-${Math.round(video.currentTime)}s.png`,
          mimeType: 'image/png',
          sizeMb: (blob.size / (1024 * 1024)).toFixed(2),
          kind: 'image',
          label: `Keyframe captured at ${formatSec(video.currentTime)} (${canvas.width}×${canvas.height})`,
        });
        setWasmStatus('Captured high-resolution PNG frame directly from video player.');
        return;
      } catch (err) {
        setWasmError(err instanceof Error ? err.message : 'Frame capture failed.');
        return;
      }
    }

    setWasmError(null);
    setProgressPct(0);
    setProcessingOp(action);

    const startSec = Math.max(0, Number(trimStart) || 0);
    const endSec = Math.min(
      telemetry.durationSeconds || 60,
      Math.max(startSec + 1, Number(trimEnd) || telemetry.durationSeconds || 15)
    );

    const extMatch = sourceFile.name.match(/\.(mp4|mov|webm)$/i);
    const inputName = `input${extMatch ? extMatch[0].toLowerCase() : '.mp4'}`;
    let outputName = 'output.mp4';
    let outMime = 'video/mp4';
    let outKind: ProcessedArtifact['kind'] = 'video';
    let outLabel = '';

    try {
      const ffmpeg = await ensureFfmpegLoaded();
      setWasmStatus('Mounting video file into browser WASM virtual filesystem...');
      await ffmpeg.writeFile(inputName, await fetchFile(sourceFile));

      if (action === 'trim') {
        outputName = 'trimmed.mp4';
        outMime = 'video/mp4';
        outKind = 'video';
        outLabel = `Trimmed MP4 (${formatSec(startSec)} – ${formatSec(endSec)})`;
        setWasmStatus(`Trimming clip ${formatSec(startSec)} to ${formatSec(endSec)} in browser...`);
        await ffmpeg.exec([
          '-ss',
          String(startSec),
          '-to',
          String(endSec),
          '-i',
          inputName,
          '-c',
          'copy',
          outputName,
        ]);
      } else if (action === 'audio') {
        outputName = 'extracted-audio.mp3';
        outMime = 'audio/mpeg';
        outKind = 'audio';
        outLabel = 'Extracted MP3 Audio Track';
        setWasmStatus('Extracting MP3 audio track via FFmpeg.wasm...');
        await ffmpeg.exec([
          '-i',
          inputName,
          '-vn',
          '-acodec',
          'libmp3lame',
          '-q:a',
          '4',
          outputName,
        ]);
      } else if (action === 'shorts916') {
        const shortsEnd = Math.min(endSec, startSec + 60);
        outputName = 'shorts-9x16.mp4';
        outMime = 'video/mp4';
        outKind = 'video';
        outLabel = `9:16 Vertical Shorts Clip (${formatSec(startSec)} – ${formatSec(shortsEnd)})`;
        setWasmStatus('Cropping & encoding 9:16 vertical YouTube Short in browser (ultrafast)...');
        await ffmpeg.exec([
          '-ss',
          String(startSec),
          '-to',
          String(shortsEnd),
          '-i',
          inputName,
          '-vf',
          'crop=min(iw\\,ih*9/16):min(ih\\,iw*16/9),scale=720:1280',
          '-c:v',
          'libx264',
          '-preset',
          'ultrafast',
          '-crf',
          '28',
          '-c:a',
          'aac',
          '-b:a',
          '128k',
          outputName,
        ]);
      }

      const rawData = await ffmpeg.readFile(outputName);
      if (!(rawData instanceof Uint8Array) || rawData.byteLength === 0) {
        throw new Error(
          'FFmpeg.wasm produced an empty output file. Try adjusting trim timestamps or using an H.264 MP4 clip.'
        );
      }

      const safeBytes = new Uint8Array(rawData.byteLength);
      safeBytes.set(rawData);
      const blob = new Blob([safeBytes], { type: outMime });

      // Cleanup WASM FS memory
      await ffmpeg.deleteFile(inputName).catch(() => {});
      await ffmpeg.deleteFile(outputName).catch(() => {});

      if (artifact?.url) URL.revokeObjectURL(artifact.url);
      const url = URL.createObjectURL(blob);
      const suffix =
        action === 'trim' ? 'trimmed.mp4' : action === 'audio' ? 'audio.mp3' : 'shorts-9x16.mp4';

      setArtifact({
        url,
        fileName: `${getSafeBaseName(telemetry.fileName)}-${suffix}`,
        mimeType: outMime,
        sizeMb: (blob.size / (1024 * 1024)).toFixed(2),
        kind: outKind,
        label: outLabel,
      });
      setProgressPct(100);
      setWasmStatus(`Completed locally in browser: ${outLabel}`);
    } catch (err) {
      setWasmError(
        err instanceof Error
          ? err.message
          : 'Browser FFmpeg.wasm processing failed. Try a smaller MP4 clip or check device memory.'
      );
    } finally {
      setProcessingOp(null);
    }
  };

  const handleRunAiAdvisor = async () => {
    if (!telemetry) return;
    setAnalyzingAi(true);
    setError(null);
    try {
      const { result } = await aiApi.editorAnalyze({
        fileName: telemetry.fileName,
        format: telemetry.mimeType,
        durationSeconds: telemetry.durationSeconds,
        width: telemetry.width,
        height: telemetry.height,
        silenceSegments: telemetry.silenceSegments,
        openingEnergy: telemetry.openingEnergy,
        averageEnergy: telemetry.averageEnergy,
        creatorGoal,
      });
      setAnalysis(result);
      await recordAiRequest();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'AI Edit Advisor failed.');
    } finally {
      setAnalyzingAi(false);
    }
  };

  const seekTo = (sec: number) => {
    if (videoRef.current) {
      videoRef.current.currentTime = sec;
      videoRef.current.play().catch(() => {});
    }
  };

  const downloadArtifact = () => {
    if (!artifact) return;
    const a = document.createElement('a');
    a.href = artifact.url;
    a.download = artifact.fileName;
    a.click();
    recordExport();
  };

  const exportEditPlan = () => {
    if (!telemetry || !analysis) return;
    const blob = new Blob(
      [
        JSON.stringify(
          {
            note: 'Client-measured telemetry + free-tier AI edit plan. Apply cuts directly with browser FFmpeg.wasm or import into Premiere Pro, DaVinci Resolve, CapCut, or Final Cut Pro.',
            telemetry,
            analysis,
          },
          null,
          2
        ),
      ],
      { type: 'application/json;charset=utf-8' }
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${getSafeBaseName(telemetry.fileName)}-edit-plan.json`;
    a.click();
    URL.revokeObjectURL(url);
    recordExport();
  };

  const exportSrt = () => {
    if (!analysis) return;
    const blob = new Blob([analysis.captionTemplateSrt], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'editor-captions-template.srt';
    a.click();
    URL.revokeObjectURL(url);
    recordExport();
  };

  const busyWasm = ffmpegLoading || Boolean(processingOp);

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11182C] p-6 space-y-5">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
            Smart Video Editor (Browser FFmpeg.wasm + Web Audio)
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Process videos 100% locally in your browser at $0 server cost. Trim MP4 clips, extract
            MP3 audio, crop 9:16 YouTube Shorts, grab HD thumbnail frames, detect silence pauses,
            and generate free-tier AI cut plans.
          </p>
        </div>

        <label className="flex flex-col items-center justify-center gap-3 p-8 rounded-2xl border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-indigo-500 dark:hover:border-cyan-400 bg-slate-50 dark:bg-slate-900/50 cursor-pointer transition-colors">
          <Upload className="w-8 h-8 text-indigo-600 dark:text-cyan-400" />
          <div className="text-center">
            <div className="text-sm font-semibold text-slate-900 dark:text-white">
              Select MP4, MOV, or WebM Video File
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Zero cloud upload · Browser FFmpeg.wasm processing up to {MAX_WASM_MB} MB · Audio
              silence scan up to {MAX_AUDIO_DECODE_MB} MB
            </div>
          </div>
          <input
            type="file"
            accept="video/mp4,video/quicktime,video/webm,.mp4,.mov,.webm"
            onChange={handleFileChange}
            className="hidden"
          />
        </label>

        {scanningFile && (
          <div className="flex items-center gap-2 text-sm text-indigo-600 dark:text-cyan-400">
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>Reading real video metadata and scanning audio waveform for silence gaps...</span>
          </div>
        )}

        {error && (
          <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-3.5 text-sm text-rose-700 dark:text-rose-300 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}
      </div>

      {telemetry && objectUrl && (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11182C] p-5 space-y-4">
              <video
                ref={videoRef}
                src={objectUrl}
                controls
                className="w-full max-h-[380px] rounded-xl bg-black"
              />
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs tabular-nums">
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/70">
                  <div className="text-slate-500">Duration</div>
                  <div className="font-mono font-semibold text-slate-900 dark:text-white mt-0.5">
                    {formatSec(telemetry.durationSeconds)}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/70">
                  <div className="text-slate-500">Resolution</div>
                  <div className="font-mono font-semibold text-slate-900 dark:text-white mt-0.5">
                    {telemetry.width}×{telemetry.height}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/70">
                  <div className="text-slate-500">File Size</div>
                  <div className="font-mono font-semibold text-slate-900 dark:text-white mt-0.5">
                    {telemetry.fileSizeMb} MB
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/70">
                  <div className="text-slate-500">Silence Gaps</div>
                  <div className="font-mono font-semibold text-slate-900 dark:text-white mt-0.5">
                    {telemetry.silenceSegments.length} detected
                  </div>
                </div>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">{telemetry.audioNote}</p>
            </div>

            <div className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11182C] p-5 space-y-4">
              <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                Detected Silence & Opening Energy
              </h3>

              {telemetry.audioScanned && (
                <div className="text-xs text-slate-600 dark:text-slate-300 space-y-1 tabular-nums">
                  <div>
                    Opening 5s RMS Loudness:{' '}
                    <strong className="font-mono">{telemetry.openingEnergy.toFixed(4)}</strong>
                  </div>
                  <div>
                    Full Video Average RMS:{' '}
                    <strong className="font-mono">{telemetry.averageEnergy.toFixed(4)}</strong>
                  </div>
                  <div
                    className={
                      telemetry.openingEnergy < telemetry.averageEnergy * 0.7
                        ? 'text-amber-600 dark:text-amber-400 font-medium'
                        : 'text-emerald-600 dark:text-emerald-400 font-medium'
                    }
                  >
                    {telemetry.openingEnergy < telemetry.averageEnergy * 0.7
                      ? 'Measured Warning: Opening 5 seconds are noticeably quieter than the video average.'
                      : 'Measured Signal: Opening audio energy is aligned with the overall video.'}
                  </div>
                </div>
              )}

              <div className="space-y-2 max-h-48 overflow-y-auto">
                {telemetry.silenceSegments.length === 0 ? (
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    No silence segments longer than 0.75s detected.
                  </p>
                ) : (
                  telemetry.silenceSegments.map((seg, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => seekTo(seg.start)}
                      className="w-full flex items-center justify-between px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900/70 hover:bg-indigo-50 dark:hover:bg-indigo-500/15 text-xs font-mono tabular-nums transition-colors"
                    >
                      <span className="text-indigo-600 dark:text-cyan-400">
                        Jump to {formatSec(seg.start)} – {formatSec(seg.end)}
                      </span>
                      <span className="text-slate-500">{seg.duration}s pause</span>
                    </button>
                  ))
                )}
              </div>

              <div className="space-y-2 pt-2 border-t border-slate-200 dark:border-slate-800">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Editing Goal for Free AI Advisor
                </label>
                <input
                  type="text"
                  value={creatorGoal}
                  onChange={(e) => setCreatorGoal(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/80 px-3 py-2 text-xs text-slate-900 dark:text-white"
                />
                <button
                  type="button"
                  disabled={analyzingAi}
                  onClick={handleRunAiAdvisor}
                  className="w-full inline-flex items-center justify-center gap-2 py-2.5 min-h-[44px] rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 text-white text-xs font-semibold"
                >
                  {analyzingAi ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Scissors className="w-4 h-4" />
                  )}
                  <span>
                    {analyzingAi ? 'Generating Cut Plan...' : 'Generate AI Cut & Retention Plan'}
                  </span>
                </button>
              </div>
            </div>
          </div>

          {/* Browser FFmpeg.wasm Processing Studio */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11182C] p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                  <Cpu className="w-4 h-4 text-indigo-500 dark:text-cyan-400" />
                  <span>FFmpeg.wasm Zero-Cost Browser Processor</span>
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Real client-side video & audio processing directly on your device. No paid render
                  servers, no watermarks, and no files leave your browser.
                </p>
              </div>
              <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Engine: {ffmpegLoaded ? 'FFmpeg.wasm Loaded' : 'Loads on first click'}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Clip Start (seconds)
                </label>
                <input
                  type="number"
                  min={0}
                  max={Math.max(0, Math.floor(telemetry.durationSeconds))}
                  step="0.5"
                  value={trimStart}
                  onChange={(e) => setTrimStart(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/80 px-3 py-2 text-sm font-mono tabular-nums text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Clip End (seconds)
                </label>
                <input
                  type="number"
                  min={1}
                  max={Math.max(1, Math.ceil(telemetry.durationSeconds))}
                  step="0.5"
                  value={trimEnd}
                  onChange={(e) => setTrimEnd(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/80 px-3 py-2 text-sm font-mono tabular-nums text-slate-900 dark:text-white"
                />
              </div>
              <button
                type="button"
                onClick={() => {
                  if (videoRef.current) setTrimStart(videoRef.current.currentTime.toFixed(1));
                }}
                className="min-h-[42px] px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                Use Playhead as Start
              </button>
              <button
                type="button"
                onClick={() => {
                  if (videoRef.current) setTrimEnd(videoRef.current.currentTime.toFixed(1));
                }}
                className="min-h-[42px] px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                Use Playhead as End
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <button
                type="button"
                disabled={busyWasm}
                onClick={() => runFfmpegAction('trim')}
                className="inline-flex items-center justify-center gap-2 px-4 py-3 min-h-[44px] rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 text-white text-xs font-semibold transition-colors"
              >
                {processingOp === 'trim' ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Scissors className="w-4 h-4" />
                )}
                <span>Trim Clip (.MP4)</span>
              </button>

              <button
                type="button"
                disabled={busyWasm}
                onClick={() => runFfmpegAction('shorts916')}
                className="inline-flex items-center justify-center gap-2 px-4 py-3 min-h-[44px] rounded-xl bg-cyan-600 hover:bg-cyan-500 disabled:opacity-60 text-white text-xs font-semibold transition-colors"
              >
                {processingOp === 'shorts916' ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Smartphone className="w-4 h-4" />
                )}
                <span>Crop 9:16 Short (.MP4)</span>
              </button>

              <button
                type="button"
                disabled={busyWasm}
                onClick={() => runFfmpegAction('audio')}
                className="inline-flex items-center justify-center gap-2 px-4 py-3 min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-60 text-slate-800 dark:text-slate-100 text-xs font-semibold transition-colors"
              >
                {processingOp === 'audio' ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Music className="w-4 h-4" />
                )}
                <span>Extract Audio (.MP3)</span>
              </button>

              <button
                type="button"
                disabled={busyWasm}
                onClick={() => runFfmpegAction('frame')}
                className="inline-flex items-center justify-center gap-2 px-4 py-3 min-h-[44px] rounded-xl border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-60 text-slate-800 dark:text-slate-100 text-xs font-semibold transition-colors"
              >
                <Camera className="w-4 h-4" />
                <span>Capture Frame (.PNG)</span>
              </button>
            </div>

            {(busyWasm || wasmStatus) && (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-300">
                  <span>{wasmStatus}</span>
                  {busyWasm && <span className="font-mono tabular-nums">{progressPct}%</span>}
                </div>
                {busyWasm && (
                  <div className="w-full h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full bg-indigo-600 dark:bg-cyan-400 transition-all duration-200"
                      style={{ width: `${Math.max(5, progressPct)}%` }}
                    />
                  </div>
                )}
              </div>
            )}

            {wasmError && (
              <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-3.5 text-xs text-rose-700 dark:text-rose-300 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{wasmError}</span>
              </div>
            )}

            {artifact && (
              <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>
                      {artifact.label} · {artifact.sizeMb} MB
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={downloadArtifact}
                    className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[40px] rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download {artifact.fileName}</span>
                  </button>
                </div>

                {artifact.kind === 'video' && (
                  <video
                    src={artifact.url}
                    controls
                    className="w-full max-h-[300px] rounded-lg bg-black"
                  />
                )}
                {artifact.kind === 'audio' && (
                  <audio src={artifact.url} controls className="w-full" />
                )}
                {artifact.kind === 'image' && (
                  <img
                    src={artifact.url}
                    alt="Captured video keyframe"
                    className="max-h-[260px] rounded-lg border border-slate-200 dark:border-slate-700"
                  />
                )}
              </div>
            )}
          </div>
        </>
      )}

      {analysis && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11182C] p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                AI Editing Recommendations & Cut Sheet
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Apply trims directly above using FFmpeg.wasm or export this cut sheet & SRT file for
                Premiere Pro, DaVinci Resolve, or CapCut.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={exportEditPlan}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export Cut Sheet (JSON)</span>
              </button>
              <button
                type="button"
                onClick={exportSrt}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export SRT Template</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <div className="text-xs font-semibold text-indigo-600 dark:text-cyan-400">
                Opening Diagnosis ·{' '}
                {analysis.weakOpeningFlag ? 'Weak Opening Flagged' : 'Solid Opening Signal'}
              </div>
              <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                {analysis.openingDiagnosis}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">{analysis.pacingSummary}</p>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-semibold text-indigo-600 dark:text-cyan-400">
                Actionable Editing Improvements
              </div>
              <ul className="space-y-1.5 text-sm text-slate-700 dark:text-slate-200 list-disc pl-5">
                {analysis.editingRecommendations.map((rec, i) => (
                  <li key={i}>{rec}</li>
                ))}
              </ul>
            </div>
          </div>

          {analysis.recommendedCuts.length > 0 && (
            <div className="space-y-2 pt-3 border-t border-slate-200 dark:border-slate-800">
              <div className="text-xs font-semibold text-indigo-600 dark:text-cyan-400">
                Timestamped Cut Actions
              </div>
              <div className="divide-y divide-slate-200 dark:divide-slate-800">
                {analysis.recommendedCuts.map((cut, i) => (
                  <div
                    key={i}
                    className="py-2.5 flex flex-col sm:flex-row sm:items-center gap-2 text-xs"
                  >
                    <span className="font-mono font-semibold text-indigo-600 dark:text-cyan-400 tabular-nums sm:w-32 shrink-0">
                      {cut.timeRange}
                    </span>
                    <span className="font-semibold text-slate-900 dark:text-white sm:w-40 shrink-0">
                      {cut.action}
                    </span>
                    <span className="text-slate-600 dark:text-slate-300">{cut.reason}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Camera,
  CheckCircle2,
  Clock,
  CloudUpload,
  Loader2,
  MapPin,
  RefreshCw,
  ShieldCheck,
  Trash2,
  VideoOff,
  X,
} from 'lucide-react';
import { useCivic } from '../context/CivicContext';
import { tr } from '../data/i18n/translate';
import { uploadLivePhoto } from '../lib/firebase';

export interface CapturedLivePhoto {
  dataUrl: string;
  timestamp: string;
  locationLabel: string;
  gpsCoords?: string;
  mode: 'live-camera' | 'test-frame';
  storagePath?: string;
  storedIn?: 'storage' | 'firestore-inline';
}

interface LiveCameraCaptureProps {
  contextLabel: string;
  locationLabel: string;
  maxPhotos?: number;
  photos: CapturedLivePhoto[];
  onAddPhoto: (photo: CapturedLivePhoto) => void;
  onRemovePhoto: (index: number) => void;
  buttonText?: string;
  noteText?: string;
}

function formatFullDateTime(date: Date): string {
  return date.toLocaleString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  });
}

export const LiveCameraCapture: React.FC<LiveCameraCaptureProps> = ({
  contextLabel,
  locationLabel,
  maxPhotos = 3,
  photos,
  onAddPhoto,
  onRemovePhoto,
  buttonText,
  noteText,
}) => {
  const { language, authUser, showToast } = useCivic();
  const effectiveButtonText = buttonText || tr('Take Live Photo', language);
  const effectiveNoteText =
    noteText ||
    tr('Live camera only. Date, time and location get saved on the photo automatically. Gallery upload is turned off.', language);
  const [open, setOpen] = useState(false);
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [streamReady, setStreamReady] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [liveNow, setLiveNow] = useState<Date>(() => new Date());
  const [gpsStatus, setGpsStatus] = useState<'locating' | 'locked' | 'fallback'>('locating');
  const [gpsCoords, setGpsCoords] = useState<string>('');
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const stopStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setStreamReady(false);
  }, []);

  const fetchLiveLocation = useCallback(() => {
    setGpsStatus('locating');
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setGpsCoords('');
      setGpsStatus('fallback');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude.toFixed(5);
        const lng = pos.coords.longitude.toFixed(5);
        const acc = Math.round(pos.coords.accuracy);
        setGpsCoords(`${lat}° N, ${lng}° E (±${acc}m)`);
        setGpsStatus('locked');
      },
      () => {
        setGpsCoords('');
        setGpsStatus('fallback');
      },
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 10000 }
    );
  }, []);

  const startCamera = useCallback(
    async (mode: 'environment' | 'user') => {
      stopStream();
      setCameraError(null);
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setCameraError('Live camera API is unavailable on this browser or device.');
        return;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: mode, width: { ideal: 960 }, height: { ideal: 640 } },
          audio: false,
        });
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }
        setStreamReady(true);
      } catch (err: unknown) {
        const e = err as { name?: string; message?: string };
        if (e?.name === 'NotAllowedError' || (e?.message || '').toLowerCase().includes('permission')) {
          setCameraError(
            'Camera permission was blocked by the browser or preview frame. Click the lock/camera icon in your browser address bar to allow Camera, then press Retry — or open the app link in a new browser tab.'
          );
        } else if (e?.name === 'NotFoundError') {
          setCameraError(
            'No webcam/camera was detected on this device. You can test using Desktop Preview Frame below or open on your phone.'
          );
        } else {
          setCameraError(
            e?.message ||
              'Camera permission was blocked or no camera was found on this device.'
          );
        }
      }
    },
    [stopStream]
  );

  // Start camera & live GPS lock whenever modal opens
  useEffect(() => {
    if (open) {
      startCamera(facingMode);
      fetchLiveLocation();
    } else {
      stopStream();
    }
    return () => stopStream();
  }, [open, facingMode, startCamera, fetchLiveLocation, stopStream]);

  // 1-second live ticking clock for Date & Time HUD
  useEffect(() => {
    if (!open) return;
    setLiveNow(new Date());
    const timer = setInterval(() => setLiveNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, [open]);

  const resolvedLocationText = gpsCoords
    ? `${locationLabel} · GPS ${gpsCoords}`
    : `${locationLabel} (Device GPS pending/site pin)`;

  const stampWatermark = (
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    ts: string,
    modeTag: string
  ) => {
    const barH = 66;
    ctx.fillStyle = 'rgba(12, 35, 64, 0.90)';
    ctx.fillRect(0, height - barH, width, barH);

    // Top row: Live tag + Date/Time
    ctx.fillStyle = '#4ADE80';
    ctx.font = 'bold 12px monospace';
    ctx.fillText(`● ${modeTag}`, 14, height - 42);

    ctx.fillStyle = '#FDE047';
    ctx.font = 'bold 12px monospace';
    ctx.textAlign = 'right';
    ctx.fillText(ts, width - 14, height - 42);
    ctx.textAlign = 'left';

    // Divider line
    ctx.strokeStyle = 'rgba(255,255,255,0.18)';
    ctx.beginPath();
    ctx.moveTo(14, height - 32);
    ctx.lineTo(width - 14, height - 32);
    ctx.stroke();

    // Bottom row: Context + Location + GPS
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '11px sans-serif';
    const locLine = `${contextLabel} · ${resolvedLocationText}`;
    ctx.fillText(locLine.slice(0, 96), 14, height - 12);
  };

  const saveAndEmitPhoto = async (
    rawDataUrl: string,
    ts: string,
    mode: 'live-camera' | 'test-frame'
  ) => {
    setUploading(true);
    try {
      const uploaded = await uploadLivePhoto(rawDataUrl, contextLabel, authUser?.uid);
      onAddPhoto({
        dataUrl: uploaded.url,
        timestamp: ts,
        locationLabel: resolvedLocationText,
        gpsCoords: gpsCoords || undefined,
        mode,
        storagePath: uploaded.storagePath,
        storedIn: uploaded.storedIn,
      });
      if (uploaded.storedIn === 'storage') {
        showToast('Live photo saved to Firebase Storage!', 'success');
      } else {
        showToast('Live photo ready — it will sync to Firestore & all portals when you submit.', 'success');
      }
      setOpen(false);
    } catch {
      onAddPhoto({
        dataUrl: rawDataUrl,
        timestamp: ts,
        locationLabel: resolvedLocationText,
        gpsCoords: gpsCoords || undefined,
        mode,
        storedIn: 'firestore-inline',
      });
      showToast('Photo captured locally (Firebase upload pending).', 'info');
      setOpen(false);
    } finally {
      setUploading(false);
    }
  };

  const handleCaptureLiveFrame = async () => {
    const video = videoRef.current;
    if (!video || !streamReady || uploading) return;
    const width = 720;
    const height = Math.round((video.videoHeight / Math.max(1, video.videoWidth)) * width) || 480;
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.drawImage(video, 0, 0, width, height);
    const ts = formatFullDateTime(new Date());
    stampWatermark(ctx, width, height, ts, 'VERIFIED LIVE CAMERA');

    await saveAndEmitPhoto(canvas.toDataURL('image/jpeg', 0.72), ts, 'live-camera');
  };

  const handleCaptureTestFrame = async () => {
    if (uploading) return;
    const width = 720;
    const height = 460;
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const grad = ctx.createLinearGradient(0, 0, width, height);
    grad.addColorStop(0, '#E2E8F0');
    grad.addColorStop(0.55, '#CBD5E1');
    grad.addColorStop(1, '#94A3B8');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    ctx.strokeStyle = 'rgba(15, 23, 42, 0.14)';
    ctx.lineWidth = 1;
    for (let x = 180; x < width; x += 180) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }
    for (let y = 150; y < height; y += 150) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }

    ctx.fillStyle = '#0F172A';
    ctx.font = 'bold 19px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('DESKTOP PREVIEW FRAME (NO PHYSICAL CAMERA)', width / 2, height / 2 - 22);
    ctx.fillStyle = '#334155';
    ctx.font = '13px monospace';
    ctx.fillText(contextLabel, width / 2, height / 2 + 6);
    ctx.fillText(resolvedLocationText.slice(0, 68), width / 2, height / 2 + 28);
    ctx.textAlign = 'left';

    const ts = formatFullDateTime(new Date());
    stampWatermark(ctx, width, height, ts, 'PREVIEW FRAME · NO WEBCAM');

    await saveAndEmitPhoto(canvas.toDataURL('image/jpeg', 0.72), ts, 'test-frame');
  };

  return (
    <div className="space-y-3">
      {/* Trigger Card — Strictly NO Gallery Picker */}
      <div className="rounded-xl border-2 border-dashed border-blue-200 bg-blue-50/40 p-5 text-center space-y-2.5">
        <div className="w-11 h-11 rounded-full bg-[#1D63ED] text-white flex items-center justify-center mx-auto">
          <Camera className="w-5 h-5" />
        </div>
        <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-xs font-semibold text-emerald-800">
          <ShieldCheck className="w-4 h-4 text-emerald-600" />
          <span>{tr('Camera Only · Auto Date, Time & Location · No Gallery Upload', language)}</span>
        </div>
        <p className="text-xs text-slate-600 max-w-md mx-auto">{effectiveNoteText}</p>
        <button
          type="button"
          disabled={photos.length >= maxPhotos}
          onClick={() => setOpen(true)}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#1D63ED] text-white text-sm font-semibold hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          <Camera className="w-4 h-4" />
          {photos.length >= maxPhotos
            ? `${tr('Maximum', language)} ${maxPhotos}`
            : `${effectiveButtonText} (${photos.length}/${maxPhotos})`}
        </button>
      </div>

      {/* Captured Thumbnails with Date, Time & Location Metadata */}
      {photos.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {photos.map((photo, idx) => (
            <div
              key={`${photo.timestamp}-${idx}`}
              className="relative rounded-xl overflow-hidden border border-slate-200 bg-white shadow-sm"
            >
              <img
                src={photo.dataUrl}
                alt={`Captured ${contextLabel} #${idx + 1}`}
                className="w-full h-32 object-cover"
              />
              <div className="p-2.5 space-y-1 text-[11px]">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1 text-emerald-700 font-bold">
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                    {photo.mode === 'live-camera' ? tr('Live Camera', language) : tr('Preview Frame', language)}
                  </span>
                  <span className="inline-flex items-center gap-1 font-mono text-slate-600 truncate">
                    <Clock className="w-3 h-3 shrink-0" />
                    {photo.timestamp}
                  </span>
                </div>
                <div className="flex items-start gap-1 text-slate-600 leading-snug">
                  <MapPin className="w-3 h-3 shrink-0 mt-0.5 text-[#1D63ED]" />
                  <span className="line-clamp-2">{photo.locationLabel}</span>
                </div>
                {photo.storedIn && (
                  <div className="inline-flex items-center gap-1 text-[10px] font-semibold text-blue-700 pt-0.5">
                    <CloudUpload className="w-3 h-3 shrink-0" />
                    {photo.storedIn === 'storage' ? 'Saved to Firebase Storage' : 'Ready · Syncs via Firestore'}
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={() => onRemovePhoto(idx)}
                className="absolute top-1.5 right-1.5 p-1.5 rounded-full bg-slate-900/80 text-white hover:bg-rose-600"
                aria-label="Remove captured photo"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Fullscreen Live Camera Modal */}
      {open && (
        <div className="fixed inset-0 z-[80] bg-slate-950/85 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-xl w-full overflow-hidden shadow-2xl border border-slate-200">
            <div className="px-5 py-3.5 bg-[#0C2340] text-white flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-semibold">
                <Camera className="w-4 h-4 text-emerald-400" />
                {tr('Live Camera', language)} - {contextLabel}
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="p-1 rounded hover:bg-white/10"
                aria-label="Close camera"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="relative bg-slate-900 aspect-video flex items-center justify-center overflow-hidden">
              {!cameraError ? (
                <>
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                    className="w-full h-full object-cover"
                  />
                  {/* Live Date, Time & GPS Overlay HUD */}
                  <div className="absolute top-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 bg-emerald-600/90 text-white text-[10px] font-bold px-2.5 py-1 rounded-full tracking-wide">
                      <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                      {tr('LIVE · NO UPLOAD', language)}
                    </span>
                    <span className="inline-flex items-center gap-1 bg-slate-950/75 text-yellow-300 font-mono text-[10px] font-semibold px-2.5 py-1 rounded-full">
                      <Clock className="w-3 h-3" />
                      {formatFullDateTime(liveNow)}
                    </span>
                  </div>
                  <div className="absolute bottom-3 left-3 right-3 bg-slate-950/80 text-white rounded-lg px-3 py-2 flex items-center justify-between gap-3 text-[11px] font-mono">
                    <span className="inline-flex items-center gap-1.5 truncate">
                      <MapPin className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                      <span className="truncate">{resolvedLocationText}</span>
                    </span>
                    <span className="shrink-0 text-[10px] text-emerald-300">
                      {gpsStatus === 'locating'
                        ? tr('Locating...', language)
                        : gpsStatus === 'locked'
                          ? tr('GPS Locked', language)
                          : tr('Site Pin', language)}
                    </span>
                  </div>
                </>
              ) : (
                <div className="p-6 text-center text-slate-200 space-y-3 max-w-sm">
                  <VideoOff className="w-10 h-10 text-amber-400 mx-auto" />
                  <div className="text-sm font-semibold">{tr('Live Camera Not Accessible', language)}</div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    {cameraError} {tr('File uploads stay turned off so only live photos with date and time are accepted.', language)}
                  </p>
                  <div className="text-[11px] font-mono text-yellow-300 bg-slate-800/80 rounded-lg px-3 py-1.5">
                    {formatFullDateTime(liveNow)} · {gpsCoords || locationLabel}
                  </div>
                  <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        startCamera(facingMode);
                        fetchLiveLocation();
                      }}
                      className="px-4 py-2 rounded-lg bg-[#1D63ED] text-white text-xs font-bold hover:bg-blue-700"
                    >
                      {tr('Retry Live Camera', language)}
                    </button>
                    <button
                      type="button"
                      disabled={uploading}
                      onClick={handleCaptureTestFrame}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-amber-400/70 text-amber-300 text-xs font-semibold hover:bg-amber-500/20 disabled:opacity-50"
                    >
                      {uploading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                      {uploading ? 'Saving to Firebase...' : tr('Desktop Preview Frame (No Camera)', language)}
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div className="p-4 flex flex-wrap items-center justify-between gap-3 bg-slate-50 border-t border-slate-200">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={uploading}
                  onClick={() => setFacingMode((m) => (m === 'environment' ? 'user' : 'environment'))}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  {tr('Flip Camera', language)}
                </button>
                <button
                  type="button"
                  disabled={uploading}
                  onClick={fetchLiveLocation}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50"
                >
                  <MapPin className="w-3.5 h-3.5 text-[#1D63ED]" />
                  {gpsStatus === 'locating' ? tr('Locating...', language) : tr('Refresh GPS', language)}
                </button>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={uploading}
                  onClick={() => setOpen(false)}
                  className="px-4 py-2 rounded-lg text-xs font-medium text-slate-600 hover:bg-slate-200/60 disabled:opacity-50"
                >
                  {tr('Cancel', language)}
                </button>
                {streamReady && (
                  <button
                    type="button"
                    disabled={uploading}
                    onClick={handleCaptureLiveFrame}
                    className="inline-flex items-center gap-2 px-5 py-2 rounded-lg bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 disabled:opacity-60"
                  >
                    {uploading ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Camera className="w-4 h-4" />
                    )}
                    {uploading ? 'Saving to Firebase...' : tr('Capture Live Photo Now', language)}
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

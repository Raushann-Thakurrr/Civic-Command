import React, { useRef, useState } from 'react';
import {
  Crosshair,
  Layers,
  MapPin,
  Minus,
  Plus,
  Satellite,
  Map as MapIcon,
} from 'lucide-react';
import { Complaint, IssueDomain } from '../types/civic';
import { DOMAIN_CONFIGS } from '../data/civicOptions';
import { DomainIcon, StatusText } from './StatusText';

interface InteractiveCityMapProps {
  complaints: Complaint[];
  selectedId?: string | null;
  onSelectComplaint?: (c: Complaint) => void;
  heightClass?: string;
  showLayerPanel?: boolean;
  domainFilter?: IssueDomain | 'All';
  pickMode?: boolean;
  pickedCoords?: { x: number; y: number };
  onPickCoords?: (x: number, y: number) => void;
  compact?: boolean;
}

export const InteractiveCityMap: React.FC<InteractiveCityMapProps> = ({
  complaints,
  selectedId,
  onSelectComplaint,
  heightClass = 'h-[360px]',
  showLayerPanel = false,
  domainFilter = 'All',
  pickMode = false,
  pickedCoords,
  onPickCoords,
  compact = false,
}) => {
  const [zoom, setZoom] = useState(1);
  const [satellite, setSatellite] = useState(false);
  const [layers, setLayers] = useState({
    complaints: true,
    contractorWork: true,
    govLand: true,
    roadNetwork: true,
    drainageNetwork: true,
  });
  const containerRef = useRef<HTMLDivElement>(null);

  const visibleComplaints = complaints.filter((c) => {
    if (domainFilter !== 'All' && c.domain !== domainFilter) return false;
    if (!layers.complaints && c.domain !== 'Government Land') return false;
    if (!layers.govLand && c.domain === 'Government Land') return false;
    if (!layers.contractorWork && c.assignedContractorId && c.status === 'In Progress') return false;
    return true;
  });

  const handleMapClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!pickMode || !onPickCoords || !containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const x = Math.round(Math.max(5, Math.min(95, ((e.clientX - rect.left) / rect.width) * 100)));
    const y = Math.round(Math.max(6, Math.min(94, ((e.clientY - rect.top) / rect.height) * 100)));
    onPickCoords(x, y);
  };

  const selected = visibleComplaints.find((c) => c.id === selectedId);

  return (
    <div className="relative rounded-xl overflow-hidden border border-slate-200 bg-slate-100 select-none">
      {/* Main Interactive Map Surface */}
      <div
        ref={containerRef}
        onClick={handleMapClick}
        className={`relative w-full ${heightClass} overflow-hidden ${
          pickMode ? 'cursor-crosshair' : 'cursor-default'
        }`}
      >
        <div
          className="absolute inset-0 transition-transform duration-200 origin-center"
          style={{ transform: `scale(${zoom})` }}
        >
          {/* Cartographic Base SVG */}
          <svg
            viewBox="0 0 800 480"
            preserveAspectRatio="xMidYMid slice"
            className="w-full h-full"
            aria-label="Tekkali Srikakulam city map"
          >
            {/* Base ground */}
            <rect width="800" height="480" fill={satellite ? '#28362B' : '#EEF2F6'} />

            {/* Urban City Blocks */}
            {satellite ? (
              <>
                <rect x="40" y="30" width="180" height="120" rx="6" fill="#324234" />
                <rect x="250" y="35" width="190" height="110" rx="6" fill="#39493A" />
                <rect x="480" y="25" width="210" height="135" rx="6" fill="#2F3F32" />
                <rect x="55" y="185" width="150" height="145" rx="6" fill="#3A4A3B" />
                <rect x="245" y="180" width="205" height="130" rx="6" fill="#464E43" />
                <rect x="485" y="190" width="175" height="120" rx="6" fill="#3B4739" />
                <rect x="680" y="180" width="100" height="150" rx="6" fill="#2E3C31" />
                <rect x="60" y="355" width="220" height="100" rx="6" fill="#263B3F" />
                <rect x="315" y="340" width="230" height="115" rx="6" fill="#354638" />
                <rect x="570" y="345" width="190" height="110" rx="6" fill="#39483B" />
              </>
            ) : (
              <>
                <rect x="40" y="30" width="180" height="120" rx="8" fill="#E4EAF1" />
                <rect x="250" y="35" width="190" height="110" rx="8" fill="#E4EAF1" />
                <rect x="480" y="25" width="210" height="135" rx="8" fill="#DCE9DD" />
                <rect x="55" y="185" width="150" height="145" rx="8" fill="#E4EAF1" />
                <rect x="245" y="180" width="205" height="130" rx="8" fill="#E9EDF3" />
                <rect x="485" y="190" width="175" height="120" rx="8" fill="#E4EAF1" />
                <rect x="680" y="180" width="100" height="150" rx="8" fill="#DCE9DD" />
                {/* Lakeview water body */}
                <path
                  d="M65 360 Q140 340 230 370 Q275 415 210 450 Q110 460 60 420 Z"
                  fill="#BFDBFE"
                />
                <rect x="315" y="340" width="230" height="115" rx="8" fill="#E4EAF1" />
                <rect x="570" y="345" width="190" height="110" rx="8" fill="#E4EAF1" />
              </>
            )}

            {/* Government Land Highlight Parcels */}
            {layers.govLand && (
              <>
                <rect
                  x="530"
                  y="275"
                  width="92"
                  height="60"
                  rx="6"
                  fill="#7C3AED"
                  fillOpacity={satellite ? '0.28' : '0.14'}
                  stroke="#7C3AED"
                  strokeWidth="1.5"
                  strokeDasharray="5 4"
                />
                <rect
                  x="525"
                  y="42"
                  width="110"
                  height="54"
                  rx="6"
                  fill="#7C3AED"
                  fillOpacity={satellite ? '0.22' : '0.1'}
                  stroke="#7C3AED"
                  strokeWidth="1.2"
                  strokeDasharray="4 4"
                />
              </>
            )}

            {/* Road Network */}
            {layers.roadNetwork && (
              <g
                stroke={satellite ? '#7B8794' : '#FFFFFF'}
                strokeLinecap="round"
                fill="none"
              >
                <path d="M0 165 L800 165" strokeWidth="14" />
                <path d="M0 328 L800 328" strokeWidth="10" />
                <path d="M230 0 L230 480" strokeWidth="12" />
                <path d="M465 0 L465 480" strokeWidth="14" />
                <path d="M670 0 L670 480" strokeWidth="9" />
                <path d="M0 165 L800 165" stroke={satellite ? '#CBD5E1' : '#CBD5E1'} strokeWidth="1.2" strokeDasharray="8 8" />
                <path d="M465 0 L465 480" stroke={satellite ? '#CBD5E1' : '#CBD5E1'} strokeWidth="1.2" strokeDasharray="8 8" />
                {/* Secondary streets */}
                <path d="M120 0 L120 328" stroke={satellite ? '#556370' : '#F8FAFC'} strokeWidth="5" />
                <path d="M350 165 L350 480" stroke={satellite ? '#556370' : '#F8FAFC'} strokeWidth="5" />
                <path d="M0 88 L465 88" stroke={satellite ? '#556370' : '#F8FAFC'} strokeWidth="4" />
                <path d="M465 245 L800 245" stroke={satellite ? '#556370' : '#F8FAFC'} strokeWidth="5" />
              </g>
            )}

            {/* Drainage Network */}
            {layers.drainageNetwork && (
              <g stroke="#0284C7" strokeWidth="2.5" strokeDasharray="6 4" fill="none" opacity="0.72">
                <path d="M120 328 L230 240 L465 215 L670 215 L790 190" />
                <path d="M465 215 L465 360 L230 390" />
              </g>
            )}

            {/* District Labels */}
            {!compact && (
              <g
                fontFamily="Public Sans, sans-serif"
                fontSize="11"
                fontWeight="600"
                fill={satellite ? '#E2E8F0' : '#475569'}
                opacity="0.88"
              >
                <text x="148" y="138">Gandhi Nagar</text>
                <text x="498" y="114">College Road</text>
                <text x="308" y="218">Old Bus Stand</text>
                <text x="478" y="156">Main Market Rd</text>
                <text x="640" y="232">Venkateswara St</text>
                <text x="98" y="405" fill={satellite ? '#BAE6FD' : '#1E40AF'}>Lakeview Tank</text>
                <text x="536" y="310" fill={satellite ? '#DDD6FE' : '#5B21B6'}>Reserve Plot</text>
              </g>
            )}
          </svg>

          {/* Clickable Complaint Pins */}
          {!pickMode &&
            visibleComplaints.map((c) => {
              const cfg = DOMAIN_CONFIGS[c.domain];
              const isSelected = c.id === selectedId;
              const isDisputed = c.status === 'Disputed';
              const isCritical = c.priority === 'Critical';
              const pinBg = isDisputed || isCritical ? '#DC2626' : cfg.color;

              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectComplaint?.(c);
                  }}
                  style={{ left: `${c.location.x}%`, top: `${c.location.y}%` }}
                  className={`absolute -translate-x-1/2 -translate-y-full group focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded-full transition-transform ${
                    isSelected ? 'scale-125 z-20' : 'hover:scale-110 z-10'
                  }`}
                  title={`${c.id} — ${c.title}`}
                  aria-label={`${c.id}: ${c.title}`}
                >
                  <div
                    className={`w-8 h-8 rounded-full flex items-center justify-center text-white shadow-md border-2 ${
                      isSelected ? 'border-slate-900 ring-4 ring-white/70' : 'border-white'
                    }`}
                    style={{ backgroundColor: pinBg }}
                  >
                    <DomainIcon domain={c.domain} className="w-3.5 h-3.5" />
                  </div>
                  <div
                    className="w-2.5 h-2.5 mx-auto -mt-1.5 rotate-45 border-r border-b border-white"
                    style={{ backgroundColor: pinBg }}
                  />
                </button>
              );
            })}

          {/* Pick Mode Pin */}
          {pickMode && pickedCoords && (
            <div
              style={{ left: `${pickedCoords.x}%`, top: `${pickedCoords.y}%` }}
              className="absolute -translate-x-1/2 -translate-y-full z-20 pointer-events-none"
            >
              <div className="w-9 h-9 rounded-full bg-blue-600 text-white border-2 border-white shadow-lg flex items-center justify-center">
                <MapPin className="w-4 h-4" />
              </div>
              <div className="w-2.5 h-2.5 mx-auto -mt-1.5 rotate-45 bg-blue-600" />
            </div>
          )}
        </div>

        {/* Pick mode hint */}
        {pickMode && (
          <div className="absolute top-3 left-3 bg-white/95 backdrop-blur border border-slate-200 rounded-lg px-3 py-1.5 text-xs font-medium text-slate-700 shadow-sm pointer-events-none">
            Click anywhere on the map to pin the exact issue location
          </div>
        )}

        {/* Map Layer Panel */}
        {showLayerPanel && !pickMode && (
          <div className="hidden sm:block absolute top-3 left-3 bg-white/95 backdrop-blur border border-slate-200 rounded-lg p-3 shadow-sm w-48 z-30">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-800 mb-2">
              <Layers className="w-3.5 h-3.5 text-blue-600" />
              Map Layers
            </div>
            <div className="space-y-1.5 text-xs text-slate-700">
              {[
                { key: 'complaints', label: 'Complaints' },
                { key: 'contractorWork', label: 'Contractor Work' },
                { key: 'govLand', label: 'Government Land' },
                { key: 'roadNetwork', label: 'Road Network' },
                { key: 'drainageNetwork', label: 'Drainage Network' },
              ].map((item) => (
                <label key={item.key} className="flex items-center gap-2 cursor-pointer hover:text-slate-900">
                  <input
                    type="checkbox"
                    checked={layers[item.key as keyof typeof layers]}
                    onChange={() =>
                      setLayers((prev) => ({
                        ...prev,
                        [item.key]: !prev[item.key as keyof typeof layers],
                      }))
                    }
                    className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                  />
                  <span>{item.label}</span>
                </label>
              ))}
              <label className="flex items-center gap-2 cursor-pointer hover:text-slate-900 pt-1.5 border-t border-slate-100">
                <input
                  type="checkbox"
                  checked={satellite}
                  onChange={() => setSatellite((s) => !s)}
                  className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                />
                <span>Satellite View</span>
              </label>
            </div>
          </div>
        )}

        {/* Map Controls */}
        <div className="absolute bottom-3 left-3 flex flex-col gap-1.5 z-30">
          <div className="flex flex-col bg-white border border-slate-200 rounded-lg shadow-sm overflow-hidden">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(1.6, +(z + 0.15).toFixed(2)))}
              className="p-2 hover:bg-slate-50 text-slate-700 border-b border-slate-200"
              aria-label="Zoom in"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(0.9, +(z - 0.15).toFixed(2)))}
              className="p-2 hover:bg-slate-50 text-slate-700 border-b border-slate-200"
              aria-label="Zoom out"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setZoom(1)}
              className="p-2 hover:bg-slate-50 text-slate-700"
              aria-label="Reset map view"
            >
              <Crosshair className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Toggle Satellite/Street quick button */}
        <button
          type="button"
          onClick={() => setSatellite((s) => !s)}
          className="absolute top-3 right-3 inline-flex items-center gap-1.5 bg-white/95 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-700 shadow-sm hover:bg-slate-50 z-30"
        >
          {satellite ? <MapIcon className="w-3.5 h-3.5" /> : <Satellite className="w-3.5 h-3.5" />}
          {satellite ? 'Street' : 'Satellite'}
        </button>

        {/* Legend Strip */}
        {!pickMode && (
          <div className="absolute bottom-3 right-3 hidden sm:flex items-center gap-3 bg-white/95 backdrop-blur border border-slate-200 rounded-lg px-3 py-1.5 text-[11px] font-medium text-slate-700 shadow-sm z-30">
            <span className="inline-flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-600" /> Waste
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-sky-600" /> Drainage
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-600" /> Traffic
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-violet-600" /> Land
            </span>
          </div>
        )}

        {/* Selected Complaint Floating Card (compact mode) */}
        {selected && !showLayerPanel && !pickMode && (
          <div className="absolute top-12 right-3 w-56 bg-white/95 backdrop-blur border border-slate-200 rounded-lg p-3 shadow-md z-30">
            <div className="flex items-center justify-between gap-2 mb-1">
              <span className="font-mono text-xs font-semibold text-slate-600">#{selected.id}</span>
              <StatusText status={selected.status} />
            </div>
            <div className="text-xs font-semibold text-slate-900 line-clamp-1">{selected.title}</div>
            <div className="text-[11px] text-slate-500 mt-0.5 truncate">{selected.location.address}</div>
          </div>
        )}
      </div>
    </div>
  );
};

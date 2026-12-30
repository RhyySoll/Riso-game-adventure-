import React, { useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Coins,
  Flame,
  Heart,
  Maximize2,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  ScrollText,
  Shield,
  Star,
  Volume2,
  VolumeX,
  Zap,
  ArrowUp,
} from 'lucide-react';
import { HudSnapshot, PowerAbility, SaveData, WorldId, WORLDS } from '../game/types';

interface GameHUDProps {
  hud: HudSnapshot;
  save: SaveData;
  isPortrait: boolean;
  isRotated: boolean;
  onToggleLandscape: () => void;
  onSelectWorld: (id: WorldId) => void;
  onStart: (id: WorldId) => void;
  onPause: (paused: boolean) => void;
  onRestart: () => void;
  onHome: () => void;
  onToggleMute: () => void;
  onTouch: (control: 'left' | 'right' | 'jump' | 'dash' | 'power' | 'inhale', down: boolean) => void;
}

const ABILITY_META: Record<
  Exclude<PowerAbility, 'none'>,
  { label: string; bg: string; bar: string; iconColor: string; btnBg: string; btnText: string }
> = {
  choco: {
    label: 'Chocolate Blast',
    bg: 'rgba(69,26,3,0.9)',
    bar: '#f59e0b',
    iconColor: '#fbbf24',
    btnBg: 'bg-[#7c2d12]',
    btnText: 'text-[#fde047]',
  },
  spicy: {
    label: 'Spicy Fire',
    bg: 'rgba(127,29,29,0.92)',
    bar: '#f97316',
    iconColor: '#fb923c',
    btnBg: 'bg-[#dc2626]',
    btnText: 'text-[#fef08a]',
  },
  inferno: {
    label: 'Inferno Spread',
    bg: 'rgba(124,45,18,0.94)',
    bar: '#facc15',
    iconColor: '#fef08a',
    btnBg: 'bg-[#ea580c]',
    btnText: 'text-[#fef9c3]',
  },
  spark: {
    label: 'Spark Bolt',
    bg: 'rgba(12,74,110,0.92)',
    bar: '#38bdf8',
    iconColor: '#7dd3fc',
    btnBg: 'bg-[#0284c7]',
    btnText: 'text-[#e0f2fe]',
  },
};

function formatTime(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${String(r).padStart(2, '0')}`;
}

export function GameHUD({
  hud,
  save,
  isPortrait,
  isRotated,
  onToggleLandscape,
  onSelectWorld,
  onStart,
  onPause,
  onRestart,
  onHome,
  onToggleMute,
  onTouch,
}: GameHUDProps) {
  const [showTouch, setShowTouch] = useState(true);

  if (hud.webglError) {
    return (
      <div className="absolute inset-0 z-20 flex items-center justify-center bg-[#fff7ed] p-6">
        <div className="max-w-md rounded-2xl border border-amber-200 bg-white p-6 text-center shadow-lg">
          <h1 className="font-display text-2xl font-bold text-amber-900">RISO ADVENTURE</h1>
          <p className="mt-2 text-sm text-amber-800">{hud.webglError}</p>
        </div>
      </div>
    );
  }

  const currentWorldIdx = WORLDS.findIndex((w) => w.id === hud.worldId);
  const nextWorld = currentWorldIdx >= 0 && currentWorldIdx < WORLDS.length - 1 ? WORLDS[currentWorldIdx + 1] : null;
  const abilityActive = hud.ability !== 'none' && hud.chocoTimer > 0;
  const abilityMeta = hud.ability !== 'none' ? ABILITY_META[hud.ability] : null;

  return (
    <div className="pointer-events-none absolute inset-0 z-10 flex flex-col justify-between overflow-hidden">
      {/* TITLE SCREEN OVERLAY */}
      {hud.mode === 'title' && (
        <div className="pointer-events-auto flex h-full w-full flex-col justify-between p-4 sm:p-6">
          {/* Minimal Top Bar */}
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-xs sm:text-sm font-semibold text-[#3f220f]">
              <span className="font-display text-base sm:text-lg font-bold tracking-tight">Cemal Cemul Cemil</span>
              <span aria-hidden="true" className="opacity-45">·</span>
              <span className="tabular-nums opacity-85">{save.totalCoins} coins collected</span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onToggleLandscape}
                aria-label={isPortrait ? (isRotated ? 'Exit rotated landscape' : 'Rotate to fullscreen landscape') : 'Toggle fullscreen'}
                className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[rgba(255,250,240,0.92)] px-3 text-xs font-bold text-[#451a03] shadow-sm transition-transform hover:scale-105 active:scale-95 cursor-pointer whitespace-nowrap"
              >
                {isPortrait ? <RotateCw className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
                <span>{isPortrait ? (isRotated ? 'Normal' : 'Landscape 90°') : 'Fullscreen'}</span>
              </button>
              <button
                type="button"
                onClick={onToggleMute}
                aria-label={hud.muted ? 'Unmute audio' : 'Mute audio'}
                className="flex h-9 w-9 items-center justify-center rounded-xl bg-[rgba(255,250,240,0.92)] text-[#451a03] shadow-sm transition-transform hover:scale-105 active:scale-95 cursor-pointer"
              >
                {hud.muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {/* Center-Left Hero Title & Play Action (leaves Riso visible on right/center!) */}
          <div className="my-auto flex flex-col items-start gap-2.5 sm:gap-3.5 max-w-xl">
            <h1
              className="font-display text-3xl sm:text-5xl lg:text-6xl font-bold leading-[1.02] tracking-tight text-[#fffdf7]"
              style={{ textShadow: '0 4px 0 #9a3412, 0 10px 24px rgba(69,26,3,0.42)' }}
            >
              RISO ADVENTURE
            </h1>
            <p
              className="max-w-md text-xs sm:text-base font-semibold text-[#3f220f]"
              style={{ textShadow: '0 1px 0 rgba(255,255,255,0.75)' }}
            >
              Jump, dash, and unleash Chocolate Blast across four crispy food kingdoms.
            </p>
            <div className="flex flex-wrap items-center gap-2.5 pt-0.5">
              <button
                type="button"
                onClick={() => onStart(hud.worldId)}
                className="font-display inline-flex items-center gap-2 rounded-2xl bg-[#ea580c] px-6 sm:px-8 py-2.5 sm:py-3 text-base sm:text-xl font-bold text-white shadow-[0_4px_0_#9a3412,0_10px_20px_rgba(69,26,3,0.3)] transition-transform hover:-translate-y-0.5 active:translate-y-0.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Play className="h-4 w-4 sm:h-5 sm:w-5 fill-current" />
                Play
              </button>
              <div className="hidden sm:block text-xs font-semibold text-[#3f220f] bg-[rgba(255,251,235,0.88)] px-3 py-1.5 rounded-xl">
                A/D · Space ×2 · Shift Dash · E Sedot · F Blast
              </div>
            </div>
          </div>

          {/* Bottom World Selector Strip (4 horizontal columns in landscape) */}
          <div className="grid grid-cols-4 gap-2">
            {WORLDS.map((w) => {
              const selected = w.id === hud.worldId;
              const prog = save.worlds[w.id];
              return (
                <button
                  key={w.id}
                  type="button"
                  onClick={() => onSelectWorld(w.id)}
                  className={`flex flex-col items-start rounded-xl sm:rounded-2xl px-2.5 sm:px-3.5 py-2 sm:py-2.5 text-left transition-all cursor-pointer min-w-0 ${
                    selected
                      ? 'bg-[#3f220f] text-[#fffbeb] shadow-md -translate-y-0.5'
                      : 'bg-[rgba(255,251,235,0.9)] text-[#3f220f] hover:bg-[#fffbeb]'
                  }`}
                >
                  <div className="flex w-full items-center justify-between gap-1">
                    <span className="font-display text-xs sm:text-sm font-bold truncate">
                      {w.index}. {w.name}
                    </span>
                    <span className="hidden sm:flex items-center gap-0.5 shrink-0">
                      {[0, 1, 2].map((idx) => (
                        <Star
                          key={idx}
                          className={`h-3 w-3 ${
                            idx < (prog?.bestStars ?? 0)
                              ? 'fill-[#fbbf24] text-[#fbbf24]'
                              : selected
                                ? 'text-white/30'
                                : 'text-[#3f220f]/25'
                          }`}
                        />
                      ))}
                    </span>
                  </div>
                  <div className={`mt-0.5 flex items-center gap-1 text-[10px] sm:text-xs truncate w-full ${selected ? 'text-amber-200' : 'text-[#7c4a26]'}`}>
                    <span className="truncate">{w.bossName}</span>
                    {prog?.recipeFound && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="shrink-0">Recipe</span>
                      </>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* ACTIVE GAMEPLAY HUD */}
      {hud.mode === 'playing' && (
        <>
          {/* Top Bar (compact for spacious 3D view) */}
          <div className="pointer-events-auto flex items-start justify-between gap-2 p-2 sm:p-3">
            {/* Left: HP, Shield, Progress */}
            <div className="flex flex-col gap-1 rounded-xl bg-[rgba(30,16,8,0.72)] px-2.5 py-1.5 text-white shadow-sm">
              <div className="flex items-center gap-2">
                <div className="flex items-center gap-0.5" aria-label={`Health ${hud.hp} of ${hud.maxHp}`}>
                  {Array.from({ length: hud.maxHp }).map((_, i) => (
                    <Heart
                      key={i}
                      className={`h-3.5 w-3.5 sm:h-4 sm:w-4 ${i < hud.hp ? 'fill-[#ef4444] text-[#ef4444]' : 'text-white/25'}`}
                    />
                  ))}
                </div>
                {hud.hasShield && (
                  <div className="flex items-center gap-0.5 text-[10px] font-bold text-[#fef3c7]">
                    <Shield className="h-3 w-3 fill-[#38bdf8] text-[#e0f2fe]" />
                    <span>Shield</span>
                  </div>
                )}
              </div>
              <div className="flex items-center gap-1.5 text-[10px] text-amber-100/90">
                <span className="font-semibold whitespace-nowrap">{hud.worldIndex}. {hud.worldName}</span>
                <div className="h-1 w-14 sm:w-20 overflow-hidden rounded-full bg-white/20">
                  <div
                    className="h-full bg-[#fbbf24] transition-transform duration-150 origin-left"
                    style={{ width: `${Math.round(hud.progressRatio * 100)}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Center: Boss Health Bar */}
            {hud.bossActive && (
              <div className="hidden sm:flex flex-col items-center gap-0.5 rounded-xl bg-[rgba(69,10,10,0.82)] px-3.5 py-1.5 text-white shadow-sm min-w-[180px] md:min-w-[215px]">
                <span className="font-display text-xs font-bold tracking-wide text-amber-200">{hud.bossName}</span>
                <div className="h-2 w-full overflow-hidden rounded-full bg-black/40">
                  <div
                    className="h-full bg-[#f97316] transition-all duration-150"
                    style={{ width: `${Math.max(0, (hud.bossHp / Math.max(1, hud.bossMaxHp)) * 100)}%` }}
                  />
                </div>
              </div>
            )}

            {/* Right: Collectibles & Controls */}
            <div className="flex flex-col items-end gap-1">
              <div className="flex items-center gap-1.5 sm:gap-2 rounded-xl bg-[rgba(30,16,8,0.72)] px-2.5 py-1 text-white shadow-sm">
                <div className="flex items-center gap-1 text-xs font-bold tabular-nums text-[#fde047]">
                  <Coins className="h-3.5 w-3.5" />
                  {hud.coins}
                </div>
                <span aria-hidden="true" className="text-white/30 text-[10px]">·</span>
                <div className="flex items-center gap-0.5">
                  {[0, 1, 2].map((idx) => (
                    <Star
                      key={idx}
                      className={`h-3 w-3 sm:h-3.5 sm:w-3.5 ${idx < hud.stars ? 'fill-[#fbbf24] text-[#fbbf24]' : 'text-white/25'}`}
                    />
                  ))}
                </div>
                {hud.recipeFound && (
                  <>
                    <span aria-hidden="true" className="text-white/30 text-[10px]">·</span>
                    <ScrollText className="h-3 w-3 text-[#86efac]" aria-label="Secret recipe found" />
                  </>
                )}
                <span aria-hidden="true" className="text-white/30 text-[10px] hidden sm:inline">·</span>
                <span className="hidden sm:inline text-[11px] font-semibold tabular-nums text-amber-100/90">
                  {formatTime(hud.elapsedSec)}
                </span>
                <button
                  type="button"
                  onClick={onToggleLandscape}
                  aria-label={isPortrait ? 'Rotate landscape' : 'Toggle fullscreen'}
                  className="ml-0.5 flex h-6 w-6 sm:h-7 sm:w-7 items-center justify-center rounded-md bg-white/10 hover:bg-white/20 cursor-pointer"
                >
                  {isPortrait ? <RotateCw className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
                </button>
                <button
                  type="button"
                  onClick={onToggleMute}
                  aria-label={hud.muted ? 'Unmute audio' : 'Mute audio'}
                  className="flex h-6 w-6 sm:h-7 sm:w-7 items-center justify-center rounded-md bg-white/10 hover:bg-white/20 cursor-pointer"
                >
                  {hud.muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
                </button>
                <button
                  type="button"
                  onClick={() => onPause(true)}
                  aria-label="Pause game"
                  className="flex h-6 w-6 sm:h-7 sm:w-7 items-center justify-center rounded-md bg-white/10 hover:bg-white/20 cursor-pointer"
                >
                  <Pause className="h-3.5 w-3.5" />
                </button>
              </div>

              {/* Active Copy Power / Chocolate Blast 20s Gauge */}
              {abilityActive && abilityMeta && (
                <div
                  className="flex items-center gap-1.5 rounded-lg px-2 py-1 text-[10px] font-bold text-[#fef3c7] shadow-sm"
                  style={{ backgroundColor: abilityMeta.bg }}
                >
                  {hud.ability === 'spark' ? (
                    <Zap className="h-3 w-3" style={{ color: abilityMeta.iconColor }} />
                  ) : (
                    <Flame className="h-3 w-3" style={{ color: abilityMeta.iconColor }} />
                  )}
                  <span>{abilityMeta.label}</span>
                  <div className="h-1.5 w-12 sm:w-14 overflow-hidden rounded-full bg-black/40">
                    <div
                      className="h-full"
                      style={{
                        width: `${(hud.chocoTimer / hud.chocoMax) * 100}%`,
                        backgroundColor: abilityMeta.bar,
                      }}
                    />
                  </div>
                  <span className="tabular-nums">{Math.ceil(hud.chocoTimer)}s</span>
                </div>
              )}

              {/* Super Riso (Giant Mushroom) Gauge */}
              {hud.giantTimer > 0 && (
                <div className="flex items-center gap-1.5 rounded-lg bg-[rgba(159,18,57,0.88)] px-2 py-1 text-[10px] font-bold text-[#fff1f2] shadow-sm">
                  <ArrowUp className="h-3 w-3 text-[#fde047]" />
                  <span>Super Riso</span>
                  <div className="h-1.5 w-12 sm:w-14 overflow-hidden rounded-full bg-black/40">
                    <div
                      className="h-full bg-[#fde047]"
                      style={{ width: `${Math.min(100, (hud.giantTimer / hud.giantMax) * 100)}%` }}
                    />
                  </div>
                  <span className="tabular-nums">{Math.ceil(hud.giantTimer)}s</span>
                </div>
              )}
            </div>
          </div>

          {/* Mobile Boss Bar */}
          {hud.bossActive && (
            <div className="sm:hidden mx-auto -mt-0.5 flex w-[68%] flex-col items-center gap-0.5 rounded-lg bg-[rgba(69,10,10,0.82)] px-3 py-1 text-white">
              <span className="font-display text-[11px] font-bold text-amber-200">{hud.bossName}</span>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-black/40">
                <div
                  className="h-full bg-[#f97316]"
                  style={{ width: `${Math.max(0, (hud.bossHp / Math.max(1, hud.bossMaxHp)) * 100)}%` }}
                />
              </div>
            </div>
          )}

          {/* Event Banner */}
          {hud.bannerText && (
            <div className="mx-auto mb-auto mt-1 rounded-xl bg-[rgba(63,34,15,0.82)] px-4 py-1 text-center font-display text-sm sm:text-base font-bold text-[#fef3c7] shadow-md">
              {hud.bannerText}
            </div>
          )}

          {/* Bottom PlayStation-Style Gamepad Controls */}
          <div className="pointer-events-none flex items-end justify-between px-3 pb-3 sm:px-5 sm:pb-4">
            {showTouch ? (
              <>
                {/* Left PlayStation-style D-Pad */}
                <div className="pointer-events-auto relative flex items-center justify-center rounded-full bg-[rgba(15,23,42,0.42)] p-2 shadow-inner border border-white/10 touch-none select-none">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      aria-label="Move left"
                      onPointerDown={(e) => { e.preventDefault(); onTouch('left', true); }}
                      onPointerUp={() => onTouch('left', false)}
                      onPointerCancel={() => onTouch('left', false)}
                      onPointerLeave={() => onTouch('left', false)}
                      className="flex h-12 w-12 sm:h-14 sm:w-14 items-center justify-center rounded-l-xl rounded-r-md bg-[rgba(24,24,27,0.86)] border border-white/15 text-slate-100 shadow-[0_3px_0_rgba(0,0,0,0.65)] active:translate-y-0.5 active:bg-[#334155] active:text-sky-300 cursor-pointer touch-none select-none"
                    >
                      <ChevronLeft className="h-7 w-7 sm:h-8 sm:w-8" />
                    </button>
                    <div className="h-5 w-2 rounded-full bg-black/50" aria-hidden="true" />
                    <button
                      type="button"
                      aria-label="Move right"
                      onPointerDown={(e) => { e.preventDefault(); onTouch('right', true); }}
                      onPointerUp={() => onTouch('right', false)}
                      onPointerCancel={() => onTouch('right', false)}
                      onPointerLeave={() => onTouch('right', false)}
                      className="flex h-12 w-12 sm:h-14 sm:w-14 items-center justify-center rounded-r-xl rounded-l-md bg-[rgba(24,24,27,0.86)] border border-white/15 text-slate-100 shadow-[0_3px_0_rgba(0,0,0,0.65)] active:translate-y-0.5 active:bg-[#334155] active:text-sky-300 cursor-pointer touch-none select-none"
                    >
                      <ChevronRight className="h-7 w-7 sm:h-8 sm:w-8" />
                    </button>
                  </div>
                </div>

                {/* Right PlayStation Diamond Action Buttons (△ □ ○ ×) */}
                <div className="pointer-events-auto relative h-[132px] w-[132px] sm:h-[150px] sm:w-[150px] rounded-full bg-[rgba(15,23,42,0.36)] border border-white/10 touch-none select-none">
                  {/* Top: △ Triangle (Green) — Power Blast */}
                  <button
                    type="button"
                    aria-label="Triangle - Power Blast"
                    onPointerDown={(e) => { e.preventDefault(); onTouch('power', true); }}
                    onPointerUp={() => onTouch('power', false)}
                    onPointerCancel={() => onTouch('power', false)}
                    onPointerLeave={() => onTouch('power', false)}
                    className={`absolute top-1 left-1/2 -translate-x-1/2 flex h-11 w-11 sm:h-12 sm:w-12 flex-col items-center justify-center rounded-full border shadow-[0_3px_0_rgba(0,0,0,0.65)] active:translate-y-0.5 cursor-pointer touch-none select-none ${
                      abilityActive && abilityMeta
                        ? `${abilityMeta.btnBg} border-[#fef08a] text-white`
                        : 'bg-[rgba(24,24,27,0.86)] border-emerald-400/55 text-emerald-300/75'
                    }`}
                  >
                    <svg viewBox="0 0 24 24" className="h-4 w-4 sm:h-[18px] sm:w-[18px]" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinejoin="round">
                      <polygon points="12,4 20,19 4,19" />
                    </svg>
                    <span className="text-[7px] sm:text-[8px] font-bold leading-none mt-0.5 tracking-tight">Blast</span>
                  </button>

                  {/* Left: □ Square (Pink) — Sedot / Inhale */}
                  <button
                    type="button"
                    aria-label="Square - Inhale (Sedot)"
                    onPointerDown={(e) => { e.preventDefault(); onTouch('inhale', true); }}
                    onPointerUp={() => onTouch('inhale', false)}
                    onPointerCancel={() => onTouch('inhale', false)}
                    onPointerLeave={() => onTouch('inhale', false)}
                    className={`absolute left-1 top-1/2 -translate-y-1/2 flex h-11 w-11 sm:h-12 sm:w-12 flex-col items-center justify-center rounded-full border shadow-[0_3px_0_rgba(0,0,0,0.65)] active:translate-y-0.5 cursor-pointer touch-none select-none ${
                      hud.isInhaling
                        ? 'bg-[#db2777] border-pink-200 text-white'
                        : 'bg-[rgba(24,24,27,0.86)] border-pink-400/70 text-pink-400'
                    }`}
                  >
                    <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 sm:h-4 sm:w-4" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinejoin="round">
                      <rect x="5" y="5" width="14" height="14" rx="1.5" />
                    </svg>
                    <span className="text-[7px] sm:text-[8px] font-bold leading-none mt-0.5 tracking-tight">Sedot</span>
                  </button>

                  {/* Right: ○ Circle (Red) — Dash */}
                  <button
                    type="button"
                    aria-label="Circle - Dash"
                    onPointerDown={(e) => { e.preventDefault(); onTouch('dash', true); }}
                    onPointerUp={() => onTouch('dash', false)}
                    onPointerCancel={() => onTouch('dash', false)}
                    onPointerLeave={() => onTouch('dash', false)}
                    className={`absolute right-1 top-1/2 -translate-y-1/2 flex h-11 w-11 sm:h-12 sm:w-12 flex-col items-center justify-center rounded-full border shadow-[0_3px_0_rgba(0,0,0,0.65)] active:translate-y-0.5 cursor-pointer touch-none select-none ${
                      hud.dashReady
                        ? 'bg-[rgba(24,24,27,0.88)] border-rose-400/85 text-rose-400 active:bg-rose-600 active:text-white'
                        : 'bg-[rgba(24,24,27,0.52)] border-white/15 text-white/35'
                    }`}
                  >
                    <svg viewBox="0 0 24 24" className="h-4 w-4 sm:h-[18px] sm:w-[18px]" fill="none" stroke="currentColor" strokeWidth="2.8">
                      <circle cx="12" cy="12" r="7.5" />
                    </svg>
                    <span className="text-[7px] sm:text-[8px] font-bold leading-none mt-0.5 tracking-tight">Dash</span>
                  </button>

                  {/* Bottom: × Cross (Classic PS Blue) — Jump */}
                  <button
                    type="button"
                    aria-label="Cross - Jump"
                    onPointerDown={(e) => { e.preventDefault(); onTouch('jump', true); }}
                    onPointerUp={() => onTouch('jump', false)}
                    onPointerCancel={() => onTouch('jump', false)}
                    onPointerLeave={() => onTouch('jump', false)}
                    className="absolute bottom-0.5 left-1/2 -translate-x-1/2 flex h-12 w-12 sm:h-[52px] sm:w-[52px] flex-col items-center justify-center rounded-full bg-[rgba(24,24,27,0.92)] border-2 border-sky-400/90 text-sky-400 shadow-[0_3px_0_rgba(0,0,0,0.72)] active:translate-y-0.5 active:bg-sky-600 active:text-white cursor-pointer touch-none select-none"
                  >
                    <svg viewBox="0 0 24 24" className="h-4 w-4 sm:h-5 sm:w-5" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round">
                      <line x1="6" y1="6" x2="18" y2="18" />
                      <line x1="18" y1="6" x2="6" y2="18" />
                    </svg>
                    <span className="text-[7px] sm:text-[8px] font-bold leading-none mt-0.5 tracking-tight text-sky-200">Jump</span>
                  </button>
                </div>
              </>
            ) : (
              <div />
            )}

            <button
              type="button"
              onClick={() => setShowTouch((v) => !v)}
              className="pointer-events-auto absolute bottom-2 left-1/2 -translate-x-1/2 rounded-lg bg-[rgba(35,18,8,0.5)] px-2.5 py-1 text-[11px] font-semibold text-white/85 hover:bg-[rgba(35,18,8,0.75)] cursor-pointer"
            >
              {showTouch ? 'Hide touch pad' : 'Show touch pad'}
            </button>
          </div>
        </>
      )}

      {/* PAUSED OVERLAY */}
      {hud.mode === 'paused' && (
        <div className="pointer-events-auto absolute inset-0 flex items-center justify-center bg-[rgba(28,15,6,0.55)] p-4">
          <div className="flex w-full max-w-sm flex-col gap-4 rounded-3xl bg-[#fffbeb] p-6 text-center shadow-2xl">
            <h2 className="font-display text-3xl font-bold text-[#3f220f]">Paused</h2>
            <p className="text-sm font-medium text-[#7c4a26]">
              World {hud.worldIndex}: {hud.worldName} · {hud.coins} coins
            </p>
            <div className="flex flex-col gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => onPause(false)}
                className="font-display rounded-xl bg-[#ea580c] py-3 text-lg font-bold text-white shadow-[0_4px_0_#9a3412] active:translate-y-0.5 cursor-pointer"
              >
                Resume
              </button>
              <button
                type="button"
                onClick={onRestart}
                className="rounded-xl bg-[#fde68a] py-2.5 text-sm font-bold text-[#3f220f] hover:bg-[#fcd34d] cursor-pointer"
              >
                Restart World
              </button>
              <button
                type="button"
                onClick={onHome}
                className="rounded-xl bg-amber-100 py-2.5 text-sm font-bold text-[#7c4a26] hover:bg-amber-200 cursor-pointer"
              >
                World Select
              </button>
            </div>
          </div>
        </div>
      )}

      {/* VICTORY OVERLAY */}
      {hud.mode === 'victory' && (
        <div className="pointer-events-auto absolute inset-0 flex items-center justify-center bg-[rgba(28,15,6,0.52)] p-4">
          <div className="flex w-full max-w-md flex-col items-center gap-4 rounded-3xl bg-[#fffbeb] p-7 text-center shadow-2xl">
            <h2 className="font-display text-4xl font-bold text-[#9a3412]">World Clear!</h2>
            <p className="text-sm font-semibold text-[#7c4a26]">
              Defeated {hud.bossName} in {formatTime(hud.elapsedSec)}
            </p>
            <div className="flex items-center gap-2 py-1">
              {[0, 1, 2].map((idx) => (
                <Star
                  key={idx}
                  className={`h-10 w-10 ${idx < hud.stars ? 'fill-[#fbbf24] text-[#d97706]' : 'text-amber-200'}`}
                />
              ))}
            </div>
            <div className="flex w-full items-center justify-around rounded-2xl bg-amber-100/80 px-4 py-3 text-sm font-bold text-[#3f220f] tabular-nums">
              <div>{hud.coins} Coins</div>
              <div>{hud.score} Pts</div>
              <div>{hud.recipeFound ? 'Recipe Found' : 'No Recipe'}</div>
            </div>
            <div className="flex w-full flex-col gap-2.5 pt-1">
              {nextWorld && (
                <button
                  type="button"
                  onClick={() => onStart(nextWorld.id)}
                  className="font-display rounded-xl bg-[#ea580c] py-3 text-lg font-bold text-white shadow-[0_4px_0_#9a3412] active:translate-y-0.5 cursor-pointer"
                >
                  Next: {nextWorld.name}
                </button>
              )}
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={onRestart}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#fde68a] py-2.5 text-sm font-bold text-[#3f220f] hover:bg-[#fcd34d] cursor-pointer"
                >
                  <RotateCcw className="h-4 w-4" />
                  Replay
                </button>
                <button
                  type="button"
                  onClick={onHome}
                  className="rounded-xl bg-amber-100 py-2.5 text-sm font-bold text-[#7c4a26] hover:bg-amber-200 cursor-pointer"
                >
                  Worlds
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* GAME OVER OVERLAY */}
      {hud.mode === 'gameover' && (
        <div className="pointer-events-auto absolute inset-0 flex items-center justify-center bg-[rgba(28,15,6,0.62)] p-4">
          <div className="flex w-full max-w-sm flex-col items-center gap-4 rounded-3xl bg-[#fffbeb] p-7 text-center shadow-2xl">
            <h2 className="font-display text-3xl font-bold text-[#b91c1c]">Try Again!</h2>
            <p className="text-sm font-semibold text-[#7c4a26] tabular-nums">
              Reached {Math.round(hud.progressRatio * 100)}% · {hud.coins} coins · {hud.score} pts
            </p>
            <div className="flex w-full flex-col gap-2.5 pt-1">
              <button
                type="button"
                onClick={onRestart}
                className="font-display inline-flex items-center justify-center gap-2 rounded-xl bg-[#ea580c] py-3 text-lg font-bold text-white shadow-[0_4px_0_#9a3412] active:translate-y-0.5 cursor-pointer"
              >
                <RotateCcw className="h-5 w-5" />
                Retry
              </button>
              <button
                type="button"
                onClick={onHome}
                className="rounded-xl bg-amber-100 py-2.5 text-sm font-bold text-[#7c4a26] hover:bg-amber-200 cursor-pointer"
              >
                World Select
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

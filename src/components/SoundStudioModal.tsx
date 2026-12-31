import React, { useState } from 'react';
import {
  Check,
  Copy,
  Play,
  RotateCcw,
  SlidersHorizontal,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  SOUND_EFFECT_META,
  SOUND_PACKS,
  SoundEffect,
  SoundSelectionMap,
  applySoundPack,
  formatSoundChoicesSummary,
  getSoundSelections,
  getSoundVolume,
  previewSound,
  resetSoundChoices,
  setSoundChoice,
  setSoundVolume,
} from '../game/sound';

interface SoundStudioModalProps {
  muted: boolean;
  onToggleMute: () => void;
  onClose: () => void;
}

export const SoundStudioModal: React.FC<SoundStudioModalProps> = ({
  muted,
  onToggleMute,
  onClose,
}) => {
  const [selections, setSelections] = useState<SoundSelectionMap>(() => getSoundSelections());
  const [volume, setVolume] = useState<number>(() => Math.round(getSoundVolume() * 100));
  const [activePackId, setActivePackId] = useState<string | null>(null);
  const [lastPreviewKey, setLastPreviewKey] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const handlePickVariant = (effect: SoundEffect, variantId: string) => {
    setSoundChoice(effect, variantId);
    setSelections(getSoundSelections());
    setActivePackId(null);
    setLastPreviewKey(`${effect}:${variantId}`);
    if (variantId !== 'off') {
      previewSound(effect, variantId);
    }
  };

  const handleApplyPack = (packId: string) => {
    const next = applySoundPack(packId);
    setSelections(next);
    setActivePackId(packId);
    previewSound('buy', next.buy);
  };

  const handleReset = () => {
    const next = resetSoundChoices();
    setSelections(next);
    setActivePackId(null);
    previewSound('turn', next.turn);
  };

  const handleVolumeChange = (nextPct: number) => {
    setVolume(nextPct);
    setSoundVolume(nextPct / 100);
  };

  const handleCopyChoices = () => {
    const summary = formatSoundChoicesSummary();
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard
        .writeText(summary)
        .then(() => {
          setCopied(true);
          window.setTimeout(() => setCopied(false), 1800);
        })
        .catch(() => {});
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-3 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="animate-modal-pop flex max-h-[88dvh] w-full max-w-[780px] flex-col overflow-hidden rounded-2xl border border-[#3c2d5c] bg-[#181126] text-[#f5f2ff] shadow-[0_24px_70px_rgba(0,0,0,0.72)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-2 border-b border-[#2f2347] bg-[#1f1633] px-3.5 py-2.5 sm:gap-3 sm:px-5 sm:py-3">
          <div className="flex min-w-0 items-center gap-2 sm:gap-2.5">
            <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#7c5cff]/20 text-[#c4b5fd]">
              <SlidersHorizontal size={16} />
            </span>
            <div className="min-w-0">
              <h2 className="font-f4t truncate text-[15px] font-extrabold tracking-tight text-white">
                Sound Studio
              </h2>
              <p className="truncate text-[10.5px] text-[#a59bc2] sm:text-[11px]">
                Tap any option to hear &amp; select it — changes apply live
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#3a2c58] bg-[#261b3e] text-[#c5bde0] hover:bg-[#332453] hover:text-white"
            aria-label="Close Sound Studio"
          >
            <X size={16} />
          </button>
        </div>

        {/* Volume + Quick Controls */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#2a1f40] bg-[#1a1329] px-3.5 py-2 sm:gap-3 sm:px-5 sm:py-2.5">
          <div className="flex min-w-[140px] flex-1 items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={onToggleMute}
              className={`inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg border px-2.5 text-[11px] font-bold transition-colors ${
                muted
                  ? 'border-[#ef4444]/40 bg-[#ef4444]/15 text-[#fecaca]'
                  : 'border-[#3ad16f]/40 bg-[#3ad16f]/15 text-[#9ef0bc]'
              }`}
            >
              {muted ? <VolumeX size={14} /> : <Volume2 size={14} />}
              {muted ? 'Muted' : 'Audio On'}
            </button>

            <input
              type="range"
              min={0}
              max={100}
              value={volume}
              onChange={(e) => handleVolumeChange(Number(e.target.value))}
              onMouseUp={() => previewSound('click', selections.click === 'off' ? 'pop' : selections.click)}
              onTouchEnd={() => previewSound('click', selections.click === 'off' ? 'pop' : selections.click)}
              className="h-1.5 w-full cursor-pointer accent-[#8a65eb]"
              aria-label="Master volume"
            />
            <span className="w-10 shrink-0 text-right font-mono text-[11px] font-bold text-[#c5bde0]">
              {volume}%
            </span>
          </div>

          <button
            type="button"
            onClick={handleReset}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#3a2c58] bg-[#241a3a] px-2.5 text-[11px] font-semibold text-[#c5bde0] hover:border-[#7c5cff] hover:text-white"
          >
            <RotateCcw size={12} />
            Reset
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="scroll-thin flex-1 space-y-5 overflow-y-auto px-4 py-4 sm:px-5">
          {/* Preset Packs */}
          <section>
            <div className="mb-2 flex items-center justify-between">
              <h3 className="text-[11px] font-extrabold tracking-wider text-[#b7aed4] uppercase">
                Quick Sound Packs (One-Click Templates)
              </h3>
            </div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {SOUND_PACKS.map((pack) => {
                const active = activePackId === pack.id;
                return (
                  <button
                    key={pack.id}
                    type="button"
                    onClick={() => handleApplyPack(pack.id)}
                    className={`group rounded-xl border p-2.5 text-left transition-colors ${
                      active
                        ? 'border-[#8a65eb] bg-[#7c5cff]/25 shadow-[0_0_0_1px_rgba(138,101,235,0.45)]'
                        : 'border-[#33254f] bg-[#211834] hover:border-[#6a50ad] hover:bg-[#2a1f42]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[12px] font-extrabold text-white">{pack.name}</span>
                      <Play
                        size={11}
                        className={active ? 'text-[#c4b5fd]' : 'text-[#7f74a3] group-hover:text-[#c4b5fd]'}
                      />
                    </div>
                    <p className="mt-0.5 text-[10px] leading-snug text-[#9f95bd]">
                      {pack.description}
                    </p>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Individual Sound Events */}
          <section className="space-y-2.5">
            <h3 className="text-[11px] font-extrabold tracking-wider text-[#b7aed4] uppercase">
              Pick Each Sound (15 Events × 6 Options)
            </h3>

            {SOUND_EFFECT_META.map((meta) => {
              const currentId = selections[meta.effect];
              return (
                <div
                  key={meta.effect}
                  className="rounded-xl border border-[#2f2347] bg-[#1f1633] p-3"
                >
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-[12.5px] font-extrabold text-white">{meta.label}</div>
                      <div className="text-[10.5px] text-[#9b91b8]">{meta.hint}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => previewSound(meta.effect, currentId)}
                      disabled={currentId === 'off'}
                      className="inline-flex h-7 shrink-0 items-center gap-1 rounded-lg border border-[#45356a] bg-[#2c2144] px-2.5 text-[11px] font-bold text-[#d6ccff] hover:border-[#8a65eb] hover:bg-[#382859] disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <Play size={11} />
                      Test
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3 md:grid-cols-6">
                    {meta.options.map((opt) => {
                      const selected = currentId === opt.id;
                      const isJustPlayed = lastPreviewKey === `${meta.effect}:${opt.id}`;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => handlePickVariant(meta.effect, opt.id)}
                          className={`rounded-lg border px-2 py-1.5 text-[11px] font-bold transition-colors ${
                            selected
                              ? opt.id === 'off'
                                ? 'border-[#94a3b8]/60 bg-[#334155]/50 text-[#e2e8f0]'
                                : 'border-[#8a65eb] bg-[#7c5cff] text-white shadow-[0_2px_10px_rgba(124,92,255,0.4)]'
                              : isJustPlayed
                                ? 'border-[#6f52c4] bg-[#2d2148] text-white'
                                : 'border-[#342650] bg-[#191229] text-[#bdb4d8] hover:border-[#5f4799] hover:bg-[#261b3d] hover:text-white'
                          }`}
                        >
                          {opt.name}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </section>
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#2f2347] bg-[#1f1633] px-4 py-3 sm:px-5">
          <button
            type="button"
            onClick={handleCopyChoices}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#45356a] bg-[#2a1f42] px-3.5 text-[12px] font-bold text-[#d8cfff] hover:border-[#8a65eb] hover:text-white"
          >
            {copied ? <Check size={14} className="text-[#3ad16f]" /> : <Copy size={14} />}
            {copied ? 'Choices copied!' : 'Copy My Choices'}
          </button>

          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-9 items-center justify-center rounded-xl bg-[#7c5cff] px-5 text-[12px] font-extrabold text-white hover:bg-[#8d70ff]"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};

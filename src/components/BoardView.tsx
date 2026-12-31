import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Clock,
  Dices,
  Droplets,
  Flame,
  Gavel,
  Gift,
  HandCoins,
  Plane,
  Play,
  ReceiptText,
  ShieldAlert,
  ShoppingCart,
  Skull,
  Sparkles,
  TrainFront,
  X,
  Zap,
} from 'lucide-react';
import {
  BOARD_MAPS,
  getBoardGridSize,
  getBoardSpaces,
  getSpaceGridPosition,
  isAirportMap,
} from '../game/boardData';
import { TURN_DURATION_MS, getCurrentPlayer, getPlayerById } from '../game/engine';
import { playSound } from '../game/sound';
import { BoardSpace, GameAction, GameState } from '../game/types';
import { BoardMapMiniIcon, CountryFlag, EyeToken } from './BoardGlyphs';
import { Dice3DPair } from './Dice3DPair';
import { F4TAvatar, F4TName } from './F4TIdentity';

interface BoardViewProps {
  game: GameState;
  myId: string;
  inFree4Talk: boolean;
  onSelectSpace: (spaceIndex: number) => void;
  onAction: (action: GameAction) => void;
  isSpectator: boolean;
  dimCenter?: boolean;
  previewMode?: boolean;
  onClosePreview?: () => void;
  highlightedPlayerId?: string | null;
}

const DarkHouseIcon: React.FC<{ size?: number }> = ({ size = 12 }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" className="shrink-0" aria-label="House">
    <path
      d="M10 2.4L2.2 9.1c-.4.35-.16 1 .38 1H4v6.3c0 .66.54 1.2 1.2 1.2h3.1v-4.2c0-.44.36-.8.8-.8h1.8c.44 0 .8.36.8.8v4.2h3.1c.66 0 1.2-.54 1.2-1.2v-6.3h1.42c.54 0 .78-.65.38-1L10 2.4z"
      fill="#120d1f"
    />
  </svg>
);

const DarkHotelIcon: React.FC<{ size?: number }> = ({ size = 16 }) => (
  <svg width={size} height={size} viewBox="0 0 22 22" className="shrink-0" aria-label="Hotel">
    <path
      d="M4.2 3.5h13.6c.77 0 1.4.63 1.4 1.4v14.6h-5.8v-3.2c0-.44-.36-.8-.8-.8H9.4c-.44 0-.8.36-.8.8v3.2H2.8V4.9c0-.77.63-1.4 1.4-1.4zm2.4 3.1v2.2h2.2V6.6H6.6zm6.6 0v2.2h2.2V6.6h-2.2zm-6.6 4.1v2.2h2.2v-2.2H6.6zm6.6 0v2.2h2.2v-2.2h-2.2z"
      fill="#120d1f"
    />
  </svg>
);

const TreasureChestIcon: React.FC<{ size?: number }> = ({ size = 28 }) => (
  <svg width={size} height={size} viewBox="0 0 38 34" className="shrink-0 drop-shadow-[0_4px_10px_rgba(245,158,11,0.35)]">
    <rect x="3" y="13.5" width="32" height="17" rx="3.2" fill="#b45309" stroke="#f59e0b" strokeWidth="1.6" />
    <path d="M3 13.5 C3 5.5, 35 5.5, 35 13.5 Z" fill="#d97706" stroke="#fbbf24" strokeWidth="1.6" />
    <rect x="3" y="12.2" width="32" height="3.6" fill="#fbbf24" />
    <rect x="9" y="15.8" width="20" height="2.4" rx="1" fill="#92400e" opacity="0.55" />
    <rect x="15" y="11" width="8" height="8.5" rx="1.8" fill="#fde047" stroke="#92400e" strokeWidth="1.2" />
    <circle cx="19" cy="15.2" r="1.4" fill="#78350f" />
  </svg>
);

function formatTimer(ms: number): string {
  const sec = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

/** Isolated countdown pill so the 250ms clock tick never re-renders the 40-tile board */
export const TurnTimerPill: React.FC<{
  deadline: number;
  isMyTurn: boolean;
  isSpectator: boolean;
  turnTimeExtended: boolean;
  targetId: string;
  targetName: string;
  onAction: (action: GameAction) => void;
  floating?: boolean;
}> = ({
  deadline,
  isMyTurn,
  isSpectator,
  turnTimeExtended,
  targetId,
  targetName,
  onAction,
  floating = false,
}) => {
  const [now, setNow] = useState<number>(Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(id);
  }, []);

  const remainingMs = Math.max(0, deadline - now);
  const timerRatio = Math.min(1, remainingMs / TURN_DURATION_MS);
  const timerColor = remainingMs <= 15_000 ? '#ef4444' : '#f59e0b';
  const showExtendButton = isMyTurn && !turnTimeExtended && remainingMs <= 35_000;
  const showGiveTimeButton = !isSpectator && !isMyTurn && !turnTimeExtended;

  return (
    <div
      className={`relative z-10 flex flex-wrap items-center justify-center gap-1.5 sm:gap-2 ${
        floating ? '' : '-mb-[1.2cqw]'
      }`}
    >
      <div
        className={`flex items-center gap-2 rounded-full border backdrop-blur-xs ${
          floating ? 'px-3.5 py-1.5 shadow-lg' : 'px-2.5 py-0.5 sm:px-3 sm:py-1'
        }`}
        style={{
          borderColor: `${timerColor}66`,
          backgroundColor: floating ? '#1c142d' : `${timerColor}1c`,
        }}
      >
        <svg
          viewBox="0 0 24 24"
          className={`-rotate-90 ${floating ? 'h-[22px] w-[22px]' : 'h-[16px] w-[16px] sm:h-[20px] sm:w-[20px]'}`}
        >
          <circle cx="12" cy="12" r="9" fill="none" stroke="rgba(255,255,255,0.14)" strokeWidth="2.8" />
          <circle
            cx="12"
            cy="12"
            r="9"
            fill="none"
            stroke={timerColor}
            strokeWidth="2.8"
            strokeDasharray={`${Math.PI * 18}`}
            strokeDashoffset={`${Math.PI * 18 * (1 - timerRatio)}`}
            strokeLinecap="round"
          />
        </svg>
        <span
          className={`tabular-nums font-extrabold ${floating ? 'text-sm' : 'text-[11px] sm:text-xs'}`}
          style={{ color: timerColor }}
        >
          {formatTimer(remainingMs)}
        </span>
      </div>
      {showExtendButton && (
        <button
          type="button"
          onClick={() => onAction({ type: 'EXTEND_TURN_TIME' })}
          className={`inline-flex items-center gap-1 rounded-full border border-[#564285] bg-[#2a1f45] font-bold text-[#e6e0ff] hover:bg-[#36285a] ${
            floating ? 'min-h-[32px] px-3 text-[11px]' : 'px-2.5 py-0.5 text-[10px] sm:px-3 sm:py-1 sm:text-[11px]'
          }`}
        >
          <Clock size={11} />
          +1 min
        </button>
      )}
      {showGiveTimeButton && (
        <button
          type="button"
          onClick={() => onAction({ type: 'GIVE_EXTRA_TIME', targetId })}
          className={`inline-flex items-center gap-1 rounded-full border border-[#564285] bg-[#2a1f45] font-bold text-[#d8ceff] hover:bg-[#36285a] ${
            floating ? 'min-h-[32px] px-3 text-[11px]' : 'px-2 py-0.5 text-[9.5px] sm:px-2.5 sm:py-1 sm:text-[10.5px]'
          }`}
          title={`Give ${targetName} +1 min of extra time`}
        >
          <Clock size={10} />
          Give +1m
        </button>
      )}
    </div>
  );
};

/** Single-source-of-truth turn actions shared by Desktop board center & Mobile/Tablet bottom sheet */
export const TurnActionControls: React.FC<{
  game: GameState;
  myId: string;
  inFree4Talk: boolean;
  isSpectator: boolean;
  onAction: (action: GameAction) => void;
  sheetMode?: boolean;
  compact?: boolean;
}> = ({ game, myId, inFree4Talk, isSpectator, onAction, sheetMode = false, compact = false }) => {
  const current = getCurrentPlayer(game);
  const isMyTurn = !isSpectator && current.id === myId && !current.bankrupt;
  const boardSpaces = getBoardSpaces(game.settings.boardMap);
  const activeSpace = boardSpaces[current.position];
  const pendingDebt = game.pendingDebt;
  const isMyDebt = !isSpectator && pendingDebt?.debtorId === myId;
  const debtPlayer = pendingDebt ? getPlayerById(game, pendingDebt.debtorId) : undefined;
  const pendingTax = game.pendingTax;
  const isMyTax = !isSpectator && pendingTax?.playerId === myId;
  const canAffordBuy = activeSpace?.price !== undefined && current.cash >= activeSpace.price;

  if (game.phase === 'GAME_OVER') return null;

  if (game.phase === 'DECIDE_TAX' && pendingTax) {
    return (
      <div
        className={`flex w-full flex-col items-center gap-2 text-center ${
          sheetMode
            ? ''
            : 'rounded-xl border border-[#3f3160] bg-[#1d152f]/95 p-3 shadow-xl'
        }`}
      >
        <div className="text-xs font-extrabold text-[#f5f2ff]">Earnings Tax</div>
        {isMyTax ? (
          <div className={`grid w-full gap-1.5 ${compact ? 'grid-cols-1' : 'grid-cols-2 gap-2'}`}>
            <button
              type="button"
              onClick={() => onAction({ type: 'PAY_TAX_CHOICE', choice: 'FLAT' })}
              className={`btn-violet tabular-nums rounded-lg px-2 text-xs font-extrabold ${
                compact ? 'min-h-[34px]' : 'min-h-[40px]'
              }`}
            >
              Pay ${pendingTax.flatAmount}
            </button>
            <button
              type="button"
              onClick={() => onAction({ type: 'PAY_TAX_CHOICE', choice: 'PERCENT' })}
              className={`tabular-nums rounded-lg border border-[#4c3b75] bg-[#2a1f44] px-2 text-xs font-extrabold text-[#f5f2ff] hover:bg-[#36285a] ${
                compact ? 'min-h-[34px]' : 'min-h-[40px]'
              }`}
            >
              10% (${pendingTax.percentAmount})
            </button>
          </div>
        ) : (
          <div className={`${compact ? 'text-[11px] leading-tight' : 'text-xs'} text-[#9489b3]`}>
            Choosing tax…
          </div>
        )}
      </div>
    );
  }

  if (game.phase === 'PAY_DEBT' && pendingDebt && debtPlayer) {
    return (
      <div
        className={`flex w-full flex-col items-center gap-2 text-center ${
          sheetMode
            ? ''
            : 'rounded-xl border border-[#ef4444]/55 bg-[#231426]/95 p-3 shadow-xl'
        }`}
      >
        <div className="font-f4t inline-flex flex-wrap items-center justify-center gap-1 text-xs font-bold">
          <ShieldAlert size={compact ? 12 : 14} className="shrink-0 text-[#f87171]" />
          <span className={`tabular-nums inline-flex h-[16px] shrink-0 items-center leading-[16px] text-[#f87171] ${compact ? 'text-[11px]' : ''}`}>
            Debt ${pendingDebt.amount}:
          </span>
          <F4TName
            userId={debtPlayer.id}
            isBot={debtPlayer.isBot}
            fallbackName={debtPlayer.name}
            inFree4Talk={inFree4Talk}
            width={compact ? 64 : 82}
            height={16}
            fontSize={compact ? 11 : 12}
            fontWeight={700}
            color="#fee2e2"
            textAlign="left"
          />
        </div>
        {isMyDebt && (
          <div className={`flex w-full gap-1.5 ${compact ? 'flex-col' : 'gap-2'}`}>
            <button
              type="button"
              disabled={debtPlayer.cash < pendingDebt.amount}
              onClick={() => onAction({ type: 'SETTLE_DEBT' })}
              className={`btn-violet flex-1 rounded-lg text-xs font-extrabold disabled:opacity-35 ${
                compact ? 'min-h-[34px] px-2' : 'min-h-[40px]'
              }`}
            >
              Pay ${pendingDebt.amount}
            </button>
            <button
              type="button"
              onClick={() => onAction({ type: 'DECLARE_BANKRUPTCY' })}
              className={`btn-coral flex-1 rounded-lg text-xs font-extrabold ${
                compact ? 'min-h-[34px] px-2' : 'min-h-[40px]'
              }`}
            >
              Bankrupt
            </button>
          </div>
        )}
      </div>
    );
  }

  if (game.phase === 'DECIDE_BUY' && activeSpace?.price) {
    return isMyTurn ? (
      <div
        className={`flex items-center justify-center ${
          compact
            ? 'w-full flex-col gap-1.5'
            : sheetMode
              ? 'w-full gap-2'
              : 'flex-wrap gap-2.5'
        }`}
      >
        <button
          type="button"
          onClick={() => onAction({ type: 'DECLINE_PROPERTY' })}
          className={`inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#564280] bg-[#362854] font-bold text-[#f0ebff] shadow-[0_4px_12px_rgba(0,0,0,0.28)] transition hover:bg-[#44336a] active:translate-y-px ${
            compact
              ? 'min-h-[34px] w-full px-2.5 text-[11.5px] whitespace-nowrap'
              : sheetMode
                ? 'min-h-[42px] flex-1 gap-2 px-4 text-sm'
                : 'min-h-[42px] gap-2 px-5 text-sm'
          }`}
        >
          {game.settings.auctionsEnabled && <Gavel size={compact ? 13 : 16} strokeWidth={2.2} />}
          {game.settings.auctionsEnabled ? 'Auction' : 'Skip'}
        </button>
        <button
          type="button"
          disabled={!canAffordBuy}
          onClick={() => onAction({ type: 'BUY_PROPERTY' })}
          className={`btn-violet tabular-nums inline-flex items-center justify-center gap-1.5 rounded-lg font-bold disabled:opacity-40 ${
            compact
              ? 'min-h-[34px] w-full px-2.5 text-[11.5px] whitespace-nowrap'
              : sheetMode
                ? 'min-h-[42px] flex-[1.3] gap-2 px-4 text-sm'
                : 'min-h-[42px] gap-2 px-5 text-sm'
          }`}
        >
          <ShoppingCart size={compact ? 13 : 16} strokeWidth={2.2} />
          {compact ? `Buy $${activeSpace.price}` : `Buy for $${activeSpace.price}`}
        </button>
      </div>
    ) : (
      <div
        className={`text-center font-semibold text-[#b8add4] ${
          compact ? 'line-clamp-2 text-[10.5px] leading-tight' : 'truncate text-xs'
        }`}
      >
        {compact ? `Buying ${activeSpace.name}?` : `Deciding whether to buy ${activeSpace.name}…`}
      </div>
    );
  }

  if (game.phase === 'ROLL' && isMyTurn) {
    return (
      <div className={`flex flex-col items-center gap-1.5 ${sheetMode ? 'w-full' : 'gap-2'}`}>
        <div className={`flex items-center justify-center gap-2 ${sheetMode ? 'w-full' : ''}`}>
          <button
            type="button"
            onClick={() => onAction({ type: 'ROLL_DICE' })}
            className={`${
              game.extraTurnPending && !current.inJail
                ? 'inline-flex items-center justify-center rounded-lg border border-[#72bdff]/60 bg-[#2596ff] font-bold text-white shadow-[0_6px_18px_rgba(37,150,255,0.4)] transition hover:brightness-110 active:translate-y-px'
                : 'btn-violet inline-flex items-center justify-center rounded-lg font-bold'
            } ${
              compact
                ? 'min-h-[38px] w-full gap-1.5 px-2.5 text-[11.5px] whitespace-nowrap'
                : sheetMode
                  ? 'min-h-[42px] w-full max-w-[340px] gap-2 px-6 text-sm'
                  : 'min-h-[42px] gap-2 px-6 text-sm'
            }`}
          >
            <Dices size={compact ? 14 : 17} strokeWidth={2.2} className="shrink-0" />
            {current.inJail
              ? compact
                ? `Doubles (${current.jailTurns}/3)`
                : `Roll doubles (${current.jailTurns}/3)`
              : game.extraTurnPending
                ? 'Roll again'
                : 'Roll the dice'}
          </button>
        </div>
        {current.inJail && (
          <div className={`flex flex-wrap justify-center gap-1.5 ${compact ? 'w-full flex-col' : 'gap-2'}`}>
            <button
              type="button"
              disabled={current.cash < 50}
              onClick={() => onAction({ type: 'PAY_JAIL_FINE' })}
              className="rounded-md border border-[#46366c] bg-[#251b3b] px-2.5 py-1.5 text-[11px] font-bold text-[#e6e0ff] disabled:opacity-40"
            >
              Pay $50
            </button>
            {current.jailFreeCards > 0 && (
              <button
                type="button"
                onClick={() => onAction({ type: 'USE_JAIL_CARD' })}
                className="rounded-md border border-[#7c5cff]/60 bg-[#6b4eff]/20 px-2.5 py-1.5 text-[11px] font-bold text-[#d8ceff]"
              >
                Use Jail Card ({current.jailFreeCards})
              </button>
            )}
          </div>
        )}
      </div>
    );
  }

  if (game.phase === 'END_TURN' && isMyTurn) {
    return (
      <div className={sheetMode ? 'flex w-full items-center justify-center' : 'flex items-center justify-center'}>
        <button
          type="button"
          onClick={() => onAction({ type: 'END_TURN' })}
          className={`btn-violet inline-flex items-center justify-center rounded-lg font-bold ${
            compact
              ? 'min-h-[38px] w-full gap-1.5 px-2.5 text-xs whitespace-nowrap'
              : sheetMode
                ? 'min-h-[42px] w-full max-w-[340px] gap-2 px-6 text-sm'
                : 'min-h-[42px] gap-2 px-6 text-sm'
          }`}
        >
          <Check size={compact ? 14 : 17} strokeWidth={2.6} className="shrink-0" />
          End turn
        </button>
      </div>
    );
  }

  if (game.phase === 'AUCTION') {
    return <div className="text-center text-xs font-bold text-[#c4b5fd]">Auction in progress…</div>;
  }

  return (
    <div
      className={`font-f4t flex w-full items-center justify-center font-semibold text-[#e8e3f7] ${
        compact ? 'flex-wrap gap-x-1 gap-y-0.5 text-[11px] leading-tight' : 'gap-1.5 text-[13px] leading-[20px]'
      }`}
    >
      <span
        className={`inline-flex shrink-0 items-center text-[#c5bddb] ${
          compact ? 'h-[16px] leading-[16px]' : 'h-[20px] leading-[20px]'
        }`}
      >
        {compact ? 'Turn:' : 'Now playing'}
      </span>
      <F4TAvatar
        userId={current.id}
        isBot={current.isBot}
        color={current.color}
        skin={current.skin}
        label={current.name}
        size={compact ? 18 : 20}
        inFree4Talk={inFree4Talk}
      />
      <F4TName
        userId={current.id}
        isBot={current.isBot}
        fallbackName={current.name}
        inFree4Talk={inFree4Talk}
        width={compact ? 68 : sheetMode ? 88 : 82}
        height={compact ? 16 : 20}
        fontSize={compact ? 11 : 13}
        fontWeight={700}
        color="#ffffff"
        textAlign="left"
      />
    </div>
  );
};

export const BoardView: React.FC<BoardViewProps> = ({
  game,
  myId,
  inFree4Talk,
  onSelectSpace,
  onAction,
  isSpectator,
  dimCenter = false,
  previewMode = false,
  onClosePreview,
  highlightedPlayerId = null,
}) => {
  const [rolling, setRolling] = useState(false);
  const prevDiceSeqRef = useRef<number>(game.diceSeq);
  const [dismissedCardSeq, setDismissedCardSeq] = useState<number>(0);
  const [hoveredPlayerId, setHoveredPlayerId] = useState<string | null>(null);
  const [visualPositions, setVisualPositions] = useState<Record<string, number>>(() => {
    const map: Record<string, number> = {};
    for (const p of game.players) map[p.id] = p.position;
    return map;
  });
  const [hoppingIds, setHoppingIds] = useState<Record<string, boolean>>({});
  const [landedSpace, setLandedSpace] = useState<number | null>(null);
  const visualPosRef = useRef<Record<string, number>>(visualPositions);
  const hopTimersRef = useRef<Record<string, number[]>>({});
  const landedTimerRef = useRef<number | null>(null);
  const lastRollStartedAtRef = useRef<number>(0);

  useEffect(() => {
    if (game.diceSeq === prevDiceSeqRef.current) return;
    prevDiceSeqRef.current = game.diceSeq;
    lastRollStartedAtRef.current = Date.now();
    setRolling(true);

    const finishTimer = window.setTimeout(() => {
      setRolling(false);
    }, 740);

    return () => {
      window.clearTimeout(finishTimer);
    };
  }, [game.diceSeq]);

  // Smooth step-by-step token hopping ("scenic route") when players move
  useEffect(() => {
    const boardLen = getBoardSpaces(game.settings.boardMap).length;
    const msSinceRoll = Date.now() - lastRollStartedAtRef.current;
    const initialDelay = msSinceRoll < 440 ? 440 - msSinceRoll : 0;

    const clearPlayerTimers = (id: string) => {
      const list = hopTimersRef.current[id];
      if (list) {
        list.forEach((t) => window.clearTimeout(t));
        delete hopTimersRef.current[id];
      }
    };

    for (const p of game.players) {
      const prev = visualPosRef.current[p.id];
      if (prev === undefined) {
        visualPosRef.current[p.id] = p.position;
        setVisualPositions((cur) => ({ ...cur, [p.id]: p.position }));
        continue;
      }
      if (prev === p.position) continue;

      clearPlayerTimers(p.id);

      const steps = (p.position - prev + boardLen) % boardLen;
      if (p.bankrupt || p.inJail || steps === 0 || steps > 14) {
        visualPosRef.current[p.id] = p.position;
        setVisualPositions((cur) => ({ ...cur, [p.id]: p.position }));
        setHoppingIds((cur) => ({ ...cur, [p.id]: false }));
        continue;
      }

      const timers: number[] = [];
      const stepMs = steps > 7 ? 88 : 112;
      for (let s = 1; s <= steps; s++) {
        const nextIdx = (prev + s) % boardLen;
        const isLast = s === steps;
        const tid = window.setTimeout(() => {
          visualPosRef.current[p.id] = nextIdx;
          setVisualPositions((cur) => ({ ...cur, [p.id]: nextIdx }));
          setHoppingIds((cur) => ({ ...cur, [p.id]: !isLast }));
          playSound('hop');
          if (isLast) {
            setLandedSpace(nextIdx);
            if (landedTimerRef.current) window.clearTimeout(landedTimerRef.current);
            landedTimerRef.current = window.setTimeout(() => setLandedSpace(null), 650);
          }
        }, initialDelay + s * stepMs);
        timers.push(tid);
      }
      hopTimersRef.current[p.id] = timers;
    }
  }, [game.players, game.settings.boardMap]);

  useEffect(() => {
    return () => {
      Object.values(hopTimersRef.current).forEach((list) =>
        list.forEach((t) => window.clearTimeout(t))
      );
      if (landedTimerRef.current) window.clearTimeout(landedTimerRef.current);
    };
  }, []);

  const current = getCurrentPlayer(game);
  const isMyTurn = !isSpectator && current.id === myId && !current.bankrupt;
  const boardSpaces = getBoardSpaces(game.settings.boardMap);

  const activeCardSeq = game.lastCard?.seq ?? null;
  useEffect(() => {
    if (!activeCardSeq || activeCardSeq === dismissedCardSeq) return;
    const tid = window.setTimeout(() => {
      setDismissedCardSeq(activeCardSeq);
    }, 3000);
    return () => window.clearTimeout(tid);
  }, [activeCardSeq, dismissedCardSeq]);

  const activeCard =
    game.lastCard && game.lastCard.seq !== dismissedCardSeq ? game.lastCard : null;
  const activeCardPlayer = activeCard ? getPlayerById(game, activeCard.byPlayerId) : undefined;
  const showTimerPill = game.phase !== 'GAME_OVER' && !current.isBot;

  const isWorldMap = isAirportMap(game.settings.boardMap);
  const gridSize = getBoardGridSize(game.settings.boardMap);
  const isCompact4x4 = gridSize === 4;
  const is13x13 = gridSize === 13;
  const mapMeta = BOARD_MAPS.find((m) => m.id === game.settings.boardMap) ?? BOARD_MAPS[0];

  const boardGridStyle: React.CSSProperties = isCompact4x4
    ? {
        display: 'grid',
        gridTemplateColumns: '1.25fr 1.8fr 1.8fr 1.25fr',
        gridTemplateRows: '1.25fr 1.8fr 1.8fr 1.25fr',
      }
    : is13x13
      ? {
          display: 'grid',
          gridTemplateColumns: '1.38fr repeat(11, 1fr) 1.38fr',
          gridTemplateRows: '1.38fr repeat(11, 1fr) 1.38fr',
        }
      : {
          display: 'grid',
          gridTemplateColumns: '1.42fr repeat(9, 1fr) 1.42fr',
          gridTemplateRows: '1.42fr repeat(9, 1fr) 1.42fr',
        };

  const renderSpecialIcon = (space: BoardSpace, small = false) => {
    if (space.countryCode) {
      return (
        <CountryFlag
          code={space.countryCode}
          className={
            isCompact4x4
              ? 'h-[5.4cqw] w-[5.4cqw]'
              : is13x13
                ? small
                  ? 'h-[2.4cqw] w-[2.4cqw]'
                  : 'h-[2.8cqw] w-[2.8cqw]'
                : small
                  ? 'h-[3.0cqw] w-[3.0cqw]'
                  : 'h-[3.4cqw] w-[3.4cqw]'
          }
        />
      );
    }
    if (space.kind === 'RAILROAD') {
      const cls = is13x13
        ? 'h-[2.3cqw] w-[2.3cqw] max-h-[20px] max-w-[20px]'
        : 'h-[2.9cqw] w-[2.9cqw] max-h-[25px] max-w-[25px]';
      return isWorldMap ? (
        <Plane className={`shrink-0 text-[#dbe4f0] drop-shadow-[0_2px_4px_rgba(0,0,0,0.45)] ${cls}`} strokeWidth={2.2} />
      ) : (
        <TrainFront className={`shrink-0 text-[#dbe4f0] drop-shadow-[0_2px_4px_rgba(0,0,0,0.45)] ${cls}`} strokeWidth={2.2} />
      );
    }
    if (space.kind === 'UTILITY') {
      const cls = is13x13
        ? 'h-[2.4cqw] w-[2.4cqw] max-h-[21px] max-w-[21px]'
        : 'h-[3.0cqw] w-[3.0cqw] max-h-[26px] max-w-[26px]';
      if (space.utilityIcon === 'GAS') {
        return <Flame className={`shrink-0 text-[#fb923c] drop-shadow-[0_2px_6px_rgba(251,146,60,0.4)] ${cls}`} fill="#fb923c" fillOpacity={0.45} />;
      }
      return space.utilityIcon === 'WATER' ? (
        <Droplets className={`shrink-0 text-[#bae6fd] drop-shadow-[0_2px_6px_rgba(56,189,248,0.45)] ${cls}`} fill="#e0f2fe" fillOpacity={0.85} />
      ) : (
        <Zap className={`shrink-0 text-[#fde047] drop-shadow-[0_2px_6px_rgba(250,204,21,0.45)] ${cls}`} fill="#facc15" fillOpacity={0.9} />
      );
    }
    if (space.kind === 'CHANCE') {
      return (
        <span
          className="font-black leading-none text-[#f472b6] drop-shadow-[0_4px_12px_rgba(244,114,182,0.55)]"
          style={{
            fontSize: isCompact4x4
              ? 'clamp(16px, 5.2cqw, 42px)'
              : is13x13
                ? 'clamp(11px, 3.0cqw, 26px)'
                : 'clamp(12px, 3.6cqw, 32px)',
          }}
        >
          ?
        </span>
      );
    }
    if (space.kind === 'CHEST') {
      return (
        <svg
          viewBox="0 0 38 34"
          className={`shrink-0 drop-shadow-[0_4px_10px_rgba(245,158,11,0.35)] ${
            isCompact4x4
              ? 'h-[5.4cqw] w-[5.8cqw] max-h-[38px] max-w-[40px]'
              : is13x13
                ? 'h-[2.8cqw] w-[3.0cqw] max-h-[25px] max-w-[27px]'
                : 'h-[3.5cqw] w-[3.7cqw] max-h-[31px] max-w-[33px]'
          }`}
        >
          <rect x="3" y="13.5" width="32" height="17" rx="3.2" fill="#b45309" stroke="#f59e0b" strokeWidth="1.6" />
          <path d="M3 13.5 C3 5.5, 35 5.5, 35 13.5 Z" fill="#d97706" stroke="#fbbf24" strokeWidth="1.6" />
          <rect x="3" y="12.2" width="32" height="3.6" fill="#fbbf24" />
          <rect x="9" y="15.8" width="20" height="2.4" rx="1" fill="#92400e" opacity="0.55" />
          <rect x="15" y="11" width="8" height="8.5" rx="1.8" fill="#fde047" stroke="#92400e" strokeWidth="1.2" />
          <circle cx="19" cy="15.2" r="1.4" fill="#78350f" />
        </svg>
      );
    }
    if (space.kind === 'TAX') {
      return <ReceiptText className="h-[2.4cqw] w-[2.4cqw] max-h-[20px] max-w-[20px] shrink-0 text-[#e2e8f0]/85" strokeWidth={2} />;
    }
    if (space.kind === 'TAX_REFUND') {
      return <Gift className="h-[2.3cqw] w-[2.3cqw] max-h-[19px] max-w-[19px] shrink-0 text-[#4ade80]" strokeWidth={2.2} />;
    }
    return null;
  };

  const renderLogIcon = (space: BoardSpace) => {
    if (space.countryCode) return <CountryFlag code={space.countryCode} size={13} />;
    if (space.kind === 'RAILROAD') {
      return isWorldMap ? (
        <Plane size={12} className="shrink-0 text-[#cbd5e1]" />
      ) : (
        <TrainFront size={12} className="shrink-0 text-[#cbd5e1]" />
      );
    }
    if (space.kind === 'UTILITY') {
      if (space.utilityIcon === 'GAS') return <Flame size={12} className="shrink-0 text-[#fb923c]" />;
      return space.utilityIcon === 'WATER' ? (
        <Droplets size={12} className="shrink-0 text-[#7dd3fc]" />
      ) : (
        <Zap size={12} className="shrink-0 text-[#fde047]" fill="#facc15" />
      );
    }
    if (space.kind === 'CHANCE') return <span className="text-[12px] font-black text-[#f472b6]">?</span>;
    if (space.kind === 'CHEST') return <TreasureChestIcon size={13} />;
    return null;
  };

  return (
    <div className="monopoly-frame mx-auto flex shrink-0 items-center justify-center rounded-xl p-[2px]">
      <div
        className="monopoly-board h-full w-full rounded-[10px]"
        style={boardGridStyle}
      >
        {boardSpaces.map((space) => {
          const pos = getSpaceGridPosition(space.index, game.settings.boardMap);
          const prop = game.properties[space.index];
          const owner = prop?.ownerId ? getPlayerById(game, prop.ownerId) : undefined;
          const playersHere = previewMode
            ? []
            : game.players.filter(
                (p) => !p.bankrupt && (visualPositions[p.id] ?? p.position) === space.index
              );
          const isCurrentSpot = !previewMode && game.activeSpaceIndex === space.index;
          const isLandedPulse = !previewMode && landedSpace === space.index;
          const isHighlightActive = Boolean(highlightedPlayerId);
          const isOwnedByHighlighted =
            isHighlightActive && owner?.id === highlightedPlayerId;
          const hasHighlightedToken =
            isHighlightActive && playersHere.some((p) => p.id === highlightedPlayerId);
          const dimForHighlight =
            isHighlightActive && !isOwnedByHighlighted && !hasHighlightedToken;
          const showOwnerBar = Boolean(owner);
          const ownerBgAngle =
            pos.side === 'top'
              ? '180deg'
              : pos.side === 'bottom'
                ? '0deg'
                : pos.side === 'right'
                  ? '270deg'
                  : '90deg';

          // Price badge positioned toward outer edge (only when unowned)
          const priceLabel = owner
            ? null
            : space.price
              ? `${space.price}$`
              : space.kind === 'TAX'
                ? game.settings.incomeTaxChoice &&
                  (space.name.includes('Income') || space.name.includes('Earnings'))
                  ? '10%'
                  : `$${space.taxAmount}`
                : space.kind === 'TAX_REFUND'
                  ? `$${space.refundAmount ?? 50}`
                  : null;

          const renderPriceContent = (label: string) => {
            if (label.endsWith('$')) {
              return (
                <>
                  <span>{label.slice(0, -1)}</span>
                  <span className="font-bold text-white/65">$</span>
                </>
              );
            }
            return label;
          };

          // Luminous rich gradient tile styling matching the bright sculpted board look
          const tileBgStyle: React.CSSProperties = {
            gridRow: pos.row,
            gridColumn: pos.col,
            ...(space.kind === 'UTILITY'
              ? {
                  background:
                    pos.side === 'top'
                      ? 'linear-gradient(180deg, #2799b4 0%, #1a4f66 92%)'
                      : pos.side === 'bottom'
                        ? 'linear-gradient(0deg, #2799b4 0%, #1a4f66 92%)'
                        : pos.side === 'right'
                          ? 'linear-gradient(270deg, #2799b4 0%, #1a4f66 92%)'
                          : 'linear-gradient(90deg, #2799b4 0%, #1a4f66 92%)',
                }
              : space.kind === 'RAILROAD'
                ? {
                    background:
                      pos.side === 'top'
                        ? 'linear-gradient(180deg, #5d738d 0%, #374359 95%)'
                        : pos.side === 'bottom'
                          ? 'linear-gradient(0deg, #5d738d 0%, #374359 95%)'
                          : pos.side === 'right'
                            ? 'linear-gradient(270deg, #5d738d 0%, #374359 95%)'
                            : 'linear-gradient(90deg, #5d738d 0%, #374359 95%)',
                  }
                : space.kind === 'TAX' || space.kind === 'TAX_REFUND'
                  ? { background: 'linear-gradient(180deg, #3c3356 0%, #2b2442 100%)' }
                  : pos.side === 'corner'
                    ? { background: 'radial-gradient(circle at 50% 45%, #372e52 0%, #27203d 100%)' }
                    : space.kind === 'CHANCE' || space.kind === 'CHEST'
                      ? { background: 'linear-gradient(180deg, #352b4f 0%, #28203f 100%)' }
                      : { background: 'linear-gradient(180deg, #3b3457 0%, #2c2544 100%)' }),
            ...(owner
              ? {
                  background:
                    space.kind === 'UTILITY'
                      ? `linear-gradient(${ownerBgAngle}, ${owner.color}55 0%, #248aa3 46%, #1a475c 100%)`
                      : `linear-gradient(${ownerBgAngle}, ${owner.color}4d 0%, #332a4f 72%)`,
                }
              : {}),
            ...(isOwnedByHighlighted && owner
              ? {
                  boxShadow: `0 0 0 2px ${owner.color}, 0 0 22px ${owner.color}99`,
                }
              : {}),
          };

          const isSideTile = pos.side === 'left' || pos.side === 'right';
          const houseCount = prop && !prop.mortgaged ? prop.houses : 0;
          const isCountryTile = Boolean(space.countryCode);

          return (
            <button
              key={space.index}
              type="button"
              onClick={() => {
                playSound('click');
                onSelectSpace(space.index);
              }}
              style={tileBgStyle}
              className={`group relative flex h-full w-full flex-col items-center justify-center rounded-[clamp(4px,1.2cqw,10px)] bg-[#31294a] text-[#f8f6ff] transition-[transform,background-color,box-shadow,opacity] duration-200 ease-out hover:brightness-110 focus-visible:z-30 focus-visible:outline-2 focus-visible:outline-[#7c5cff] ${
                isCurrentSpot ? 'z-10 ring-1 ring-inset ring-white/35' : ''
              } ${isLandedPulse ? 'animate-tile-land z-10' : ''} ${
                isOwnedByHighlighted ? 'z-20 scale-[1.03]' : ''
              } ${dimForHighlight ? 'opacity-[0.38]' : ''} ${
                hoveredPlayerId && playersHere.some((p) => p.id === hoveredPlayerId) ? 'z-30' : ''
              }`}
              title={`${space.name}${owner ? ` · Owned by ${owner.name}` : space.price ? ` · $${space.price}` : ''}`}
            >
              {/* Subtle heavily blurred full-tile flag color wash */}
              {space.countryCode && (
                <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-[clamp(4px,1.2cqw,10px)]">
                  <div className="flex h-full w-full scale-[1.55] items-center justify-center opacity-[0.30] blur-[9px]">
                    <CountryFlag
                      code={space.countryCode}
                      className={
                        isCompact4x4
                          ? 'h-[26cqw] w-[26cqw] shadow-none'
                          : is13x13
                            ? 'h-[12cqw] w-[12cqw] shadow-none'
                            : 'h-[15cqw] w-[15cqw] shadow-none'
                      }
                    />
                  </div>
                  {/* Soft vignette so white tile text stays crisp and background flag stays subtle */}
                  <div
                    className="absolute inset-0"
                    style={{
                      background:
                        pos.side === 'top'
                          ? 'linear-gradient(180deg, rgba(35,28,55,0.54) 0%, rgba(28,22,46,0.36) 55%, rgba(28,22,46,0.54) 100%)'
                          : pos.side === 'bottom'
                            ? 'linear-gradient(0deg, rgba(35,28,55,0.54) 0%, rgba(28,22,46,0.36) 55%, rgba(28,22,46,0.54) 100%)'
                            : pos.side === 'right'
                              ? 'linear-gradient(270deg, rgba(35,28,55,0.54) 0%, rgba(28,22,46,0.36) 55%, rgba(28,22,46,0.54) 100%)'
                              : 'linear-gradient(90deg, rgba(35,28,55,0.54) 0%, rgba(28,22,46,0.36) 55%, rgba(28,22,46,0.54) 100%)',
                    }}
                  />
                </div>
              )}

              {/* Floating Borderless Larger Circular Country Flag on Inner Board Edge */}
              {isCountryTile && space.countryCode && (
                <div
                  className={`pointer-events-none absolute z-20 rounded-full shadow-[0_4px_12px_rgba(0,0,0,0.42)] ${
                    pos.side === 'top'
                      ? 'bottom-0 left-1/2 -translate-x-1/2 translate-y-[48%]'
                      : pos.side === 'bottom'
                        ? 'top-0 left-1/2 -translate-x-1/2 -translate-y-[48%]'
                        : pos.side === 'right'
                          ? 'top-1/2 left-0 -translate-x-[48%] -translate-y-1/2'
                          : 'top-1/2 right-0 translate-x-[48%] -translate-y-1/2'
                  }`}
                >
                  <CountryFlag
                    code={space.countryCode}
                    className={
                      isCompact4x4
                        ? 'h-[5.4cqw] w-[5.4cqw] max-h-[38px] max-w-[38px] shadow-none'
                        : is13x13
                          ? 'h-[2.8cqw] w-[2.8cqw] max-h-[24px] max-w-[24px] shadow-none'
                          : 'h-[3.6cqw] w-[3.6cqw] max-h-[30px] max-w-[30px] shadow-none'
                    }
                  />
                </div>
              )}

              {/* Solid Glowing Owner Appearance Color Bar with crisp DARK silhouettes */}
              {showOwnerBar && (pos.side === 'top' || pos.side === 'bottom' || isSideTile) && (
                <div
                  className={`animate-owner-bar pointer-events-none absolute z-10 flex items-center justify-center ${
                    pos.side === 'top'
                      ? 'inset-x-0 top-0 h-[20%] rounded-t-[clamp(4px,1.2cqw,10px)] rounded-b-[clamp(2px,0.6cqw,5px)]'
                      : pos.side === 'bottom'
                        ? 'inset-x-0 bottom-0 h-[20%] rounded-b-[clamp(4px,1.2cqw,10px)] rounded-t-[clamp(2px,0.6cqw,5px)]'
                        : pos.side === 'right'
                          ? 'inset-y-0 right-0 w-[19%] flex-col rounded-r-[clamp(4px,1.2cqw,10px)] rounded-l-[clamp(2px,0.6cqw,5px)]'
                          : 'inset-y-0 left-0 w-[19%] flex-col rounded-l-[clamp(4px,1.2cqw,10px)] rounded-r-[clamp(2px,0.6cqw,5px)]'
                  }`}
                  style={{
                    backgroundColor: owner!.color,
                    boxShadow: `0 0 14px ${owner!.color}55`,
                  }}
                >
                  {prop?.mortgaged ? (
                    <HandCoins
                      className="h-[1.8cqw] w-[1.8cqw] max-h-[15px] max-w-[15px] text-[#120d1f]"
                      strokeWidth={2.3}
                    />
                  ) : houseCount === 1 ? (
                    <DarkHouseIcon size={isSideTile ? 12 : 13} />
                  ) : houseCount > 1 && houseCount < 5 ? (
                    <div className={`flex items-center justify-center gap-[1px] text-[#120d1f] ${isSideTile ? 'flex-col gap-0 leading-none' : 'flex-row'}`}>
                      <DarkHouseIcon size={isSideTile ? 10 : 11} />
                      <span className="tabular-nums text-[clamp(5.5px,1.1cqw,10.5px)] font-black leading-none">
                        ×{houseCount}
                      </span>
                    </div>
                  ) : houseCount === 5 ? (
                    <DarkHotelIcon size={isSideTile ? 14 : 15} />
                  ) : null}
                </div>
              )}

              {/* CORNERS */}
              {pos.side === 'corner' ? (
                <div className="flex h-full w-full flex-col items-center justify-center p-[0.4cqw] text-center">
                  {space.kind === 'GO' && (
                    <div className="flex flex-col items-center leading-none">
                      <span
                        className={`font-black tracking-wide text-[#a3e635] drop-shadow-[0_2px_10px_rgba(163,230,53,0.4)] ${
                          isCompact4x4 ? 'text-[clamp(12px,3.6cqw,32px)]' : 'text-[clamp(7px,2.2cqw,20px)]'
                        }`}
                      >
                        START
                      </span>
                      <div className="mt-[0.4cqw] flex items-center text-[#a3e635]">
                        <Play
                          className={isCompact4x4 ? 'h-[3.2cqw] w-[3.2cqw] max-h-[26px] max-w-[26px]' : 'h-[2cqw] w-[2cqw] max-h-[16px] max-w-[16px]'}
                          fill="#a3e635"
                          strokeWidth={0}
                        />
                        <Play
                          className={isCompact4x4 ? '-ml-[1.2cqw] h-[3.2cqw] w-[3.2cqw] max-h-[26px] max-w-[26px]' : '-ml-[0.8cqw] h-[2cqw] w-[2cqw] max-h-[16px] max-w-[16px]'}
                          fill="#a3e635"
                          strokeWidth={0}
                        />
                      </div>
                    </div>
                  )}
                  {space.kind === 'JAIL' && (
                    <div className="flex h-full w-full flex-col items-center justify-between pt-[0.5cqw] pb-[0.5cqw]">
                      <span
                        className={`font-bold leading-none text-[#c4bcde] ${
                          isCompact4x4 ? 'text-[clamp(7.5px,1.9cqw,16px)]' : 'text-[clamp(4.6px,1.15cqw,10px)]'
                        }`}
                      >
                        Passing by
                      </span>
                      <div className="relative flex h-[56%] w-[76%] flex-col items-center justify-end overflow-hidden rounded-[clamp(3px,0.7cqw,6px)] bg-[#647b91] pb-[0.3cqw] shadow-inner">
                        <div className="pointer-events-none absolute inset-0 z-20 flex justify-evenly">
                          {[0, 1, 2, 3, 4, 5].map((b) => (
                            <span key={b} className="h-full w-[clamp(1px,0.3cqw,2.5px)] bg-[#e2e8f0]/45" />
                          ))}
                        </div>
                        <span
                          className={`relative z-30 font-extrabold leading-none text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.6)] ${
                            isCompact4x4 ? 'text-[clamp(7.5px,1.85cqw,15px)]' : 'text-[clamp(4.4px,1.08cqw,9.5px)]'
                          }`}
                        >
                          In Prison
                        </span>
                      </div>
                    </div>
                  )}
                  {space.kind === 'FREE_PARKING' && (
                    <div className="flex flex-col items-center leading-tight">
                      <svg
                        viewBox="0 0 40 36"
                        className={`shrink-0 drop-shadow-[0_3px_6px_rgba(0,0,0,0.4)] ${
                          isCompact4x4 ? 'h-[6.2cqw] w-[6.6cqw] max-h-[54px] max-w-[58px]' : 'h-[3.8cqw] w-[4.1cqw] max-h-[34px] max-w-[36px]'
                        }`}
                      >
                        <ellipse cx="20" cy="30" rx="13" ry="4.5" fill="#d9a066" />
                        <ellipse cx="20" cy="29" rx="10.5" ry="2.8" fill="#ecc088" />
                        <path d="M19 29 Q17 20 14 12" stroke="#854d0e" strokeWidth="3.6" strokeLinecap="round" fill="none" />
                        <path d="M14 12 C8 8, 4 11, 3 15 C8 13, 11 13, 14 12Z" fill="#22c55e" />
                        <path d="M14 12 C9 5, 13 2, 18 3 C16 6, 15 9, 14 12Z" fill="#4ade80" />
                        <path d="M14 12 C20 5, 26 7, 29 12 C23 11, 18 11, 14 12Z" fill="#16a34a" />
                        <path d="M14 12 C21 11, 25 14, 27 18 C21 15, 17 14, 14 12Z" fill="#22c55e" />
                        <path d="M14 12 C11 15, 9 19, 10 22 C12 18, 13 15, 14 12Z" fill="#15803d" />
                      </svg>
                      <span
                        className={`mt-[0.25cqw] font-extrabold leading-none text-[#f5f2ff] ${
                          isCompact4x4 ? 'text-[clamp(8.5px,2.2cqw,18px)]' : 'text-[clamp(5.2px,1.35cqw,11.5px)]'
                        }`}
                      >
                        Vacation
                      </span>
                      <span
                        className={`tabular-nums mt-[0.2cqw] font-semibold leading-none text-[#9e94bc] ${
                          isCompact4x4 ? 'text-[clamp(7.5px,1.8cqw,15px)]' : 'text-[clamp(4.2px,1.02cqw,9.2px)]'
                        }`}
                      >
                        ${game.freeParkingPot}
                      </span>
                    </div>
                  )}
                  {space.kind === 'GO_TO_JAIL' && (
                    <div className="flex flex-col items-center leading-tight">
                      <Skull
                        className={isCompact4x4 ? 'h-[5.2cqw] w-[5.2cqw] max-h-[44px] max-w-[44px] text-[#f0ebf9]' : 'h-[3.0cqw] w-[3.0cqw] max-h-[26px] max-w-[26px] text-[#f0ebf9]'}
                        strokeWidth={2.2}
                      />
                      <span
                        className={`mt-[0.4cqw] font-bold leading-none text-[#e2dcf2] ${
                          isCompact4x4 ? 'text-[clamp(7.5px,1.95cqw,16px)]' : 'text-[clamp(4.8px,1.22cqw,10.5px)]'
                        }`}
                      >
                        Go to prison
                      </span>
                    </div>
                  )}
                </div>
              ) : pos.side === 'top' ? (
                <div
                  className="absolute inset-x-0 flex flex-col items-center justify-between overflow-hidden px-[0.25cqw] text-center leading-[1.0]"
                  style={{
                    top: showOwnerBar ? '26%' : '7%',
                    bottom: isCountryTile ? '21%' : '6%',
                  }}
                >
                  {priceLabel && space.kind !== 'TAX' && space.kind !== 'TAX_REFUND' && (
                    <span className={`tile-price-badge tabular-nums inline-flex items-center justify-center ${isCompact4x4 ? 'tile-price-badge-4x4' : ''}`}>
                      {renderPriceContent(priceLabel)}
                    </span>
                  )}
                  {!priceLabel && space.kind === 'CHANCE' && (
                    <span
                      className={`tile-place-name pt-[0.3cqw] text-[#f472b6] ${
                        isCompact4x4 ? 'text-[clamp(9.5px,2.9cqw,24px)]' : 'text-[clamp(5.4px,1.72cqw,16px)]'
                      }`}
                    >
                      Surprise
                    </span>
                  )}
                  {!priceLabel && space.kind === 'CHEST' && (
                    <span
                      className={`tile-place-name pt-[0.3cqw] text-[#fbbf24] ${
                        isCompact4x4 ? 'text-[clamp(9.5px,2.9cqw,24px)]' : 'text-[clamp(5.4px,1.72cqw,16px)]'
                      }`}
                    >
                      Treasure
                    </span>
                  )}
                  {(space.kind === 'TAX' || space.kind === 'TAX_REFUND') && (
                    <span
                      className={`tile-place-name pt-[0.3cqw] leading-[0.98] text-[#f0ebf9] ${
                        isCompact4x4 ? 'text-[clamp(9px,2.6cqw,22px)]' : 'text-[clamp(5px,1.55cqw,14.5px)]'
                      }`}
                    >
                      {space.shortName}
                    </span>
                  )}

                  {space.kind === 'CHANCE' || space.kind === 'CHEST' || space.kind === 'TAX' || space.kind === 'TAX_REFUND' ? (
                    <div className="flex flex-1 items-center justify-center">
                      {renderSpecialIcon(space, true)}
                    </div>
                  ) : (
                    <span
                      className={`tile-place-name my-auto line-clamp-2 max-w-full break-words px-[0.15cqw] leading-[0.95] text-white ${
                        isCompact4x4 ? 'text-[clamp(10px,3.25cqw,27px)]' : 'text-[clamp(4.9px,1.72cqw,17px)]'
                      }`}
                    >
                      {space.shortName}
                    </span>
                  )}

                  {space.kind === 'TAX' || space.kind === 'TAX_REFUND' ? (
                    <span
                      className={`tabular-nums pb-[0.3cqw] font-extrabold leading-none text-white ${
                        isCompact4x4 ? 'text-[clamp(8.5px,2.1cqw,18px)]' : 'text-[clamp(4.6px,1.1cqw,11px)]'
                      }`}
                    >
                      {priceLabel}
                    </span>
                  ) : !isCountryTile && space.kind !== 'CHANCE' && space.kind !== 'CHEST' ? (
                    <div className="flex items-center justify-center pb-[0.3cqw]">
                      {renderSpecialIcon(space, true)}
                    </div>
                  ) : null}
                </div>
              ) : pos.side === 'bottom' ? (
                <div
                  className="absolute inset-x-0 flex flex-col items-center justify-between overflow-hidden px-[0.25cqw] text-center leading-[1.0]"
                  style={{
                    top: isCountryTile ? '21%' : '6%',
                    bottom: showOwnerBar ? '26%' : '7%',
                  }}
                >
                  {space.kind === 'CHANCE' || space.kind === 'CHEST' ? (
                    <>
                      <div className="flex flex-1 items-center justify-center">
                        {renderSpecialIcon(space, true)}
                      </div>
                      <span
                        className={`tile-place-name pb-[0.3cqw] ${
                          isCompact4x4 ? 'text-[clamp(9.5px,2.9cqw,24px)]' : 'text-[clamp(5.4px,1.72cqw,16px)]'
                        } ${space.kind === 'CHANCE' ? 'text-[#f472b6]' : 'text-[#fbbf24]'}`}
                      >
                        {space.kind === 'CHANCE' ? 'Surprise' : 'Treasure'}
                      </span>
                    </>
                  ) : (
                    <>
                      {!isCountryTile && (
                        <div className="flex items-center justify-center pt-[0.3cqw]">
                          {renderSpecialIcon(space, true)}
                        </div>
                      )}
                      <span
                        className={`tile-place-name my-auto line-clamp-2 max-w-full break-words px-[0.15cqw] leading-[0.95] text-white ${
                          isCompact4x4 ? 'text-[clamp(10px,3.25cqw,27px)]' : 'text-[clamp(4.9px,1.72cqw,17px)]'
                        }`}
                      >
                        {space.shortName}
                      </span>
                      {priceLabel ? (
                        <span className={`tile-price-badge tabular-nums inline-flex items-center justify-center ${isCompact4x4 ? 'tile-price-badge-4x4' : ''}`}>
                          {renderPriceContent(priceLabel)}
                        </span>
                      ) : (
                        <span className="h-[2px]" />
                      )}
                    </>
                  )}
                </div>
              ) : pos.side === 'right' ? (
                <div
                  className="absolute inset-y-0 flex items-center justify-between gap-[0.2cqw] overflow-hidden py-[0.3cqw] leading-none"
                  style={{
                    left: isCountryTile ? '21%' : '5%',
                    right: showOwnerBar ? '25%' : '6%',
                  }}
                >
                  {space.kind === 'CHANCE' || space.kind === 'CHEST' ? (
                    <div className="flex h-full w-full items-center justify-center gap-[0.3cqw]">
                      {renderSpecialIcon(space, true)}
                      <span
                        className={`tile-label-right tile-place-name ${
                          isCompact4x4 ? 'text-[clamp(9px,2.8cqw,23px)]' : 'text-[clamp(5.2px,1.65cqw,15.5px)]'
                        } ${space.kind === 'CHANCE' ? 'text-[#f472b6]' : 'text-[#fbbf24]'}`}
                      >
                        {space.kind === 'CHANCE' ? 'Surprise' : 'Treasure'}
                      </span>
                    </div>
                  ) : (
                    <>
                      {!isCountryTile && (
                        <div className="flex shrink-0 items-center justify-center">
                          {renderSpecialIcon(space, true)}
                        </div>
                      )}
                      <div className="flex h-full min-w-0 flex-1 items-center justify-center overflow-hidden px-[1px]">
                        <span
                          className={`tile-label-right tile-place-name max-h-full break-normal text-center leading-[0.95] text-white ${
                            isCompact4x4 ? 'text-[clamp(9.5px,3cqw,25px)]' : 'text-[clamp(5.2px,1.76cqw,16px)]'
                          }`}
                        >
                          {space.shortName}
                        </span>
                      </div>
                      {priceLabel && (
                        <span className={`tile-label-right tile-price-badge tabular-nums inline-flex shrink-0 items-center justify-center ${isCompact4x4 ? 'tile-price-badge-4x4' : ''}`}>
                          {renderPriceContent(priceLabel)}
                        </span>
                      )}
                    </>
                  )}
                </div>
              ) : (
                <div
                  className="absolute inset-y-0 flex items-center justify-between gap-[0.2cqw] overflow-hidden py-[0.3cqw] leading-none"
                  style={{
                    left: showOwnerBar ? '25%' : '6%',
                    right: isCountryTile ? '21%' : '5%',
                  }}
                >
                  {space.kind === 'CHANCE' || space.kind === 'CHEST' ? (
                    <div className="flex h-full w-full items-center justify-center gap-[0.3cqw]">
                      <span
                        className={`tile-label-left tile-place-name ${
                          isCompact4x4 ? 'text-[clamp(9px,2.8cqw,23px)]' : 'text-[clamp(5.2px,1.65cqw,15.5px)]'
                        } ${space.kind === 'CHANCE' ? 'text-[#f472b6]' : 'text-[#fbbf24]'}`}
                      >
                        {space.kind === 'CHANCE' ? 'Surprise' : 'Treasure'}
                      </span>
                      {renderSpecialIcon(space, true)}
                    </div>
                  ) : (
                    <>
                      {priceLabel && (
                        <span className={`tile-label-left tile-price-badge tabular-nums inline-flex shrink-0 items-center justify-center ${isCompact4x4 ? 'tile-price-badge-4x4' : ''}`}>
                          {renderPriceContent(priceLabel)}
                        </span>
                      )}
                      <div className="flex h-full min-w-0 flex-1 items-center justify-center overflow-hidden px-[1px]">
                        <span
                          className={`tile-label-left tile-place-name max-h-full break-normal text-center leading-[0.95] text-white ${
                            isCompact4x4 ? 'text-[clamp(9.5px,3cqw,25px)]' : 'text-[clamp(5.2px,1.76cqw,16px)]'
                          }`}
                        >
                          {space.shortName}
                        </span>
                      </div>
                      {!isCountryTile && (
                        <div className="flex shrink-0 items-center justify-center">
                          {renderSpecialIcon(space, true)}
                        </div>
                      )}
                    </>
                  )}
                </div>
              )}

              {/* Overlapping Cute EyeToken Player Pieces + In Prison vs Passing by + Hover Tooltip */}
              {playersHere.length > 0 && space.kind === 'JAIL' ? (
                <>
                  {/* Players inside Prison behind bars (bars rendered at z-20!) */}
                  {playersHere.some((p) => p.inJail) && (
                    <div className="pointer-events-auto absolute inset-x-[18%] top-[34%] bottom-[14%] z-10 flex flex-wrap items-center justify-center -space-x-1">
                      {playersHere
                        .filter((p) => p.inJail)
                        .map((p) => {
                          const isTurnToken = p.id === current.id;
                          return (
                            <div
                              key={p.id}
                              onMouseEnter={() => setHoveredPlayerId(p.id)}
                              onMouseLeave={() => setHoveredPlayerId(null)}
                              className={`relative rounded-full drop-shadow-[0_4px_8px_rgba(0,0,0,0.55)] ${
                                isTurnToken ? 'animate-token-active z-20' : ''
                              }`}
                            >
                              <EyeToken color={p.color} skin={p.skin} className="h-[2.8cqw] w-[2.8cqw] max-h-[24px] max-w-[24px]" />
                              {hoveredPlayerId === p.id && (
                                <div className="pointer-events-none absolute top-full right-0 z-50 mt-2 flex items-center gap-1.5 whitespace-nowrap rounded-md bg-[#f5f2ff] px-2 py-1 text-[10.5px] font-bold text-[#140e21] shadow-xl">
                                  <span
                                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                                    style={{ backgroundColor: p.color }}
                                  />
                                  <span>{p.name}</span>
                                  <span className="tabular-nums text-[#4f436e]">${p.cash}</span>
                                </div>
                              )}
                            </div>
                          );
                        })}
                    </div>
                  )}
                  {/* Players just passing by (below the "Passing by" label!) */}
                  {playersHere.some((p) => !p.inJail) && (
                    <div className="pointer-events-auto absolute top-[19%] right-1 left-1 z-30 flex flex-wrap items-center justify-center -space-x-1">
                      {playersHere
                        .filter((p) => !p.inJail)
                        .map((p) => {
                          const isTurnToken = p.id === current.id;
                          return (
                            <div
                              key={p.id}
                              onMouseEnter={() => setHoveredPlayerId(p.id)}
                              onMouseLeave={() => setHoveredPlayerId(null)}
                              className={`relative rounded-full drop-shadow-[0_4px_8px_rgba(0,0,0,0.55)] ${
                                isTurnToken ? 'animate-token-active z-20' : ''
                              }`}
                            >
                              <EyeToken color={p.color} skin={p.skin} className="h-[2.8cqw] w-[2.8cqw] max-h-[24px] max-w-[24px]" />
                              {hoveredPlayerId === p.id && (
                                <div className="pointer-events-none absolute top-full right-0 z-50 mt-1.5 flex items-center gap-1.5 whitespace-nowrap rounded-md bg-[#f5f2ff] px-2 py-1 text-[10.5px] font-bold text-[#140e21] shadow-xl">
                                  <span
                                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                                    style={{ backgroundColor: p.color }}
                                  />
                                  <span>{p.name}</span>
                                  <span className="tabular-nums text-[#4f436e]">${p.cash}</span>
                                </div>
                              )}
                            </div>
                          );
                        })}
                    </div>
                  )}
                </>
              ) : playersHere.length > 0 ? (
                <div
                  className={`pointer-events-none absolute inset-0 z-[25] flex flex-wrap -space-x-[0.8cqw] p-[2px] ${
                    pos.side === 'top'
                      ? 'items-end justify-center pb-[4%]'
                      : pos.side === 'bottom'
                        ? 'items-start justify-center pt-[4%]'
                        : pos.side === 'left'
                          ? 'items-center justify-end pr-[4%]'
                          : pos.side === 'right'
                            ? 'items-center justify-start pl-[4%]'
                            : 'items-center justify-center'
                  }`}
                >
                  {playersHere.map((p) => {
                    const isTurnToken = p.id === current.id;
                    const tooltipVertical =
                      pos.side === 'top' || (pos.side === 'corner' && pos.row === 1)
                        ? 'top-full mt-1.5'
                        : 'bottom-full mb-1.5';
                    const tooltipHorizontal =
                      pos.side === 'left' || (pos.side === 'corner' && pos.col === 1)
                        ? 'left-0'
                        : pos.side === 'right' || (pos.side === 'corner' && pos.col === gridSize)
                          ? 'right-0'
                          : 'left-1/2 -translate-x-1/2';
                    return (
                      <div
                        key={p.id}
                        onMouseEnter={() => setHoveredPlayerId(p.id)}
                        onMouseLeave={() => setHoveredPlayerId(null)}
                        className={`pointer-events-auto relative rounded-full drop-shadow-[0_4px_10px_rgba(0,0,0,0.58)] ${
                          hoppingIds[p.id]
                            ? 'animate-token-hop z-30'
                            : isTurnToken
                              ? 'animate-token-active z-20'
                              : ''
                        }`}
                      >
                        <EyeToken
                          color={p.color}
                          skin={p.skin}
                          className={
                            playersHere.length > 3
                              ? 'h-[2.3cqw] w-[2.3cqw] max-h-[19px] max-w-[19px]'
                              : playersHere.length > 2
                                ? 'h-[2.6cqw] w-[2.6cqw] max-h-[22px] max-w-[22px]'
                                : isCompact4x4
                                  ? 'h-[4.6cqw] w-[4.6cqw] max-h-[34px] max-w-[34px]'
                                  : pos.side === 'corner'
                                    ? 'h-[3.4cqw] w-[3.4cqw] max-h-[28px] max-w-[28px]'
                                    : 'h-[2.8cqw] w-[2.8cqw] max-h-[23px] max-w-[23px]'
                          }
                        />
                        {hoveredPlayerId === p.id && (
                          <div
                            className={`pointer-events-none absolute z-50 flex items-center gap-1.5 whitespace-nowrap rounded-md bg-[#f5f2ff] px-2 py-1 text-[10.5px] font-bold text-[#140e21] shadow-xl ${tooltipVertical} ${tooltipHorizontal}`}
                          >
                            <span
                              className="h-2.5 w-2.5 shrink-0 rounded-full"
                              style={{ backgroundColor: p.color }}
                            />
                            <span>{p.name}</span>
                            <span className="tabular-nums text-[#4f436e]">${p.cash}</span>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : null}
            </button>
          );
        })}

        {/* OPEN DARK CENTER (NO heavy box!) */}
        <div
          className={`landscape-center-box relative flex flex-col items-center justify-center overflow-hidden px-[2.5cqw] pb-[1cqw] transition-all ${
            previewMode || isCompact4x4 ? 'pt-[1.5cqw]' : 'pt-[1.5cqw]'
          } ${dimCenter ? 'opacity-45' : ''}`}
          style={{
            gridRow: isCompact4x4 ? '2 / 4' : is13x13 ? '2 / 13' : '2 / 11',
            gridColumn: isCompact4x4 ? '2 / 4' : is13x13 ? '2 / 13' : '2 / 11',
          }}
        >
          {previewMode ? (
            <div className="flex flex-col items-center text-center">
              <div className="text-[10px] font-semibold tracking-[0.2em] text-[#9e93bd] uppercase sm:text-[11px]">
                Board preview
              </div>
              <h2 className="mt-1 text-lg font-bold tracking-tight text-white sm:mt-1.5 sm:text-3xl [@media(max-height:520px)]:text-base">
                {mapMeta.label}
              </h2>
              <div className="mt-3 sm:mt-5 [@media(max-height:520px)]:mt-2">
                <BoardMapMiniIcon mapId={game.settings.boardMap} size={84} className="max-h-[22cqh] max-w-[22cqh]" />
              </div>
              {onClosePreview && (
                <button
                  type="button"
                  onClick={onClosePreview}
                  className="mt-3 inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-[#4a3c6b] bg-[#211834] px-3.5 text-xs font-bold text-[#f5f2ff] transition hover:border-[#7c5cff] hover:bg-[#2d2147] sm:mt-6 sm:min-h-[38px] sm:px-4 [@media(max-height:520px)]:mt-2"
                >
                  <X size={14} />
                  Close preview
                </button>
              )}
            </div>
          ) : (
            <>
          {/* Isolated Turn Countdown Timer Ring — desktop center only (mobile/tablet sits cleanly under the board) */}
          {showTimerPill && (
            <div className="board-center-turn-desktop">
              <TurnTimerPill
                deadline={game.turnDeadline}
                isMyTurn={isMyTurn}
                isSpectator={isSpectator}
                turnTimeExtended={Boolean(game.turnTimeExtended)}
                targetId={current.id}
                targetName={current.name}
                onAction={onAction}
              />
            </div>
          )}

          {/* Smooth Three.js rounded-edge 3D white dice pair */}
          <Dice3DPair
            values={game.dice}
            rollSeq={game.diceSeq}
            compact={isCompact4x4}
          />

          {game.doublesCount > 0 && game.phase === 'ROLL' && !current.inJail && isMyTurn && !rolling && (
            <div className="mt-1 flex items-center gap-1 text-[10.5px] font-bold text-[#facc15] sm:text-[11px]">
              <Sparkles size={12} />
              Doubles {game.doublesCount}/3 · 3rd sends to prison
            </div>
          )}

          {/* Contextual Action Area — desktop board center only (mobile/tablet lives in bottom sheet) */}
          <div
            key={`${game.phase}-${current.id}-${game.extraTurnPending ? 'x' : ''}`}
            className={`board-center-desktop-only mt-0.5 min-h-[44px] w-full max-w-[320px] flex-col items-center justify-center gap-2 transition-opacity duration-200 ${
              rolling ? 'pointer-events-none opacity-0' : 'animate-card-in opacity-100'
            }`}
          >
            <TurnActionControls
              game={game}
              myId={myId}
              inFree4Talk={inFree4Talk}
              isSpectator={isSpectator}
              onAction={onAction}
            />
          </div>

          {/* Transparent Fading Live Activity Log Feed — aligned 2-column grid in Free4Talk to prevent fixed-width F4TName gaps */}
          <div
            className={`board-center-desktop-only font-f4t pointer-events-none w-full max-w-[390px] flex-col items-stretch gap-1 ${
              isCompact4x4 ? 'mt-2' : 'mt-3.5'
            }`}
          >
            {game.log.slice(0, isCompact4x4 ? 3 : 7).map((entry, idx) => {
              const actor = entry.actorId ? getPlayerById(game, entry.actorId) : undefined;
              const logSpace =
                entry.spaceIndex !== undefined ? boardSpaces[entry.spaceIndex] : undefined;
              const opacity = Math.max(0.24, 1 - idx * 0.13);
              const textColor = idx === 0 ? '#ffffff' : '#b9b0d4';
              const isRealActorPrefix = Boolean(
                inFree4Talk &&
                  actor &&
                  !actor.isBot &&
                  !actor.id.startsWith('local-') &&
                  !actor.id.startsWith('bot-') &&
                  actor.name &&
                  entry.text.startsWith(`${actor.name} `)
              );
              const displayBody = isRealActorPrefix && actor
                ? entry.text.slice(actor.name.length + 1)
                : entry.text;

              const renderRichSegment = (segment: string, keyPrefix: string): React.ReactNode[] => {
                if (!inFree4Talk || !segment) return segment ? [<span key={`${keyPrefix}-t`}>{segment}</span>] : [];
                const realPlayers = game.players
                  .filter((p) => !p.isBot && p.name && !p.id.startsWith('local-'))
                  .sort((a, b) => b.name.length - a.name.length);
                if (realPlayers.length === 0) return [<span key={`${keyPrefix}-t`}>{segment}</span>];

                const escaped = realPlayers.map((p) => p.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
                const regex = new RegExp(`(${escaped.join('|')})`, 'g');
                const parts = segment.split(regex);
                return parts
                  .filter((part) => part.length > 0)
                  .map((part, pi) => {
                    const matched = realPlayers.find((p) => p.name === part);
                    if (matched) {
                      return (
                        <F4TName
                          key={`${keyPrefix}-p-${pi}`}
                          userId={matched.id}
                          isBot={matched.isBot}
                          fallbackName={matched.name}
                          inFree4Talk={inFree4Talk}
                          width={58}
                          height={15}
                          fontSize={11}
                          fontWeight={idx === 0 ? 700 : 600}
                          color={textColor}
                          textAlign="left"
                        />
                      );
                    }
                    return (
                      <span
                        key={`${keyPrefix}-s-${pi}`}
                        className="inline-flex h-[15px] items-center truncate leading-[15px]"
                      >
                        {part}
                      </span>
                    );
                  });
              };

              let textContent: React.ReactNode = (
                <span className="inline-flex min-w-0 max-w-full items-center gap-0.5 truncate">
                  {renderRichSegment(displayBody, `d-${entry.id}`)}
                </span>
              );
              if (logSpace) {
                const splitIdx = displayBody.indexOf(logSpace.name);
                if (splitIdx >= 0) {
                  const before = displayBody.slice(0, splitIdx);
                  const after = displayBody.slice(splitIdx + logSpace.name.length);
                  textContent = (
                    <span className="inline-flex min-w-0 max-w-full items-center gap-1 truncate">
                      {before && renderRichSegment(before, `db-${entry.id}`)}
                      {renderLogIcon(logSpace)}
                      <span className="inline-flex h-[15px] shrink-0 items-center leading-[15px]">
                        {logSpace.name}
                      </span>
                      {after && renderRichSegment(after, `da-${entry.id}`)}
                    </span>
                  );
                } else {
                  textContent = (
                    <span className="inline-flex min-w-0 max-w-full items-center gap-1 truncate">
                      {renderLogIcon(logSpace)}
                      {renderRichSegment(displayBody, `df-${entry.id}`)}
                    </span>
                  );
                }
              }

              if (inFree4Talk) {
                return (
                  <div
                    key={entry.id}
                    className={`grid w-full items-center gap-1.5 text-left text-[11px] leading-[15px] ${
                      isRealActorPrefix && actor
                        ? 'grid-cols-[13px_68px_minmax(0,1fr)]'
                        : 'grid-cols-1 justify-items-center text-center'
                    } ${idx === 0 ? 'font-bold text-white' : 'font-medium text-[#b9b0d4]'}`}
                    style={{ opacity }}
                  >
                    {isRealActorPrefix && actor ? (
                      <>
                        <EyeToken color={actor.color} skin={actor.skin} size={13} className="shrink-0" />
                        <F4TName
                          userId={actor.id}
                          isBot={actor.isBot}
                          fallbackName={actor.name}
                          inFree4Talk={inFree4Talk}
                          width={68}
                          height={15}
                          fontSize={11}
                          fontWeight={idx === 0 ? 700 : 600}
                          color={textColor}
                          textAlign="left"
                        />
                        {textContent}
                      </>
                    ) : (
                      <div className="inline-flex max-w-full items-center justify-center gap-1.5 truncate">
                        {actor && <EyeToken color={actor.color} skin={actor.skin} size={13} className="shrink-0" />}
                        {textContent}
                      </div>
                    )}
                  </div>
                );
              }

              return (
                <div
                  key={entry.id}
                  className={`flex max-w-full items-center justify-center gap-1.5 text-[11px] leading-[15px] ${
                    idx === 0 ? 'font-bold text-white' : 'font-medium text-[#b9b0d4]'
                  }`}
                  style={{ opacity }}
                >
                  {actor && <EyeToken color={actor.color} skin={actor.skin} size={13} className="shrink-0" />}
                  {textContent}
                </div>
              );
            })}
          </div>

          <div
            className={`board-center-mobile-log font-f4t pointer-events-none mt-1.5 w-full max-w-[94%] flex-col items-stretch gap-0.5 ${
              isCompact4x4 ? 'hidden' : ''
            }`}
          >
            {game.log.slice(0, 4).map((entry, idx) => {
              const actor = entry.actorId ? getPlayerById(game, entry.actorId) : undefined;
              const opacity = Math.max(0.32, 1 - idx * 0.22);
              const textColor = idx === 0 ? '#ffffff' : '#b9b0d4';
              const isRealActorPrefix = Boolean(
                inFree4Talk &&
                  actor &&
                  !actor.isBot &&
                  !actor.id.startsWith('local-') &&
                  !actor.id.startsWith('bot-') &&
                  actor.name &&
                  entry.text.startsWith(`${actor.name} `)
              );
              const displayBody = isRealActorPrefix && actor
                ? entry.text.slice(actor.name.length + 1)
                : entry.text;

              const renderMobileText = (segment: string) => {
                if (!inFree4Talk) return <span className="truncate">{segment}</span>;
                const realPlayers = game.players
                  .filter((p) => !p.isBot && p.name && !p.id.startsWith('local-'))
                  .sort((a, b) => b.name.length - a.name.length);
                if (realPlayers.length === 0) return <span className="truncate">{segment}</span>;
                const escaped = realPlayers.map((p) => p.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
                const regex = new RegExp(`(${escaped.join('|')})`, 'g');
                const parts = segment.split(regex).filter((part) => part.length > 0);
                return parts.map((part, pi) => {
                  const matched = realPlayers.find((p) => p.name === part);
                  if (matched) {
                    return (
                      <F4TName
                        key={`m-${entry.id}-p-${pi}`}
                        userId={matched.id}
                        isBot={matched.isBot}
                        fallbackName={matched.name}
                        inFree4Talk={inFree4Talk}
                        width={52}
                        height={14}
                        fontSize={10}
                        fontWeight={idx === 0 ? 700 : 600}
                        color={textColor}
                        textAlign="left"
                      />
                    );
                  }
                  return (
                    <span
                      key={`m-${entry.id}-s-${pi}`}
                      className="inline-flex h-[14px] items-center truncate leading-[14px]"
                    >
                      {part}
                    </span>
                  );
                });
              };

              if (inFree4Talk && isRealActorPrefix && actor) {
                return (
                  <div
                    key={entry.id}
                    className={`grid w-full grid-cols-[11px_56px_minmax(0,1fr)] items-center gap-1 text-left text-[10px] leading-[14px] ${
                      idx === 0 ? 'font-bold text-white' : 'font-medium text-[#b9b0d4]'
                    }`}
                    style={{ opacity }}
                  >
                    <EyeToken color={actor.color} skin={actor.skin} size={11} className="shrink-0" />
                    <F4TName
                      userId={actor.id}
                      isBot={actor.isBot}
                      fallbackName={actor.name}
                      inFree4Talk={inFree4Talk}
                      width={56}
                      height={14}
                      fontSize={10}
                      fontWeight={idx === 0 ? 700 : 600}
                      color={textColor}
                      textAlign="left"
                    />
                    <span className="inline-flex min-w-0 max-w-full items-center gap-0.5 truncate">
                      {renderMobileText(displayBody)}
                    </span>
                  </div>
                );
              }

              return (
                <div
                  key={entry.id}
                  className={`flex max-w-full items-center justify-center gap-0.5 truncate text-[10px] leading-[14px] ${
                    idx === 0 ? 'font-bold text-white' : 'font-medium text-[#b9b0d4]'
                  }`}
                  style={{ opacity }}
                >
                  {actor && <EyeToken color={actor.color} skin={actor.skin} size={11} className="mr-0.5 shrink-0" />}
                  {renderMobileText(entry.text)}
                </div>
              );
            })}
          </div>

          {/* Drawn Chance / Community Chest Card Reveal Overlay (auto-closes after 3s) */}
          {activeCard && (
            <div
              key={activeCard.seq}
              className={`animate-card-in absolute inset-x-2 bottom-[2.5cqw] z-30 mx-auto max-w-[88%] overflow-hidden rounded-xl p-2 pb-2.5 text-white shadow-2xl sm:inset-x-auto sm:bottom-9 sm:left-1/2 sm:max-w-[290px] sm:-translate-x-1/2 sm:p-3 sm:pb-3.5 ${
                activeCard.deck === 'CHANCE' ? 'chance-deck-card' : 'chest-deck-card'
              }`}
            >
              <div className="font-f4t flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wider sm:text-[11px]">
                <span className="inline-flex h-[15px] shrink-0 items-center leading-[15px]">
                  {activeCard.deck === 'CHANCE' ? 'Surprise' : 'Treasure'}
                </span>
                {activeCardPlayer && (
                  <>
                    <span className="inline-flex h-[15px] shrink-0 items-center leading-[15px]">·</span>
                    <F4TName
                      userId={activeCardPlayer.id}
                      isBot={activeCardPlayer.isBot}
                      fallbackName={activeCardPlayer.name}
                      inFree4Talk={inFree4Talk}
                      width={74}
                      height={15}
                      fontSize={11}
                      fontWeight={700}
                      color="#ffffff"
                    />
                  </>
                )}
              </div>
              <p className="mt-0.5 text-[10.5px] font-bold leading-snug sm:mt-1 sm:text-xs">{activeCard.text}</p>
              <div className="animate-card-timer pointer-events-none absolute inset-x-0 bottom-0 h-[3px] bg-white/80" />
            </div>
          )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};

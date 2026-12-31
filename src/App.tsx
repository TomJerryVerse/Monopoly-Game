import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Bot,
  Building2,
  Check,
  ChevronRight,
  Crown,
  Droplets,
  Eye,
  Flame,
  HandCoins,
  Handshake,
  Home,
  Info,
  LogOut,
  Palette,
  Plane,
  Play,
  Plus,
  Settings2,
  Shield,
  SlidersHorizontal,
  Snowflake,
  Sparkles,
  TrainFront,
  UserMinus,
  UserPlus,
  Users,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react';
import { BoardMapMiniIcon, CountryFlag, DieFace, EyeToken } from './components/BoardGlyphs';
import { BoardView, TurnActionControls, TurnTimerPill } from './components/BoardView';
import { F4TAvatar, F4TName } from './components/F4TIdentity';
import {
  AppearancePickerModal,
  AuctionModal,
  GameSettingsGrid,
  IncomingTradeBanner,
  PropertyModal,
  RulesModal,
  TimeOutModal,
  TradeModal,
  VictoryModal,
} from './components/Modals';
import { SoundStudioModal } from './components/SoundStudioModal';
import { F4TDisplayMode, f4tSdk } from './free4talk/sdk';
import {
  BOARD_MAPS,
  GROUP_COLORS,
  PLAYER_COLORS,
  TOKEN_SHAPES,
  getBoardSpaces,
  isAirportMap,
} from './game/boardData';
import { getNextBotMove } from './game/bot';
import {
  applyGameAction,
  createInitialGameState,
  getCurrentPlayer,
  getPlayerById,
} from './game/engine';
import { isSoundMuted, playSound, setSoundMuted } from './game/sound';
import {
  TEAM_META,
  acceptTeamRequest,
  buildTeamMapFromPairs,
  clearTeamState,
  getPlayerTeamInfo,
  getTeamRequests,
  leaveTeam,
  pruneTeamStateForUser,
  rejectTeamRequest,
  sendTeamRequest,
} from './game/teams';
import {
  AppScreen,
  AppearanceSkinId,
  BannerEvent,
  BoardMapId,
  BoardSpace,
  DEFAULT_GAME_SETTINGS,
  F4TMessagePayload,
  GameAction,
  GameSettings,
  GameState,
  LobbySeat,
  LobbyState,
  TeamId,
} from './game/types';

const KICK_COOLDOWN_MS = 30_000;
const LOCAL_USER_ID = 'local-player';

function makeEmptyLobby(
  hostId: string,
  maxPlayers = 2,
  settings: GameSettings = DEFAULT_GAME_SETTINGS,
  hostColor: string = PLAYER_COLORS[2],
  hostSkin: AppearanceSkinId = 'classic'
): LobbyState {
  return {
    isOpen: true,
    hostId,
    maxPlayers: settings.maxPlayers ?? maxPlayers,
    fillWithBots: settings.allowBots,
    settings,
    seats: [
      {
        seatIndex: 0,
        userId: hostId,
        isBot: false,
        color: hostColor,
        skin: hostSkin,
        tokenShape: TOKEN_SHAPES[0],
      },
    ],
    spectators: [],
    kickedUntilById: {},
    started: false,
    teamPairs: [],
    teamRequests: [],
  };
}

function renderTeamGlyph(teamId: TeamId, size = 10) {
  if (teamId === 'ICE') return <Snowflake size={size} />;
  if (teamId === 'FIRE') return <Flame size={size} />;
  if (teamId === 'MINT') return <Shield size={size} />;
  return <Sparkles size={size} />;
}

function findNextSeatIndex(seats: LobbySeat[], maxPlayers: number): number {
  const taken = new Set(seats.map((s) => s.seatIndex));
  for (let i = 0; i < maxPlayers; i++) {
    if (!taken.has(i)) return i;
  }
  return -1;
}

function pickUnusedColor(taken: Set<string>, fallbackIndex: number): string {
  for (const hex of PLAYER_COLORS) {
    if (!taken.has(hex.toLowerCase())) return hex;
  }
  return PLAYER_COLORS[fallbackIndex % PLAYER_COLORS.length];
}

function renderMiniDeedIcon(space: BoardSpace, isWorldMap: boolean) {
  if (space.countryCode) return <CountryFlag code={space.countryCode} size={15} />;
  if (space.kind === 'RAILROAD') {
    return isWorldMap ? (
      <Plane size={13} className="shrink-0 text-[#cbd5e1]" />
    ) : (
      <TrainFront size={13} className="shrink-0 text-[#cbd5e1]" />
    );
  }
  if (space.kind === 'UTILITY') {
    return space.utilityIcon === 'GAS' ? (
      <Flame size={13} className="shrink-0 text-[#fb923c]" />
    ) : space.utilityIcon === 'WATER' ? (
      <Droplets size={13} className="shrink-0 text-[#38bdf8]" />
    ) : (
      <Zap size={13} className="shrink-0 text-[#facc15]" />
    );
  }
  return (
    <span
      className="h-3 w-3 shrink-0 rounded-full"
      style={{ backgroundColor: space.group ? GROUP_COLORS[space.group] : '#7c5cff' }}
    />
  );
}

export default function App() {
  const [inFree4Talk, setInFree4Talk] = useState(false);
  const [myF4TId, setMyF4TId] = useState<string>(LOCAL_USER_ID);
  const [ownerId, setOwnerId] = useState<string | null>(null);
  const [isOwner, setIsOwner] = useState<boolean>(true);
  const [displayMode, setDisplayMode] = useState<F4TDisplayMode>('NORMAL');

  const [screen, setScreen] = useState<AppScreen>('TITLE');
  const [titleTab, setTitleTab] = useState<'FRIENDS' | 'SOLO'>('FRIENDS');
  const [soloBotCount, setSoloBotCount] = useState<number>(2);
  const [soloSettings, setSoloSettings] = useState<GameSettings>(DEFAULT_GAME_SETTINGS);
  const [myColor, setMyColor] = useState<string>(PLAYER_COLORS[2]); // Bright green default
  const [mySkin, setMySkin] = useState<AppearanceSkinId>('classic');
  const [previewMapId, setPreviewMapId] = useState<BoardMapId | null>(null);
  const [showAppearancePicker, setShowAppearancePicker] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [showMapPickerModal, setShowMapPickerModal] = useState(false);
  const [joiningRoom, setJoiningRoom] = useState(false);
  const [participantCount, setParticipantCount] = useState(1);
  const [appearanceMode, setAppearanceMode] = useState<'SOLO_START' | 'LOBBY_PICK'>('SOLO_START');

  const [lobby, setLobby] = useState<LobbyState | null>(null);
  const [game, setGame] = useState<GameState | null>(null);
  const [selectedSpace, setSelectedSpace] = useState<number | null>(null);
  const [highlightedPlayerId, setHighlightedPlayerId] = useState<string | null>(null);
  const [showTradeModal, setShowTradeModal] = useState(false);
  const [dismissedTradeId, setDismissedTradeId] = useState<string | null>(null);
  const [showRules, setShowRules] = useState(false);
  const [showSoundStudio, setShowSoundStudio] = useState(false);
  const [confirmResign, setConfirmResign] = useState(false);
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);
  const [mobileTradesOpen, setMobileTradesOpen] = useState(false);
  const sheetTouchStartYRef = useRef<number | null>(null);
  const [muted, setMuted] = useState(isSoundMuted());
  const [toast, setToast] = useState<string | null>(null);
  const [banner, setBanner] = useState<BannerEvent | null>(null);
  const [kickCooldownUntil, setKickCooldownUntil] = useState<number>(0);
  const [nowTick, setNowTick] = useState<number>(Date.now());
  const [dismissedTimeout, setDismissedTimeout] = useState(false);
  const [propTipDismissed, setPropTipDismissed] = useState(() => {
    try {
      return window.localStorage.getItem('monopoly_prop_tip_dismissed') === '1';
    } catch {
      return false;
    }
  });
  const [cashDeltas, setCashDeltas] = useState<Record<string, { amount: number; key: number }>>({});

  const lobbyRef = useRef<LobbyState | null>(null);
  const gameRef = useRef<GameState | null>(null);
  const isOwnerRef = useRef<boolean>(true);
  const myIdRef = useRef<string>(LOCAL_USER_ID);
  const myColorRef = useRef<string>(PLAYER_COLORS[2]);
  const mySkinRef = useRef<AppearanceSkinId>('classic');
  const knownParticipantIdsRef = useRef<Set<string>>(new Set());
  const bannerSeqRef = useRef<number>(0);
  const toastTimerRef = useRef<number | null>(null);
  const bannerTimerRef = useRef<number | null>(null);
  const prevCashRef = useRef<Record<string, number>>({});
  const deltaTimersRef = useRef<Record<string, number>>({});
  const deltaSeqRef = useRef<number>(0);
  const prevTurnIdRef = useRef<string | null>(null);
  const prevTradeIdRef = useRef<string | null>(null);

  lobbyRef.current = lobby;
  gameRef.current = game;
  isOwnerRef.current = isOwner;
  myIdRef.current = myF4TId;
  myColorRef.current = myColor;
  mySkinRef.current = mySkin;

  const myId = inFree4Talk ? myF4TId : LOCAL_USER_ID;

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2600);
  }, []);

  const showBanner = useCallback((ev: BannerEvent) => {
    setBanner(ev);
    if (bannerTimerRef.current) window.clearTimeout(bannerTimerRef.current);
    bannerTimerRef.current = window.setTimeout(() => setBanner(null), 3000);
  }, []);

  const broadcastLobby = useCallback((nextLobby: LobbyState) => {
    setLobby(nextLobby);
    lobbyRef.current = nextLobby;
    if (f4tSdk.inFree4Talk && isOwnerRef.current) {
      f4tSdk.broadcast({ type: 'LOBBY_SYNC', lobby: nextLobby } satisfies F4TMessagePayload, 'TCP');
    }
  }, []);

  const broadcastGameState = useCallback((nextLobby: LobbyState, nextGame: GameState | null) => {
    setLobby(nextLobby);
    setGame(nextGame);
    lobbyRef.current = nextLobby;
    gameRef.current = nextGame;
    if (f4tSdk.inFree4Talk && isOwnerRef.current) {
      f4tSdk.broadcast(
        { type: 'STATE_SYNC', lobby: nextLobby, game: nextGame } satisfies F4TMessagePayload,
        'TCP'
      );
    }
  }, []);

  const emitBanner = useCallback(
    (actorId: string | undefined, suffix: string) => {
      const g = gameRef.current;
      const actor = actorId && g ? getPlayerById(g, actorId) : undefined;
      const ev: BannerEvent = {
        seq: ++bannerSeqRef.current,
        actorId,
        actorName: actor?.name,
        actorIsBot: actor?.isBot,
        suffix,
      };
      showBanner(ev);
      if (f4tSdk.inFree4Talk && isOwnerRef.current) {
        f4tSdk.broadcast({ type: 'EVENT_BANNER', banner: ev } satisfies F4TMessagePayload, 'TCP');
      }
    },
    [showBanner]
  );

  const executeAuthoritativeAction = useCallback(
    (actorId: string, action: GameAction) => {
      const curGame = gameRef.current;
      const curLobby = lobbyRef.current;
      if (!curGame || !curLobby) return;

      const res = applyGameAction(curGame, actorId, action);
      if (!res.ok) {
        if (actorId === myIdRef.current && res.error) {
          showToast(res.error);
          playSound('error');
        }
        return;
      }

      if (res.sound) playSound(res.sound);
      broadcastGameState(curLobby, res.state);
      if (res.bannerSuffix) emitBanner(res.bannerActorId, res.bannerSuffix);
    },
    [broadcastGameState, emitBanner, showToast]
  );

  const dispatchAction = useCallback(
    (action: GameAction) => {
      if (f4tSdk.inFree4Talk && !isOwnerRef.current) {
        const host = f4tSdk.getOwnerId();
        if (host) {
          f4tSdk.sendTo(host, { type: 'REQ_ACTION', action } satisfies F4TMessagePayload, 'TCP');
        }
        return;
      }
      executeAuthoritativeAction(myIdRef.current, action);
    },
    [executeAuthoritativeAction]
  );

  const handleAuthoritativeJoin = useCallback(
    (userId: string) => {
      const cur = lobbyRef.current;
      if (!cur || !cur.isOpen) return;

      const now = Date.now();
      const kickedUntil = cur.kickedUntilById[userId] ?? 0;
      if (kickedUntil > now) {
        if (f4tSdk.inFree4Talk) {
          f4tSdk.sendTo(userId, { type: 'KICKED', until: kickedUntil } satisfies F4TMessagePayload, 'TCP');
        }
        return;
      }
      if (cur.seats.some((s) => s.userId === userId)) return;
      if (cur.settings.privateRoom && !cur.spectators.includes(userId)) return;

      const seatIndex = findNextSeatIndex(cur.seats, cur.maxPlayers);
      const nextSeats = [...cur.seats];
      let nextSpectators = cur.spectators.filter((id) => id !== userId);

      if (seatIndex >= 0 && !cur.started) {
        const takenColors = new Set(nextSeats.map((s) => s.color.toLowerCase()));
        nextSeats.push({
          seatIndex,
          userId,
          isBot: false,
          color: pickUnusedColor(takenColors, seatIndex),
          tokenShape: TOKEN_SHAPES[seatIndex % TOKEN_SHAPES.length],
        });
      } else {
        nextSpectators = [...nextSpectators, userId];
      }

      const nextLobby: LobbyState = { ...cur, seats: nextSeats, spectators: nextSpectators };
      if (cur.started) broadcastGameState(nextLobby, gameRef.current);
      else broadcastLobby(nextLobby);
    },
    [broadcastGameState, broadcastLobby]
  );

  const handleAuthoritativeLeave = useCallback(
    (userId: string) => {
      const cur = lobbyRef.current;
      if (!cur) return;
      const nextLobby: LobbyState = pruneTeamStateForUser(
        {
          ...cur,
          seats: cur.seats.filter((s) => s.userId !== userId),
          spectators: cur.spectators.filter((id) => id !== userId),
        },
        userId
      );
      if (cur.started && gameRef.current) {
        const res = applyGameAction(gameRef.current, userId, { type: 'DECLARE_BANKRUPTCY' });
        broadcastGameState(nextLobby, res.ok ? res.state : gameRef.current);
      } else {
        broadcastLobby(nextLobby);
      }
    },
    [broadcastGameState, broadcastLobby]
  );

  const handleAuthoritativeSwapSeat = useCallback(
    (userId: string, targetSeat: number) => {
      const curL = lobbyRef.current;
      if (!curL || curL.started) return;
      if (curL.seats.some((s) => s.seatIndex === targetSeat)) return;
      if (targetSeat < 0 || targetSeat >= curL.maxPlayers) return;
      const nextSeats = curL.seats.map((s) =>
        s.userId === userId ? { ...s, seatIndex: targetSeat } : s
      );
      broadcastLobby({ ...curL, seats: nextSeats });
    },
    [broadcastLobby]
  );

  const handleAuthoritativeSetColor = useCallback(
    (userId: string, color: string, skin?: AppearanceSkinId) => {
      const curL = lobbyRef.current;
      if (!curL || curL.started) return;
      const isCustomSkin = Boolean(skin && skin !== 'classic');
      if (!isCustomSkin) {
        if (!PLAYER_COLORS.includes(color as (typeof PLAYER_COLORS)[number])) return;
        if (
          curL.seats.some(
            (s) =>
              s.userId !== userId &&
              (!s.skin || s.skin === 'classic') &&
              s.color.toLowerCase() === color.toLowerCase()
          )
        ) {
          return;
        }
      }
      const nextSeats = curL.seats.map((s) =>
        s.userId === userId ? { ...s, color, skin: skin ?? 'classic' } : s
      );
      broadcastLobby({ ...curL, seats: nextSeats });
    },
    [broadcastLobby]
  );

  const handleKick = useCallback(
    (targetId: string) => {
      if (!isOwnerRef.current) return;
      const cur = lobbyRef.current;
      if (!cur || targetId === myIdRef.current) return;

      const until = Date.now() + KICK_COOLDOWN_MS;
      const nextLobby: LobbyState = pruneTeamStateForUser(
        {
          ...cur,
          seats: cur.seats.filter((s) => s.userId !== targetId),
          spectators: cur.spectators.filter((id) => id !== targetId),
          kickedUntilById: { ...cur.kickedUntilById, [targetId]: until },
        },
        targetId
      );

      if (f4tSdk.inFree4Talk) {
        f4tSdk.sendTo(targetId, { type: 'KICKED', until } satisfies F4TMessagePayload, 'TCP');
      }

      if (cur.started && gameRef.current) {
        const res = applyGameAction(gameRef.current, targetId, { type: 'DECLARE_BANKRUPTCY' });
        broadcastGameState(nextLobby, res.ok ? res.state : gameRef.current);
      } else {
        broadcastLobby(nextLobby);
      }
      showToast('Player removed (30s rejoin cooldown).');
    },
    [broadcastGameState, broadcastLobby, showToast]
  );

  const handleAuthoritativeTeamSend = useCallback(
    (fromId: string, targetId: string) => {
      const curL = lobbyRef.current;
      if (!curL) return;
      const res = sendTeamRequest(curL, fromId, targetId);
      if (!res.ok) {
        if (fromId === myIdRef.current && res.error) showToast(res.error);
        return;
      }
      broadcastLobby(res.lobby);
      if (fromId === myIdRef.current) showToast('Team request sent.');
    },
    [broadcastLobby, showToast]
  );

  const handleAuthoritativeTeamAccept = useCallback(
    (actorId: string, requestId: string) => {
      const curL = lobbyRef.current;
      if (!curL) return;
      const res = acceptTeamRequest(curL, actorId, requestId);
      if (!res.ok) {
        if (actorId === myIdRef.current && res.error) showToast(res.error);
        if (res.lobby !== curL) broadcastLobby(res.lobby);
        return;
      }
      broadcastLobby(res.lobby);
      playSound('buy');
    },
    [broadcastLobby, showToast]
  );

  const handleAuthoritativeTeamReject = useCallback(
    (actorId: string, requestId: string) => {
      const curL = lobbyRef.current;
      if (!curL) return;
      const res = rejectTeamRequest(curL, actorId, requestId);
      if (!res.ok) {
        if (actorId === myIdRef.current && res.error) showToast(res.error);
        return;
      }
      broadcastLobby(res.lobby);
    },
    [broadcastLobby, showToast]
  );

  const handleAuthoritativeTeamLeave = useCallback(
    (userId: string) => {
      const curL = lobbyRef.current;
      if (!curL) return;
      const res = leaveTeam(curL, userId);
      if (!res.ok) {
        if (userId === myIdRef.current && res.error) showToast(res.error);
        return;
      }
      broadcastLobby(res.lobby);
    },
    [broadcastLobby, showToast]
  );

  useEffect(() => {
    const syncF4T = () => {
      setInFree4Talk(f4tSdk.inFree4Talk);
      if (f4tSdk.me?.id) {
        setMyF4TId(f4tSdk.me.id);
        myIdRef.current = f4tSdk.me.id;
      }
      const nextOwner = f4tSdk.getOwnerId();
      setOwnerId(nextOwner);
      const amOwner = f4tSdk.isMeOwner();
      setIsOwner(amOwner);
      isOwnerRef.current = amOwner;
      setDisplayMode(f4tSdk.displayMode);
      setParticipantCount(Math.max(1, f4tSdk.participants.length));

      if (f4tSdk.inFree4Talk && !amOwner && nextOwner && !lobbyRef.current) {
        f4tSdk.sendTo(nextOwner, { type: 'REQ_SYNC' } satisfies F4TMessagePayload, 'TCP');
      }
    };

    const cleanup = f4tSdk.init(
      syncF4T,
      (fromId, raw) => {
        const msg = raw as F4TMessagePayload;
        if (!msg || typeof msg !== 'object') return;

        if (isOwnerRef.current) {
          switch (msg.type) {
            case 'REQ_SYNC': {
              const curL = lobbyRef.current;
              const curG = gameRef.current;
              if (curL && fromId) {
                f4tSdk.sendTo(
                  fromId,
                  { type: 'STATE_SYNC', lobby: curL, game: curG } satisfies F4TMessagePayload,
                  'TCP'
                );
              }
              break;
            }
            case 'REQ_JOIN':
              if (fromId) handleAuthoritativeJoin(fromId);
              break;
            case 'REQ_LEAVE':
              if (fromId) handleAuthoritativeLeave(fromId);
              break;
            case 'REQ_SWAP_SEAT':
              if (fromId) handleAuthoritativeSwapSeat(fromId, msg.targetSeat);
              break;
            case 'REQ_SET_COLOR':
              if (fromId) handleAuthoritativeSetColor(fromId, msg.color, msg.skin);
              break;
            case 'REQ_TEAM_SEND':
              if (fromId && msg.targetId) handleAuthoritativeTeamSend(fromId, msg.targetId);
              break;
            case 'REQ_TEAM_ACCEPT':
              if (fromId && msg.requestId) handleAuthoritativeTeamAccept(fromId, msg.requestId);
              break;
            case 'REQ_TEAM_REJECT':
              if (fromId && msg.requestId) handleAuthoritativeTeamReject(fromId, msg.requestId);
              break;
            case 'REQ_TEAM_LEAVE':
              if (fromId) handleAuthoritativeTeamLeave(fromId);
              break;
            case 'REQ_ACTION':
              if (fromId && msg.action) executeAuthoritativeAction(fromId, msg.action);
              break;
          }
        } else {
          switch (msg.type) {
            case 'LOBBY_SYNC': {
              const incoming = msg.lobby;
              setLobby(incoming);
              lobbyRef.current = incoming;
              const amIn =
                incoming.seats.some((s) => s.userId === myIdRef.current) ||
                incoming.spectators.includes(myIdRef.current);
              const kUntil = incoming.kickedUntilById[myIdRef.current] ?? 0;
              if (kUntil > Date.now() && !amIn) {
                setKickCooldownUntil(kUntil);
                setJoiningRoom(false);
                setScreen('TITLE');
                setGame(null);
              } else if (!incoming.started && amIn) {
                setJoiningRoom(false);
                setScreen('LOBBY');
              } else if (!incoming.isOpen) {
                setJoiningRoom(false);
                setScreen('TITLE');
              }
              break;
            }
            case 'STATE_SYNC': {
              const incomingL = msg.lobby;
              const incomingG = msg.game;
              setLobby(incomingL);
              setGame(incomingG);
              lobbyRef.current = incomingL;
              gameRef.current = incomingG;
              const kUntil = incomingL.kickedUntilById[myIdRef.current] ?? 0;
              const amIn =
                incomingL.seats.some((s) => s.userId === myIdRef.current) ||
                incomingL.spectators.includes(myIdRef.current);
              if (kUntil > Date.now() && !amIn) {
                setKickCooldownUntil(kUntil);
                setJoiningRoom(false);
                setScreen('TITLE');
                setGame(null);
              } else if (incomingL.started && incomingG && amIn) {
                setJoiningRoom(false);
                setShowSettingsModal(false);
                setShowMapPickerModal(false);
                setScreen('GAME');
              } else if (incomingL.isOpen && !incomingL.started && amIn) {
                setJoiningRoom(false);
                setScreen('LOBBY');
              } else if (!incomingL.isOpen) {
                setJoiningRoom(false);
                setScreen('TITLE');
              }
              break;
            }
            case 'EVENT_BANNER':
              showBanner(msg.banner);
              break;
            case 'KICKED': {
              setKickCooldownUntil(msg.until);
              setJoiningRoom(false);
              setScreen('TITLE');
              setGame(null);
              showToast('You were removed from the room (30s cooldown).');
              break;
            }
            case 'RETURN_TO_TITLE': {
              setJoiningRoom(false);
              setScreen('TITLE');
              setGame(null);
              setLobby(null);
              lobbyRef.current = null;
              gameRef.current = null;
              break;
            }
          }
        }
      },
      (participants) => {
        // Owner proactively pushes current lobby/game state to anyone newly joining the room
        if (isOwnerRef.current && lobbyRef.current) {
          const prev = knownParticipantIdsRef.current;
          for (const p of participants) {
            if (p.id !== myIdRef.current && !prev.has(p.id)) {
              f4tSdk.sendTo(
                p.id,
                {
                  type: 'STATE_SYNC',
                  lobby: lobbyRef.current,
                  game: gameRef.current,
                } satisfies F4TMessagePayload,
                'TCP'
              );
            }
          }
        }
        knownParticipantIdsRef.current = new Set(participants.map((p) => p.id));
      }
    );

    return cleanup;
  }, [
    executeAuthoritativeAction,
    handleAuthoritativeJoin,
    handleAuthoritativeLeave,
    handleAuthoritativeSetColor,
    handleAuthoritativeSwapSeat,
    handleAuthoritativeTeamAccept,
    handleAuthoritativeTeamLeave,
    handleAuthoritativeTeamReject,
    handleAuthoritativeTeamSend,
    showBanner,
    showToast,
  ]);

  // Gentle REQ_SYNC retry while a Free4Talk Guest is waiting for the Owner's lobby
  useEffect(() => {
    if (!inFree4Talk || isOwner || !ownerId || lobby) return;
    const t = window.setInterval(() => {
      f4tSdk.sendTo(ownerId, { type: 'REQ_SYNC' } satisfies F4TMessagePayload, 'TCP');
    }, 2500);
    return () => clearInterval(t);
  }, [inFree4Talk, isOwner, ownerId, lobby]);

  useEffect(() => {
    if (kickCooldownUntil <= Date.now()) return;
    const t = window.setInterval(() => {
      const now = Date.now();
      setNowTick(now);
      if (now >= kickCooldownUntil) setKickCooldownUntil(0);
    }, 500);
    return () => clearInterval(t);
  }, [kickCooldownUntil]);

  // Bot turn runner
  useEffect(() => {
    if (!game || game.phase === 'GAME_OVER') return;
    if (inFree4Talk && !isOwner) return;

    const next = getNextBotMove(game);
    if (!next) return;

    const delay =
      next.action.type === 'ROLL_DICE'
        ? 850
        : next.action.type === 'AUCTION_BID' || next.action.type === 'AUCTION_PASS'
          ? 650
          : 560;
    const timer = window.setTimeout(() => executeAuthoritativeAction(next.botId, next.action), delay);
    return () => clearTimeout(timer);
  }, [game, inFree4Talk, isOwner, executeAuthoritativeAction]);

  // Track floating cash deltas (-200 / +200) under player cash in roster
  useEffect(() => {
    if (!game) {
      prevCashRef.current = {};
      setCashDeltas({});
      return;
    }
    const nextPrev: Record<string, number> = {};
    const changed: Record<string, { amount: number; key: number }> = {};

    for (const p of game.players) {
      nextPrev[p.id] = p.cash;
      const before = prevCashRef.current[p.id];
      if (before !== undefined && before !== p.cash) {
        const diff = p.cash - before;
        changed[p.id] = { amount: diff, key: ++deltaSeqRef.current };
        if (deltaTimersRef.current[p.id]) {
          window.clearTimeout(deltaTimersRef.current[p.id]);
        }
        deltaTimersRef.current[p.id] = window.setTimeout(() => {
          setCashDeltas((prev) => {
            if (!prev[p.id]) return prev;
            const copy = { ...prev };
            delete copy[p.id];
            return copy;
          });
        }, 3200);
      }
    }
    prevCashRef.current = nextPrev;
    if (Object.keys(changed).length > 0) {
      setCashDeltas((prev) => ({ ...prev, ...changed }));
    }
  }, [game]);

  // Play gentle turn-start chime & incoming trade chime
  useEffect(() => {
    if (!game || game.phase === 'GAME_OVER') {
      prevTurnIdRef.current = null;
      prevTradeIdRef.current = null;
      return;
    }
    const curId = game.players[game.currentPlayerIndex]?.id ?? null;
    if (prevTurnIdRef.current && prevTurnIdRef.current !== curId && curId === myId) {
      playSound('turn');
    }
    prevTurnIdRef.current = curId;

    const tradeId = game.tradeOffer?.id ?? null;
    if (tradeId && tradeId !== prevTradeIdRef.current && game.tradeOffer?.toId === myId) {
      playSound('trade');
    }
    prevTradeIdRef.current = tradeId;
  }, [game, myId]);

  // Auction countdown auto-finalize on authoritative host
  useEffect(() => {
    if (!game || game.phase !== 'AUCTION' || !game.auction) return;
    if (inFree4Talk && !isOwner) return;

    const remaining = Math.max(0, game.auction.endsAt - Date.now());
    const timer = window.setTimeout(() => {
      const latest = gameRef.current;
      if (
        !latest ||
        latest.phase !== 'AUCTION' ||
        !latest.auction ||
        latest.auction.endsAt > Date.now() + 200
      ) {
        return;
      }
      executeAuthoritativeAction(myIdRef.current, { type: 'AUCTION_FINALIZE' });
    }, remaining + 150);

    return () => clearTimeout(timer);
  }, [game?.phase, game?.auction?.endsAt, game?.auction?.spaceIndex, inFree4Talk, isOwner, executeAuthoritativeAction]);

  // Turn timer timeout removal on authoritative host (prevents stalled games)
  useEffect(() => {
    if (!game || game.phase === 'GAME_OVER' || game.phase === 'AUCTION') return;
    if (inFree4Talk && !isOwner) return;
    const current = getCurrentPlayer(game);
    if (current.isBot || current.bankrupt) return;

    const remaining = Math.max(0, game.turnDeadline - Date.now());
    const timer = window.setTimeout(() => {
      const latest = gameRef.current;
      if (
        !latest ||
        latest.phase === 'GAME_OVER' ||
        latest.phase === 'AUCTION' ||
        latest.turnDeadline > Date.now() + 200
      ) {
        return;
      }
      const cur = getCurrentPlayer(latest);
      if (cur.isBot || cur.bankrupt) return;
      executeAuthoritativeAction(myIdRef.current, { type: 'PLAYER_TIMEOUT', playerId: cur.id });
    }, remaining + 250);

    return () => clearTimeout(timer);
  }, [game, inFree4Talk, isOwner, executeAuthoritativeAction]);

  const handleCreateRoom = () => {
    if (inFree4Talk && !isOwner) return;
    const newLobby = makeEmptyLobby(
      myId,
      soloSettings.maxPlayers,
      soloSettings,
      myColorRef.current,
      mySkinRef.current
    );
    broadcastLobby(newLobby);
    setScreen('LOBBY');
  };

  const handleJoinRoom = () => {
    if (kickCooldownUntil > Date.now()) return;
    if (inFree4Talk && !isOwner && ownerId) {
      setJoiningRoom(true);
      f4tSdk.sendTo(ownerId, { type: 'REQ_JOIN' } satisfies F4TMessagePayload, 'TCP');
      window.setTimeout(() => setJoiningRoom(false), 1800);
    }
  };

  const handleSwapSeat = (targetSeat: number) => {
    if (inFree4Talk && !isOwner && ownerId) {
      f4tSdk.sendTo(ownerId, { type: 'REQ_SWAP_SEAT', targetSeat } satisfies F4TMessagePayload, 'TCP');
    } else {
      handleAuthoritativeSwapSeat(myId, targetSeat);
    }
  };

  const handleSelectColorInLobby = (color: string, skin: AppearanceSkinId = 'classic') => {
    setMyColor(color);
    setMySkin(skin);
    myColorRef.current = color;
    mySkinRef.current = skin;
    if (inFree4Talk && !isOwner && ownerId) {
      f4tSdk.sendTo(
        ownerId,
        { type: 'REQ_SET_COLOR', color, skin } satisfies F4TMessagePayload,
        'TCP'
      );
    } else {
      handleAuthoritativeSetColor(myId, color, skin);
    }
  };

  const handleTeamSend = (targetId: string) => {
    if (inFree4Talk && !isOwner && ownerId) {
      f4tSdk.sendTo(ownerId, { type: 'REQ_TEAM_SEND', targetId } satisfies F4TMessagePayload, 'TCP');
      showToast('Team request sent.');
    } else {
      handleAuthoritativeTeamSend(myId, targetId);
    }
  };

  const handleTeamAccept = (requestId: string) => {
    if (inFree4Talk && !isOwner && ownerId) {
      f4tSdk.sendTo(
        ownerId,
        { type: 'REQ_TEAM_ACCEPT', requestId } satisfies F4TMessagePayload,
        'TCP'
      );
    } else {
      handleAuthoritativeTeamAccept(myId, requestId);
    }
  };

  const handleTeamReject = (requestId: string) => {
    if (inFree4Talk && !isOwner && ownerId) {
      f4tSdk.sendTo(
        ownerId,
        { type: 'REQ_TEAM_REJECT', requestId } satisfies F4TMessagePayload,
        'TCP'
      );
    } else {
      handleAuthoritativeTeamReject(myId, requestId);
    }
  };

  const handleTeamLeave = () => {
    if (inFree4Talk && !isOwner && ownerId) {
      f4tSdk.sendTo(ownerId, { type: 'REQ_TEAM_LEAVE' } satisfies F4TMessagePayload, 'TCP');
    } else {
      handleAuthoritativeTeamLeave(myId);
    }
  };

  const launchSoloGame = (chosenColor: string, chosenSkin: AppearanceSkinId = 'classic') => {
    const taken = new Set<string>([chosenColor.toLowerCase()]);
    const seats: LobbySeat[] = [
      {
        seatIndex: 0,
        userId: myId,
        isBot: false,
        color: chosenColor,
        skin: chosenSkin,
        tokenShape: TOKEN_SHAPES[0],
      },
    ];
    const botTotal = Math.max(1, Math.min(7, soloBotCount - 1));
    for (let i = 1; i <= botTotal; i++) {
      const botColor = pickUnusedColor(taken, i);
      taken.add(botColor.toLowerCase());
      seats.push({
        seatIndex: i,
        userId: `bot-${i}`,
        isBot: true,
        color: botColor,
        tokenShape: TOKEN_SHAPES[i % TOKEN_SHAPES.length],
      });
    }
    const soloNames: Record<string, string> = { [myId]: 'You' };
    for (let i = 1; i <= botTotal; i++) soloNames[`bot-${i}`] = `Bot ${i}`;

    const soloLobby: LobbyState = {
      isOpen: true,
      hostId: myId,
      maxPlayers: seats.length,
      fillWithBots: true,
      settings: soloSettings,
      seats,
      spectators: [],
      kickedUntilById: {},
      started: true,
    };
    const nextGame = createInitialGameState(seats, soloNames, soloSettings);
    setLobby(soloLobby);
    setGame(nextGame);
    lobbyRef.current = soloLobby;
    gameRef.current = nextGame;
    prevCashRef.current = {};
    setCashDeltas({});
    setDismissedTimeout(false);
    setShowAppearancePicker(false);
    setScreen('GAME');
    playSound('buy');
  };

  const handleStartLobbyMatch = () => {
    if (!lobby || (inFree4Talk && !isOwner)) return;
    const seats = [...lobby.seats];
    const taken = new Set<string>(seats.map((s) => s.color.toLowerCase()));
    if (lobby.fillWithBots) {
      for (let i = 0; i < lobby.maxPlayers; i++) {
        if (!seats.some((s) => s.seatIndex === i)) {
          const botColor = pickUnusedColor(taken, i);
          taken.add(botColor.toLowerCase());
          seats.push({
            seatIndex: i,
            userId: `bot-seat-${i}`,
            isBot: true,
            color: botColor,
            tokenShape: TOKEN_SHAPES[i % TOKEN_SHAPES.length],
          });
        }
      }
    }
    if (seats.length < 2) {
      showToast('Need at least 2 players or enable Allow bots to join.');
      return;
    }

    const nextLobby: LobbyState = { ...lobby, started: true, teamRequests: [] };
    const nextGame = createInitialGameState(
      seats,
      undefined,
      lobby.settings,
      lobby.settings.teamsMode
        ? { explicitTeams: buildTeamMapFromPairs(lobby.teamPairs ?? []) }
        : undefined
    );
    broadcastGameState(nextLobby, nextGame);
    setScreen('GAME');
    playSound('buy');
  };

  const handleLeaveToTitle = () => {
    if (inFree4Talk) {
      if (isOwner) {
        f4tSdk.broadcast({ type: 'RETURN_TO_TITLE' } satisfies F4TMessagePayload, 'TCP');
        setLobby(null);
        setGame(null);
        lobbyRef.current = null;
        gameRef.current = null;
      } else if (ownerId) {
        f4tSdk.sendTo(ownerId, { type: 'REQ_LEAVE' } satisfies F4TMessagePayload, 'TCP');
      }
    } else {
      setLobby(null);
      setGame(null);
    }
    setSelectedSpace(null);
    setShowTradeModal(false);
    setConfirmResign(false);
    setMobileSheetOpen(false);
    setMobileTradesOpen(false);
    setDismissedTimeout(false);
    prevCashRef.current = {};
    setCashDeltas({});
    setScreen('TITLE');
  };

  const handlePlayAgain = () => {
    if (!lobby || (inFree4Talk && !isOwner)) return;
    const nextGame = createInitialGameState(
      game?.players.map((p) => ({
        seatIndex: p.seatIndex,
        userId: p.id,
        isBot: p.isBot,
        color: p.color,
        skin: p.skin,
        tokenShape: p.tokenShape,
        team: p.team,
      })) ?? lobby.seats,
      inFree4Talk ? undefined : Object.fromEntries((game?.players ?? []).map((p) => [p.id, p.name])),
      game?.settings ?? lobby.settings
    );
    prevCashRef.current = {};
    setCashDeltas({});
    setDismissedTimeout(false);
    broadcastGameState({ ...lobby, started: true }, nextGame);
    playSound('buy');
  };

  const toggleSound = () => {
    const next = !muted;
    setMuted(next);
    setSoundMuted(next);
  };

  const kickRemainingSec = Math.max(0, Math.ceil((kickCooldownUntil - nowTick) / 1000));
  const isSpectator = useMemo(() => {
    if (!game) return false;
    return !game.players.some((p) => p.id === myId);
  }, [game, myId]);

  const myPlayer = game ? getPlayerById(game, myId) : undefined;
  const currentPlayer = game ? getCurrentPlayer(game) : undefined;
  const myOwnedSpaces = useMemo(() => {
    if (!game || !myPlayer) return [];
    return getBoardSpaces(game.settings.boardMap).filter(
      (s) => game.properties[s.index]?.ownerId === myPlayer.id
    );
  }, [game, myPlayer]);

  const isWorldMap = isAirportMap(game?.settings.boardMap ?? soloSettings.boardMap);
  const takenLobbyColors = useMemo(
    () =>
      (lobby?.seats ?? [])
        .filter((s) => s.userId !== myId && (!s.skin || s.skin === 'classic'))
        .map((s) => s.color),
    [lobby, myId]
  );

  const previewGameState = useMemo(() => {
    if (!previewMapId) return null;
    return createInitialGameState(
      [
        {
          seatIndex: 0,
          userId: 'preview',
          isBot: true,
          color: PLAYER_COLORS[2],
          tokenShape: TOKEN_SHAPES[0],
        },
      ],
      { preview: 'Preview' },
      { ...soloSettings, boardMap: previewMapId }
    );
  }, [previewMapId, soloSettings]);

  // Free4Talk MINIMIZED Mode
  if (inFree4Talk && displayMode === 'MINIMIZED') {
    return (
      <div className="safe-pad rich-canvas flex h-[100dvh] w-full items-center justify-between gap-3 px-3 text-[#f5f2ff]">
        <div className="flex min-w-0 items-center gap-2">
          <img src="./icon.png" alt="Monopoly Game" className="h-7 w-7 rounded-md border border-[#7c5cff]/60" />
          <div className="min-w-0">
            <div className="truncate text-xs font-black tracking-wide text-[#a78bfa] uppercase">
              Monopoly Game
            </div>
            {currentPlayer ? (
              <div className="font-f4t flex items-center gap-1 text-[11px] leading-[15px] text-[#d1c9e6]">
                <F4TName
                  userId={currentPlayer.id}
                  isBot={currentPlayer.isBot}
                  fallbackName={currentPlayer.name}
                  inFree4Talk={inFree4Talk}
                  width={76}
                  height={15}
                  fontSize={11}
                  fontWeight={700}
                  color="#ffffff"
                  textAlign="right"
                />
                <span className="inline-flex h-[15px] shrink-0 items-center leading-[15px]">turn</span>
              </div>
            ) : (
              <div className="text-[11px] text-[#9489b3]">Ready</div>
            )}
          </div>
        </div>
        {myPlayer && (
          <div className="tabular-nums shrink-0 text-sm font-black text-[#a78bfa]">
            ${myPlayer.cash}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="safe-pad rich-canvas relative flex h-[100dvh] w-full flex-col overflow-hidden text-[#f5f2ff]">
      {/* Pure translate floating banner (sharp next to F4TName iframe!) */}
      {banner && (
        <div
          key={banner.seq}
          className="animate-f4t-banner font-f4t pointer-events-none fixed top-[42px] left-1/2 z-[60] flex max-w-[94vw] items-center gap-1.5 rounded-xl border border-[#8e75ff] bg-[#1b1230] px-4 py-2 text-[13px] font-bold leading-[18px] text-[#f5f2ff] shadow-[0_12px_32px_rgba(0,0,0,0.68)] sm:top-[19%] [@media(max-height:520px)_and_(min-width:560px)]:top-2.5"
        >
          {banner.actorId && (
            <F4TName
              userId={banner.actorId}
              isBot={banner.actorIsBot}
              fallbackName={banner.actorName ?? 'Player'}
              inFree4Talk={inFree4Talk}
              width={86}
              height={18}
              fontSize={13}
              fontWeight={700}
              color="#a78bfa"
              textAlign="right"
            />
          )}
          <span className="inline-flex h-[18px] shrink-0 items-center leading-[18px] text-[#f5f2ff]">
            {banner.suffix}
          </span>
        </div>
      )}

      {/* Subtle Toast */}
      {toast && (
        <div className="pointer-events-none fixed bottom-4 left-1/2 z-[70] -translate-x-1/2 rounded-xl border border-[#564285] bg-[#1b132d] px-4 py-2 text-xs font-bold text-[#f5f2ff] shadow-2xl">
          {toast}
        </div>
      )}

      {/* ========== SIMPLE, CLEAN TITLE SCREEN ========== */}
      {screen === 'TITLE' && (() => {
        const activeMap =
          BOARD_MAPS.find((m) => m.id === soloSettings.boardMap) ?? BOARD_MAPS[0];
        const isRoomTab = inFree4Talk && isOwner && titleTab === 'FRIENDS';
        const playerCountValue = isRoomTab ? soloSettings.maxPlayers : soloBotCount;
        const gameplayRuleValues = [
          soloSettings.doubleRentFullSet,
          soloSettings.freeParkingJackpot,
          soloSettings.auctionsEnabled,
          soloSettings.noRentInJail,
          soloSettings.mortgageEnabled,
          soloSettings.evenBuilding,
          soloSettings.randomizeOrder,
          soloSettings.incomeTaxChoice,
          soloSettings.doubleOnGo,
        ];
        const enabledRulesCount = gameplayRuleValues.filter(Boolean).length;
        const quickTags: string[] = [
          `$${soloSettings.startingCash}`,
          enabledRulesCount === gameplayRuleValues.length
            ? 'All rules on'
            : `${enabledRulesCount}/${gameplayRuleValues.length} rules`,
        ];
        if (isRoomTab && soloSettings.privateRoom) quickTags.push('Private');

        const isGuestOpenLobby = inFree4Talk && !isOwner && Boolean(lobby && lobby.isOpen);

        if (isGuestOpenLobby && lobby) {
          const guestMap =
            BOARD_MAPS.find((m) => m.id === lobby.settings.boardMap) ?? BOARD_MAPS[0];
          const guestRuleValues = [
            lobby.settings.doubleRentFullSet,
            lobby.settings.freeParkingJackpot,
            lobby.settings.auctionsEnabled,
            lobby.settings.noRentInJail,
            lobby.settings.mortgageEnabled,
            lobby.settings.evenBuilding,
            lobby.settings.randomizeOrder,
            lobby.settings.incomeTaxChoice,
            lobby.settings.doubleOnGo,
          ];
          const guestRulesOn = guestRuleValues.filter(Boolean).length;
          const guestCompactRule =
            guestRulesOn === guestRuleValues.length
              ? 'All on'
              : `${guestRulesOn}/${guestRuleValues.length} rules`;
          const guestTags = [`$${lobby.settings.startingCash}`, guestCompactRule];
          if (lobby.settings.privateRoom) guestTags.push('Private');

          return (
            <div className="scroll-thin relative flex min-h-0 flex-1 flex-col items-center overflow-y-auto p-3 sm:p-4">
              <div className="my-auto w-full max-w-[540px] rounded-2xl border border-[#34274f] bg-[#1a1329]/95 p-4 shadow-[0_24px_70px_rgba(0,0,0,0.65)] sm:p-5">
                {/* Compact Lobby-Style Header */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#2f2347] pb-3">
                  <div className="font-f4t flex min-w-0 flex-wrap items-center gap-1.5 text-[13.5px] leading-[20px]">
                    <span className="monopoly-logo-banner mr-0.5 rounded-md px-2.5 py-0.5 text-[10.5px] font-black tracking-[0.08em] text-white uppercase">
                      Monopoly Game
                    </span>
                    <span className="inline-flex h-[20px] items-center leading-[20px] text-[#c5bde0]">
                      Hosted by
                    </span>
                    <F4TName
                      userId={lobby.hostId}
                      fallbackName="Owner"
                      inFree4Talk={inFree4Talk}
                      width={104}
                      height={20}
                      fontSize={13.5}
                      fontWeight={700}
                      color="#f5f2ff"
                    />
                  </div>
                  <div className="tabular-nums flex items-center gap-1.5 text-[11px] font-semibold text-[#9489b3]">
                    <span>
                      {lobby.seats.length}/{lobby.maxPlayers} seated
                      {lobby.fillWithBots ? ' · Bots fill' : ''}
                      {lobby.started ? ' · Live' : ''}
                    </span>
                    <span className="text-[#4f3d7a]">·</span>
                    <span>{participantCount} online</span>
                  </div>
                </div>

                {/* Row 1: Team | Map | Settings */}
                <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                  {/* 1. Teams Mode */}
                  <div
                    className={`flex rounded-xl border bg-[#211834] p-3 sm:flex-col sm:justify-between sm:gap-2.5 ${
                      lobby.settings.teamsMode ? 'border-[#60a5fa]/35' : 'border-[#34274f]'
                    }`}
                  >
                    <div className="flex w-full min-w-0 items-center justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#3e315c] bg-[#1a1329]">
                          <Snowflake size={12} className="text-[#60a5fa]" />
                          <Flame size={12} className="-ml-0.5 text-[#fb923c]" />
                        </span>
                        <div className="min-w-0 sm:hidden">
                          <div className="truncate text-xs font-bold text-[#f5f2ff]">Teams Mode</div>
                          <div className="truncate text-[10.5px] text-[#9489b3]">
                            Blue Ice vs Orange Fire · $0 rent
                          </div>
                        </div>
                      </div>
                      <span
                        className={`shrink-0 rounded-md px-2 py-0.5 text-[10.5px] font-bold ${
                          lobby.settings.teamsMode
                            ? 'bg-[#6b4eff]/30 text-[#d8cfff]'
                            : 'bg-[#1a1329] text-[#9489b3]'
                        }`}
                      >
                        {lobby.settings.teamsMode ? 'On' : 'Off'}
                      </span>
                    </div>
                    <div className="hidden sm:block">
                      <div className="truncate text-xs font-bold text-[#f5f2ff]">Teams</div>
                      <div className="mt-0.5 truncate text-[10.5px] text-[#9489b3]">
                        Ice vs Fire · $0
                      </div>
                    </div>
                  </div>

                  {/* 2. Map */}
                  <div className="flex rounded-xl border border-[#34274f] bg-[#211834] p-3 sm:flex-col sm:justify-between sm:gap-2.5">
                    <div className="flex w-full min-w-0 items-center justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <BoardMapMiniIcon mapId={guestMap.id} size={34} />
                        <div className="min-w-0 sm:hidden">
                          <div className="text-[9.5px] font-semibold tracking-wider text-[#9489b3] uppercase">
                            Map
                          </div>
                          <div className="truncate text-xs font-bold text-white">
                            {guestMap.label}
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setPreviewMapId(guestMap.id)}
                        className="inline-flex h-7 shrink-0 items-center gap-1 rounded-lg border border-[#3e315c] bg-[#1a1329] px-2 text-[10.5px] font-bold text-[#c4b5fd] transition hover:border-[#7c5cff] hover:text-white"
                        aria-label="Preview map"
                      >
                        <Eye size={12} />
                        View
                      </button>
                    </div>
                    <div className="hidden sm:block">
                      <div className="text-[9.5px] font-semibold tracking-wider text-[#9489b3] uppercase">
                        Map
                      </div>
                      <div className="truncate text-xs font-bold text-white">{guestMap.label}</div>
                    </div>
                  </div>

                  {/* 3. Settings */}
                  <button
                    type="button"
                    onClick={() => setShowSettingsModal(true)}
                    className="flex w-full rounded-xl border border-[#34274f] bg-[#211834] p-3 text-left transition hover:border-[#6b4eff]/75 sm:flex-col sm:justify-between sm:gap-2.5"
                  >
                    <div className="flex w-full min-w-0 items-center justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#3e315c] bg-[#1a1329]">
                          <Settings2 size={14} className="text-[#a78bfa]" />
                        </span>
                        <div className="min-w-0 sm:hidden">
                          <div className="truncate text-xs font-bold text-[#f5f2ff]">Settings</div>
                          <div className="truncate text-[10.5px] text-[#9489b3]">
                            {guestTags.join(' · ')}
                          </div>
                        </div>
                      </div>
                      <ChevronRight size={14} className="shrink-0 text-[#9489b3]" />
                    </div>
                    <div className="hidden sm:block">
                      <div className="truncate text-xs font-bold text-[#f5f2ff]">Settings</div>
                      <div className="mt-0.5 truncate text-[10.5px] text-[#9489b3]">
                        {guestTags.join(' · ')}
                      </div>
                    </div>
                  </button>
                </div>

                {/* Row 2: Join Room alone */}
                <button
                  type="button"
                  disabled={kickRemainingSec > 0 || lobby.settings.privateRoom || joiningRoom}
                  onClick={handleJoinRoom}
                  className="btn-violet mt-3 min-h-[46px] w-full rounded-xl px-4 text-sm font-bold disabled:opacity-45"
                >
                  {kickRemainingSec > 0
                    ? `Removed · Wait ${kickRemainingSec}s`
                    : lobby.settings.privateRoom
                      ? 'Private Room (Locked)'
                      : joiningRoom
                        ? 'Joining…'
                        : lobby.started
                          ? 'Watch Match'
                          : 'Join Room'}
                </button>

                {/* Minimal Footer */}
                <div className="mt-3 flex items-center justify-between border-t border-[#2f2347] pt-2.5">
                  <button
                    type="button"
                    onClick={() => setShowRules(true)}
                    className="inline-flex min-h-[32px] items-center gap-1.5 text-xs font-semibold text-[#c5bde0] hover:text-white"
                  >
                    <BookOpen size={14} />
                    Rules
                  </button>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setShowSoundStudio(true)}
                      className="inline-flex min-h-[32px] items-center gap-1.5 text-xs font-semibold text-[#c4b5fd] hover:text-white"
                    >
                      <SlidersHorizontal size={14} />
                      Sounds
                    </button>
                    <button
                      type="button"
                      onClick={toggleSound}
                      className="inline-flex min-h-[32px] items-center gap-1.5 text-xs font-semibold text-[#c5bde0] hover:text-white"
                      aria-label={muted ? 'Unmute' : 'Mute'}
                    >
                      {muted ? <VolumeX size={14} /> : <Volume2 size={14} />}
                      {muted ? 'Off' : 'On'}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          );
        }

        return (
          <div className="scroll-thin relative flex min-h-0 flex-1 flex-col items-center overflow-y-auto p-3 sm:p-5 [@media(max-height:520px)_and_(min-width:560px)]:p-2.5">
            <div className="my-auto w-full max-w-[400px] rounded-2xl border border-[#34274f] bg-[#1a1329]/95 p-5 shadow-[0_24px_70px_rgba(0,0,0,0.65)] sm:p-6 [@media(max-height:520px)_and_(min-width:560px)]:max-w-[700px] [@media(max-height:520px)_and_(min-width:560px)]:p-3.5">
              {/* Brand Header */}
              <div className="flex flex-col items-center text-center [@media(max-height:520px)_and_(min-width:560px)]:flex-row [@media(max-height:520px)_and_(min-width:560px)]:justify-between [@media(max-height:520px)_and_(min-width:560px)]:gap-3 [@media(max-height:520px)_and_(min-width:560px)]:border-b [@media(max-height:520px)_and_(min-width:560px)]:border-[#2f2347] [@media(max-height:520px)_and_(min-width:560px)]:pb-2.5">
                <div className="monopoly-logo-banner whitespace-nowrap rounded-xl px-5 py-2 text-[20px] font-black tracking-[0.09em] text-white uppercase sm:px-6 sm:text-[26px] [@media(max-height:520px)_and_(min-width:560px)]:rounded-lg [@media(max-height:520px)_and_(min-width:560px)]:px-3.5 [@media(max-height:520px)_and_(min-width:560px)]:py-1 [@media(max-height:520px)_and_(min-width:560px)]:text-[16px]">
                  MONOPOLY GAME
                </div>
                <div className="mt-2.5 flex items-center gap-2 whitespace-nowrap [@media(max-height:520px)_and_(min-width:560px)]:mt-0">
                  <DieFace value={5} size={20} />
                  <span className="whitespace-nowrap text-xs font-semibold text-[#c5bde0]">
                    {inFree4Talk ? `Voice Room · ${participantCount} online` : '2–8 Players · Fast & Official'}
                  </span>
                  <DieFace value={6} size={20} />
                </div>
              </div>

              {/* Free4Talk GUEST Waiting View */}
              {inFree4Talk && !isOwner ? (
                <div className="mt-4">
                  <div className="rounded-xl border border-[#34274f] bg-[#211834] p-4 text-center sm:p-5">
                    <Users size={26} className="mx-auto text-[#a78bfa]" />
                    <div className="mt-2 text-sm font-bold text-[#f5f2ff]">
                      Waiting for host…
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-[#9489b3]">
                      The room owner will open the lobby shortly. You&apos;ll join right here automatically.
                    </p>
                  </div>
                </div>
              ) : (
                <div className="mt-5 space-y-3 [@media(max-height:520px)_and_(min-width:560px)]:mt-3 [@media(max-height:520px)_and_(min-width:560px)]:grid [@media(max-height:520px)_and_(min-width:560px)]:grid-cols-2 [@media(max-height:520px)_and_(min-width:560px)]:items-start [@media(max-height:520px)_and_(min-width:560px)]:gap-2.5 [@media(max-height:520px)_and_(min-width:560px)]:space-y-0">
                  {/* Owner Mode Switch inside Free4Talk */}
                  {inFree4Talk && (
                    <div className="flex gap-1 rounded-xl bg-[#130d20] p-1 [@media(max-height:520px)_and_(min-width:560px)]:col-span-2">
                      <button
                        type="button"
                        onClick={() => setTitleTab('FRIENDS')}
                        className={`min-h-[40px] flex-1 rounded-lg text-xs font-bold transition [@media(max-height:520px)_and_(min-width:560px)]:min-h-[34px] ${
                          titleTab === 'FRIENDS'
                            ? 'bg-[#6b4eff] text-white shadow'
                            : 'text-[#9489b3] hover:text-white'
                        }`}
                      >
                        Room Game
                      </button>
                      <button
                        type="button"
                        onClick={() => setTitleTab('SOLO')}
                        className={`min-h-[40px] flex-1 rounded-lg text-xs font-bold transition [@media(max-height:520px)]:min-h-[34px] ${
                          titleTab === 'SOLO'
                            ? 'bg-[#6b4eff] text-white shadow'
                            : 'text-[#9489b3] hover:text-white'
                        }`}
                      >
                        Solo vs Bots
                      </button>
                    </div>
                  )}

                  {/* Left Column on landscape: Map + Players */}
                  <div className="space-y-3 [@media(max-height:520px)]:space-y-2.5">
                    {/* Clean Map Card */}
                    <div className="flex items-center gap-3 rounded-xl border border-[#34274f] bg-[#211834] p-2.5 [@media(max-height:520px)]:p-2">
                      <BoardMapMiniIcon mapId={activeMap.id} size={48} className="shrink-0" />
                      <div className="min-w-0 flex-1">
                        <div className="text-[10.5px] font-semibold tracking-wider text-[#9489b3] uppercase">
                          Map
                        </div>
                        <div className="truncate text-sm font-bold text-white">{activeMap.label}</div>
                      </div>
                      <div className="flex shrink-0 items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setPreviewMapId(activeMap.id)}
                          className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#3e315c] bg-[#1a1329] text-[#c4b5fd] transition hover:border-[#7c5cff] hover:text-white [@media(max-height:520px)]:h-9 [@media(max-height:520px)]:w-9"
                          aria-label="Preview map"
                          title="Preview map"
                        >
                          <Eye size={16} />
                        </button>
                        <button
                          type="button"
                          onClick={() => setShowMapPickerModal(true)}
                          className="inline-flex min-h-[40px] items-center gap-1 rounded-lg border border-[#46366c] bg-[#2a1f45] px-3 text-xs font-bold text-[#f5f2ff] transition hover:border-[#7c5cff] [@media(max-height:520px)]:min-h-[36px] [@media(max-height:520px)]:px-2.5"
                        >
                          Change
                          <ChevronRight size={13} />
                        </button>
                      </div>
                    </div>

                    {/* Clean Players Selector */}
                    <div className="rounded-xl border border-[#34274f] bg-[#211834] p-3 [@media(max-height:520px)]:p-2.5">
                      <div className="mb-2 flex items-center justify-between text-xs [@media(max-height:520px)]:mb-1.5">
                        <span className="font-semibold text-[#d1c9e6]">Players</span>
                        <span className="tabular-nums font-bold text-[#a78bfa]">
                          {isRoomTab
                            ? `Up to ${playerCountValue}`
                            : `You + ${playerCountValue - 1} ${playerCountValue - 1 === 1 ? 'bot' : 'bots'}`}
                        </span>
                      </div>
                      <div className="grid grid-cols-7 gap-1.5">
                        {[2, 3, 4, 5, 6, 7, 8].map((n) => (
                          <button
                            key={n}
                            type="button"
                            onClick={() => {
                              if (isRoomTab) {
                                setSoloSettings((prev) => ({ ...prev, maxPlayers: n }));
                              } else {
                                setSoloBotCount(n);
                              }
                            }}
                            className={`tabular-nums min-h-[40px] rounded-lg border text-xs font-bold transition [@media(max-height:520px)]:min-h-[34px] ${
                              playerCountValue === n
                                ? 'border-[#8e75ff] bg-[#6b4eff] text-white'
                                : 'border-[#3a2d57] bg-[#1a1329] text-[#d1c9e6] hover:border-[#6b4eff]'
                            }`}
                          >
                            {n}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Right Column on landscape: Teams + Settings + Primary CTA */}
                  <div className="space-y-3 [@media(max-height:520px)]:space-y-2.5">
                    {/* Teams Mode Toggle (outside Settings) */}
                    <div className="flex items-center justify-between gap-3 rounded-xl border border-[#34274f] bg-[#211834] px-3.5 py-2.5 [@media(max-height:520px)]:px-3 [@media(max-height:520px)]:py-2">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#3e315c] bg-[#1a1329]">
                          <Snowflake size={13} className="text-[#60a5fa]" />
                          <Flame size={13} className="-ml-0.5 text-[#fb923c]" />
                        </span>
                        <div className="min-w-0">
                          <div className="truncate text-xs font-bold text-[#f5f2ff]">Teams Mode</div>
                          <div className="truncate text-[10.5px] text-[#9489b3]">
                            Blue Ice vs Orange Fire · $0 rent
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={soloSettings.teamsMode}
                        aria-label="Teams Mode"
                        onClick={() =>
                          setSoloSettings((prev) => ({ ...prev, teamsMode: !prev.teamsMode }))
                        }
                        className={`relative inline-flex h-[24px] w-[44px] shrink-0 cursor-pointer items-center rounded-full border transition-colors ${
                          soloSettings.teamsMode
                            ? 'border-[#7d62ff] bg-[#6b4eff]'
                            : 'border-[#3a2f56] bg-[#362c4f]'
                        }`}
                      >
                        <span
                          className={`inline-block h-[16px] w-[16px] rounded-full bg-white shadow-sm transition-transform ${
                            soloSettings.teamsMode ? 'translate-x-[23px]' : 'translate-x-[3px]'
                          }`}
                        />
                      </button>
                    </div>

                    {/* Compact Settings Trigger */}
                    <button
                      type="button"
                      onClick={() => setShowSettingsModal(true)}
                      className="flex min-h-[44px] w-full items-center justify-between gap-2 rounded-xl border border-[#34274f] bg-[#211834] px-3.5 text-left transition hover:border-[#6b4eff]/75 [@media(max-height:520px)]:min-h-[40px] [@media(max-height:520px)]:px-3"
                    >
                      <span className="flex min-w-0 items-center gap-2 text-xs font-bold text-[#e6e0ff]">
                        <Settings2 size={15} className="shrink-0 text-[#a78bfa]" />
                        <span className="truncate">Game settings</span>
                      </span>
                      <span className="flex shrink-0 items-center gap-1.5 text-[11px] font-semibold text-[#9489b3]">
                        <span className="max-w-[140px] truncate">{quickTags.join(' · ')}</span>
                        <ChevronRight size={13} />
                      </span>
                    </button>

                    {/* Primary Action Button */}
                    {isRoomTab ? (
                      <button
                        type="button"
                        onClick={handleCreateRoom}
                        className="btn-violet inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl px-4 text-sm font-bold [@media(max-height:520px)]:min-h-[42px]"
                      >
                        <Plus size={18} strokeWidth={2.5} />
                        Create Room
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setAppearanceMode('SOLO_START');
                          setShowAppearancePicker(true);
                        }}
                        className="btn-violet inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl px-4 text-sm font-bold [@media(max-height:520px)]:min-h-[42px]"
                      >
                        <Play size={17} strokeWidth={2.5} />
                        Play Now
                      </button>
                    )}
                  </div>
                </div>
              )}

              {/* Minimal Footer */}
              <div className="mt-4 flex items-center justify-between border-t border-[#2f2347] pt-3 [@media(max-height:520px)]:mt-2.5 [@media(max-height:520px)]:pt-2">
                <button
                  type="button"
                  onClick={() => setShowRules(true)}
                  className="inline-flex min-h-[36px] items-center gap-1.5 text-xs font-semibold text-[#c5bde0] hover:text-white [@media(max-height:520px)]:min-h-[30px]"
                >
                  <BookOpen size={14} />
                  Rules
                </button>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setShowSoundStudio(true)}
                    className="inline-flex min-h-[36px] items-center gap-1.5 text-xs font-semibold text-[#c4b5fd] hover:text-white [@media(max-height:520px)]:min-h-[30px]"
                  >
                    <SlidersHorizontal size={14} />
                    Sounds
                  </button>
                  <button
                    type="button"
                    onClick={toggleSound}
                    className="inline-flex min-h-[36px] items-center gap-1.5 text-xs font-semibold text-[#c5bde0] hover:text-white [@media(max-height:520px)]:min-h-[30px]"
                    aria-label={muted ? 'Unmute' : 'Mute'}
                  >
                    {muted ? <VolumeX size={14} /> : <Volume2 size={14} />}
                    {muted ? 'Off' : 'On'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* ========== CLEAN LOBBY SCREEN ========== */}
      {screen === 'LOBBY' && lobby && (() => {
        const lobbyMap =
          BOARD_MAPS.find((m) => m.id === lobby.settings.boardMap) ?? BOARD_MAPS[0];
        const allTeamRequests = getTeamRequests(lobby);
        const myTeamInfo = getPlayerTeamInfo(lobby, myId);
        const incomingTeamRequests = lobby.settings.teamsMode
          ? allTeamRequests.filter((r) => r.toId === myId)
          : [];
        const amSeatedInLobby = lobby.seats.some((s) => s.userId === myId);
        return (
          <div className="flex min-h-0 flex-1 flex-col items-center justify-center overflow-hidden p-2.5 sm:p-3.5 [@media(max-height:520px)]:p-2">
            <div className="flex max-h-full w-full max-w-[540px] flex-col overflow-hidden rounded-2xl border border-[#34274f] bg-[#1a1329] p-3.5 shadow-2xl sm:p-4 [@media(max-height:520px)]:p-3">
              <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-[#2f2347] pb-2.5 [@media(max-height:520px)]:pb-2">
                <div className="font-f4t flex min-w-0 items-center gap-1.5 text-[14px] leading-[20px] font-bold">
                  <span className="monopoly-logo-banner mr-0.5 rounded-md px-2 py-0.5 text-[10px] font-black tracking-[0.08em] text-white uppercase">
                    Monopoly Game
                  </span>
                  <span className="inline-flex h-[20px] items-center leading-[20px] text-[#9489b3]">
                    by
                  </span>
                  <F4TName
                    userId={lobby.hostId}
                    fallbackName="Owner"
                    inFree4Talk={inFree4Talk}
                    width={98}
                    height={20}
                    fontSize={14}
                    fontWeight={700}
                    color="#f5f2ff"
                  />
                </div>
                <div className="flex items-center gap-1.5">
                  {lobby.seats.some((s) => s.userId === myId) && (
                    <button
                      type="button"
                      onClick={() => {
                        setAppearanceMode('LOBBY_PICK');
                        setShowAppearancePicker(true);
                      }}
                      className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-[#3e315c] bg-[#251b3a] px-2.5 text-xs font-bold text-[#e6e0ff] transition hover:border-[#7c5cff]"
                    >
                      <Palette size={13} />
                      Color
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleLeaveToTitle}
                    className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-[#3e315c] bg-[#251b3a] px-2.5 text-xs font-bold text-[#c5bde0] transition hover:text-white"
                  >
                    <LogOut size={13} />
                    Leave
                  </button>
                </div>
              </div>

              {/* Pinned Map + Teams Controls */}
              <div className="shrink-0 space-y-2 pt-2.5 [@media(max-height:520px)]:space-y-1.5 [@media(max-height:520px)]:pt-2">
                {/* Compact Map + Rules Bar */}
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#34274f] bg-[#221936] px-3 py-2 [@media(max-height:520px)]:py-1.5">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <BoardMapMiniIcon mapId={lobbyMap.id} size={36} />
                    <div className="min-w-0">
                      <div className="truncate text-xs font-bold text-white">{lobbyMap.label}</div>
                      <div className="tabular-nums text-[10.5px] text-[#9489b3]">
                        {lobby.seats.length}/{lobby.maxPlayers} seated · ${lobby.settings.startingCash}
                        {lobby.fillWithBots ? ' · Bots fill' : ''}
                      </div>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setPreviewMapId(lobbyMap.id)}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#3e315c] bg-[#1a1329] text-[#c4b5fd] transition hover:border-[#7c5cff]"
                      aria-label="Preview map"
                    >
                      <Eye size={14} />
                    </button>
                    {isOwner && (
                      <button
                        type="button"
                        onClick={() => setShowMapPickerModal(true)}
                        className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#46366c] bg-[#2a1f45] px-2.5 text-[11px] font-bold text-[#f5f2ff] transition hover:border-[#7c5cff]"
                      >
                        Map
                        <ChevronRight size={12} />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setShowSettingsModal(true)}
                      className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#46366c] bg-[#2a1f45] px-2.5 text-[11px] font-bold text-[#f5f2ff] transition hover:border-[#7c5cff]"
                    >
                      <Settings2 size={13} />
                      Settings
                    </button>
                  </div>
                </div>

                {/* Teams Mode Bar in Lobby */}
                <div className="flex items-center justify-between gap-2 rounded-xl border border-[#34274f] bg-[#221936] px-3 py-2 [@media(max-height:520px)]:py-1.5">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#3e315c] bg-[#1a1329]">
                      <Snowflake size={13} className="text-[#60a5fa]" />
                      <Flame size={13} className="-ml-0.5 text-[#fb923c]" />
                    </span>
                    <div className="min-w-0">
                      <div className="truncate text-xs font-bold text-white">Teams Mode</div>
                      <div className="truncate text-[10.5px] text-[#9489b3]">
                        {lobby.settings.teamsMode
                          ? 'Request any free player · Accept to pair · $0 rent'
                          : 'Host must turn on Teams Mode to form teams'}
                      </div>
                    </div>
                  </div>
                  {isOwner ? (
                    <button
                      type="button"
                      role="switch"
                      aria-checked={lobby.settings.teamsMode}
                      aria-label="Teams Mode"
                      onClick={() => {
                        const nextOn = !lobby.settings.teamsMode;
                        const updated: LobbyState = {
                          ...lobby,
                          settings: { ...lobby.settings, teamsMode: nextOn },
                        };
                        broadcastLobby(nextOn ? updated : clearTeamState(updated));
                      }}
                      className={`relative inline-flex h-[24px] w-[44px] shrink-0 cursor-pointer items-center rounded-full border transition-colors ${
                        lobby.settings.teamsMode
                          ? 'border-[#7d62ff] bg-[#6b4eff]'
                          : 'border-[#3a2f56] bg-[#362c4f]'
                      }`}
                    >
                      <span
                        className={`inline-block h-[16px] w-[16px] rounded-full bg-white shadow-sm transition-transform ${
                          lobby.settings.teamsMode ? 'translate-x-[23px]' : 'translate-x-[3px]'
                        }`}
                      />
                    </button>
                  ) : (
                    <span
                      className={`rounded-md px-2 py-0.5 text-[10.5px] font-bold ${
                        lobby.settings.teamsMode
                          ? 'bg-[#6b4eff]/30 text-[#d8cfff]'
                          : 'bg-[#1a1329] text-[#9489b3]'
                      }`}
                    >
                      {lobby.settings.teamsMode ? 'On' : 'Off'}
                    </span>
                  )}
                </div>

                {/* Incoming Team Requests Banner */}
                {lobby.settings.teamsMode && incomingTeamRequests.length > 0 && (
                  <div className="space-y-1.5">
                    {incomingTeamRequests.map((req) => {
                      const sender = lobby.seats.find((s) => s.userId === req.fromId);
                      if (!sender) return null;
                      return (
                        <div
                          key={req.id}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#7c5cff]/55 bg-[#281c47] px-3 py-2 shadow-lg"
                        >
                          <div className="flex min-w-0 items-center gap-2">
                            <F4TAvatar
                              userId={sender.userId}
                              isBot={sender.isBot}
                              color={sender.color}
                              skin={sender.skin}
                              label="P"
                              size={26}
                              inFree4Talk={inFree4Talk}
                            />
                            <div className="flex min-w-0 flex-col">
                              <F4TName
                                userId={sender.userId}
                                isBot={sender.isBot}
                                fallbackName={`Player ${sender.seatIndex + 1}`}
                                inFree4Talk={inFree4Talk}
                                width={140}
                                height={16}
                                fontSize={12.5}
                                fontWeight={700}
                                color="#f5f2ff"
                              />
                              <span className="text-[10.5px] font-semibold text-[#c4b5fd]">
                                wants to team up with you
                              </span>
                            </div>
                          </div>
                          <div className="flex shrink-0 items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleTeamAccept(req.id)}
                              className="inline-flex min-h-[30px] items-center gap-1 rounded-lg bg-[#10b981] px-2.5 text-[11px] font-bold text-[#052e16] transition hover:brightness-110"
                            >
                              <Check size={12} strokeWidth={2.8} />
                              Accept
                            </button>
                            <button
                              type="button"
                              onClick={() => handleTeamReject(req.id)}
                              className="inline-flex min-h-[30px] items-center gap-1 rounded-lg border border-[#ef4444]/45 bg-[#ef4444]/15 px-2.5 text-[11px] font-bold text-[#fecaca] transition hover:bg-[#ef4444]/30"
                            >
                              <X size={12} strokeWidth={2.6} />
                              Reject
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Scrollable Seats & Spectators */}
              <div className="scroll-thin min-h-0 flex-1 overflow-y-auto pt-2.5 pb-2.5 [@media(max-height:520px)]:py-2">
                {/* Seated Players */}
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 [@media(max-height:520px)]:gap-1.5">
                  {Array.from({ length: lobby.maxPlayers }).map((_, seatIdx) => {
                    const seated = lobby.seats.find((s) => s.seatIndex === seatIdx);
                    const mySeated = amSeatedInLobby;
                    const seatTeamInfo =
                      seated && lobby.settings.teamsMode
                        ? getPlayerTeamInfo(lobby, seated.userId)
                        : null;
                    const seatTeam = seatTeamInfo?.teamId;
                    const teamMeta = seatTeam ? TEAM_META[seatTeam] : null;
                    const teamBorderClass = teamMeta ? teamMeta.borderClass : 'border-[#34274f]';
                    const teamBadge = teamMeta && seatTeam ? (
                      <span
                        className={`inline-flex h-5 shrink-0 items-center gap-0.5 rounded px-1.5 text-[9.5px] font-extrabold tracking-wide uppercase ${teamMeta.badgeClass}`}
                        title={`${teamMeta.label} Team`}
                      >
                        {renderTeamGlyph(seatTeam, 10)}
                        {teamMeta.shortLabel}
                      </span>
                    ) : null;
                    const outgoingReq =
                      seated && lobby.settings.teamsMode
                        ? allTeamRequests.find((r) => r.fromId === myId && r.toId === seated.userId)
                        : undefined;
                    const incomingReq =
                      seated && lobby.settings.teamsMode
                        ? allTeamRequests.find((r) => r.fromId === seated.userId && r.toId === myId)
                        : undefined;
                    const canRequestThisSeat = Boolean(
                      seated &&
                        lobby.settings.teamsMode &&
                        !lobby.started &&
                        mySeated &&
                        !myTeamInfo &&
                        !seatTeamInfo &&
                        seated.userId !== myId
                    );

                    return (
                      <div
                        key={seatIdx}
                        className={`flex min-h-[50px] min-w-0 items-center justify-between gap-2 rounded-xl border bg-[#221936] px-3 py-2 [@media(max-height:520px)]:min-h-[46px] [@media(max-height:520px)]:py-1.5 ${teamBorderClass}`}
                      >
                        {seated ? (
                          <>
                            <div className="flex min-w-0 flex-1 items-center gap-2">
                              <F4TAvatar
                                userId={seated.userId}
                                isBot={seated.isBot}
                                color={seated.color}
                                skin={seated.skin}
                                label={`P${seatIdx + 1}`}
                                size={28}
                                inFree4Talk={inFree4Talk}
                              />
                              <div className="flex min-w-0 flex-1 flex-wrap items-center gap-1">
                                <F4TName
                                  userId={seated.userId}
                                  isBot={seated.isBot}
                                  fallbackName={seated.isBot ? `Bot ${seatIdx + 1}` : `Player ${seatIdx + 1}`}
                                  inFree4Talk={inFree4Talk}
                                  width={lobby.settings.teamsMode ? 84 : 116}
                                  height={18}
                                  fontSize={13}
                                  fontWeight={700}
                                  color="#f5f2ff"
                                />
                                {teamBadge}
                                {lobby.settings.teamsMode && !seatTeamInfo && !canRequestThisSeat && (
                                  <span className="rounded bg-[#1a1329] px-1.5 py-0.5 text-[9px] font-bold text-[#8579a8] uppercase">
                                    Free
                                  </span>
                                )}
                              </div>
                            </div>
                            <div className="flex shrink-0 items-center gap-1">
                              {lobby.settings.teamsMode &&
                                seated.userId === myId &&
                                seatTeamInfo && (
                                  <button
                                    type="button"
                                    onClick={handleTeamLeave}
                                    className="inline-flex h-7 items-center gap-1 rounded-md border border-[#4a3b6e] bg-[#2a1f45] px-2 text-[10px] font-bold text-[#d8cfff] transition hover:border-[#ef4444]/50 hover:text-[#fecaca]"
                                    title="Leave current team"
                                  >
                                    Leave
                                  </button>
                                )}
                              {canRequestThisSeat && incomingReq && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => handleTeamAccept(incomingReq.id)}
                                    className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-[#10b981] text-[#052e16] transition hover:brightness-110"
                                    title="Accept team request"
                                    aria-label="Accept team request"
                                  >
                                    <Check size={13} strokeWidth={2.8} />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleTeamReject(incomingReq.id)}
                                    className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-[#ef4444]/45 bg-[#ef4444]/15 text-[#fecaca] transition hover:bg-[#ef4444]/30"
                                    title="Reject team request"
                                    aria-label="Reject team request"
                                  >
                                    <X size={13} strokeWidth={2.6} />
                                  </button>
                                </>
                              )}
                              {canRequestThisSeat && !incomingReq && outgoingReq && (
                                <button
                                  type="button"
                                  onClick={() => handleTeamReject(outgoingReq.id)}
                                  className="inline-flex h-7 items-center gap-1 rounded-md border border-[#facc15]/40 bg-[#facc15]/12 px-2 text-[10px] font-bold text-[#fde047] transition hover:border-[#ef4444]/50 hover:text-[#fecaca]"
                                  title="Cancel team request"
                                >
                                  Pending
                                </button>
                              )}
                              {canRequestThisSeat && !incomingReq && !outgoingReq && (
                                <button
                                  type="button"
                                  onClick={() => handleTeamSend(seated.userId)}
                                  className="inline-flex h-7 items-center gap-1 rounded-md border border-[#7c5cff]/55 bg-[#6b4eff]/25 px-2 text-[10px] font-bold text-[#e6e0ff] transition hover:bg-[#6b4eff]/45"
                                  title="Send team request"
                                >
                                  <UserPlus size={11} />
                                  Team
                                </button>
                              )}
                              {seated.userId === lobby.hostId ? (
                                <span
                                  className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-[#eab308]/55 bg-[#eab308]/15 text-[#facc15]"
                                  title="Host"
                                  aria-label="Host"
                                >
                                  <Crown size={13} />
                                </span>
                              ) : isOwner && seated.userId !== myId ? (
                                <button
                                  type="button"
                                  onClick={() => handleKick(seated.userId)}
                                  className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-[#ef4444]/40 bg-[#ef4444]/15 text-[#fecaca] transition hover:bg-[#ef4444]/30"
                                  title="Kick player (30s cooldown)"
                                  aria-label="Kick player"
                                >
                                  <UserMinus size={13} />
                                </button>
                              ) : null}
                            </div>
                          </>
                        ) : (
                          <div className="flex w-full min-w-0 items-center justify-between gap-2 text-xs text-[#9489b3]">
                            <div className="flex min-w-0 items-center gap-1.5">
                              <span className="truncate">
                                Seat {seatIdx + 1} · {lobby.fillWithBots ? 'Bot' : 'Open'}
                              </span>
                            </div>
                            {mySeated ? (
                              <button
                                type="button"
                                onClick={() => handleSwapSeat(seatIdx)}
                                className="min-h-[30px] shrink-0 rounded-md border border-[#45356a] bg-[#2c2144] px-2.5 text-[11px] font-bold whitespace-nowrap text-[#c4b5fd] transition hover:border-[#7c5cff]"
                              >
                                Move here
                              </button>
                            ) : (
                              lobby.fillWithBots && <Bot size={14} className="shrink-0" />
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Spectators List (Owner can kick spectators too) */}
                {lobby.spectators.length > 0 && (
                  <div className="mt-2.5 rounded-xl border border-[#2f2347] bg-[#160f25] p-2.5">
                    <div className="mb-1.5 text-[10.5px] font-bold tracking-wider text-[#9489b3] uppercase">
                      Spectators ({lobby.spectators.length})
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {lobby.spectators.map((specId) => (
                        <div
                          key={specId}
                          className="flex items-center gap-1.5 rounded-lg border border-[#34274f] bg-[#221936] px-2 py-1"
                        >
                          <F4TAvatar
                            userId={specId}
                            color="#64748b"
                            size={18}
                            inFree4Talk={inFree4Talk}
                          />
                          <F4TName
                            userId={specId}
                            fallbackName="Viewer"
                            inFree4Talk={inFree4Talk}
                            width={76}
                            height={16}
                            fontSize={12}
                            fontWeight={600}
                            color="#d1c9e6"
                          />
                          {isOwner && specId !== myId && (
                            <button
                              type="button"
                              onClick={() => handleKick(specId)}
                              className="inline-flex h-5 w-5 items-center justify-center rounded border border-[#ef4444]/40 text-[#fca5a5] hover:bg-[#ef4444]/20"
                              title="Kick spectator (30s cooldown)"
                              aria-label="Kick spectator"
                            >
                              <UserMinus size={10} />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="shrink-0 border-t border-[#2f2347] bg-[#1a1329] pt-2.5 [@media(max-height:520px)]:pt-2">
                {isOwner ? (
                  <button
                    type="button"
                    onClick={handleStartLobbyMatch}
                    className="btn-violet inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl text-sm font-bold [@media(max-height:520px)]:min-h-[40px]"
                  >
                    <Play size={16} strokeWidth={2.5} />
                    Start Match
                  </button>
                ) : (
                  <div className="flex min-h-[44px] w-full items-center justify-center rounded-xl border border-[#34274f] bg-[#221936] text-xs font-semibold text-[#9489b3] [@media(max-height:520px)]:min-h-[40px]">
                    Waiting for host to start…
                  </div>
                )}
              </div>
            </div>
          </div>
        );
      })()}

      {/* ========== ACTIVE GAME SCREEN ========== */}
      {screen === 'GAME' && game && (() => {
        const utilityButtons = (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setShowRules(true)}
              className="inline-flex h-7 items-center gap-1 rounded-md border border-[#34274f] bg-[#1e1630] px-2 text-[11px] font-semibold text-[#c5bde0] hover:text-white"
            >
              <BookOpen size={12} />
              <span className="hidden sm:inline">Rules</span>
            </button>
            <button
              type="button"
              onClick={() => setShowSoundStudio(true)}
              className="inline-flex h-7 items-center gap-1 rounded-md border border-[#4a3973] bg-[#241a3a] px-2 text-[11px] font-semibold text-[#d3c8ff] hover:border-[#8a65eb] hover:text-white"
              aria-label="Open Sound Studio"
            >
              <SlidersHorizontal size={12} />
              <span className="hidden sm:inline">Sounds</span>
            </button>
            <button
              type="button"
              onClick={toggleSound}
              className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-[#34274f] bg-[#1e1630] text-[#c5bde0] hover:text-white"
              aria-label={muted ? 'Unmute' : 'Mute'}
            >
              {muted ? <VolumeX size={13} /> : <Volume2 size={13} />}
            </button>
            <button
              type="button"
              onClick={handleLeaveToTitle}
              className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-[#34274f] bg-[#1e1630] text-[#c5bde0] hover:text-white"
              aria-label="Leave game"
            >
              <LogOut size={13} />
            </button>
          </div>
        );

        const compactUtilityButtons = (
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setShowRules(true)}
              className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-[#34274f] bg-[#1e1630] text-[#c5bde0] hover:text-white"
              aria-label="Rules"
              title="Rules"
            >
              <BookOpen size={12} />
            </button>
            <button
              type="button"
              onClick={() => setShowSoundStudio(true)}
              className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-[#4a3973] bg-[#241a3a] text-[#d3c8ff] hover:border-[#8a65eb] hover:text-white"
              aria-label="Open Sound Studio"
              title="Sounds"
            >
              <SlidersHorizontal size={12} />
            </button>
            <button
              type="button"
              onClick={toggleSound}
              className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-[#34274f] bg-[#1e1630] text-[#c5bde0] hover:text-white"
              aria-label={muted ? 'Unmute' : 'Mute'}
              title={muted ? 'Unmute' : 'Mute'}
            >
              {muted ? <VolumeX size={13} /> : <Volume2 size={13} />}
            </button>
            <button
              type="button"
              onClick={handleLeaveToTitle}
              className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-[#34274f] bg-[#1e1630] text-[#c5bde0] hover:text-white"
              aria-label="Leave game"
              title="Leave game"
            >
              <LogOut size={13} />
            </button>
          </div>
        );

        return (
        <div className="flex h-full min-h-0 flex-col">
          {/* Mobile/tablet-portrait-only slim utility icon bar (NO logo/title/vacation pot) */}
          <div className={`game-utility-bar-mobile shrink-0 ${inFree4Talk ? 'mt-3' : ''}`}>
            {utilityButtons}
          </div>

          {/* Main Game Area: Large Square Board + Desktop/Tablet-Landscape Right Sidebar (OR 3-column phone-landscape rails) */}
          <main className="game-layout relative flex min-h-0 flex-1 overflow-hidden">
            {/* Square Dark Board + Board-Centered Popups */}
            <div className="game-board-stage relative flex min-h-0 flex-1 items-center justify-center overflow-hidden [container-type:size]">
              <BoardView
                game={game}
                myId={myId}
                inFree4Talk={inFree4Talk}
                onSelectSpace={(idx) => setSelectedSpace(idx)}
                onAction={dispatchAction}
                isSpectator={isSpectator}
                dimCenter={showTradeModal}
                highlightedPlayerId={highlightedPlayerId}
              />

              {selectedSpace !== null && (
                <PropertyModal
                  spaceIndex={selectedSpace}
                  game={game}
                  myId={myId}
                  inFree4Talk={inFree4Talk}
                  isSpectator={isSpectator}
                  onAction={dispatchAction}
                  onClose={() => setSelectedSpace(null)}
                />
              )}

              {game.phase === 'AUCTION' && game.auction && (
                <AuctionModal
                  game={game}
                  myId={myId}
                  inFree4Talk={inFree4Talk}
                  isSpectator={isSpectator}
                  onAction={dispatchAction}
                />
              )}

              {showTradeModal && !isSpectator && (
                <TradeModal
                  game={game}
                  myId={myId}
                  inFree4Talk={inFree4Talk}
                  onAction={dispatchAction}
                  onClose={() => setShowTradeModal(false)}
                />
              )}

              {game.tradeOffer &&
                !isSpectator &&
                !showTradeModal &&
                (game.tradeOffer.toId === myId || game.tradeOffer.fromId === myId) &&
                dismissedTradeId !== game.tradeOffer.id && (
                  <IncomingTradeBanner
                    offer={game.tradeOffer}
                    game={game}
                    myId={myId}
                    inFree4Talk={inFree4Talk}
                    onAction={dispatchAction}
                    onClose={() => setDismissedTradeId(game.tradeOffer!.id)}
                    onNegotiate={() => setShowTradeModal(true)}
                  />
                )}
            </div>

            {/* MOBILE & TABLET CONTROLS (NO right sidebar! Hidden on desktop >=1100px & >520px tall) */}
            <div className="game-mobile-chrome shrink-0">
              {/* PORTRAIT / NORMAL-HEIGHT: Floating Round Buttons + Center Timer + Expandable Bottom Sheet */}
              <div className="game-portrait-controls relative flex-col">
                {/* Floating Trades Popover (overlays cleanly without resizing/shifting the board) */}
                {mobileTradesOpen && (
                  <>
                    <button
                      type="button"
                      className="fixed inset-0 z-30 bg-[#090512]/38"
                      aria-label="Close trades menu"
                      onClick={() => setMobileTradesOpen(false)}
                    />
                    <div className="animate-sheet-up absolute inset-x-3 bottom-full z-40 mx-auto mb-2 max-w-[520px] overflow-hidden rounded-2xl border border-[#3e315c] bg-[#1e1532]/98 shadow-[0_18px_46px_rgba(0,0,0,0.75)]">
                      <div className="flex items-center justify-between px-4 py-3">
                        <span className="text-sm font-bold text-[#d9d1f0]">Trades</span>
                        {!isSpectator && myPlayer && !myPlayer.bankrupt && game.phase !== 'AUCTION' && (
                          <button
                            type="button"
                            onClick={() => {
                              setMobileTradesOpen(false);
                              setShowTradeModal(true);
                            }}
                            className="btn-violet inline-flex min-h-[34px] items-center gap-1.5 rounded-lg px-3.5 text-xs font-bold"
                          >
                            <Plus size={14} strokeWidth={2.6} />
                            Create
                          </button>
                        )}
                      </div>
                      {game.tradeOffer ? (() => {
                        const tf = getPlayerById(game, game.tradeOffer.fromId);
                        const tt = getPlayerById(game, game.tradeOffer.toId);
                        if (!tf || !tt) return null;
                        return (
                          <button
                            type="button"
                            onClick={() => {
                              setMobileTradesOpen(false);
                              setDismissedTradeId(null);
                            }}
                            className="flex w-full items-center justify-center gap-2 border-t border-[#31254c] bg-[#241b3a] px-4 py-2.5 text-xs font-bold text-[#f0ebff] hover:bg-[#2d2248]"
                          >
                            <span className="flex min-w-0 items-center gap-1">
                              <F4TAvatar userId={tf.id} isBot={tf.isBot} color={tf.color} skin={tf.skin} label={tf.name} size={16} inFree4Talk={inFree4Talk} />
                              <F4TName userId={tf.id} isBot={tf.isBot} fallbackName={tf.name} inFree4Talk={inFree4Talk} width={88} height={16} fontSize={12} fontWeight={700} color="#e6e0f7" />
                            </span>
                            <span className="text-[#a78bfa]">↔</span>
                            <span className="flex min-w-0 items-center gap-1">
                              <F4TAvatar userId={tt.id} isBot={tt.isBot} color={tt.color} skin={tt.skin} label={tt.name} size={16} inFree4Talk={inFree4Talk} />
                              <F4TName userId={tt.id} isBot={tt.isBot} fallbackName={tt.name} inFree4Talk={inFree4Talk} width={88} height={16} fontSize={12} fontWeight={700} color="#e6e0f7" />
                            </span>
                          </button>
                        );
                      })() : (
                        <div className="border-t border-[#2f2349] px-4 py-2.5 text-center text-[11.5px] text-[#9489b3]">
                          No active trades right now.
                        </div>
                      )}
                    </div>
                  </>
                )}

                {/* Floating Controls Row Directly Below the Board */}
                <div className="game-portrait-controls-row relative z-40 mx-auto flex w-full max-w-[640px] items-center justify-between gap-2 px-3 pb-2.5 pt-1.5 sm:px-4">
                  {/* Left: Players & My Properties Sheet Toggle */}
                  <button
                    type="button"
                    onClick={() => {
                      setMobileTradesOpen(false);
                      setMobileSheetOpen((v) => !v);
                    }}
                    className={`relative inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border shadow-[0_8px_22px_rgba(0,0,0,0.45)] transition active:scale-95 sm:h-12 sm:w-12 ${
                      mobileSheetOpen
                        ? 'border-[#8e75ff] bg-[#302350] text-white'
                        : 'border-[#5a468c] bg-[#6b4eff] text-white hover:brightness-110'
                    }`}
                    aria-label="Players and properties"
                    title="Players & properties"
                  >
                    {mobileSheetOpen ? <X size={20} strokeWidth={2.5} /> : <Users size={20} strokeWidth={2.2} />}
                    {!mobileSheetOpen && myOwnedSpaces.length > 0 && (
                      <span className="tabular-nums absolute -top-1 -right-1 flex h-5 min-w-[20px] items-center justify-center rounded-full border border-[#140e21] bg-[#34d399] px-1 text-[10px] font-black text-[#0f172a]">
                        {myOwnedSpaces.length}
                      </span>
                    )}
                  </button>

                  {/* Center: Turn Timer Ring */}
                  <div className="flex min-w-0 flex-1 items-center justify-center">
                    {game.phase !== 'GAME_OVER' && currentPlayer && !currentPlayer.isBot && (
                      <TurnTimerPill
                        deadline={game.turnDeadline}
                        isMyTurn={!isSpectator && currentPlayer.id === myId && !currentPlayer.bankrupt}
                        isSpectator={isSpectator}
                        turnTimeExtended={Boolean(game.turnTimeExtended)}
                        targetId={currentPlayer.id}
                        targetName={currentPlayer.name}
                        onAction={dispatchAction}
                        floating
                      />
                    )}
                  </div>

                  {/* Right: Trades Popover Button */}
                  <button
                    type="button"
                    onClick={() => {
                      setMobileSheetOpen(false);
                      setMobileTradesOpen((v) => !v);
                    }}
                    className={`relative inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border shadow-[0_8px_22px_rgba(0,0,0,0.45)] transition active:scale-95 sm:h-12 sm:w-12 ${
                      mobileTradesOpen
                        ? 'border-[#5a468c] bg-[#2a1f45] text-white'
                        : 'border-[#5a468c] bg-[#6b4eff] text-white hover:brightness-110'
                    }`}
                    aria-label={mobileTradesOpen ? 'Close trades' : 'Trades'}
                    title="Trades"
                  >
                    {mobileTradesOpen ? (
                      <X size={20} strokeWidth={2.5} />
                    ) : (
                      <Handshake size={21} strokeWidth={2.1} />
                    )}
                    {!mobileTradesOpen && game.tradeOffer && (
                      <span className="absolute top-0.5 right-0.5 h-3 w-3 rounded-full border-2 border-[#1a1329] bg-[#facc15]" />
                    )}
                  </button>
                </div>

                {/* Docked Collapsed Bottom Sheet (Action Button + Horizontal Player Chips) */}
                <div
                  className={`game-portrait-sheet relative z-20 rounded-t-2xl border-t border-[#3b2d59] bg-[#1a1329]/98 px-3 pt-1.5 shadow-[0_-10px_32px_rgba(0,0,0,0.5)] ${
                    inFree4Talk ? 'pb-[max(22px,env(safe-area-inset-bottom))]' : 'pb-[max(10px,env(safe-area-inset-bottom))]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setMobileTradesOpen(false);
                      setMobileSheetOpen(true);
                    }}
                    onTouchStart={(e) => {
                      sheetTouchStartYRef.current = e.touches[0]?.clientY ?? null;
                    }}
                    onTouchEnd={(e) => {
                      const startY = sheetTouchStartYRef.current;
                      const endY = e.changedTouches[0]?.clientY ?? null;
                      sheetTouchStartYRef.current = null;
                      if (startY !== null && endY !== null && startY - endY > 24) {
                        setMobileTradesOpen(false);
                        setMobileSheetOpen(true);
                      }
                    }}
                    className="mx-auto mb-2 flex h-4 w-full max-w-[140px] items-center justify-center"
                    aria-label="Open players and properties sheet"
                  >
                    <span className="h-1 w-11 rounded-full bg-[#756896]" />
                  </button>

                  <div className="mx-auto w-full max-w-[460px]">
                    <TurnActionControls
                      game={game}
                      myId={myId}
                      inFree4Talk={inFree4Talk}
                      isSpectator={isSpectator}
                      onAction={dispatchAction}
                      sheetMode
                    />
                  </div>

                  {/* Compact Player Chips Strip */}
                  <div
                    className={`scroll-thin mt-2 flex items-center gap-1 pb-0.5 sm:mt-2.5 sm:gap-1.5 sm:justify-center ${
                      game.players.length <= 4 ? 'justify-between overflow-x-hidden' : 'overflow-x-auto'
                    }`}
                  >
                    {game.players.map((p) => {
                      const isTurn = currentPlayer?.id === p.id && !p.bankrupt;
                      const isHighlighted = highlightedPlayerId === p.id;
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() =>
                            setHighlightedPlayerId((cur) => (cur === p.id ? null : p.id))
                          }
                          style={
                            isTurn || isHighlighted
                              ? { borderColor: p.color, backgroundColor: `${p.color}22` }
                              : undefined
                          }
                          className={`flex items-center justify-center gap-1 rounded-full border px-1.5 py-1 text-left transition sm:gap-1.5 sm:px-2 ${
                            game.players.length <= 4 ? 'min-w-0 flex-1 sm:flex-none' : 'shrink-0'
                          } ${
                            isTurn || isHighlighted
                              ? 'shadow-[0_0_12px_rgba(107,78,255,0.22)]'
                              : 'border-[#33274e] bg-[#211834] hover:border-[#4e3e75]'
                          } ${p.bankrupt ? 'opacity-40' : ''}`}
                          title={p.name}
                        >
                          <div className="relative shrink-0">
                            <F4TAvatar
                              userId={p.id}
                              isBot={p.isBot}
                              color={p.color}
                              skin={p.skin}
                              label={p.name}
                              size={20}
                              inFree4Talk={inFree4Talk}
                            />
                            {game.settings.teamsMode && p.team && (
                              <span
                                className={`absolute -right-0.5 -bottom-0.5 flex h-3 w-3 items-center justify-center rounded-full border border-[#1a1329] ${TEAM_META[p.team].chipClass}`}
                              >
                                {renderTeamGlyph(p.team, 7)}
                              </span>
                            )}
                          </div>
                          <span className="tabular-nums truncate text-[10.5px] font-extrabold text-white sm:text-[12px]">
                            {p.bankrupt ? 'Out' : `$${p.cash}`}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* PHONE LANDSCAPE LEFT RAIL (<=520px tall): Timer + Players button, ZERO board overlap */}
              <div className="game-landscape-rail-left">
                {game.phase !== 'GAME_OVER' && currentPlayer && !currentPlayer.isBot && (
                  <TurnTimerPill
                    deadline={game.turnDeadline}
                    isMyTurn={!isSpectator && currentPlayer.id === myId && !currentPlayer.bankrupt}
                    isSpectator={isSpectator}
                    turnTimeExtended={Boolean(game.turnTimeExtended)}
                    targetId={currentPlayer.id}
                    targetName={currentPlayer.name}
                    onAction={dispatchAction}
                    floating
                  />
                )}
                <button
                  type="button"
                  onClick={() => {
                    setMobileTradesOpen(false);
                    setMobileSheetOpen(true);
                  }}
                  className="relative inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-full border border-[#5a468c] bg-[#6b4eff] px-2.5 text-xs font-bold text-white shadow-lg"
                >
                  <Users size={15} className="shrink-0" />
                  <span className="truncate">Players</span>
                  {myOwnedSpaces.length > 0 && (
                    <span className="tabular-nums shrink-0 rounded-full bg-[#34d399] px-1.5 py-0.5 text-[10px] font-black text-[#0f172a]">
                      {myOwnedSpaces.length}
                    </span>
                  )}
                </button>
              </div>

              {/* PHONE LANDSCAPE RIGHT RAIL (<=520px tall): Icon utility row + Turn action + Trade button, ZERO board overlap */}
              <div className="game-landscape-rail-right">
                <div className="game-landscape-utility w-full justify-end">
                  {compactUtilityButtons}
                </div>
                <div className="flex w-full flex-col items-end gap-2">
                  <div className="w-full rounded-xl border border-[#3a2d57] bg-[#1a1329]/95 p-1.5 shadow-xl">
                    <TurnActionControls
                      game={game}
                      myId={myId}
                      inFree4Talk={inFree4Talk}
                      isSpectator={isSpectator}
                      onAction={dispatchAction}
                      sheetMode
                      compact
                    />
                  </div>
                  <button
                    type="button"
                    disabled={game.phase === 'AUCTION' || isSpectator}
                    onClick={() => setShowTradeModal(true)}
                    className="inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-full border border-[#5a468c] bg-[#2a1f45] px-3 text-xs font-bold text-[#e6e0ff] shadow-lg disabled:opacity-40"
                  >
                    <Handshake size={15} />
                    <span>Trade</span>
                    {game.tradeOffer && <span className="h-2 w-2 rounded-full bg-[#facc15]" />}
                  </button>
                </div>
              </div>

              {/* EXPANDED BOTTOM SHEET OVERLAY (Players Roster + Bankrupt + My Properties) */}
              {mobileSheetOpen && (
                <div className="fixed inset-0 z-50 flex flex-col justify-end bg-[#090512]/70 backdrop-blur-[1.5px]">
                  <button
                    type="button"
                    className="flex-1"
                    aria-label="Close sheet"
                    onClick={() => setMobileSheetOpen(false)}
                  />
                  <div className="animate-sheet-up flex max-h-[82dvh] w-full flex-col overflow-hidden rounded-t-3xl border-t border-[#443568] bg-[#171026] shadow-[0_-20px_60px_rgba(0,0,0,0.75)]">
                    {/* Sheet Header + Drag Handle + Current Turn Action */}
                    <div
                      className="shrink-0 border-b border-[#2b2045] px-4 pt-2 pb-3"
                      onTouchStart={(e) => {
                        sheetTouchStartYRef.current = e.touches[0]?.clientY ?? null;
                      }}
                      onTouchEnd={(e) => {
                        const startY = sheetTouchStartYRef.current;
                        const endY = e.changedTouches[0]?.clientY ?? null;
                        sheetTouchStartYRef.current = null;
                        if (startY !== null && endY !== null && endY - startY > 36) {
                          setMobileSheetOpen(false);
                        }
                      }}
                    >
                      <div className="relative mb-2 flex h-7 items-center justify-center">
                        <button
                          type="button"
                          onClick={() => setMobileSheetOpen(false)}
                          className="flex h-6 w-20 items-center justify-center"
                          aria-label="Collapse sheet"
                        >
                          <span className="h-1 w-11 rounded-full bg-[#756896]" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setMobileSheetOpen(false)}
                          className="absolute top-1/2 right-0 inline-flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full border border-[#3f3160] bg-[#241b38] text-[#c5bde0] hover:text-white"
                          aria-label="Close"
                        >
                          <X size={14} />
                        </button>
                      </div>
                      <div className="mx-auto max-w-[420px]">
                        <TurnActionControls
                          game={game}
                          myId={myId}
                          inFree4Talk={inFree4Talk}
                          isSpectator={isSpectator}
                          onAction={dispatchAction}
                          sheetMode
                        />
                      </div>
                    </div>

                    {/* Scrollable Sheet Body */}
                    <div className="scroll-thin flex-1 space-y-3 overflow-y-auto px-4 pt-3 pb-[max(18px,env(safe-area-inset-bottom))]">
                      {/* Players Roster Card */}
                      <div className="mx-auto max-w-[520px] rounded-xl border border-[#2f2449] bg-[#1f1632] p-2 shadow-xl">
                        <div className="space-y-1">
                          {game.players.map((p) => {
                            const isTurn = currentPlayer?.id === p.id && !p.bankrupt;
                            const isMe = p.id === myId;
                            const isHostPlayer = p.id === lobby?.hostId;
                            return (
                              <div
                                key={p.id}
                                className={`relative flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 ${
                                  isTurn ? 'bg-[#2c2146]' : ''
                                } ${p.bankrupt ? 'opacity-35' : ''}`}
                              >
                                {isTurn && (
                                  <span
                                    className="absolute top-1.5 bottom-1.5 left-0 w-[3px] rounded-full"
                                    style={{ backgroundColor: p.color }}
                                  />
                                )}
                                <div className="flex min-w-0 items-center gap-2.5">
                                  <F4TAvatar userId={p.id} isBot={p.isBot} color={p.color} skin={p.skin} label={p.name} size={28} inFree4Talk={inFree4Talk} />
                                  <div className="flex min-w-0 items-center gap-1.5">
                                    {game.settings.teamsMode && p.team && (
                                      <span
                                        className={`inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${TEAM_META[p.team].badgeClass}`}
                                        title={`${TEAM_META[p.team].label} Team`}
                                      >
                                        {renderTeamGlyph(p.team, 10)}
                                      </span>
                                    )}
                                    <F4TName userId={p.id} isBot={p.isBot} fallbackName={p.name} inFree4Talk={inFree4Talk} width={120} height={18} fontSize={13} fontWeight={isTurn ? 700 : 600} color={p.bankrupt ? '#9489b3' : '#f5f2ff'} />
                                    {isMe && (
                                      <button
                                        type="button"
                                        onClick={handleLeaveToTitle}
                                        className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded border border-[#46366c] text-[#9e93bd] hover:text-white"
                                        title="Leave room"
                                        aria-label="Leave room"
                                      >
                                        <LogOut size={11} />
                                      </button>
                                    )}
                                    {isHostPlayer && <Crown size={13} className="shrink-0 text-[#eab308]" aria-label="Host" />}
                                    {p.isBot && <Bot size={14} className="shrink-0 text-[#7d719c]" aria-label="Bot" />}
                                    {inFree4Talk && isOwner && !isMe && !p.isBot && !p.bankrupt && (
                                      <button
                                        type="button"
                                        onClick={() => handleKick(p.id)}
                                        className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded border border-[#ef4444]/40 text-[#fca5a5] hover:bg-[#ef4444]/20"
                                        title="Kick player (30s cooldown)"
                                      >
                                        <UserMinus size={11} />
                                      </button>
                                    )}
                                  </div>
                                </div>
                                <div className="flex shrink-0 flex-col items-end leading-tight">
                                  <span className="tabular-nums text-[13px] font-bold text-[#f5f2ff]">
                                    {p.bankrupt ? 'Out' : `$${p.cash}`}
                                  </span>
                                  {!p.bankrupt && cashDeltas[p.id] && (
                                    <span
                                      key={cashDeltas[p.id].key}
                                      className={`animate-cash-delta tabular-nums text-[10.5px] font-bold ${
                                        cashDeltas[p.id].amount >= 0 ? 'text-[#4ade80]' : 'text-[#f87171]'
                                      }`}
                                    >
                                      {cashDeltas[p.id].amount >= 0
                                        ? `+${cashDeltas[p.id].amount}`
                                        : cashDeltas[p.id].amount}
                                    </span>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      {/* Bankrupt + Create Trade quick row */}
                      {!isSpectator && myPlayer && !myPlayer.bankrupt && (
                        <div className="mx-auto flex max-w-[520px] items-center justify-between gap-2">
                          <button
                            type="button"
                            disabled={game.phase === 'AUCTION'}
                            onClick={() => {
                              setMobileSheetOpen(false);
                              setShowTradeModal(true);
                            }}
                            className="btn-violet inline-flex min-h-[34px] items-center gap-1.5 rounded-lg px-3.5 text-xs font-bold disabled:opacity-40"
                          >
                            <Handshake size={14} />
                            Create trade
                          </button>
                          {!confirmResign ? (
                            <button
                              type="button"
                              onClick={() => setConfirmResign(true)}
                              className="btn-coral inline-flex min-h-[34px] items-center gap-1.5 rounded-lg px-3.5 text-xs font-bold"
                            >
                              <Play size={10} fill="currentColor" strokeWidth={0} />
                              Bankrupt
                            </button>
                          ) : (
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => {
                                  setConfirmResign(false);
                                  setMobileSheetOpen(false);
                                  dispatchAction({ type: 'DECLARE_BANKRUPTCY' });
                                }}
                                className="btn-crimson min-h-[34px] rounded-lg px-3 text-xs font-bold"
                              >
                                Confirm
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmResign(false)}
                                className="min-h-[34px] rounded-lg border border-[#3e315c] bg-[#241b38] px-3 text-xs font-bold text-[#d1c9e6]"
                              >
                                Cancel
                              </button>
                            </div>
                          )}
                        </div>
                      )}

                      {/* My Properties Card */}
                      <div className="mx-auto max-w-[520px] overflow-hidden rounded-xl border border-[#2f2449] bg-[#1f1632] shadow-xl">
                        <div className="border-b border-[#2c2144] px-4 py-2.5 text-center text-[13px] font-semibold text-[#c5bde0]">
                          My properties ({myOwnedSpaces.length})
                        </div>
                        <div className="px-2 py-1.5">
                          {!propTipDismissed && myOwnedSpaces.length > 0 && (
                            <div className="mb-2 flex flex-col items-center gap-2 rounded-lg border border-[#3a2d57] bg-[#251b3b] px-3 py-2.5 text-center">
                              <div className="flex items-center gap-1.5 text-[11px] leading-snug text-[#a99fc7]">
                                <Info size={13} className="shrink-0 text-[#9c91bd]" />
                                <span>Tap a property to upgrade, downgrade or sell it.</span>
                              </div>
                              <button
                                type="button"
                                onClick={() => {
                                  setPropTipDismissed(true);
                                  try {
                                    window.localStorage.setItem('monopoly_prop_tip_dismissed', '1');
                                  } catch {
                                    // ignore storage errors
                                  }
                                }}
                                className="inline-flex items-center gap-1 rounded-md border border-[#46376a] bg-[#2e2349] px-2.5 py-1 text-[11px] font-bold text-[#e6e0ff]"
                              >
                                <Check size={12} strokeWidth={2.6} />
                                Got it
                              </button>
                            </div>
                          )}

                          {myOwnedSpaces.length === 0 ? (
                            <div className="py-5 text-center text-xs text-[#6f648e]">
                              Tap any tile on the board to view rents
                            </div>
                          ) : (
                            myOwnedSpaces.map((s) => {
                              const prop = game.properties[s.index];
                              return (
                                <button
                                  key={s.index}
                                  type="button"
                                  onClick={() => {
                                    setMobileSheetOpen(false);
                                    setSelectedSpace(s.index);
                                  }}
                                  className="flex w-full items-center justify-between gap-2 border-b border-[#2c2144] px-2.5 py-2.5 text-left text-[13px] font-semibold text-[#ede8fc] last:border-b-0 hover:bg-[#2a1f42]"
                                >
                                  <span className="flex min-w-0 items-center gap-2.5">
                                    {renderMiniDeedIcon(s, isWorldMap)}
                                    <span className="truncate">{s.name}</span>
                                  </span>
                                  <span className="tabular-nums flex shrink-0 items-center gap-1 text-[12px] font-bold text-[#b8aed6]">
                                    {prop.mortgaged ? (
                                      <HandCoins size={15} className="text-[#9e94bc]" strokeWidth={2.1} />
                                    ) : prop.houses === 5 ? (
                                      <Building2 size={15} className="text-[#b8aed6]" strokeWidth={2.1} />
                                    ) : prop.houses === 1 ? (
                                      <Home size={14} className="text-[#b8aed6]" strokeWidth={2.2} />
                                    ) : prop.houses > 1 ? (
                                      <span className="inline-flex items-center gap-1">
                                        <Home size={14} className="text-[#b8aed6]" strokeWidth={2.2} />
                                        <span className="text-[11px] font-extrabold text-[#c4b5fd]">
                                          × {prop.houses}
                                        </span>
                                      </span>
                                    ) : null}
                                  </span>
                                </button>
                              );
                            })
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* DESKTOP RIGHT SIDEBAR (ONLY >=1100px wide AND >520px tall) */}
            <aside className="game-sidebar-desktop flex-col gap-2 overflow-hidden py-1.5">
              {/* 0. Utility buttons cleanly seated inside the desktop sidebar top */}
              <div className="flex shrink-0 items-center justify-end">
                {utilityButtons}
              </div>

              {/* 1. PLAYERS ROSTER CARD */}
              <div className="rounded-xl border border-[#2f2449] bg-[#1c142d] p-2 shadow-xl">
                <div className="space-y-1">
                  {game.players.map((p) => {
                    const isTurn = currentPlayer?.id === p.id && !p.bankrupt;
                    const isMe = p.id === myId;
                    const isHostPlayer = p.id === lobby?.hostId;
                    const ownedCount = Object.values(game.properties).filter((pr) => pr.ownerId === p.id).length;
                    const isHighlighted = highlightedPlayerId === p.id;
                    return (
                      <div
                        key={p.id}
                        onMouseEnter={() => setHighlightedPlayerId(p.id)}
                        onMouseLeave={() => setHighlightedPlayerId(null)}
                        className={`relative flex cursor-default items-center justify-between gap-2 rounded-lg px-2.5 py-2 transition-colors duration-150 ${
                          isTurn ? 'bg-[#2a2042]' : isHighlighted ? 'bg-[#271d3d]' : 'hover:bg-[#241b38]/60'
                        } ${p.bankrupt ? 'opacity-35' : ''}`}
                      >
                        {/* Active Turn Left Accent Bar */}
                        {isTurn && (
                          <span
                            className="absolute top-1.5 bottom-1.5 left-0 w-[3px] rounded-full"
                            style={{ backgroundColor: p.color }}
                          />
                        )}
                        <div className="flex min-w-0 items-center gap-2.5">
                          <F4TAvatar
                            userId={p.id}
                            isBot={p.isBot}
                            color={p.color}
                            skin={p.skin}
                            label={p.name}
                            size={28}
                            inFree4Talk={inFree4Talk}
                          />
                          <div className="flex min-w-0 items-center gap-1.5">
                            {game.settings.teamsMode && p.team && (
                              <span
                                className={`inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${TEAM_META[p.team].badgeClass}`}
                                title={`${TEAM_META[p.team].label} Team`}
                              >
                                {renderTeamGlyph(p.team, 10)}
                              </span>
                            )}
                            <F4TName
                              userId={p.id}
                              isBot={p.isBot}
                              fallbackName={p.name}
                              inFree4Talk={inFree4Talk}
                              width={game.settings.teamsMode ? 108 : 126}
                              height={18}
                              fontSize={13}
                              fontWeight={isTurn ? 700 : 600}
                              color={p.bankrupt ? '#9489b3' : '#f5f2ff'}
                            />
                            {isMe && (
                              <button
                                type="button"
                                onClick={handleLeaveToTitle}
                                className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded border border-[#46366c] text-[#9e93bd] hover:text-white"
                                title="Leave room"
                                aria-label="Leave room"
                              >
                                <LogOut size={11} />
                              </button>
                            )}
                            {isHostPlayer && (
                              <Crown
                                size={13}
                                className="shrink-0 text-[#eab308]"
                                aria-label="Host"
                              />
                            )}
                            {p.isBot && (
                              <Bot
                                size={14}
                                className="shrink-0 text-[#7d719c]"
                                aria-label="Bot"
                              />
                            )}
                            {inFree4Talk && isOwner && !isMe && !p.isBot && !p.bankrupt && (
                              <button
                                type="button"
                                onClick={() => handleKick(p.id)}
                                className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded border border-[#ef4444]/40 text-[#fca5a5] hover:bg-[#ef4444]/20"
                                title="Kick player (30s cooldown)"
                              >
                                <UserMinus size={11} />
                              </button>
                            )}
                          </div>
                        </div>

                        <div className="flex shrink-0 flex-col items-end leading-tight">
                          <span className="tabular-nums text-[13px] font-bold text-[#f5f2ff]">
                            {p.bankrupt ? 'Out' : `$${p.cash}`}
                          </span>
                          {!p.bankrupt && cashDeltas[p.id] ? (
                            <span
                              key={cashDeltas[p.id].key}
                              className={`animate-cash-delta tabular-nums text-[10.5px] font-bold ${
                                cashDeltas[p.id].amount >= 0 ? 'text-[#4ade80]' : 'text-[#f87171]'
                              }`}
                            >
                              {cashDeltas[p.id].amount >= 0
                                ? `+${cashDeltas[p.id].amount}`
                                : cashDeltas[p.id].amount}
                            </span>
                          ) : !p.bankrupt && isHighlighted && ownedCount > 0 ? (
                            <span className="tabular-nums text-[10px] font-semibold text-[#c4b5fd]">
                              {ownedCount} {ownedCount === 1 ? 'prop' : 'props'}
                            </span>
                          ) : null}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* 2. BANKRUPT BUTTON (right-aligned muted coral, matching screenshot!) */}
              {!isSpectator && myPlayer && !myPlayer.bankrupt && (
                <div className="flex justify-end">
                  {!confirmResign ? (
                    <button
                      type="button"
                      onClick={() => setConfirmResign(true)}
                      className="btn-coral inline-flex min-h-[30px] items-center gap-1.5 rounded-md px-3 text-xs font-bold"
                    >
                      <Play size={10} fill="currentColor" strokeWidth={0} />
                      Bankrupt
                    </button>
                  ) : (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setConfirmResign(false);
                          dispatchAction({ type: 'DECLARE_BANKRUPTCY' });
                        }}
                        className="btn-crimson min-h-[30px] rounded-md px-3 text-xs font-bold"
                      >
                        Confirm
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmResign(false)}
                        className="min-h-[30px] rounded-md border border-[#3e315c] bg-[#241b38] px-2.5 text-xs font-bold text-[#d1c9e6]"
                      >
                        Cancel
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* 3. TRADES CARD with + Create violet button & active trade row */}
              <div className="overflow-hidden rounded-xl border border-[#2f2449] bg-[#1c142d] shadow-lg">
                <div className="flex items-center justify-between px-4 py-2.5">
                  <span className="text-[13px] font-semibold text-[#c5bde0]">Trades</span>
                  {!isSpectator && myPlayer && !myPlayer.bankrupt && game.phase !== 'AUCTION' && (
                    <button
                      type="button"
                      onClick={() => setShowTradeModal(true)}
                      className="btn-violet inline-flex min-h-[32px] items-center gap-1 rounded-lg px-3 text-xs font-bold"
                    >
                      <Plus size={14} strokeWidth={2.6} />
                      Create
                    </button>
                  )}
                </div>
                {game.tradeOffer && (() => {
                  const tf = getPlayerById(game, game.tradeOffer.fromId);
                  const tt = getPlayerById(game, game.tradeOffer.toId);
                  if (!tf || !tt) return null;
                  return (
                    <button
                      type="button"
                      onClick={() => setDismissedTradeId(null)}
                      className="flex w-full items-center justify-center gap-2 border-t border-[#2c2144] bg-[#211836] px-3 py-2 text-[11.5px] font-bold text-[#e6e0f7] transition hover:bg-[#2a1f44]"
                    >
                      <span className="flex min-w-0 items-center gap-1">
                        <F4TAvatar
                          userId={tf.id}
                          isBot={tf.isBot}
                          color={tf.color}
                          skin={tf.skin}
                          label={tf.name}
                          size={15}
                          inFree4Talk={inFree4Talk}
                        />
                        <F4TName
                          userId={tf.id}
                          isBot={tf.isBot}
                          fallbackName={tf.name}
                          inFree4Talk={inFree4Talk}
                          width={74}
                          height={16}
                          fontSize={11.5}
                          fontWeight={700}
                          color="#e6e0f7"
                        />
                      </span>
                      <span className="text-[#9e94bc]">↔</span>
                      <span className="flex min-w-0 items-center gap-1">
                        <F4TAvatar
                          userId={tt.id}
                          isBot={tt.isBot}
                          color={tt.color}
                          skin={tt.skin}
                          label={tt.name}
                          size={15}
                          inFree4Talk={inFree4Talk}
                        />
                        <F4TName
                          userId={tt.id}
                          isBot={tt.isBot}
                          fallbackName={tt.name}
                          inFree4Talk={inFree4Talk}
                          width={74}
                          height={16}
                          fontSize={11.5}
                          fontWeight={700}
                          color="#e6e0f7"
                        />
                      </span>
                    </button>
                  );
                })()}
              </div>

              {/* 4. MY PROPERTIES (N) CARD — clean icon-only status rows */}
              <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border border-[#2f2449] bg-[#1c142d] shadow-xl">
                <div className="border-b border-[#2c2144] px-4 py-2.5 text-center text-[13px] font-semibold text-[#c5bde0]">
                  My properties ({myOwnedSpaces.length})
                </div>

                <div className="scroll-thin flex-1 overflow-y-auto px-2 py-1.5">
                  {!propTipDismissed && myOwnedSpaces.length > 0 && (
                    <div className="mb-2 flex flex-col items-center gap-2 rounded-lg border border-[#3a2d57] bg-[#221936] px-3 py-2.5 text-center">
                      <div className="flex items-center gap-1.5 text-[11px] leading-snug text-[#a99fc7]">
                        <Info size={13} className="shrink-0 text-[#9c91bd]" />
                        <span>Click on a property to upgrade, downgrade or sell it.</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setPropTipDismissed(true);
                          try {
                            window.localStorage.setItem('monopoly_prop_tip_dismissed', '1');
                          } catch {
                            // ignore storage errors
                          }
                        }}
                        className="inline-flex items-center gap-1 rounded-md border border-[#46376a] bg-[#2b2144] px-2.5 py-1 text-[11px] font-bold text-[#e6e0ff] transition hover:border-[#7c5cff] hover:bg-[#352854]"
                      >
                        <Check size={12} strokeWidth={2.6} />
                        Got it
                      </button>
                    </div>
                  )}

                  {myOwnedSpaces.length === 0 ? (
                    <div className="py-6 text-center text-xs text-[#6f648e]">
                      Click any tile on the board to view rents
                    </div>
                  ) : (
                    myOwnedSpaces.map((s) => {
                      const prop = game.properties[s.index];
                      return (
                        <button
                          key={s.index}
                          type="button"
                          onClick={() => setSelectedSpace(s.index)}
                          className="flex w-full items-center justify-between gap-2 border-b border-[#291e40] px-2.5 py-2.5 text-left text-[12.5px] font-semibold text-[#ede8fc] transition last:border-b-0 hover:rounded-lg hover:bg-[#271d3d]"
                        >
                          <span className="flex min-w-0 items-center gap-2.5">
                            {renderMiniDeedIcon(s, isWorldMap)}
                            <span className="truncate">{s.name}</span>
                          </span>
                          <span className="tabular-nums flex shrink-0 items-center gap-1 text-[12px] font-bold text-[#b8aed6]">
                            {prop.mortgaged ? (
                              <HandCoins size={15} className="text-[#9e94bc]" strokeWidth={2.1} />
                            ) : prop.houses === 5 ? (
                              <Building2 size={15} className="text-[#b8aed6]" strokeWidth={2.1} />
                            ) : prop.houses === 1 ? (
                              <Home size={14} className="text-[#b8aed6]" strokeWidth={2.2} />
                            ) : prop.houses > 1 ? (
                              <span className="inline-flex items-center gap-1">
                                <Home size={14} className="text-[#b8aed6]" strokeWidth={2.2} />
                                <span className="text-[11px] font-extrabold text-[#c4b5fd]">
                                  × {prop.houses}
                                </span>
                              </span>
                            ) : null}
                          </span>
                        </button>
                      );
                    })
                  )}
                </div>
              </div>
            </aside>
          </main>

          {/* Global Overlays */}

          {game.phase === 'GAME_OVER' && (
            <VictoryModal
              game={game}
              inFree4Talk={inFree4Talk}
              isHost={!inFree4Talk || isOwner}
              onPlayAgain={handlePlayAgain}
              onReturnTitle={handleLeaveToTitle}
            />
          )}

          {game.phase !== 'GAME_OVER' &&
            !dismissedTimeout &&
            game.timedOutPlayerIds?.includes(myId) && (
              <TimeOutModal
                onKeepWatching={() => setDismissedTimeout(true)}
                onBackHome={handleLeaveToTitle}
              />
            )}
        </div>
        );
      })()}

      {/* Live Board Preview Overlay */}
      {previewGameState && (
        <div className="fixed inset-0 z-[55] flex items-center justify-center bg-[#090512]/88 p-2 backdrop-blur-xs sm:p-4">
          <div className="flex h-full w-full items-center justify-center [container-type:size]">
            <BoardView
              game={previewGameState}
              myId={myId}
              inFree4Talk={inFree4Talk}
              onSelectSpace={() => {}}
              onAction={() => {}}
              isSpectator
              previewMode
              onClosePreview={() => setPreviewMapId(null)}
            />
          </div>
        </div>
      )}

      {/* Appearance Picker Overlay (12 classic colors + 11 character skins) */}
      {showAppearancePicker && (
        <AppearancePickerModal
          selectedColor={myColor}
          selectedSkin={mySkin}
          takenColors={appearanceMode === 'LOBBY_PICK' ? takenLobbyColors : []}
          ctaLabel={appearanceMode === 'SOLO_START' ? 'Join game' : 'Save appearance'}
          onSelect={(color, skin) => {
            const nextSkin = skin ?? 'classic';
            setMyColor(color);
            setMySkin(nextSkin);
            myColorRef.current = color;
            mySkinRef.current = nextSkin;
          }}
          onConfirm={() => {
            if (appearanceMode === 'SOLO_START') {
              launchSoloGame(myColorRef.current, mySkinRef.current);
            } else {
              handleSelectColorInLobby(myColorRef.current, mySkinRef.current);
              setShowAppearancePicker(false);
            }
          }}
          onClose={() => setShowAppearancePicker(false)}
        />
      )}

      {/* Clean Map Picker Modal */}
      {showMapPickerModal && (
        <div
          className="fixed inset-0 z-[54] flex items-center justify-center bg-[#090512]/78 p-3 backdrop-blur-xs"
          onClick={() => setShowMapPickerModal(false)}
        >
          <div
            className="scroll-thin max-h-[88dvh] w-full max-w-[420px] overflow-y-auto rounded-2xl border border-[#3e305f] bg-[#1a1329] p-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between">
              <div className="text-sm font-bold text-white">Choose a map</div>
              <button
                type="button"
                onClick={() => setShowMapPickerModal(false)}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#3e315c] bg-[#251b3a] text-[#c5bde0] hover:text-white"
                aria-label="Close map picker"
              >
                <X size={15} />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              {BOARD_MAPS.map((m, idx) => {
                const activeSettings = screen === 'LOBBY' && lobby ? lobby.settings : soloSettings;
                const selected = activeSettings.boardMap === m.id;
                const selectMap = () => {
                  const nextSettings: GameSettings = {
                    ...activeSettings,
                    boardMap: m.id,
                    startingCash:
                      m.id === 'WORLD_WONDERS' && activeSettings.startingCash < 3000
                        ? 5000
                        : activeSettings.startingCash,
                  };
                  if (screen === 'LOBBY' && lobby && isOwner) {
                    broadcastLobby({ ...lobby, settings: nextSettings });
                  } else {
                    setSoloSettings(nextSettings);
                  }
                  setShowMapPickerModal(false);
                };
                return (
                  <div
                    key={m.id}
                    className={`flex flex-col items-center rounded-xl border p-2.5 text-center transition ${
                      idx === 0 ? 'col-span-2' : ''
                    } ${
                      selected
                        ? 'border-[#7c5cff] bg-[#2a1e47] shadow-[0_0_16px_rgba(107,78,255,0.28)]'
                        : 'border-[#33264d] bg-[#201733] hover:border-[#6b4eff]/70'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={selectMap}
                      className="flex w-full flex-col items-center"
                    >
                      <BoardMapMiniIcon mapId={m.id} size={idx === 0 ? 68 : 60} />
                      <div className="mt-2 text-xs font-bold text-white">{m.label}</div>
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewMapId(m.id)}
                      className="mt-1.5 inline-flex min-h-[28px] items-center gap-1 rounded-md border border-[#46376a] bg-[#2b2045] px-2.5 text-[10.5px] font-semibold text-[#c4b5fd] hover:border-[#7c5cff] hover:text-white"
                    >
                      <Eye size={11} />
                      Preview
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Clean Game Settings Modal (keeps Front & Lobby uncluttered; read-only for Guests) */}
      {showSettingsModal && (() => {
        const readOnlySettings = inFree4Talk && !isOwner;
        const activeSettings =
          (screen === 'LOBBY' || readOnlySettings) && lobby ? lobby.settings : soloSettings;
        return (
          <div
            className="fixed inset-0 z-[54] flex items-center justify-center bg-[#090512]/78 p-3 backdrop-blur-xs"
            onClick={() => setShowSettingsModal(false)}
          >
            <div
              className="scroll-thin max-h-[88dvh] w-full max-w-[460px] overflow-y-auto rounded-2xl border border-[#3e305f] bg-[#1a1329] p-4 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="mb-3 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <div className="text-sm font-bold text-white">Game settings</div>
                  {readOnlySettings && (
                    <span className="rounded bg-[#2b2045] px-1.5 py-0.5 text-[10px] font-bold text-[#c4b5fd]">
                      View only
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setShowSettingsModal(false)}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#3e315c] bg-[#251b3a] text-[#c5bde0] hover:text-white"
                  aria-label="Close settings"
                >
                  <X size={15} />
                </button>
              </div>
              <GameSettingsGrid
                settings={activeSettings}
                showRoomControls={inFree4Talk}
                readOnly={readOnlySettings}
                onChange={(next) => {
                  if (readOnlySettings) return;
                  if (screen === 'LOBBY' && lobby && isOwner) {
                    const keep: LobbySeat[] = [];
                    const overflow: LobbySeat[] = [];
                    const usedSeats = new Set<number>();
                    for (const s of lobby.seats) {
                      if (s.seatIndex < next.maxPlayers && !usedSeats.has(s.seatIndex)) {
                        keep.push(s);
                        usedSeats.add(s.seatIndex);
                      } else {
                        overflow.push(s);
                      }
                    }
                    const nextSpectators = [...lobby.spectators];
                    for (const extra of overflow) {
                      const openIdx = findNextSeatIndex(keep, next.maxPlayers);
                      if (openIdx >= 0) {
                        keep.push({ ...extra, seatIndex: openIdx });
                        usedSeats.add(openIdx);
                      } else if (!nextSpectators.includes(extra.userId)) {
                        nextSpectators.push(extra.userId);
                      }
                    }
                    broadcastLobby({
                      ...lobby,
                      settings: next,
                      maxPlayers: next.maxPlayers,
                      fillWithBots: next.allowBots,
                      seats: keep,
                      spectators: nextSpectators,
                    });
                  } else {
                    setSoloSettings(next);
                  }
                }}
              />
              <button
                type="button"
                onClick={() => setShowSettingsModal(false)}
                className="btn-violet mt-3 min-h-[42px] w-full rounded-xl text-sm font-bold"
              >
                {readOnlySettings ? 'Close' : 'Done'}
              </button>
            </div>
          </div>
        );
      })()}

      {showRules && <RulesModal onClose={() => setShowRules(false)} />}
      {showSoundStudio && (
        <SoundStudioModal
          muted={muted}
          onToggleMute={toggleSound}
          onClose={() => setShowSoundStudio(false)}
        />
      )}
    </div>
  );
}

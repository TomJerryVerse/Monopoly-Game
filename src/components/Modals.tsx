import React, { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowLeftRight,
  ArrowRight,
  ArrowUp,
  Banknote,
  Bot,
  Building2,
  Check,
  Coins,
  Dices,
  Droplets,
  Flag,
  Flame,
  Gavel,
  HandCoins,
  Home,
  KeyRound,
  Palmtree,
  Pencil,
  Plane,
  Send,
  Shield,
  ShieldOff,
  ShoppingCart,
  Shuffle,
  Snowflake,
  Sparkles,
  Timer,
  TrainFront,
  Trash2,
  TrendingDown,
  Users,
  X,
  Zap,
} from 'lucide-react';
import { TEAM_META } from '../game/teams';
import {
  GROUP_COLORS,
  PLAYER_COLOR_NAMES,
  PLAYER_COLORS,
  PLAYER_SKINS,
  getBoardSpaces,
  isAirportMap,
  isOwnableSpace,
} from '../game/boardData';
import {
  AUCTION_DURATION_MS,
  canBuildHouseOn,
  canMortgage,
  canSellHouseOn,
  canSellProperty,
  canUnmortgage,
  getActivePlayers,
  getPlayerById,
  getUnmortgageCost,
  groupHasAnyBuildings,
} from '../game/engine';
import { playSound } from '../game/sound';
import {
  AppearanceSkinId,
  BoardSpace,
  GameAction,
  GameSettings,
  GameState,
  PlayerState,
  TradeOffer,
} from '../game/types';
import { CountryFlag, EyeToken } from './BoardGlyphs';
import { F4TAvatar, F4TName } from './F4TIdentity';

const ToggleSwitch: React.FC<{
  checked: boolean;
  onChange: () => void;
  label: string;
  disabled?: boolean;
}> = ({ checked, onChange, label, disabled = false }) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    aria-label={label}
    disabled={disabled}
    onClick={disabled ? undefined : onChange}
    className={`relative inline-flex h-[24px] w-[44px] shrink-0 items-center rounded-full border transition-colors ${
      disabled ? 'cursor-not-allowed opacity-70' : 'cursor-pointer'
    } ${
      checked
        ? 'border-[#7d62ff] bg-[#6b4eff]'
        : 'border-[#3a2f56] bg-[#362c4f]'
    }`}
  >
    <span
      className={`inline-block h-[16px] w-[16px] rounded-full bg-white shadow-sm transition-transform ${
        checked ? 'translate-x-[23px]' : 'translate-x-[3px]'
      }`}
    />
  </button>
);

const SettingRow: React.FC<{
  icon: React.ReactNode;
  title: string;
  description: string;
  right: React.ReactNode;
  badge?: string;
}> = ({ icon, title, description, right, badge }) => (
  <div className="flex items-center justify-between gap-3 py-2">
    <div className="flex min-w-0 items-start gap-2.5">
      <span className="mt-0.5 shrink-0 text-[#b7adc9]">{icon}</span>
      <div className="min-w-0">
        <div className="flex items-center gap-1.5 text-[12.5px] font-semibold leading-tight text-[#f5f2ff]">
          <span className="truncate">{title}</span>
          {badge && (
            <span className="shrink-0 rounded bg-[#6b4eff] px-1.5 py-[1px] text-[9.5px] font-bold text-white">
              {badge}
            </span>
          )}
        </div>
        <p className="mt-0.5 text-[10.5px] leading-snug text-[#9489b3]">{description}</p>
      </div>
    </div>
    <div className="shrink-0">{right}</div>
  </div>
);

/* Complete Game Settings & Gameplay Rules Panel matching exact screenshot styling */
export const GameSettingsGrid: React.FC<{
  settings: GameSettings;
  onChange: (next: GameSettings) => void;
  showRoomControls?: boolean;
  readOnly?: boolean;
}> = ({ settings, onChange, showRoomControls = true, readOnly = false }) => {
  const toggle = (
    key:
      | 'privateRoom'
      | 'allowBots'
      | 'doubleRentFullSet'
      | 'freeParkingJackpot'
      | 'auctionsEnabled'
      | 'noRentInJail'
      | 'mortgageEnabled'
      | 'evenBuilding'
      | 'randomizeOrder'
      | 'incomeTaxChoice'
      | 'doubleOnGo'
  ) => {
    if (readOnly) return;
    onChange({ ...settings, [key]: !settings[key] });
  };

  return (
    <div className="scroll-thin max-h-[58dvh] space-y-0.5 overflow-y-auto rounded-xl border border-[#34274f] bg-[#1b142a] px-4 py-3">
      {showRoomControls && (
        <div className="pb-1 text-center text-xs font-bold tracking-wide text-[#9f89ff]">
          Room settings
        </div>
      )}

      {showRoomControls && (
        <>
          <SettingRow
            icon={<Users size={15} />}
            title="Maximum players"
            description="Support for up to 7–8 players"
            right={
              readOnly ? (
                <span className="tabular-nums inline-flex h-8 min-w-[44px] items-center justify-center rounded-md border border-[#3d305c] bg-[#241b38] px-2.5 text-xs font-bold text-[#d8d0f0]">
                  {settings.maxPlayers}
                </span>
              ) : (
                <select
                  value={settings.maxPlayers}
                  onChange={(e) => onChange({ ...settings, maxPlayers: Number(e.target.value) })}
                  aria-label="Maximum players"
                  className="tabular-nums h-8 rounded-md border border-[#3d305c] bg-[#2c2242] px-2.5 text-xs font-bold text-[#f5f2ff] outline-none focus:border-[#7c5cff]"
                >
                  {[2, 3, 4, 5, 6, 7, 8].map((n) => (
                    <option key={n} value={n} className="bg-[#1b142a] text-white">
                      {n}
                    </option>
                  ))}
                </select>
              )
            }
          />
          <SettingRow
            icon={<KeyRound size={15} />}
            title="Private room"
            description="Lock the room so new players cannot join"
            right={
              <ToggleSwitch
                checked={settings.privateRoom}
                onChange={() => toggle('privateRoom')}
                label="Private room"
                disabled={readOnly}
              />
            }
          />
          <SettingRow
            icon={<Bot size={15} />}
            title="Allow bots to join"
            description="Bots will join the game based on availability"
            badge="Beta"
            right={
              <ToggleSwitch
                checked={settings.allowBots}
                onChange={() => toggle('allowBots')}
                label="Allow bots to join"
                disabled={readOnly}
              />
            }
          />
        </>
      )}

      <div className={showRoomControls ? 'mt-2 border-t border-[#32254b] pt-2.5 pb-1 text-center text-xs font-bold tracking-wide text-[#9f89ff]' : 'pb-1 text-center text-xs font-bold tracking-wide text-[#9f89ff]'}>
        Gameplay rules
      </div>

      <SettingRow
        icon={<Coins size={15} />}
        title="x2 rent on full-set properties"
        description="If a player owns a full property set, the base rent payment will be doubled"
        right={
          <ToggleSwitch
            checked={settings.doubleRentFullSet}
            onChange={() => toggle('doubleRentFullSet')}
            label="x2 rent on full-set properties"
            disabled={readOnly}
          />
        }
      />

      <SettingRow
        icon={<Palmtree size={15} />}
        title="Vacation cash"
        description="If a player lands on Vacation, all collected money from taxes and bank payments will be earned"
        right={
          <ToggleSwitch
            checked={settings.freeParkingJackpot}
            onChange={() => toggle('freeParkingJackpot')}
            label="Vacation cash"
            disabled={readOnly}
          />
        }
      />

      <SettingRow
        icon={<Gavel size={15} />}
        title="Auction"
        description="If someone skips purchasing the property landed on, it will be sold to the highest bidder"
        right={
          <ToggleSwitch
            checked={settings.auctionsEnabled}
            onChange={() => toggle('auctionsEnabled')}
            label="Auction"
            disabled={readOnly}
          />
        }
      />

      <SettingRow
        icon={<TrendingDown size={15} />}
        title="Don't collect rent while in prison"
        description="Rent will not be collected when landing on properties whose owners are in prison"
        right={
          <ToggleSwitch
            checked={settings.noRentInJail}
            onChange={() => toggle('noRentInJail')}
            label="Don't collect rent while in prison"
            disabled={readOnly}
          />
        }
      />

      <SettingRow
        icon={<HandCoins size={15} />}
        title="Mortgage"
        description="Mortgage properties to earn 50% of their cost, but you won't get paid rent when players land on them"
        right={
          <ToggleSwitch
            checked={settings.mortgageEnabled}
            onChange={() => toggle('mortgageEnabled')}
            label="Mortgage"
            disabled={readOnly}
          />
        }
      />

      <SettingRow
        icon={<Home size={15} />}
        title="Even build"
        description="Houses and hotels must be built up and sold off evenly within a property set"
        right={
          <ToggleSwitch
            checked={settings.evenBuilding}
            onChange={() => toggle('evenBuilding')}
            label="Even build"
            disabled={readOnly}
          />
        }
      />

      <SettingRow
        icon={<Coins size={15} />}
        title="Starting cash"
        description="Adjust how much money players start the game with"
        right={
          readOnly ? (
            <span className="tabular-nums inline-flex h-8 min-w-[60px] items-center justify-center rounded-md border border-[#3d305c] bg-[#241b38] px-2.5 text-xs font-bold text-[#d8d0f0]">
              ${settings.startingCash}
            </span>
          ) : (
            <select
              value={settings.startingCash}
              onChange={(e) =>
                onChange({
                  ...settings,
                  startingCash: Number(e.target.value) as GameSettings['startingCash'],
                })
              }
              aria-label="Starting cash"
              className="tabular-nums h-8 rounded-md border border-[#3d305c] bg-[#2c2242] px-2.5 text-xs font-bold text-[#f5f2ff] outline-none focus:border-[#7c5cff]"
            >
              {([500, 1000, 1500, 2000, 2500, 3000, 5000, 8000] as const).map((amt) => (
                <option key={amt} value={amt} className="bg-[#1b142a] text-white">
                  ${amt}
                </option>
              ))}
            </select>
          )
        }
      />

      <div className="border-t border-[#32254b] pt-1">
        <SettingRow
          icon={<Shuffle size={15} />}
          title="Randomize player order"
          description="Randomly reorder players at the beginning of the game"
          right={
            <ToggleSwitch
              checked={settings.randomizeOrder}
              onChange={() => toggle('randomizeOrder')}
              label="Randomize player order"
              disabled={readOnly}
            />
          }
        />

        <SettingRow
          icon={<ShieldOff size={15} />}
          title="Income tax choice"
          description="Let players choose $200 flat or 10% net worth"
          right={
            <ToggleSwitch
              checked={settings.incomeTaxChoice}
              onChange={() => toggle('incomeTaxChoice')}
              label="Income tax choice"
              disabled={readOnly}
            />
          }
        />

        <SettingRow
          icon={<Coins size={15} />}
          title="Double $400 on START"
          description="Collect $400 when landing directly on START"
          right={
            <ToggleSwitch
              checked={settings.doubleOnGo}
              onChange={() => toggle('doubleOnGo')}
              label="Double $400 on START"
              disabled={readOnly}
            />
          }
        />
      </div>
    </div>
  );
};

/* Appearance Picker Overlay matching image_04e480f1.png + 11 Custom Character Skins (image_cf249930.png) */
export const AppearancePickerModal: React.FC<{
  selectedColor: string;
  selectedSkin?: AppearanceSkinId;
  takenColors?: string[];
  ctaLabel?: string;
  onSelect: (color: string, skin?: AppearanceSkinId) => void;
  onConfirm: () => void;
  onClose?: () => void;
}> = ({
  selectedColor,
  selectedSkin = 'classic',
  takenColors = [],
  ctaLabel = 'Join game',
  onSelect,
  onConfirm,
  onClose,
}) => {
  const [tab, setTab] = useState<'COLORS' | 'SKINS'>(
    selectedSkin && selectedSkin !== 'classic' ? 'SKINS' : 'COLORS'
  );

  return (
    <div className="scroll-thin fixed inset-0 z-50 flex flex-col items-center overflow-y-auto bg-[#0b0614]/80 p-3 backdrop-blur-md sm:p-4">
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          className="fixed top-3 right-3 z-10 inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#3e305f] bg-[#1f1633] text-[#d1c9e6] hover:text-white sm:top-4 sm:right-4"
          aria-label="Close appearance picker"
        >
          <X size={18} />
        </button>
      )}

      {tab === 'COLORS' ? (
        <div className="my-auto flex w-full max-w-[460px] flex-col items-center py-2">
          <h2 className="text-center text-base font-semibold tracking-wide text-[#f5f2ff] sm:text-lg [@media(max-height:520px)]:text-sm">
            Select your player appearance:
          </h2>

          <div className="mt-5 grid grid-cols-4 gap-x-3.5 gap-y-4 sm:mt-7 sm:gap-x-8 sm:gap-y-7 [@media(max-height:520px)]:mt-3 [@media(max-height:520px)]:gap-x-6 [@media(max-height:520px)]:gap-y-2.5">
            {PLAYER_COLORS.map((hex) => {
              const colorName = PLAYER_COLOR_NAMES[hex];
              const isSelected =
                (!selectedSkin || selectedSkin === 'classic') &&
                selectedColor.toLowerCase() === hex.toLowerCase();
              const isTaken =
                !isSelected && takenColors.some((t) => t.toLowerCase() === hex.toLowerCase());
              return (
                <button
                  key={hex}
                  type="button"
                  disabled={isTaken}
                  onClick={() => onSelect(hex, 'classic')}
                  aria-label={`Select color ${colorName}`}
                  className={`group relative flex flex-col items-center gap-1.5 rounded-xl focus-visible:outline-2 focus-visible:outline-white sm:gap-2.5 [@media(max-height:520px)]:gap-1 ${
                    isTaken ? 'cursor-not-allowed opacity-30' : ''
                  }`}
                >
                  <span
                    className={`flex h-[54px] w-[54px] items-center justify-center rounded-full transition-transform duration-150 sm:h-[68px] sm:w-[68px] [@media(max-height:520px)]:h-[48px] [@media(max-height:520px)]:w-[48px] ${
                      isSelected ? 'z-10 scale-105 sm:scale-110' : !isTaken ? 'group-hover:scale-110' : ''
                    }`}
                  >
                    <EyeToken
                      color={hex}
                      size={isSelected ? 54 : 44}
                      showEyes={isSelected}
                      glow={isSelected}
                      className="sm:h-[64px] sm:w-[64px] [@media(max-height:520px)]:h-[42px] [@media(max-height:520px)]:w-[42px]"
                    />
                  </span>
                  <span
                    className={`text-[11px] tracking-wide transition-colors sm:text-[13px] ${
                      isSelected
                        ? 'font-bold text-white'
                        : 'font-semibold text-[#c9c0df] group-hover:text-white'
                    }`}
                  >
                    {colorName}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="mt-7 flex flex-col items-center gap-4 sm:mt-9 sm:gap-5 [@media(max-height:520px)]:mt-4 [@media(max-height:520px)]:flex-row [@media(max-height:520px)]:gap-3">
            <button
              type="button"
              onClick={onConfirm}
              className="btn-violet inline-flex min-h-[44px] items-center gap-2 rounded-lg px-7 text-sm font-bold [@media(max-height:520px)]:min-h-[38px] [@media(max-height:520px)]:px-5"
            >
              {ctaLabel}
              <ArrowRight size={16} strokeWidth={2.5} />
            </button>

            <button
              type="button"
              onClick={() => setTab('SKINS')}
              className="inline-flex min-h-[38px] items-center gap-2 rounded-lg border border-[#4b3e6b] bg-[#1e1630]/80 px-4 text-xs font-semibold text-[#ded8f0] transition hover:border-[#7c5cff] hover:text-white"
            >
              <ShoppingCart size={14} />
              Get more appearances
            </button>
          </div>
        </div>
      ) : (
        <div className="scroll-thin flex max-h-[90dvh] w-full max-w-[540px] flex-col items-center overflow-y-auto px-2 py-2 [@media(max-height:520px)]:max-h-[94dvh] [@media(max-height:520px)]:py-1">
          <div className="mb-4 flex w-full items-center justify-between [@media(max-height:520px)]:mb-2">
            <h2 className="text-lg font-bold tracking-tight text-white [@media(max-height:520px)]:text-base">Player appearance</h2>
            <button
              type="button"
              onClick={() => setTab('COLORS')}
              className="rounded-lg border border-[#3e315c] bg-[#241b36] px-3 py-1.5 text-xs font-semibold text-[#d1c9e6] hover:text-white"
            >
              Classic colors
            </button>
          </div>

          <div className="grid w-full grid-cols-3 gap-3 sm:grid-cols-4 [@media(max-height:520px)]:grid-cols-4 [@media(max-height:520px)]:gap-2">
            {PLAYER_SKINS.map((sk) => {
              const active = selectedSkin === sk.id;
              return (
                <button
                  key={sk.id}
                  type="button"
                  onClick={() => onSelect(sk.color, sk.id)}
                  className={`flex flex-col items-center justify-center rounded-xl border px-3 py-4 transition [@media(max-height:520px)]:px-2 [@media(max-height:520px)]:py-2 ${
                    active
                      ? 'border-[#8e75ff] bg-[#2f234d] shadow-[0_0_20px_rgba(107,78,255,0.35)]'
                      : 'border-[#33264d] bg-[#221936] hover:border-[#6b4eff]/70 hover:bg-[#291e42]'
                  }`}
                >
                  <EyeToken color={sk.color} skin={sk.id} size={58} glow={active} className="[@media(max-height:520px)]:h-[40px] [@media(max-height:520px)]:w-[40px]" />
                  <span className="mt-2.5 text-xs font-bold text-white [@media(max-height:520px)]:mt-1.5 [@media(max-height:520px)]:text-[11px]">{sk.label}</span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={onConfirm}
            className="btn-violet mt-6 inline-flex min-h-[44px] items-center gap-2 rounded-lg px-7 text-sm font-bold [@media(max-height:520px)]:mt-3 [@media(max-height:520px)]:min-h-[38px]"
          >
            {ctaLabel}
            <ArrowRight size={16} strokeWidth={2.5} />
          </button>
        </div>
      )}
    </div>
  );
};

function renderPropertyRowIcon(space: BoardSpace, isWorldMap: boolean) {
  if (space.countryCode) return <CountryFlag code={space.countryCode} size={16} />;
  if (space.kind === 'RAILROAD') {
    return isWorldMap ? (
      <Plane size={14} className="shrink-0 text-[#cbd5e1]" />
    ) : (
      <TrainFront size={14} className="shrink-0 text-[#cbd5e1]" />
    );
  }
  if (space.kind === 'UTILITY') {
    return space.utilityIcon === 'GAS' ? (
      <Flame size={14} className="shrink-0 text-[#fb923c]" />
    ) : space.utilityIcon === 'WATER' ? (
      <Droplets size={14} className="shrink-0 text-[#38bdf8]" />
    ) : (
      <Zap size={14} className="shrink-0 text-[#facc15]" />
    );
  }
  return (
    <span
      className="inline-block h-3 w-3 shrink-0 rounded-full"
      style={{ backgroundColor: space.group ? GROUP_COLORS[space.group] : '#7c5cff' }}
    />
  );
}

/* 2-Step Create a Trade Modal matching image_917c2229, image_fecade28 & image_62c1a560 */
export const TradeModal: React.FC<{
  game: GameState;
  myId: string;
  inFree4Talk: boolean;
  onAction: (action: GameAction) => void;
  onClose: () => void;
}> = ({ game, myId, inFree4Talk, onAction, onClose }) => {
  const me = getPlayerById(game, myId);
  const partners = getActivePlayers(game).filter((p) => p.id !== myId);
  const [partnerId, setPartnerId] = useState<string>('');
  const [offerCash, setOfferCash] = useState(0);
  const [requestCash, setRequestCash] = useState(0);
  const [offerProps, setOfferProps] = useState<number[]>([]);
  const [requestProps, setRequestProps] = useState<number[]>([]);
  const [offerJail, setOfferJail] = useState(0);
  const [requestJail, setRequestJail] = useState(0);

  if (!me || partners.length === 0) return null;
  const partner = partnerId ? getPlayerById(game, partnerId) : undefined;
  const isWorldMap = isAirportMap(game.settings.boardMap);

  const toggle = (list: number[], setList: (v: number[]) => void, idx: number) => {
    setList(list.includes(idx) ? list.filter((x) => x !== idx) : [...list, idx]);
  };

  // STEP 1: Select a player to trade with
  if (!partner) {
    return (
      <div className="game-modal-overlay z-50 flex items-center justify-center bg-[#090512]/58 p-3 backdrop-blur-[1.5px]">
        <div className="animate-modal-pop scroll-thin relative max-h-[90dvh] w-full max-w-[330px] overflow-y-auto rounded-2xl border border-[#34274f] bg-[#1d152e]/95 px-4 py-5 text-[#f5f2ff] shadow-2xl sm:px-5 sm:py-6">
          <button
            type="button"
            onClick={onClose}
            className="absolute top-3 right-3 inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#45356a] bg-[#241b38] text-[#d1c9e6] hover:text-white"
            aria-label="Close"
          >
            <X size={16} />
          </button>

          <h2 className="text-center text-base font-semibold text-[#c5bde0]">Create a trade</h2>
          <p className="mt-2 text-center text-xs font-medium text-[#e9e4fa]">
            Select a player to trade with:
          </p>

          <div className="mt-4 space-y-2.5">
            {partners.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  setPartnerId(p.id);
                  setOfferCash(0);
                  setRequestCash(0);
                  setOfferProps([]);
                  setRequestProps([]);
                  setOfferJail(0);
                  setRequestJail(0);
                }}
                className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg border border-[#46366c] bg-[#30244a] px-4 py-2 text-sm font-bold text-white transition hover:border-[#7c5cff] hover:bg-[#3b2d5a]"
              >
                <F4TAvatar
                  userId={p.id}
                  isBot={p.isBot}
                  color={p.color}
                  skin={p.skin}
                  label={p.name}
                  size={22}
                  inFree4Talk={inFree4Talk}
                />
                <F4TName
                  userId={p.id}
                  isBot={p.isBot}
                  fallbackName={p.name}
                  inFree4Talk={inFree4Talk}
                  width={136}
                  height={20}
                  fontSize={13}
                  fontWeight={700}
                  color="#ffffff"
                  textAlign="left"
                />
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // STEP 2: Two-column slider + selectable property cards
  const myTradable = getBoardSpaces(game.settings.boardMap).filter(
    (s) => game.properties[s.index]?.ownerId === me.id && !groupHasAnyBuildings(game, s.index)
  );
  const partnerTradable = getBoardSpaces(game.settings.boardMap).filter(
    (s) => game.properties[s.index]?.ownerId === partner.id && !groupHasAnyBuildings(game, s.index)
  );
  const isEmpty =
    offerCash === 0 &&
    requestCash === 0 &&
    offerProps.length === 0 &&
    requestProps.length === 0 &&
    offerJail === 0 &&
    requestJail === 0;

  const handleSend = () => {
    if (isEmpty) return;
    onAction({
      type: 'PROPOSE_TRADE',
      offer: {
        toId: partner.id,
        offerCash,
        requestCash,
        offerProps,
        requestProps,
        offerJailCards: offerJail,
        requestJailCards: requestJail,
      },
    });
    onClose();
  };

  return (
    <div className="game-modal-overlay z-50 flex items-center justify-center bg-[#090512]/58 p-2.5 backdrop-blur-[1.5px] sm:p-3">
      <div className="animate-modal-pop scroll-thin relative max-h-[90dvh] w-full max-w-[560px] overflow-y-auto rounded-2xl border border-[#34274f] bg-[#1a1229]/95 px-3.5 py-4 text-[#f5f2ff] shadow-2xl sm:px-5 sm:py-5">
        <button
          type="button"
          onClick={onClose}
          className="absolute top-3 right-3 inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#45356a] bg-[#241b38] text-[#d1c9e6] hover:text-white"
          aria-label="Close"
        >
          <X size={16} />
        </button>

        <h2 className="text-center text-sm font-semibold text-[#c5bde0]">Create a trade</h2>

        <div className="mt-4 grid grid-cols-[minmax(0,1fr)_22px_minmax(0,1fr)] items-stretch gap-1.5 sm:mt-5 sm:grid-cols-[1fr_28px_1fr] sm:gap-4">
          {/* LEFT: YOU */}
          <div className="flex min-w-0 flex-col items-center">
            <div className="flex max-w-full items-center gap-1.5 text-xs font-bold text-white sm:gap-2 sm:text-sm">
              <F4TAvatar
                userId={me.id}
                isBot={me.isBot}
                color={me.color}
                skin={me.skin}
                label={me.name}
                size={20}
                inFree4Talk={inFree4Talk}
              />
              <F4TName
                userId={me.id}
                isBot={me.isBot}
                fallbackName={me.name}
                inFree4Talk={inFree4Talk}
                width={96}
                height={18}
                fontSize={12}
                fontWeight={700}
                color="#ffffff"
              />
            </div>

            <div className="mt-3 w-full px-0.5 sm:mt-4 sm:px-1">
              <input
                type="range"
                min={0}
                max={Math.max(0, me.cash)}
                step={5}
                value={offerCash}
                onChange={(e) => setOfferCash(Number(e.target.value))}
                className="trade-slider"
                aria-label="Offer cash"
              />
              <div className="mt-1 flex justify-between text-[10.5px] font-semibold text-[#9489b3] sm:text-[11px]">
                <span>0</span>
                <span className="tabular-nums">{me.cash}</span>
              </div>
              <div className="mt-1.5 flex justify-center sm:mt-2">
                <span className="tabular-nums rounded-full bg-[#6b4eff] px-3 py-0.5 text-[11px] font-extrabold text-white shadow sm:px-3.5 sm:text-xs">
                  {offerCash} $
                </span>
              </div>
            </div>

            {me.jailFreeCards > 0 && (
              <label className="mt-2.5 flex items-center gap-1.5 text-[11px] text-[#d1c9e6] sm:mt-3 sm:gap-2 sm:text-xs">
                <input
                  type="checkbox"
                  checked={offerJail > 0}
                  onChange={(e) => setOfferJail(e.target.checked ? 1 : 0)}
                  className="accent-[#6b4eff]"
                />
                Jail card
              </label>
            )}

            <div className="scroll-thin mt-3 max-h-[168px] w-full space-y-1.5 overflow-y-auto sm:mt-4 sm:space-y-2">
              {myTradable.map((s) => {
                const selected = offerProps.includes(s.index);
                return (
                  <button
                    key={s.index}
                    type="button"
                    onClick={() => toggle(offerProps, setOfferProps, s.index)}
                    className={`flex w-full items-center justify-between gap-1.5 rounded-lg border px-2 py-1.5 text-left text-[11px] font-bold transition sm:gap-2 sm:px-3 sm:py-2 sm:text-xs ${
                      selected
                        ? 'border-[#8e75ff] bg-[#6b4eff] text-white shadow-md'
                        : 'border-[#3e315c] bg-[#241b36] text-[#e8e3f7] hover:border-[#6b4eff]'
                    }`}
                  >
                    <span className="flex min-w-0 items-center gap-1.5 sm:gap-2">
                      {renderPropertyRowIcon(s, isWorldMap)}
                      <span className="truncate">{s.name}</span>
                      {game.properties[s.index].mortgaged && (
                        <span className="text-[9.5px] font-black text-[#fca5a5]">M</span>
                      )}
                    </span>
                    <span className="tabular-nums shrink-0 text-[10.5px] opacity-85 sm:text-xs">${s.price}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* VERTICAL GRADIENT DIVIDER */}
          <div className="flex flex-col items-center">
            <ArrowLeftRight size={13} className="shrink-0 text-[#c5bde0] sm:h-[15px] sm:w-[15px]" />
            <div className="mt-2 w-[2px] flex-1 rounded-full bg-gradient-to-b from-[#4f3b86] via-[#2b2048] to-transparent" />
          </div>

          {/* RIGHT: PARTNER */}
          <div className="flex min-w-0 flex-col items-center">
            <div className="flex max-w-full items-center gap-1.5 text-xs font-bold text-white sm:gap-2 sm:text-sm">
              <F4TAvatar
                userId={partner.id}
                isBot={partner.isBot}
                color={partner.color}
                skin={partner.skin}
                label={partner.name}
                size={20}
                inFree4Talk={inFree4Talk}
              />
              <F4TName
                userId={partner.id}
                isBot={partner.isBot}
                fallbackName={partner.name}
                inFree4Talk={inFree4Talk}
                width={96}
                height={18}
                fontSize={12}
                fontWeight={700}
                color="#ffffff"
              />
            </div>

            <div className="mt-3 w-full px-0.5 sm:mt-4 sm:px-1">
              <input
                type="range"
                min={0}
                max={Math.max(0, partner.cash)}
                step={5}
                value={requestCash}
                onChange={(e) => setRequestCash(Number(e.target.value))}
                className="trade-slider"
                aria-label="Request cash"
              />
              <div className="mt-1 flex justify-between text-[10.5px] font-semibold text-[#9489b3] sm:text-[11px]">
                <span>0</span>
                <span className="tabular-nums">{partner.cash}</span>
              </div>
              <div className="mt-1.5 flex justify-center sm:mt-2">
                <span className="tabular-nums rounded-full bg-[#6b4eff] px-3 py-0.5 text-[11px] font-extrabold text-white shadow sm:px-3.5 sm:text-xs">
                  {requestCash} $
                </span>
              </div>
            </div>

            {partner.jailFreeCards > 0 && (
              <label className="mt-2.5 flex items-center gap-1.5 text-[11px] text-[#d1c9e6] sm:mt-3 sm:gap-2 sm:text-xs">
                <input
                  type="checkbox"
                  checked={requestJail > 0}
                  onChange={(e) => setRequestJail(e.target.checked ? 1 : 0)}
                  className="accent-[#6b4eff]"
                />
                Jail card
              </label>
            )}

            <div className="scroll-thin mt-3 max-h-[168px] w-full space-y-1.5 overflow-y-auto sm:mt-4 sm:space-y-2">
              {partnerTradable.map((s) => {
                const selected = requestProps.includes(s.index);
                return (
                  <button
                    key={s.index}
                    type="button"
                    onClick={() => toggle(requestProps, setRequestProps, s.index)}
                    className={`flex w-full items-center justify-between gap-1.5 rounded-lg border px-2 py-1.5 text-left text-[11px] font-bold transition sm:gap-2 sm:px-3 sm:py-2 sm:text-xs ${
                      selected
                        ? 'border-[#8e75ff] bg-[#6b4eff] text-white shadow-md'
                        : 'border-[#3e315c] bg-[#241b36] text-[#e8e3f7] hover:border-[#6b4eff]'
                    }`}
                  >
                    <span className="flex min-w-0 items-center gap-1.5 sm:gap-2">
                      {renderPropertyRowIcon(s, isWorldMap)}
                      <span className="truncate">{s.name}</span>
                      {game.properties[s.index].mortgaged && (
                        <span className="text-[9.5px] font-black text-[#fca5a5]">M</span>
                      )}
                    </span>
                    <span className="tabular-nums shrink-0 text-[10.5px] opacity-85 sm:text-xs">${s.price}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="mt-6 flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => setPartnerId('')}
            className="min-h-[40px] rounded-lg border border-[#3e315c] bg-[#241b36] px-4 text-xs font-bold text-[#c5bde0] hover:text-white"
          >
            Back
          </button>
          <button
            type="button"
            disabled={isEmpty}
            onClick={handleSend}
            className="btn-violet inline-flex min-h-[40px] items-center gap-2 rounded-lg px-7 text-sm font-bold disabled:opacity-40"
          >
            <Send size={14} />
            Send trade
          </button>
        </div>
      </div>
    </div>
  );
};

/* Dark Indigo Property Rent Card matching image_2de8a114.png */
export const PropertyModal: React.FC<{
  spaceIndex: number;
  game: GameState;
  myId: string;
  inFree4Talk: boolean;
  isSpectator: boolean;
  onAction: (action: GameAction) => void;
  onClose: () => void;
}> = ({ spaceIndex, game, myId, inFree4Talk, isSpectator, onAction, onClose }) => {
  const space = getBoardSpaces(game.settings.boardMap)[spaceIndex];
  const prop = game.properties[spaceIndex];
  if (!space) return null;

  const owner = prop?.ownerId ? getPlayerById(game, prop.ownerId) : undefined;
  const isMine = !isSpectator && prop?.ownerId === myId;
  const isAirport = isAirportMap(game.settings.boardMap);
  const buildCheck = isMine ? canBuildHouseOn(game, myId, spaceIndex) : { ok: false };
  const sellHouseCheck = isMine ? canSellHouseOn(game, myId, spaceIndex) : { ok: false };
  const sellPropCheck = isMine ? canSellProperty(game, myId, spaceIndex) : { ok: false };
  const mortCheck = isMine ? canMortgage(game, myId, spaceIndex) : { ok: false };
  const unmortCheck = isMine ? canUnmortgage(game, myId, spaceIndex) : { ok: false };
  const unmortCost = getUnmortgageCost(spaceIndex, game.settings.boardMap);
  const sellRefund = prop?.mortgaged ? 0 : (space.mortgage ?? Math.floor((space.price ?? 0) / 2));

  return (
    <div
      className="scroll-thin game-modal-overlay z-50 flex items-center justify-center overflow-y-auto bg-[#090512]/55 p-3 backdrop-blur-[1.5px]"
      onClick={onClose}
    >
      <div
        className="animate-modal-pop relative my-auto w-full max-w-[330px] rounded-2xl border border-[#3c366b] bg-[#211f47] px-5 pt-5 pb-4 text-[#f5f2ff] shadow-[0_24px_70px_rgba(0,0,0,0.75)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Faint giant country flag watermark behind card */}
        {space.countryCode && (
          <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-2xl">
            <div className="flex h-full w-full scale-[1.2] items-center justify-center opacity-[0.12] blur-[6px]">
              <CountryFlag code={space.countryCode} size={230} />
            </div>
          </div>
        )}

        <button
          type="button"
          onClick={onClose}
          className="absolute top-3 right-3 z-20 inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#453d78] bg-[#2d295c] text-[#c5c7ee] hover:text-white"
          aria-label="Close"
        >
          <X size={16} />
        </button>

        <div className="relative z-10">
          {/* Top Header */}
          <div className="flex flex-col items-center text-center">
            {space.countryCode ? (
              <CountryFlag code={space.countryCode} size={28} />
            ) : space.kind === 'RAILROAD' ? (
              isAirport ? (
                <Plane size={28} className="text-[#e2e8f0]" />
              ) : (
                <TrainFront size={28} className="text-[#e2e8f0]" />
              )
            ) : space.kind === 'UTILITY' ? (
              space.utilityIcon === 'GAS' ? (
                <Flame size={28} className="text-[#fb923c]" />
              ) : space.utilityIcon === 'WATER' ? (
                <Droplets size={28} className="text-[#38bdf8]" />
              ) : (
                <Zap size={28} className="text-[#facc15]" />
              )
            ) : null}
            <h2 className="mt-1.5 text-xl font-bold tracking-tight text-white">{space.name}</h2>
          </div>

          {/* Gold Mortgage / Mortgaged Get back banner matching image_ab260dc4, image_2b7a30ea & image_0bcbd55f */}
          {isOwnableSpace(space) && isMine && game.settings.mortgageEnabled && (
            <div className="mt-3">
              {!prop.mortgaged ? (
                <div className="group/mort relative flex justify-center">
                  <button
                    type="button"
                    disabled={!mortCheck.ok}
                    onClick={() => onAction({ type: 'MORTGAGE', spaceIndex })}
                    className="inline-flex min-h-[38px] w-full items-center justify-center gap-2 rounded-lg bg-[#d4a72c] px-4 text-xs font-extrabold text-white shadow-[0_4px_14px_rgba(212,167,44,0.35)] transition hover:brightness-110 disabled:opacity-40"
                  >
                    <HandCoins size={15} strokeWidth={2.3} />
                    <span className="tabular-nums">Mortgage for ${space.mortgage}</span>
                  </button>
                  {/* Hover explanation tooltip matching image_0bcbd55f.png */}
                  <div className="pointer-events-none absolute bottom-full left-1/2 z-40 mb-2 hidden w-[min(286px,84vw)] -translate-x-1/2 rounded-lg bg-[#e6e1f4] px-3.5 py-2.5 text-center text-[11.5px] leading-snug font-medium text-[#1b142d] shadow-2xl group-hover/mort:block">
                    You can mortgage <strong>{space.name}</strong> and get{' '}
                    <strong className="tabular-nums">${space.mortgage}</strong> from the bank, but
                    players landing on this property won&apos;t pay you rent.
                    <span className="absolute top-full left-1/2 -translate-x-1/2 border-[6px] border-transparent border-t-[#e6e1f4]" />
                  </div>
                </div>
              ) : (
                <div className="flex flex-col items-center gap-2.5 rounded-xl bg-[#16132f]/80 p-3">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-[#e5e7fb]">
                    <HandCoins size={14} className="text-[#d4a72c]" />
                    <span>Mortgaged</span>
                  </div>
                  <button
                    type="button"
                    disabled={!unmortCheck.ok}
                    onClick={() => onAction({ type: 'UNMORTGAGE', spaceIndex })}
                    className="inline-flex min-h-[38px] w-full items-center justify-center rounded-lg bg-[#d4a72c] px-4 text-xs font-extrabold text-white shadow-[0_4px_14px_rgba(212,167,44,0.35)] transition hover:brightness-110 disabled:opacity-40"
                  >
                    <span className="tabular-nums">Get back for ${unmortCost}</span>
                  </button>
                </div>
              )}
            </div>
          )}

          {/* when / get table */}
          {isOwnableSpace(space) ? (
            <div className="mt-4">
              <div className="flex justify-between border-b border-[#3a3568] pb-1 text-[11px] font-semibold text-[#9da4d6]">
                <span className="underline">when</span>
                <span className="underline">get</span>
              </div>

              {space.kind === 'STREET' && space.rent && (
                <div className="mt-2 space-y-1 text-xs text-[#e5e7fb]">
                  {[
                    {
                      label: 'with rent',
                      val: space.rent[0],
                      active: prop?.houses === 0 && !prop?.mortgaged && Boolean(owner),
                    },
                    { label: 'with one house', val: space.rent[1], active: prop?.houses === 1 },
                    { label: 'with two houses', val: space.rent[2], active: prop?.houses === 2 },
                    { label: 'with three houses', val: space.rent[3], active: prop?.houses === 3 },
                    { label: 'with four houses', val: space.rent[4], active: prop?.houses === 4 },
                    { label: 'with a hotel', val: space.rent[5], active: prop?.houses === 5 },
                  ].map((row) => (
                    <div
                      key={row.label}
                      className={`flex justify-between rounded-md px-2 py-1 ${
                        row.active ? 'bg-white/14 font-bold text-white' : ''
                      }`}
                    >
                      <span>{row.label}</span>
                      <span className="tabular-nums">${row.val}</span>
                    </div>
                  ))}
                </div>
              )}

              {space.kind === 'RAILROAD' && (
                <div className="mt-2 space-y-1.5 text-xs text-[#e5e7fb]">
                  {[1, 2, 3, 4].map((n) => (
                    <div key={n} className="flex justify-between px-2 py-0.5">
                      <span>
                        {n === 1
                          ? isAirport
                            ? 'one airport is owned'
                            : 'one railroad is owned'
                          : isAirport
                            ? `${n} airports are owned`
                            : `${n} railroads are owned`}
                      </span>
                      <span className="tabular-nums font-bold">${25 * Math.pow(2, n - 1)}</span>
                    </div>
                  ))}
                </div>
              )}

              {space.kind === 'UTILITY' && (
                <div className="mt-2 space-y-1.5 text-xs text-[#e5e7fb]">
                  <div className="flex justify-between px-2 py-0.5">
                    <span>one utility is owned</span>
                    <span className="font-bold">4× dice</span>
                  </div>
                  <div className="flex justify-between px-2 py-0.5">
                    <span>both utilities are owned</span>
                    <span className="font-bold">10× dice</span>
                  </div>
                </div>
              )}

              {!isMine && prop?.mortgaged && (
                <div className="mt-2 rounded-md bg-[#ef4444]/18 px-2 py-1 text-center text-[11px] font-bold text-[#fca5a5]">
                  Mortgaged · $0 rent
                </div>
              )}

              {/* Action Icon Bar (↑ Upgrade, ↓ Downgrade, Trash Sell) matching image_ab260dc4 & image_900b9937 */}
              {isMine && (
                <div className="mt-4 flex items-center justify-between gap-2">
                  {space.kind === 'STREET' ? (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={!buildCheck.ok}
                        onClick={() => onAction({ type: 'BUILD_HOUSE', spaceIndex })}
                        title={buildCheck.reason ?? (prop.houses === 4 ? 'Build Hotel' : 'Build House')}
                        className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-[#7c5cff] text-white transition hover:brightness-110 disabled:opacity-35"
                      >
                        <ArrowUp size={18} strokeWidth={2.5} />
                      </button>
                      <button
                        type="button"
                        disabled={!sellHouseCheck.ok}
                        onClick={() => onAction({ type: 'SELL_HOUSE', spaceIndex })}
                        title={sellHouseCheck.reason ?? 'Sell building'}
                        className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-[#4a4180] text-white transition hover:bg-[#5b519c] disabled:opacity-35"
                      >
                        <ArrowDown size={18} strokeWidth={2.5} />
                      </button>
                    </div>
                  ) : (
                    <div />
                  )}

                  <div className="group/sell relative">
                    <button
                      type="button"
                      disabled={!sellPropCheck.ok}
                      onClick={() => {
                        onAction({ type: 'SELL_PROPERTY', spaceIndex });
                        onClose();
                      }}
                      aria-label={`Sell for $${sellRefund}`}
                      className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-[#7c5cff] text-white transition hover:brightness-110 disabled:opacity-35"
                    >
                      <Trash2 size={17} strokeWidth={2.2} />
                    </button>
                    {/* Sell tooltip matching image_900b9937.png */}
                    <div className="pointer-events-none absolute top-full right-0 z-40 mt-2 hidden whitespace-nowrap rounded-lg bg-[#e6e1f4] px-3 py-1.5 text-[11.5px] font-bold text-[#1b142d] shadow-2xl group-hover/sell:block">
                      <span className="absolute right-3 bottom-full border-[5px] border-transparent border-b-[#e6e1f4]" />
                      Sell for ${sellRefund}
                    </div>
                  </div>
                </div>
              )}

              {/* Owner Row */}
              {owner && (
                <div className="mt-4 flex items-center justify-center gap-2 border-t border-[#3a3568] pt-3 text-xs">
                  <span className="text-[#9da4d6]">Owner</span>
                  <span className="font-f4t inline-flex items-center gap-1.5 font-bold text-white">
                    <EyeToken color={owner.color} skin={owner.skin} size={16} />
                    <F4TName
                      userId={owner.id}
                      isBot={owner.isBot}
                      fallbackName={owner.name}
                      inFree4Talk={inFree4Talk}
                      width={106}
                      height={16}
                      fontSize={12}
                      fontWeight={700}
                      color="#ffffff"
                    />
                  </span>
                </div>
              )}

              {/* Bottom Price / House / Hotel Footer */}
              <div className="mt-3 grid grid-cols-3 border-t border-[#3a3568] pt-3 text-center">
                <div className={space.kind !== 'STREET' ? 'col-span-3' : ''}>
                  <div className="text-[10.5px] text-[#9da4d6]">Price</div>
                  <div className="tabular-nums text-sm font-bold text-white">${space.price}</div>
                </div>
                {space.kind === 'STREET' && (
                  <>
                    <div>
                      <Home size={13} className="mx-auto text-[#9da4d6]" />
                      <div className="tabular-nums mt-0.5 text-xs font-bold text-white">
                        ${space.houseCost}
                      </div>
                    </div>
                    <div>
                      <Building2 size={13} className="mx-auto text-[#9da4d6]" />
                      <div className="tabular-nums mt-0.5 text-xs font-bold text-white">
                        ${space.houseCost}
                      </div>
                    </div>
                  </>
                )}
              </div>
            </div>
          ) : (
          <p className="mt-4 py-2 text-center text-sm leading-relaxed text-[#d9dbf7]">
            {space.kind === 'GO' &&
              (game.settings.doubleOnGo
                ? 'Pass START for $200, or land directly on START for $400!'
                : 'Collect $200 every time you pass or land on START.')}
            {space.kind === 'JAIL' &&
              'Passing by is free. If in Prison: pay $50, use a Jail Free card, or roll doubles (forced $50 after 3rd failed roll).'}
            {space.kind === 'FREE_PARKING' &&
              (game.settings.freeParkingJackpot
                ? `Current Vacation pot: $${game.freeParkingPot} on hold.`
                : 'Relax on Vacation! House rules pot is currently turned off.')}
            {space.kind === 'GO_TO_JAIL' && 'Go straight to Prison. Do not collect $200.'}
            {space.kind === 'TAX' &&
              (game.settings.incomeTaxChoice &&
              (space.name.includes('Income') || space.name.includes('Earnings'))
                ? `Choose $${space.taxAmount} flat OR 10% of your net worth.`
                : `Pay $${space.taxAmount} to the Bank.`)}
            {space.kind === 'TAX_REFUND' && `Lucky bonus! Collect $${space.refundAmount ?? 50} from the Bank.`}
            {space.kind === 'CHANCE' && 'Draw a Surprise card and resolve immediately.'}
            {space.kind === 'CHEST' && 'Draw a Treasure card and resolve immediately.'}
          </p>
        )}
        </div>
      </div>
    </div>
  );
};

/* Auction Modal matching image_a7590b84.png */
export const AuctionModal: React.FC<{
  game: GameState;
  myId: string;
  inFree4Talk: boolean;
  isSpectator: boolean;
  onAction: (action: GameAction) => void;
}> = ({ game, myId, inFree4Talk, isSpectator, onAction }) => {
  const auc = game.auction;
  const [now, setNow] = useState<number>(Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 120);
    return () => clearInterval(id);
  }, []);

  const remainingMs = auc ? Math.max(0, auc.endsAt - now) : 0;
  const remainingSec = Math.max(0, Math.ceil(remainingMs / 1000));
  const highestBidderId = auc?.highestBidderId ?? null;

  useEffect(() => {
    if (remainingSec > 0 && remainingSec <= 3 && highestBidderId) {
      playSound('tick');
    }
  }, [remainingSec, highestBidderId]);

  if (!auc) return null;

  const isWorldMap = isAirportMap(game.settings.boardMap);
  const space = getBoardSpaces(game.settings.boardMap)[auc.spaceIndex];
  const highestBidder = auc.highestBidderId ? getPlayerById(game, auc.highestBidderId) : undefined;
  const myPlayer = getPlayerById(game, myId);
  const canBid = !isSpectator && myPlayer && !myPlayer.bankrupt && auc.highestBidderId !== myId;

  const barPct = Math.max(0, Math.min(100, (remainingMs / AUCTION_DURATION_MS) * 100));

  const submitBid = (amount: number) => {
    if (!canBid || !myPlayer || amount <= auc.currentBid || amount > myPlayer.cash) return;
    onAction({ type: 'AUCTION_BID', amount });
  };

  return (
    <div className="scroll-thin game-modal-overlay z-50 flex items-center justify-center overflow-y-auto bg-[#090512]/62 p-2.5 backdrop-blur-[2px] sm:p-3">
      <div className="animate-modal-pop my-auto w-full max-w-[540px] rounded-2xl border border-[#34274f] bg-[#140d21]/95 px-3.5 py-4 text-[#f5f2ff] shadow-[0_24px_80px_rgba(0,0,0,0.75)] sm:px-7 sm:py-6">
        <div className="text-center text-xs font-medium text-[#9e93bd]">Auction</div>

        {/* Big Property Header */}
        <div className="mt-2 flex items-center justify-center gap-2.5 text-center">
          {space.countryCode ? (
            <CountryFlag code={space.countryCode} size={28} />
          ) : space.kind === 'RAILROAD' ? (
            isWorldMap ? (
              <Plane size={28} className="text-[#dbeafe]" strokeWidth={2.2} />
            ) : (
              <TrainFront size={28} className="text-[#dbeafe]" strokeWidth={2.2} />
            )
          ) : space.kind === 'UTILITY' ? (
            space.utilityIcon === 'GAS' ? (
              <Flame size={28} className="text-[#fb923c]" fill="#fb923c" fillOpacity={0.25} />
            ) : space.utilityIcon === 'WATER' ? (
              <Droplets size={28} className="text-[#38bdf8]" fill="#38bdf8" fillOpacity={0.25} />
            ) : (
              <Zap size={28} className="text-[#facc15]" fill="#facc15" fillOpacity={0.25} />
            )
          ) : null}
          <h2 className="text-2xl font-bold tracking-tight text-white">{space.name}</h2>
        </div>

        {/* Split Body: Left Live Bidding / Right Property Rent Card */}
        <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-[1.15fr_1fr] sm:items-start">
          {/* LEFT: Current Bid, Sold in bar, +$2/+$10/+$100 cards, Live Bid Feed */}
          <div>
            <div className="text-xs font-medium text-[#b5aad1]">Current bid</div>
            <div className="mt-2 flex items-center gap-3">
              {highestBidder ? (
                <F4TAvatar
                  userId={highestBidder.id}
                  isBot={highestBidder.isBot}
                  color={highestBidder.color}
                  skin={highestBidder.skin}
                  label={highestBidder.name}
                  size={44}
                  inFree4Talk={inFree4Talk}
                />
              ) : (
                <div className="flex h-[44px] w-[44px] items-center justify-center rounded-full border border-[#46366c] bg-[#241b38] text-[#9489b3]">
                  <Gavel size={18} />
                </div>
              )}
              <span
                key={`bid-${auc.currentBid}`}
                className="animate-bid-pop tabular-nums text-3xl font-bold tracking-tight text-white"
              >
                ${auc.currentBid}
              </span>
            </div>

            {/* Ends in N... shrinking countdown bar matching image_7bc7d63f.png */}
            <div className="mt-4 flex items-center justify-end gap-1.5 text-xs font-semibold text-[#d1c9e6]">
              <span>Ends in {remainingSec}...</span>
              <Gavel size={13} className="text-[#c4b5fd]" />
            </div>
            <div className="mt-1.5 h-[10px] w-full overflow-hidden rounded-full bg-[#2a2042]">
              <div
                className="h-full rounded-full transition-[width] duration-100 ease-linear"
                style={{
                  width: `${barPct}%`,
                  background:
                    highestBidder
                      ? barPct > 35
                        ? 'linear-gradient(90deg, #4ade80 0%, #7ad957 100%)'
                        : 'linear-gradient(90deg, #f59e0b 0%, #ef4444 100%)'
                      : '#f5f2ff',
                }}
              />
            </div>

            {/* I'm bidding... 3 stacked increment buttons */}
            <div className="mt-5 text-xs font-medium text-[#b5aad1]">I&apos;m bidding...</div>
            <div className="mt-2 grid grid-cols-3 gap-2">
              {([2, 10, 100] as const).map((inc) => {
                const targetAmt = auc.currentBid + inc;
                const disabled = !canBid || !myPlayer || targetAmt > myPlayer.cash;
                return (
                  <button
                    key={inc}
                    type="button"
                    disabled={disabled}
                    onClick={() => submitBid(targetAmt)}
                    className="flex min-h-[54px] flex-col items-center justify-center rounded-lg border border-[#7c61ff]/45 bg-[#5b479e]/85 px-2 py-2 text-center transition hover:bg-[#6e56bf] active:translate-y-[1px] disabled:cursor-not-allowed disabled:opacity-35"
                  >
                    <span className="tabular-nums text-sm font-bold text-white">${targetAmt}</span>
                    <span className="tabular-nums text-[11px] font-medium text-[#ddd6fe]">
                      +${inc}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Fading live bid feed */}
            <div className="mt-4 space-y-1.5">
              {auc.bidHistory.length === 0 ? (
                <div className="text-center text-xs text-[#7e729e]">Waiting for first bid…</div>
              ) : (
                auc.bidHistory.slice(0, 4).map((b, idx) => {
                  const bidder = getPlayerById(game, b.bidderId);
                  if (!bidder) return null;
                  const opacity = Math.max(0.32, 1 - idx * 0.2);
                  return (
                    <div
                      key={b.seq}
                      className={`flex items-center justify-center gap-1.5 text-xs ${
                        idx === 0 ? 'font-bold text-white' : 'font-medium text-[#c5bde0]'
                      }`}
                      style={{ opacity }}
                    >
                      <EyeToken color={bidder.color} skin={bidder.skin} size={15} />
                      <F4TName
                        userId={bidder.id}
                        isBot={bidder.isBot}
                        fallbackName={bidder.name}
                        inFree4Talk={inFree4Talk}
                        width={98}
                        height={16}
                        fontSize={12}
                        fontWeight={idx === 0 ? 700 : 500}
                        color={idx === 0 ? '#ffffff' : '#c5bde0'}
                        textAlign="left"
                      />
                      <span className="tabular-nums">bids ${b.amount}</span>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* RIGHT: Sleek Dark Indigo Property Card with faint country flag watermark matching image_7bc7d63f.png */}
          <div className="relative flex flex-col justify-between overflow-hidden rounded-xl border border-[#3e376e] bg-[#211f47] p-4 shadow-xl">
            {space.countryCode && (
              <div className="pointer-events-none absolute inset-0 flex scale-[1.2] items-center justify-center opacity-[0.12] blur-[6px]">
                <CountryFlag code={space.countryCode} size={210} />
              </div>
            )}
            <div className="relative z-10">
              <div className="flex flex-col items-center text-center">
                {space.countryCode ? (
                  <CountryFlag code={space.countryCode} size={30} />
                ) : space.kind === 'RAILROAD' ? (
                  isWorldMap ? (
                    <Plane size={30} className="text-[#e2e8f0]" />
                  ) : (
                    <TrainFront size={30} className="text-[#e2e8f0]" />
                  )
                ) : space.kind === 'UTILITY' ? (
                  space.utilityIcon === 'GAS' ? (
                    <Flame size={30} className="text-[#fb923c]" />
                  ) : space.utilityIcon === 'WATER' ? (
                    <Droplets size={30} className="text-[#38bdf8]" />
                  ) : (
                    <Zap size={30} className="text-[#facc15]" />
                  )
                ) : (
                  <span
                    className="h-4 w-16 rounded-full"
                    style={{ backgroundColor: space.group ? GROUP_COLORS[space.group] : '#6b4eff' }}
                  />
                )}
                <div className="mt-2 text-lg font-bold text-white">{space.name}</div>
              </div>

              <div className="mt-4 flex justify-between border-b border-[#3a3568] pb-1 text-[11px] font-semibold text-[#9da4d6]">
                <span className="underline">when</span>
                <span className="underline">get</span>
              </div>

              <div className="mt-2 space-y-2 text-xs text-[#e5e7fb]">
                {space.kind === 'RAILROAD' &&
                  [1, 2, 3, 4].map((n) => (
                    <div key={n} className="flex justify-between gap-2">
                      <span>
                        {n === 1
                          ? isWorldMap
                            ? 'one airport is owned'
                            : 'one railroad is owned'
                          : isWorldMap
                            ? `${n} airports are owned`
                            : `${n} railroads are owned`}
                      </span>
                      <span className="tabular-nums font-bold">${25 * Math.pow(2, n - 1)}</span>
                    </div>
                  ))}
                {space.kind === 'STREET' && space.rent && (
                  <>
                    <div className="flex justify-between">
                      <span>with rent</span>
                      <span className="tabular-nums font-bold">${space.rent[0]}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>with one house</span>
                      <span className="tabular-nums font-bold">${space.rent[1]}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>with two houses</span>
                      <span className="tabular-nums font-bold">${space.rent[2]}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>with three houses</span>
                      <span className="tabular-nums font-bold">${space.rent[3]}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>with four houses</span>
                      <span className="tabular-nums font-bold">${space.rent[4]}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>with a hotel</span>
                      <span className="tabular-nums font-bold text-[#a78bfa]">${space.rent[5]}</span>
                    </div>
                  </>
                )}
                {space.kind === 'UTILITY' && (
                  <>
                    <div className="flex justify-between">
                      <span>one utility is owned</span>
                      <span className="font-bold">4× dice</span>
                    </div>
                    <div className="flex justify-between">
                      <span>both utilities are owned</span>
                      <span className="font-bold">10× dice</span>
                    </div>
                  </>
                )}
              </div>
            </div>

            <div className="relative z-10 mt-5 grid grid-cols-3 border-t border-[#3a3568] pt-3 text-center">
              <div className={space.kind !== 'STREET' ? 'col-span-3' : ''}>
                <div className="text-[11px] font-medium text-[#9da4d6]">Price</div>
                <div className="tabular-nums text-sm font-bold text-white">${space.price}</div>
              </div>
              {space.kind === 'STREET' && (
                <>
                  <div>
                    <Home size={13} className="mx-auto text-[#9da4d6]" />
                    <div className="tabular-nums mt-0.5 text-xs font-bold text-white">
                      ${space.houseCost}
                    </div>
                  </div>
                  <div>
                    <Building2 size={13} className="mx-auto text-[#9da4d6]" />
                    <div className="tabular-nums mt-0.5 text-xs font-bold text-white">
                      ${space.houseCost}
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

/* Your Time Ran Out Modal matching image_f7880a68.png */
export const TimeOutModal: React.FC<{
  onKeepWatching: () => void;
  onBackHome: () => void;
}> = ({ onKeepWatching, onBackHome }) => (
  <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0a0612]/78 p-4 backdrop-blur-xs">
    <div className="animate-modal-pop w-full max-w-[440px] rounded-2xl border border-[#34274f] bg-[#201833] px-5 py-6 text-center text-[#f5f2ff] shadow-2xl sm:px-6 sm:py-8">
      <div className="mx-auto flex h-12 w-12 items-center justify-center text-[#f59e0b]">
        <Timer size={46} strokeWidth={2.2} />
      </div>
      <h2 className="mt-3 text-xl font-bold tracking-tight text-white sm:text-2xl">Your time ran out</h2>
      <p className="mx-auto mt-3 max-w-[340px] text-sm leading-relaxed text-[#cfc6e8]">
        You were removed to keep the game moving. You can head back or stay and watch how it ends.
      </p>
      <p className="mt-3 text-xs font-medium text-[#8b80a8]">
        Taking too long forfeits your seat to keep turns fair.
      </p>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5 sm:gap-3">
        <button
          type="button"
          onClick={onKeepWatching}
          className="min-h-[38px] rounded-lg border border-[#4a3c6b] bg-[#30254a] px-4 text-xs font-bold text-[#f5f2ff] hover:bg-[#3d305e]"
        >
          Keep watching
        </button>
        <button
          type="button"
          onClick={onBackHome}
          className="btn-violet min-h-[38px] rounded-lg px-4 text-xs font-bold"
        >
          Back to home
        </button>
      </div>
    </div>
  </div>
);

/* Incoming Trade Offer Banner */
export const IncomingTradeBanner: React.FC<{
  offer: TradeOffer;
  game: GameState;
  myId: string;
  inFree4Talk: boolean;
  onAction: (action: GameAction) => void;
  onClose?: () => void;
  onNegotiate?: () => void;
}> = ({ offer, game, myId, inFree4Talk, onAction, onClose, onNegotiate }) => {
  const from = getPlayerById(game, offer.fromId);
  const to = getPlayerById(game, offer.toId);
  if (!from || !to) return null;
  const isRecipient = myId === offer.toId;
  const isSender = myId === offer.fromId;
  if (!isRecipient && !isSender) return null;

  const isWorldMap = isAirportMap(game.settings.boardMap);
  const spaces = getBoardSpaces(game.settings.boardMap);
  const recipientFee = offer.offerProps.reduce(
    (sum, idx) =>
      sum + (game.properties[idx]?.mortgaged ? Math.ceil((spaces[idx].mortgage ?? 0) * 0.1) : 0),
    0
  );

  const fromPct = from.cash > 0 ? Math.min(100, (offer.offerCash / from.cash) * 100) : 0;
  const toPct = to.cash > 0 ? Math.min(100, (offer.requestCash / to.cash) * 100) : 0;

  const renderPillIcon = (space: BoardSpace) => {
    if (space.countryCode) return <CountryFlag code={space.countryCode} size={17} />;
    if (space.kind === 'RAILROAD') {
      return isWorldMap ? (
        <Plane size={14} className="shrink-0 text-white" />
      ) : (
        <TrainFront size={14} className="shrink-0 text-white" />
      );
    }
    if (space.kind === 'UTILITY') {
      if (space.utilityIcon === 'GAS') return <Flame size={14} className="shrink-0 text-[#fed7aa]" />;
      return space.utilityIcon === 'WATER' ? (
        <Droplets size={14} className="shrink-0 text-[#bae6fd]" />
      ) : (
        <Zap size={14} className="shrink-0 text-[#fef08a]" fill="#facc15" />
      );
    }
    return null;
  };

  return (
    <div className="game-modal-overlay z-40 flex items-center justify-center bg-[#090512]/72 p-2.5 backdrop-blur-[2px] sm:p-3">
      <div className="animate-modal-pop scroll-thin relative max-h-[90dvh] w-full max-w-[470px] overflow-y-auto rounded-2xl border border-[#362854] bg-[#191227] px-3.5 py-4 text-[#f5f2ff] shadow-[0_24px_64px_rgba(0,0,0,0.78)] sm:px-6 sm:py-5">
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="absolute top-3 right-3 inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#3d2f5e] bg-[#241b38] text-[#c5bde0] hover:bg-[#2f234a] hover:text-white sm:top-3.5 sm:right-3.5"
            aria-label="Close trade view"
          >
            <X size={15} />
          </button>
        )}

        <h3 className="text-center text-[15px] font-semibold text-[#c9c1e0]">View trade</h3>

        {/* Two-column trade breakdown */}
        <div className="mt-4 grid grid-cols-[minmax(0,1fr)_18px_minmax(0,1fr)] items-stretch gap-2 sm:mt-5 sm:gap-4">
          {/* Sender side */}
          <div className="flex min-w-0 flex-col items-center">
            <div className="font-f4t flex items-center gap-1.5 text-[13px] font-extrabold text-white">
              <F4TAvatar
                userId={from.id}
                isBot={from.isBot}
                color={from.color}
                skin={from.skin}
                label={from.name}
                size={18}
                inFree4Talk={inFree4Talk}
              />
              <F4TName
                userId={from.id}
                isBot={from.isBot}
                fallbackName={from.name}
                inFree4Talk={inFree4Talk}
                width={108}
                height={18}
                fontSize={13}
                fontWeight={800}
                color="#ffffff"
              />
            </div>

            {/* Read-only Cash Slider */}
            <div className="mt-4 w-full">
              <div className="relative h-1 w-full rounded-full bg-[#3d305e]">
                <div
                  className="absolute inset-y-0 left-0 rounded-full bg-white"
                  style={{ width: `${fromPct}%` }}
                />
                <span
                  className="absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white shadow"
                  style={{ left: `${fromPct}%` }}
                />
              </div>
              <div className="mt-1.5 flex justify-between font-mono text-[10px] font-semibold text-[#9a90b8]">
                <span>0</span>
                <span>{from.cash}</span>
              </div>
              <div className="mt-1 flex justify-center">
                <span className="tabular-nums rounded-full bg-[#7451f5] px-3 py-0.5 text-[12px] font-extrabold text-white shadow-[0_3px_10px_rgba(116,81,245,0.4)]">
                  {offer.offerCash} $
                </span>
              </div>
            </div>

            {/* Offered Property Pills */}
            <div className="mt-4 flex w-full flex-col gap-1.5">
              {offer.offerProps.map((idx) => {
                const space = spaces[idx];
                const isMort = Boolean(game.properties[idx]?.mortgaged);
                return (
                  <div
                    key={idx}
                    className="flex w-full items-center justify-between gap-2 rounded-lg bg-[#6c4eff] px-2.5 py-2 text-[12px] font-bold text-white shadow-sm"
                  >
                    <span className="flex min-w-0 items-center gap-1.5">
                      {renderPillIcon(space)}
                      <span className="truncate">{space.shortName}</span>
                    </span>
                    <span className="tabular-nums flex shrink-0 items-center gap-1 text-[11px] font-bold text-white/90">
                      {isMort && <HandCoins size={12} />}
                      ${space.price ?? 0}
                    </span>
                  </div>
                );
              })}
              {offer.offerJailCards > 0 && (
                <div className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#342654] px-2.5 py-1.5 text-[11px] font-bold text-[#e2dbff]">
                  <KeyRound size={12} />
                  {offer.offerJailCards} Jail Card
                </div>
              )}
              {offer.offerProps.length === 0 && offer.offerJailCards === 0 && (
                <div className="py-2 text-center text-[11px] text-[#756b96]">No properties</div>
              )}
            </div>
          </div>

          {/* Center divider */}
          <div className="flex flex-col items-center justify-start pt-0.5">
            <ArrowLeftRight size={14} className="text-[#a59bc2]" />
            <div className="mt-3 w-[1px] flex-1 bg-gradient-to-b from-[#3d2e5f] to-transparent" />
          </div>

          {/* Recipient side */}
          <div className="flex min-w-0 flex-col items-center">
            <div className="font-f4t flex items-center gap-1.5 text-[13px] font-extrabold text-white">
              <F4TAvatar
                userId={to.id}
                isBot={to.isBot}
                color={to.color}
                skin={to.skin}
                label={to.name}
                size={18}
                inFree4Talk={inFree4Talk}
              />
              <F4TName
                userId={to.id}
                isBot={to.isBot}
                fallbackName={to.name}
                inFree4Talk={inFree4Talk}
                width={108}
                height={18}
                fontSize={13}
                fontWeight={800}
                color="#ffffff"
              />
            </div>

            {/* Read-only Cash Slider */}
            <div className="mt-4 w-full">
              <div className="relative h-1 w-full rounded-full bg-[#3d305e]">
                <div
                  className="absolute inset-y-0 left-0 rounded-full bg-white"
                  style={{ width: `${toPct}%` }}
                />
                <span
                  className="absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white shadow"
                  style={{ left: `${toPct}%` }}
                />
              </div>
              <div className="mt-1.5 flex justify-between font-mono text-[10px] font-semibold text-[#9a90b8]">
                <span>0</span>
                <span>{to.cash}</span>
              </div>
              <div className="mt-1 flex justify-center">
                <span className="tabular-nums rounded-full bg-[#7451f5] px-3 py-0.5 text-[12px] font-extrabold text-white shadow-[0_3px_10px_rgba(116,81,245,0.4)]">
                  {offer.requestCash} $
                </span>
              </div>
            </div>

            {/* Requested Property Pills */}
            <div className="mt-4 flex w-full flex-col gap-1.5">
              {offer.requestProps.map((idx) => {
                const space = spaces[idx];
                const isMort = Boolean(game.properties[idx]?.mortgaged);
                return (
                  <div
                    key={idx}
                    className="flex w-full items-center justify-between gap-2 rounded-lg bg-[#6c4eff] px-2.5 py-2 text-[12px] font-bold text-white shadow-sm"
                  >
                    <span className="flex min-w-0 items-center gap-1.5">
                      {renderPillIcon(space)}
                      <span className="truncate">{space.shortName}</span>
                    </span>
                    <span className="tabular-nums flex shrink-0 items-center gap-1 text-[11px] font-bold text-white/90">
                      {isMort && <HandCoins size={12} />}
                      ${space.price ?? 0}
                    </span>
                  </div>
                );
              })}
              {offer.requestJailCards > 0 && (
                <div className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#342654] px-2.5 py-1.5 text-[11px] font-bold text-[#e2dbff]">
                  <KeyRound size={12} />
                  {offer.requestJailCards} Jail Card
                </div>
              )}
              {offer.requestProps.length === 0 && offer.requestJailCards === 0 && (
                <div className="py-2 text-center text-[11px] text-[#756b96]">No properties</div>
              )}
            </div>
          </div>
        </div>

        {isRecipient && recipientFee > 0 && (
          <div className="mt-3 text-center text-[11px] font-bold text-[#fca5a5]">
            10% mortgage transfer fee: ${recipientFee}
          </div>
        )}

        {/* Action Buttons */}
        <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
          {isRecipient ? (
            <>
              <button
                type="button"
                onClick={() => onAction({ type: 'ACCEPT_TRADE', tradeId: offer.id })}
                className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-[#48c76f] px-4 text-[13px] font-extrabold text-white shadow-sm transition hover:bg-[#3cb461]"
              >
                <Check size={15} strokeWidth={2.8} />
                Confirm
              </button>
              <button
                type="button"
                onClick={() => onAction({ type: 'REJECT_TRADE', tradeId: offer.id })}
                className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-[#f16343] px-4 text-[13px] font-extrabold text-white shadow-sm transition hover:bg-[#df5334]"
              >
                <X size={15} strokeWidth={2.8} />
                Decline
              </button>
              {onNegotiate && (
                <button
                  type="button"
                  onClick={() => {
                    onAction({ type: 'REJECT_TRADE', tradeId: offer.id });
                    onNegotiate();
                  }}
                  className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-[#7652f0] px-4 text-[13px] font-extrabold text-white shadow-sm transition hover:bg-[#6641e2]"
                >
                  <Pencil size={14} strokeWidth={2.4} />
                  Negotiate
                </button>
              )}
            </>
          ) : (
            <button
              type="button"
              onClick={() => onAction({ type: 'CANCEL_TRADE', tradeId: offer.id })}
              className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-[#f16343] px-5 text-[13px] font-extrabold text-white shadow-sm transition hover:bg-[#df5334]"
            >
              <X size={15} strokeWidth={2.6} />
              Cancel offer
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

/* Visual How to Play Guide matching image_2de8a114.png (branded Monopoly) */
export const RulesModal: React.FC<{ onClose: () => void }> = ({ onClose }) => (
  <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0a0612]/80 p-2.5 backdrop-blur-xs sm:p-3">
    <div className="scroll-thin relative max-h-[90dvh] w-full max-w-[660px] overflow-y-auto rounded-2xl border border-[#3e315c] bg-[#1a1328] p-4 text-[#f5f2ff] shadow-2xl sm:p-7">
      <button
        type="button"
        onClick={onClose}
        className="absolute top-3.5 right-3.5 inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#45356a] bg-[#2a1f44] text-[#c5bde0] hover:text-white"
        aria-label="Close guide"
      >
        <X size={16} />
      </button>

      <p className="max-w-[520px] pr-8 text-sm leading-relaxed text-[#e5dff7]">
        <strong>Monopoly Game</strong> is a free online multiplayer board game. Play in your browser with
        friends or bots. No sign up or download is required!
      </p>

      <div className="mt-5 grid grid-cols-1 gap-6 sm:grid-cols-[1.25fr_1fr] sm:items-start">
        <div className="space-y-4">
          <h2 className="text-lg font-bold text-[#9f89ff]">How to play</h2>

          <div className="flex items-start gap-3">
            <Banknote size={22} className="mt-0.5 shrink-0 text-[#4ade80]" />
            <div className="text-sm font-bold text-white">
              All players start with $2000 (or $5000 on World Wonders).
            </div>
          </div>

          <div className="flex items-start gap-3">
            <Dices size={22} className="mt-0.5 shrink-0 text-[#f472b6]" />
            <div>
              <div className="text-sm font-bold text-white">
                On your turn, roll the dice to move forward.
              </div>
              <div className="text-xs text-[#9489b3]">Got doubles? You&apos;ll have another turn!</div>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <Building2 size={22} className="mt-0.5 shrink-0 text-[#facc15]" />
            <div>
              <div className="text-sm font-bold text-white">
                Purchase valuable properties and grow your financial empire.
              </div>
              <div className="text-xs text-[#9489b3]">
                Once you own a property, other players will pay rent when they land on it.
              </div>
            </div>
          </div>

          <div className="border-t border-[#2f2347] pt-4">
            <h3 className="text-base font-bold leading-snug text-white">
              Own a full property set? Start building houses and hotels
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-[#9489b3]">
              Players will pay you a large amount of money when they land on properties with
              buildings. Build hotels to maximize income and make other players lose their money.
            </p>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {[
                { name: 'Rome', code: 'IT' as const, badge: '× 3', col: '#a3e635' },
                { name: 'Milan', code: 'IT' as const, badge: 'HOTEL', col: '#facc15' },
                { name: 'Venice', code: 'IT' as const, badge: '× 4', col: '#a3e635' },
              ].map((t) => (
                <div
                  key={t.name}
                  className="flex flex-col items-center rounded-lg border border-[#3e315c] bg-[#241b36] px-2.5 py-2"
                >
                  <CountryFlag code={t.code} size={18} />
                  <span className="mt-1 text-[10px] font-bold text-white">{t.name}</span>
                  <span
                    className="mt-1 rounded px-1.5 py-0.5 text-[9.5px] font-black text-[#130d21]"
                    style={{ backgroundColor: t.col }}
                  >
                    {t.badge}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-3 border-t border-[#2f2347] pt-4">
            <Flag size={20} className="shrink-0 text-[#a78bfa]" />
            <div className="text-sm font-bold text-white">Be rich. Get richer. Do not bankrupt.</div>
          </div>
        </div>

        {/* Sample dark indigo property rent card matching image_2de8a114.png */}
        <div className="rounded-xl border border-[#3c366b] bg-[#211f47] p-4 shadow-xl">
          <div className="text-center text-base font-bold text-white">Tel Aviv</div>
          <div className="mt-3 flex justify-between border-b border-[#3a3568] pb-1 text-[10.5px] text-[#9da4d6]">
            <span className="underline">when</span>
            <span className="underline">get</span>
          </div>
          <div className="mt-2 space-y-1 text-[11px] text-[#e5e7fb]">
            {[
              ['with rent', '$ 6', true],
              ['with one house', '$ 30', false],
              ['with two houses', '$ 90', false],
              ['with three houses', '$ 260', false],
              ['with four houses', '$ 380', false],
              ['with a hotel', '$ 540', false],
            ].map(([lbl, val, hi]) => (
              <div
                key={lbl as string}
                className={`flex justify-between rounded px-1.5 py-0.5 ${hi ? 'bg-white/12 font-bold text-white' : ''}`}
              >
                <span>{lbl}</span>
                <span className="tabular-nums">{val}</span>
              </div>
            ))}
          </div>
          <div className="mt-3 flex items-center justify-between">
            <div className="flex gap-1.5">
              <span className="inline-flex h-7 w-7 items-center justify-center rounded bg-[#7c5cff] text-white">
                <ArrowUp size={13} />
              </span>
              <span className="inline-flex h-7 w-7 items-center justify-center rounded bg-[#4a4180] text-white">
                <ArrowDown size={13} />
              </span>
            </div>
            <span className="inline-flex h-7 w-7 items-center justify-center rounded bg-[#7c5cff] text-white">
              <Trash2 size={13} />
            </span>
          </div>
          <div className="mt-3 grid grid-cols-3 border-t border-[#3a3568] pt-2 text-center text-[10px]">
            <div>
              <div className="text-[#9da4d6]">Price</div>
              <div className="tabular-nums font-bold">$ 100</div>
            </div>
            <div>
              <Home size={11} className="mx-auto text-[#9da4d6]" />
              <div className="tabular-nums font-bold">$ 50</div>
            </div>
            <div>
              <Building2 size={11} className="mx-auto text-[#9da4d6]" />
              <div className="tabular-nums font-bold">$ 50</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
);

/* Game Statistics Leaderboard Card matching image_5667d567.png */
export const GameStatisticsCard: React.FC<{
  game: GameState;
  inFree4Talk: boolean;
}> = ({ game, inFree4Talk }) => {
  const ranked: PlayerState[] = [...game.players].sort((a, b) => {
    if (a.bankrupt !== b.bankrupt) return a.bankrupt ? 1 : -1;
    return (b.turnsSurvived ?? game.turnNumber) - (a.turnsSurvived ?? game.turnNumber);
  });
  const maxTurns = Math.max(1, ...ranked.map((p) => p.turnsSurvived ?? game.turnNumber));

  return (
    <div className="w-full rounded-2xl border border-[#2f2449] bg-[#1c142d] px-3.5 py-4 text-left shadow-xl sm:px-5">
      <div className="text-center text-sm font-semibold text-[#b8add4]">Game statistics</div>
      <div className="mt-3 text-xs font-semibold text-[#9e93bd]">Leaderboard</div>
      <div className="mt-1.5 grid grid-cols-[18px_minmax(0,1.25fr)_minmax(0,1fr)] items-center gap-2 text-[11px] font-medium text-[#7e729e] sm:grid-cols-[20px_1fr_1.4fr] sm:gap-3">
        <span>#</span>
        <span>Player</span>
        <span>Turns survived</span>
      </div>
      <div className="mt-2 space-y-2.5">
        {ranked.map((p, idx) => {
          const isWinner = idx === 0 && !p.bankrupt;
          const turns = p.turnsSurvived ?? game.turnNumber;
          const barPct = isWinner ? 100 : Math.max(18, Math.round((turns / maxTurns) * 100));
          return (
            <div key={p.id} className="grid grid-cols-[18px_minmax(0,1.25fr)_minmax(0,1fr)] items-center gap-2 sm:grid-cols-[20px_1fr_1.4fr] sm:gap-3">
              <span className="tabular-nums text-sm font-semibold text-[#b8add4]">{idx + 1}</span>
              <div className="flex min-w-0 items-center gap-1.5">
                <F4TAvatar
                  userId={p.id}
                  isBot={p.isBot}
                  color={p.color}
                  skin={p.skin}
                  label={p.name}
                  size={24}
                  inFree4Talk={inFree4Talk}
                />
                {game.settings.teamsMode && p.team && (
                  <span
                    className={`inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${TEAM_META[p.team].badgeClass}`}
                    title={`${TEAM_META[p.team].label} Team`}
                  >
                    {p.team === 'ICE' ? (
                      <Snowflake size={10} />
                    ) : p.team === 'FIRE' ? (
                      <Flame size={10} />
                    ) : p.team === 'MINT' ? (
                      <Shield size={10} />
                    ) : (
                      <Sparkles size={10} />
                    )}
                  </span>
                )}
                <F4TName
                  userId={p.id}
                  isBot={p.isBot}
                  fallbackName={p.name}
                  inFree4Talk={inFree4Talk}
                  width={game.settings.teamsMode ? 88 : 106}
                  height={18}
                  fontSize={13}
                  fontWeight={700}
                  color="#ffffff"
                />
              </div>
              <div className="flex h-[24px] w-full items-center">
                <div
                  className="flex h-full items-center justify-end rounded-md px-2.5 text-xs font-bold text-[#140e21] shadow-sm transition-all"
                  style={{ width: `${barPct}%`, backgroundColor: p.color }}
                >
                  {isWinner ? 'winner' : <span className="tabular-nums">{turns}</span>}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

/* Game Over Overlay combining image_fb703e82.png + Game Statistics Leaderboard (image_5667d567.png) */
export const VictoryModal: React.FC<{
  game: GameState;
  inFree4Talk: boolean;
  isHost: boolean;
  onPlayAgain: () => void;
  onReturnTitle: () => void;
}> = ({ game, inFree4Talk, isHost, onPlayAgain, onReturnTitle }) => (
  <div className="scroll-thin fixed inset-0 z-50 flex flex-col items-center justify-center overflow-y-auto bg-[#090512]/80 p-4 backdrop-blur-[2px]">
    <div className="animate-modal-pop relative my-auto flex w-full max-w-[540px] flex-col items-center">
      {/* Hero Game over! matching image_fb703e82.png */}
      <div className="relative flex flex-col items-center py-4 text-center">
        <svg
          width="116"
          height="116"
          viewBox="0 0 110 110"
          className="pointer-events-none mb-[-72px] -rotate-[14deg] opacity-18"
          aria-hidden="true"
        >
          <rect x="8" y="8" width="94" height="94" rx="22" fill="#e5e0f7" />
          <circle cx="34" cy="34" r="9" fill="#130d21" />
          <circle cx="76" cy="34" r="9" fill="#130d21" />
          <circle cx="55" cy="55" r="9" fill="#130d21" />
          <circle cx="34" cy="76" r="9" fill="#130d21" />
          <circle cx="76" cy="76" r="9" fill="#130d21" />
        </svg>
        <h2 className="relative z-10 text-5xl font-bold tracking-tight text-white drop-shadow-[0_6px_22px_rgba(0,0,0,0.85)] sm:text-6xl">
          Game over!
        </h2>
        {game.settings.teamsMode && game.winnerTeam && (
          <div
            className={`relative z-10 mt-2 inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1 text-xs font-bold ${TEAM_META[game.winnerTeam].victoryClass}`}
          >
            {game.winnerTeam === 'ICE' ? (
              <Snowflake size={13} />
            ) : game.winnerTeam === 'FIRE' ? (
              <Flame size={13} />
            ) : game.winnerTeam === 'MINT' ? (
              <Shield size={13} />
            ) : (
              <Sparkles size={13} />
            )}
            {TEAM_META[game.winnerTeam].label} Team wins!
          </div>
        )}

        <div className="relative z-10 mt-6 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={onReturnTitle}
            className="btn-violet inline-flex min-h-[42px] items-center gap-2 rounded-lg px-5 text-sm font-bold"
          >
            <X size={16} />
            Back to lobby
          </button>
          {isHost && (
            <button
              type="button"
              onClick={onPlayAgain}
              className="min-h-[42px] rounded-lg border border-[#4a3c6b] bg-[#2a1f45] px-5 text-sm font-bold text-[#f5f2ff] hover:bg-[#38295c]"
            >
              Play again
            </button>
          )}
        </div>
      </div>

      {/* Game statistics Leaderboard right below */}
      <div className="mt-5 w-full">
        <GameStatisticsCard game={game} inFree4Talk={inFree4Talk} />
      </div>
    </div>
  </div>
);

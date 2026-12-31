import {
  ALL_CARDS_BY_ID,
  CHANCE_CARDS,
  CHEST_CARDS,
  getBoardSpaces,
  getGroupMembers,
  getJailSpaceIndex,
  isOwnableSpace,
} from './boardData';
import {
  BoardMapId,
  DEFAULT_GAME_SETTINGS,
  GameAction,
  GameSettings,
  GameState,
  LobbySeat,
  LogEntry,
  PlayerState,
  PropertyState,
  TeamId,
} from './types';
import { TEAM_META } from './teams';

export const TURN_DURATION_MS = 95_000;
export const TURN_EXTEND_MS = 60_000;
export const AUCTION_DURATION_MS = 9_500;

function shuffle<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function cloneState(s: GameState): GameState {
  return JSON.parse(JSON.stringify(s)) as GameState;
}

function rollDie(): number {
  return 1 + Math.floor(Math.random() * 6);
}

function addLog(
  state: GameState,
  text: string,
  actorId?: string,
  tone: LogEntry['tone'] = 'info',
  spaceIndex?: number
) {
  state.log.unshift({
    id: state.nextLogId++,
    text,
    actorId,
    spaceIndex,
    tone,
  });
  if (state.log.length > 50) state.log.length = 50;
}

export function createInitialGameState(
  seats: LobbySeat[],
  playerNames?: Record<string, string>,
  settings?: Partial<GameSettings>,
  options?: { explicitTeams?: Record<string, TeamId | undefined> }
): GameState {
  const mergedSettings: GameSettings = { ...DEFAULT_GAME_SETTINGS, ...settings };
  const hasExplicitSeatTeams = seats.some((s) => s.team !== undefined);

  const basePlayers: PlayerState[] = seats
    .slice()
    .sort((a, b) => a.seatIndex - b.seatIndex)
    .map((seat, idx) => ({
      id: seat.userId,
      name:
        playerNames?.[seat.userId] ??
        (seat.isBot ? `Bot ${idx + 1}` : `Player ${idx + 1}`),
      isBot: seat.isBot,
      color: seat.color,
      skin: seat.skin,
      team: mergedSettings.teamsMode
        ? options?.explicitTeams
          ? options.explicitTeams[seat.userId]
          : hasExplicitSeatTeams
            ? seat.team
            : idx % 2 === 0
              ? 'ICE'
              : 'FIRE'
        : undefined,
      tokenShape: seat.tokenShape,
      cash: mergedSettings.startingCash,
      position: 0,
      inJail: false,
      jailTurns: 0,
      jailFreeCards: 0,
      bankrupt: false,
      seatIndex: seat.seatIndex,
      turnsSurvived: 0,
    }));

  const players = mergedSettings.randomizeOrder ? shuffle(basePlayers) : basePlayers;

  const activeSpaces = getBoardSpaces(mergedSettings.boardMap);
  const properties: Record<number, PropertyState> = {};
  for (const space of activeSpaces) {
    if (isOwnableSpace(space)) {
      properties[space.index] = { ownerId: null, houses: 0, mortgaged: false };
    }
  }

  return {
    phase: 'ROLL',
    settings: mergedSettings,
    players,
    currentPlayerIndex: 0,
    dice: [1, 1],
    diceSeq: 0,
    doublesCount: 0,
    extraTurnPending: false,
    properties,
    bankHouses: 32,
    bankHotels: 12,
    freeParkingPot: 0,
    chanceDeck: shuffle(CHANCE_CARDS.map((c) => c.id)),
    chestDeck: shuffle(CHEST_CARDS.map((c) => c.id)),
    activeSpaceIndex: null,
    auction: null,
    pendingDebt: null,
    pendingTax: null,
    tradeOffer: null,
    lastCard: null,
    winnerId: null,
    log: [
      {
        id: 1,
        text: mergedSettings.randomizeOrder
          ? 'Game started with a randomized players order. Good luck!'
          : `Game started! Starting cash: $${mergedSettings.startingCash}.`,
        tone: 'info',
      },
    ],
    nextLogId: 2,
    turnNumber: 1,
    turnDeadline: Date.now() + TURN_DURATION_MS,
    turnTimeExtended: false,
    timedOutPlayerIds: [],
  };
}

export function getPlayerById(state: GameState, id: string): PlayerState | undefined {
  return state.players.find((p) => p.id === id);
}

export function getCurrentPlayer(state: GameState): PlayerState {
  return state.players[state.currentPlayerIndex];
}

export function getActivePlayers(state: GameState): PlayerState[] {
  return state.players.filter((p) => !p.bankrupt);
}

export function ownsFullColorGroup(state: GameState, playerId: string, spaceIndex: number): boolean {
  const space = getBoardSpaces(state.settings.boardMap)[spaceIndex];
  if (!space?.group || space.kind !== 'STREET') return false;
  return getGroupMembers(state.settings.boardMap, space.group).every(
    (idx) => state.properties[idx]?.ownerId === playerId
  );
}

export function groupHasAnyBuildings(state: GameState, spaceIndex: number): boolean {
  const space = getBoardSpaces(state.settings.boardMap)[spaceIndex];
  if (!space?.group) return false;
  return getGroupMembers(state.settings.boardMap, space.group).some(
    (idx) => (state.properties[idx]?.houses ?? 0) > 0
  );
}

export function groupHasAnyMortgaged(state: GameState, spaceIndex: number): boolean {
  const space = getBoardSpaces(state.settings.boardMap)[spaceIndex];
  if (!space?.group) return false;
  return getGroupMembers(state.settings.boardMap, space.group).some((idx) =>
    Boolean(state.properties[idx]?.mortgaged)
  );
}

export function getUnmortgageCost(spaceIndex: number, mapId: BoardMapId = 'WORLD'): number {
  const mortgage = getBoardSpaces(mapId)[spaceIndex]?.mortgage ?? 0;
  return Math.ceil(mortgage * 1.1);
}

export function canBuildHouseOn(
  state: GameState,
  playerId: string,
  spaceIndex: number
): { ok: boolean; reason?: string } {
  const space = getBoardSpaces(state.settings.boardMap)[spaceIndex];
  const prop = state.properties[spaceIndex];
  const player = getPlayerById(state, playerId);
  if (!space || !prop || !player || player.bankrupt) return { ok: false, reason: 'Invalid property' };
  if (space.kind !== 'STREET' || !space.group || !space.houseCost) return { ok: false, reason: 'Not a street' };
  if (prop.ownerId !== playerId) return { ok: false, reason: 'Not owner' };
  if (!ownsFullColorGroup(state, playerId, spaceIndex)) return { ok: false, reason: 'Need full color set' };
  if (groupHasAnyMortgaged(state, spaceIndex)) return { ok: false, reason: 'Unmortgage full set first' };
  if (prop.houses >= 5) return { ok: false, reason: 'Hotel already built' };
  if (player.cash < space.houseCost) return { ok: false, reason: `Need $${space.houseCost}` };

  if (state.settings.evenBuilding) {
    const members = getGroupMembers(state.settings.boardMap, space.group);
    const minHouses = Math.min(...members.map((idx) => state.properties[idx]?.houses ?? 0));
    if (prop.houses > minHouses) return { ok: false, reason: 'Build evenly across set' };
  }

  if (prop.houses === 4) {
    if (state.bankHotels <= 0) return { ok: false, reason: 'Bank out of hotels' };
  } else if (state.bankHouses <= 0) {
    return { ok: false, reason: 'Bank out of houses' };
  }
  return { ok: true };
}

export function canSellHouseOn(
  state: GameState,
  playerId: string,
  spaceIndex: number
): { ok: boolean; reason?: string } {
  const space = getBoardSpaces(state.settings.boardMap)[spaceIndex];
  const prop = state.properties[spaceIndex];
  const player = getPlayerById(state, playerId);
  if (!space || !prop || !player || player.bankrupt) return { ok: false, reason: 'Invalid' };
  if (space.kind !== 'STREET' || !space.group || !space.houseCost) return { ok: false, reason: 'Not a street' };
  if (prop.ownerId !== playerId) return { ok: false, reason: 'Not owner' };
  if (prop.houses <= 0) return { ok: false, reason: 'No buildings' };

  if (state.settings.evenBuilding) {
    const members = getGroupMembers(state.settings.boardMap, space.group);
    const maxHouses = Math.max(...members.map((idx) => state.properties[idx]?.houses ?? 0));
    if (prop.houses < maxHouses) return { ok: false, reason: 'Sell evenly across set' };
  }

  if (prop.houses === 5 && state.bankHouses < 4) {
    return { ok: false, reason: 'Bank needs 4 houses to break hotel' };
  }
  return { ok: true };
}

export function canMortgage(
  state: GameState,
  playerId: string,
  spaceIndex: number
): { ok: boolean; reason?: string } {
  if (!state.settings.mortgageEnabled) return { ok: false, reason: 'Mortgages disabled in match rules' };
  const space = getBoardSpaces(state.settings.boardMap)[spaceIndex];
  const prop = state.properties[spaceIndex];
  if (!space || !prop || !isOwnableSpace(space)) return { ok: false, reason: 'Invalid' };
  if (prop.ownerId !== playerId) return { ok: false, reason: 'Not owner' };
  if (prop.mortgaged) return { ok: false, reason: 'Already mortgaged' };
  if (space.kind === 'STREET' && groupHasAnyBuildings(state, spaceIndex)) {
    return { ok: false, reason: 'Sell all buildings in set first' };
  }
  return { ok: true };
}

export function canSellProperty(
  state: GameState,
  playerId: string,
  spaceIndex: number
): { ok: boolean; reason?: string } {
  const space = getBoardSpaces(state.settings.boardMap)[spaceIndex];
  const prop = state.properties[spaceIndex];
  if (!space || !prop || !isOwnableSpace(space)) return { ok: false, reason: 'Invalid' };
  if (prop.ownerId !== playerId) return { ok: false, reason: 'Not owner' };
  if (space.kind === 'STREET' && groupHasAnyBuildings(state, spaceIndex)) {
    return { ok: false, reason: 'Sell all buildings in set first' };
  }
  return { ok: true };
}

export function canUnmortgage(
  state: GameState,
  playerId: string,
  spaceIndex: number
): { ok: boolean; reason?: string } {
  const prop = state.properties[spaceIndex];
  const player = getPlayerById(state, playerId);
  if (!prop || !player) return { ok: false, reason: 'Invalid' };
  if (prop.ownerId !== playerId) return { ok: false, reason: 'Not owner' };
  if (!prop.mortgaged) return { ok: false, reason: 'Not mortgaged' };
  const cost = getUnmortgageCost(spaceIndex, state.settings.boardMap);
  if (player.cash < cost) return { ok: false, reason: `Need $${cost}` };
  return { ok: true };
}

export function calculateRent(
  state: GameState,
  spaceIndex: number,
  diceTotal: number,
  opts?: { doubleRailroad?: boolean; tenXUtility?: boolean }
): number {
  const space = getBoardSpaces(state.settings.boardMap)[spaceIndex];
  const prop = state.properties[spaceIndex];
  if (!space || !prop || !prop.ownerId || prop.mortgaged) return 0;

  if (state.settings.noRentInJail) {
    const owner = getPlayerById(state, prop.ownerId);
    if (owner?.inJail) return 0;
  }

  if (space.kind === 'STREET' && space.rent) {
    if (prop.houses > 0) return space.rent[prop.houses];
    const hasMonopoly = ownsFullColorGroup(state, prop.ownerId, spaceIndex);
    return hasMonopoly && state.settings.doubleRentFullSet ? space.rent[0] * 2 : space.rent[0];
  }

  if (space.kind === 'RAILROAD') {
    const owned = getGroupMembers(state.settings.boardMap, 'RAILROAD').filter(
      (idx) => state.properties[idx]?.ownerId === prop.ownerId
    ).length;
    const base = 25 * Math.pow(2, Math.max(0, owned - 1));
    return opts?.doubleRailroad ? base * 2 : base;
  }

  if (space.kind === 'UTILITY') {
    const owned = getGroupMembers(state.settings.boardMap, 'UTILITY').filter(
      (idx) => state.properties[idx]?.ownerId === prop.ownerId
    ).length;
    const mult = opts?.tenXUtility || owned >= 2 ? 10 : 4;
    return diceTotal * mult;
  }

  return 0;
}

export function getPlayerNetWorth(state: GameState, playerId: string): number {
  const player = getPlayerById(state, playerId);
  if (!player || player.bankrupt) return 0;
  let total = player.cash;
  for (const space of getBoardSpaces(state.settings.boardMap)) {
    const prop = state.properties[space.index];
    if (!prop || prop.ownerId !== playerId) continue;
    total += prop.mortgaged ? (space.mortgage ?? 0) : (space.price ?? 0);
    if (prop.houses > 0 && space.houseCost) {
      total += prop.houses * space.houseCost;
    }
  }
  return total;
}

function addBankFineToPot(state: GameState, amount: number, isTaxOrFine: boolean) {
  if (state.settings.freeParkingJackpot && isTaxOrFine && amount > 0) {
    state.freeParkingPot += amount;
  }
}

function sendToJail(state: GameState, player: PlayerState, reason: string) {
  const jailIdx = getJailSpaceIndex(state.settings.boardMap);
  player.position = jailIdx;
  player.inJail = true;
  player.jailTurns = 0;
  state.doublesCount = 0;
  state.extraTurnPending = false;
  state.activeSpaceIndex = jailIdx;
  addLog(state, `${player.name} was sent to Prison (${reason}).`, player.id, 'alert');
  if (state.phase !== 'PAY_DEBT' && state.phase !== 'AUCTION' && state.phase !== 'GAME_OVER') {
    state.phase = 'END_TURN';
  }
}

function chargePlayer(
  state: GameState,
  debtorId: string,
  creditorId: string | null,
  amount: number,
  reason: string,
  isTaxOrFine = false
): boolean {
  const debtor = getPlayerById(state, debtorId);
  if (!debtor || debtor.bankrupt || amount <= 0) return true;

  if (debtor.cash >= amount) {
    debtor.cash -= amount;
    if (creditorId) {
      const creditor = getPlayerById(state, creditorId);
      if (creditor && !creditor.bankrupt) {
        creditor.cash += amount;
        addLog(state, `${debtor.name} paid $${amount} to ${creditor.name} (${reason}).`, debtor.id, 'pay');
      }
    } else {
      addBankFineToPot(state, amount, isTaxOrFine);
      addLog(state, `${debtor.name} paid $${amount} to the Bank (${reason}).`, debtor.id, 'pay');
    }
    return true;
  }

  state.pendingDebt = { debtorId, creditorId, amount, reason };
  state.phase = 'PAY_DEBT';
  addLog(
    state,
    `${debtor.name} owes $${amount} (${reason}) — raise funds or declare bankruptcy.`,
    debtor.id,
    'alert'
  );
  return false;
}

function checkWinner(state: GameState): boolean {
  const alive = getActivePlayers(state);
  if (state.settings.teamsMode && alive.length > 0 && alive.every((p) => Boolean(p.team))) {
    const teamsAlive = new Set(alive.map((p) => p.team).filter(Boolean));
    if (teamsAlive.size === 1) {
      const winTeam = [...teamsAlive][0]!;
      state.winnerTeam = winTeam;
      state.winnerId = alive[0].id;
      state.phase = 'GAME_OVER';
      state.auction = null;
      state.pendingDebt = null;
      state.pendingTax = null;
      addLog(
        state,
        `${TEAM_META[winTeam].label} Team wins Monopoly Game!`,
        alive[0].id,
        'gain'
      );
      return true;
    }
  }
  if (alive.length === 1) {
    state.winnerId = alive[0].id;
    state.winnerTeam = alive[0].team ?? null;
    state.phase = 'GAME_OVER';
    state.auction = null;
    state.pendingDebt = null;
    state.pendingTax = null;
    addLog(state, `${alive[0].name} wins Monopoly Game!`, alive[0].id, 'gain');
    return true;
  }
  return false;
}

function finishLandingPhase(state: GameState) {
  if (
    state.phase === 'PAY_DEBT' ||
    state.phase === 'DECIDE_BUY' ||
    state.phase === 'DECIDE_TAX' ||
    state.phase === 'AUCTION' ||
    state.phase === 'GAME_OVER'
  ) {
    return;
  }
  state.phase = state.extraTurnPending ? 'ROLL' : 'END_TURN';
}

function movePlayerTo(
  state: GameState,
  player: PlayerState,
  targetIndex: number,
  collectGo: boolean,
  diceTotal: number,
  opts?: { doubleRailroad?: boolean; tenXUtility?: boolean }
) {
  const prev = player.position;
  if (collectGo && targetIndex < prev) {
    player.cash += 200;
    addLog(state, `${player.name} passed GO and collected $200.`, player.id, 'gain');
  }
  player.position = targetIndex;
  state.activeSpaceIndex = targetIndex;
  resolveLanding(state, player, diceTotal, opts);
}

function drawCard(
  state: GameState,
  deckType: 'CHANCE' | 'CHEST',
  player: PlayerState,
  diceTotal: number
) {
  const deck = deckType === 'CHANCE' ? state.chanceDeck : state.chestDeck;
  if (deck.length === 0) {
    const source = deckType === 'CHANCE' ? CHANCE_CARDS : CHEST_CARDS;
    deck.push(...shuffle(source.map((c) => c.id)));
  }
  const cardId = deck.shift()!;
  const card = ALL_CARDS_BY_ID[cardId];
  if (card.effect.kind !== 'JAIL_FREE') {
    deck.push(cardId);
  }

  state.lastCard = {
    deck: deckType,
    text: card.text,
    byPlayerId: player.id,
    seq: (state.lastCard?.seq ?? 0) + 1,
  };
  addLog(
    state,
    `${player.name} drew ${deckType === 'CHANCE' ? 'Chance' : 'Community Chest'}: ${card.text}`,
    player.id,
    'info'
  );

  const eff = card.effect;
  switch (eff.kind) {
    case 'ADVANCE_TO':
      if (eff.target === 0 && player.position !== 0) {
        player.cash += 200;
        addLog(state, `${player.name} collected $200 for passing GO.`, player.id, 'gain');
      }
      movePlayerTo(state, player, eff.target, eff.target !== 0 && eff.collectGo, diceTotal);
      break;
    case 'GO_TO_JAIL':
      sendToJail(state, player, deckType === 'CHANCE' ? 'Chance card' : 'Community Chest card');
      break;
    case 'BACK_SPACES': {
      const boardLen = getBoardSpaces(state.settings.boardMap).length;
      const next = (player.position - eff.amount + boardLen) % boardLen;
      player.position = next;
      state.activeSpaceIndex = next;
      resolveLanding(state, player, diceTotal);
      break;
    }
    case 'NEAREST_RAILROAD': {
      const stations = getBoardSpaces(state.settings.boardMap)
        .filter((s) => s.kind === 'RAILROAD')
        .map((s) => s.index);
      if (stations.length === 0) {
        finishLandingPhase(state);
        break;
      }
      const next = stations.find((s) => s > player.position) ?? stations[0];
      movePlayerTo(state, player, next, true, diceTotal, { doubleRailroad: true });
      break;
    }
    case 'NEAREST_UTILITY': {
      const utils = getBoardSpaces(state.settings.boardMap)
        .filter((s) => s.kind === 'UTILITY')
        .map((s) => s.index);
      if (utils.length === 0) {
        finishLandingPhase(state);
        break;
      }
      const next = utils.find((u) => u > player.position) ?? utils[0];
      const freshRoll = rollDie() + rollDie();
      movePlayerTo(state, player, next, true, freshRoll, { tenXUtility: true });
      break;
    }
    case 'GAIN':
      player.cash += eff.amount;
      addLog(state, `${player.name} collected $${eff.amount}.`, player.id, 'gain');
      finishLandingPhase(state);
      break;
    case 'PAY':
      if (
        chargePlayer(
          state,
          player.id,
          null,
          eff.amount,
          deckType === 'CHANCE' ? 'Chance' : 'Community Chest',
          true
        )
      ) {
        finishLandingPhase(state);
      }
      break;
    case 'PAY_EACH': {
      const others = getActivePlayers(state).filter((p) => p.id !== player.id);
      const total = others.length * eff.amount;
      if (player.cash >= total) {
        player.cash -= total;
        for (const o of others) o.cash += eff.amount;
        addLog(state, `${player.name} paid $${eff.amount} to each player ($${total}).`, player.id, 'pay');
        finishLandingPhase(state);
      } else {
        chargePlayer(state, player.id, null, total, 'Chairman fee');
        if (state.pendingDebt?.debtorId === player.id) {
          state.pendingDebt.payEachAmount = eff.amount;
        }
      }
      break;
    }
    case 'COLLECT_EACH': {
      const others = getActivePlayers(state).filter((p) => p.id !== player.id);
      let gained = 0;
      for (const o of others) {
        const pay = Math.min(o.cash, eff.amount);
        o.cash -= pay;
        player.cash += pay;
        gained += pay;
      }
      addLog(state, `${player.name} collected $${gained} from other players.`, player.id, 'gain');
      finishLandingPhase(state);
      break;
    }
    case 'REPAIRS': {
      let houses = 0;
      let hotels = 0;
      for (const prop of Object.values(state.properties)) {
        if (prop.ownerId === player.id) {
          if (prop.houses === 5) hotels += 1;
          else houses += prop.houses;
        }
      }
      const total = houses * eff.perHouse + hotels * eff.perHotel;
      if (total === 0) {
        addLog(state, `${player.name} owns no buildings — $0 repairs.`, player.id, 'info');
        finishLandingPhase(state);
      } else if (chargePlayer(state, player.id, null, total, 'Property repairs', true)) {
        finishLandingPhase(state);
      }
      break;
    }
    case 'JAIL_FREE':
      player.jailFreeCards += 1;
      addLog(state, `${player.name} received a Get Out of Jail Free card.`, player.id, 'gain');
      finishLandingPhase(state);
      break;
  }
}

function resolveLanding(
  state: GameState,
  player: PlayerState,
  diceTotal: number,
  opts?: { doubleRailroad?: boolean; tenXUtility?: boolean }
) {
  const space = getBoardSpaces(state.settings.boardMap)[player.position];
  if (!space) return;

  switch (space.kind) {
    case 'GO':
      if (state.settings.doubleOnGo) {
        player.cash += 200; // Extra $200 on top of pass-GO $200
        addLog(state, `${player.name} landed on GO! Double salary bonus +$200.`, player.id, 'gain');
      }
      finishLandingPhase(state);
      break;
    case 'JAIL':
      finishLandingPhase(state);
      break;
    case 'FREE_PARKING':
      if (state.settings.freeParkingJackpot && state.freeParkingPot > 0) {
        const pot = state.freeParkingPot;
        player.cash += pot;
        state.freeParkingPot = 0;
        addLog(state, `${player.name} won the Vacation Cash pot ($${pot})!`, player.id, 'gain');
      }
      finishLandingPhase(state);
      break;
    case 'GO_TO_JAIL':
      sendToJail(state, player, 'landed on Go To Jail');
      break;
    case 'TAX': {
      const flat = space.taxAmount ?? 0;
      const isChoiceTax =
        state.settings.incomeTaxChoice &&
        (space.name.includes('Income') || space.name.includes('Earnings'));
      if (isChoiceTax) {
        const tenPct = Math.round(getPlayerNetWorth(state, player.id) * 0.1);
        state.pendingTax = { playerId: player.id, flatAmount: flat, percentAmount: tenPct };
        state.phase = 'DECIDE_TAX';
        addLog(
          state,
          `${player.name} landed on ${space.name} — choose $${flat} or 10% ($${tenPct}).`,
          player.id,
          'alert',
          space.index
        );
      } else if (chargePlayer(state, player.id, null, flat, space.name, true)) {
        finishLandingPhase(state);
      }
      break;
    }
    case 'TAX_REFUND': {
      const refund = space.refundAmount ?? 50;
      player.cash += refund;
      addLog(state, `${player.name} received $${refund} Tax Refund!`, player.id, 'gain', space.index);
      finishLandingPhase(state);
      break;
    }
    case 'CHANCE':
      drawCard(state, 'CHANCE', player, diceTotal);
      break;
    case 'CHEST':
      drawCard(state, 'CHEST', player, diceTotal);
      break;
    case 'STREET':
    case 'RAILROAD':
    case 'UTILITY': {
      const prop = state.properties[space.index];
      const owner = prop.ownerId ? getPlayerById(state, prop.ownerId) : undefined;
      if (!prop.ownerId) {
        state.phase = 'DECIDE_BUY';
        addLog(
          state,
          `${player.name} landed on unowned ${space.name} ($${space.price}).`,
          player.id,
          'info',
          space.index
        );
      } else if (prop.ownerId === player.id) {
        addLog(state, `${player.name} landed on own property ${space.name}.`, player.id, 'info', space.index);
        finishLandingPhase(state);
      } else if (state.settings.teamsMode && owner?.team && owner.team === player.team) {
        addLog(state, `${player.name} stayed at teammate ${owner.name}'s ${space.name} ($0 rent).`, player.id, 'info', space.index);
        finishLandingPhase(state);
      } else if (prop.mortgaged) {
        addLog(state, `${space.name} is mortgaged — $0 rent owed.`, player.id, 'info', space.index);
        finishLandingPhase(state);
      } else if (state.settings.noRentInJail && owner?.inJail) {
        addLog(state, `${owner.name} is in Prison — $0 rent owed on ${space.name}.`, player.id, 'info', space.index);
        finishLandingPhase(state);
      } else {
        const rent = calculateRent(state, space.index, diceTotal, opts);
        if (chargePlayer(state, player.id, prop.ownerId, rent, `${space.name} rent`)) {
          finishLandingPhase(state);
        }
      }
      break;
    }
  }
}

function startAuction(
  state: GameState,
  spaceIndex: number,
  source: 'DECLINE' | 'BANKRUPTCY',
  queue: number[] = []
) {
  const activeIds = getActivePlayers(state).map((p) => p.id);
  if (activeIds.length === 0) {
    if (state.phase !== 'GAME_OVER') {
      state.phase = state.extraTurnPending ? 'ROLL' : 'END_TURN';
    }
    return;
  }
  state.phase = 'AUCTION';
  state.activeSpaceIndex = spaceIndex;
  state.auction = {
    spaceIndex,
    currentBid: 0,
    highestBidderId: null,
    activeBidderIds: activeIds,
    currentBidderIndex: 0,
    source,
    queue,
    bidHistory: [],
    endsAt: Date.now() + AUCTION_DURATION_MS,
  };
  const space = getBoardSpaces(state.settings.boardMap)[spaceIndex];
  addLog(state, `Auction started for ${space.name}!`, undefined, 'alert', spaceIndex);
}

function finalizeAuctionState(state: GameState) {
  const auc = state.auction;
  if (!auc) return;
  const space = getBoardSpaces(state.settings.boardMap)[auc.spaceIndex];
  if (auc.highestBidderId && auc.currentBid > 0) {
    const winner = getPlayerById(state, auc.highestBidderId);
    if (winner && !winner.bankrupt && winner.cash >= auc.currentBid) {
      winner.cash -= auc.currentBid;
      state.properties[auc.spaceIndex].ownerId = winner.id;
      addLog(
        state,
        `${winner.name} bought ${space.name} by auction for $${auc.currentBid}.`,
        winner.id,
        'gain',
        auc.spaceIndex
      );
    }
  } else {
    addLog(state, `No bids — ${space.name} stays with the Bank.`, undefined, 'info', auc.spaceIndex);
  }
  const nextQueue = [...auc.queue];
  const source = auc.source;
  state.auction = null;
  if (nextQueue.length > 0) {
    const [nextProp, ...rest] = nextQueue;
    startAuction(state, nextProp, 'BANKRUPTCY', rest);
  } else if (source === 'BANKRUPTCY') {
    advanceTurnPointer(state);
  } else if (state.phase !== 'GAME_OVER') {
    state.phase = state.extraTurnPending ? 'ROLL' : 'END_TURN';
  }
}

function advanceTurnPointer(state: GameState) {
  // Credit all surviving players for completing the turn
  for (const p of state.players) {
    if (!p.bankrupt) p.turnsSurvived = (p.turnsSurvived ?? 0) + 1;
  }
  const n = state.players.length;
  for (let i = 1; i <= n; i++) {
    const idx = (state.currentPlayerIndex + i) % n;
    if (!state.players[idx].bankrupt) {
      state.currentPlayerIndex = idx;
      state.doublesCount = 0;
      state.extraTurnPending = false;
      state.turnNumber += 1;
      state.turnDeadline = Date.now() + TURN_DURATION_MS;
      state.turnTimeExtended = false;
      state.phase = 'ROLL';
      return;
    }
  }
}

function completeBankruptcy(
  state: GameState,
  debtorId: string,
  creditorId: string | null,
  opts?: { skipAuction?: boolean }
) {
  const debtor = getPlayerById(state, debtorId);
  if (!debtor || debtor.bankrupt) return;

  const activeSpaces = getBoardSpaces(state.settings.boardMap);
  let buildingCash = 0;
  for (const space of activeSpaces) {
    const prop = state.properties[space.index];
    if (!prop || prop.ownerId !== debtorId) continue;
    if (prop.houses > 0 && space.houseCost) {
      buildingCash += prop.houses * Math.floor(space.houseCost / 2);
      if (prop.houses === 5) state.bankHotels += 1;
      else state.bankHouses += prop.houses;
      prop.houses = 0;
    }
  }

  const remainingCash = debtor.cash + buildingCash;
  const activeDebt = state.pendingDebt?.debtorId === debtorId ? state.pendingDebt : null;
  const isDebtorTurn = getCurrentPlayer(state).id === debtorId;
  debtor.cash = 0;
  debtor.bankrupt = true;
  if (activeDebt) state.pendingDebt = null;
  if (state.pendingTax?.playerId === debtorId) state.pendingTax = null;
  if (state.tradeOffer && (state.tradeOffer.fromId === debtorId || state.tradeOffer.toId === debtorId)) {
    state.tradeOffer = null;
  }

  if (creditorId) {
    const creditor = getPlayerById(state, creditorId);
    if (creditor && !creditor.bankrupt) {
      creditor.cash += remainingCash;
      creditor.jailFreeCards += debtor.jailFreeCards;
      for (const prop of Object.values(state.properties)) {
        if (prop.ownerId === debtorId) prop.ownerId = creditorId;
      }
      addLog(
        state,
        `${debtor.name} went bankrupt! All assets transferred to ${creditor.name}.`,
        debtorId,
        'alert'
      );
    }
    debtor.jailFreeCards = 0;
    if (checkWinner(state)) return;
    if (isDebtorTurn) advanceTurnPointer(state);
  } else {
    if (activeDebt?.payEachAmount && remainingCash > 0) {
      const recipients = getActivePlayers(state).filter((p) => p.id !== debtorId);
      if (recipients.length > 0) {
        const share = Math.floor(remainingCash / recipients.length);
        let rem = remainingCash - share * recipients.length;
        for (const r of recipients) {
          const bonus = rem > 0 ? 1 : 0;
          if (rem > 0) rem -= 1;
          r.cash += share + bonus;
        }
      }
    }
    const toAuction: number[] = [];
    for (const space of activeSpaces) {
      const prop = state.properties[space.index];
      if (!prop || prop.ownerId !== debtorId) continue;
      prop.ownerId = null;
      prop.mortgaged = false;
      prop.houses = 0;
      toAuction.push(space.index);
    }
    debtor.jailFreeCards = 0;
    addLog(
      state,
      opts?.skipAuction
        ? toAuction.length > 0
          ? `${debtor.name}'s properties were returned to the Bank.`
          : `${debtor.name} went bankrupt to the Bank!`
        : `${debtor.name} went bankrupt to the Bank!`,
      debtorId,
      'alert'
    );
    if (checkWinner(state)) return;

    if (!opts?.skipAuction && toAuction.length > 0 && state.settings.auctionsEnabled && isDebtorTurn) {
      const [first, ...rest] = toAuction;
      startAuction(state, first, 'BANKRUPTCY', rest);
    } else if (isDebtorTurn) {
      advanceTurnPointer(state);
    }
  }
}

export interface ActionResult {
  ok: boolean;
  error?: string;
  state: GameState;
  sound?: 'roll' | 'buy' | 'build' | 'cash' | 'jail' | 'bid' | 'gavel' | 'card' | 'win' | 'error';
  bannerSuffix?: string;
  bannerActorId?: string;
}

export function applyGameAction(
  prevState: GameState,
  actorId: string,
  action: GameAction
): ActionResult {
  if (prevState.phase === 'GAME_OVER') {
    return { ok: false, error: 'Game is already over.', state: prevState };
  }

  const state = cloneState(prevState);
  const current = getCurrentPlayer(state);
  if (action.type === 'AUCTION_FINALIZE') {
    if (state.phase !== 'AUCTION' || !state.auction) {
      return { ok: false, error: 'No active auction.', state: prevState };
    }
    finalizeAuctionState(state);
    return { ok: true, state, sound: 'gavel' };
  }

  if (action.type === 'PLAYER_TIMEOUT') {
    const target = getPlayerById(state, action.playerId);
    if (!target || target.bankrupt) {
      return { ok: false, error: 'Player already inactive.', state: prevState };
    }
    state.timedOutPlayerIds = [...(state.timedOutPlayerIds ?? []), target.id];
    addLog(
      state,
      `${target.name} was removed from the game after running out of time.`,
      target.id,
      'alert'
    );
    completeBankruptcy(
      state,
      target.id,
      state.pendingDebt?.debtorId === target.id ? state.pendingDebt.creditorId : null,
      { skipAuction: true }
    );
    return {
      ok: true,
      state,
      sound: state.winnerId ? 'win' : 'jail',
    };
  }

  const actor = getPlayerById(state, actorId);
  if (!actor || actor.bankrupt) {
    return { ok: false, error: 'Player is not active.', state: prevState };
  }

  switch (action.type) {
    case 'ROLL_DICE': {
      if (actor.id !== current.id || state.phase !== 'ROLL') {
        return { ok: false, error: 'Cannot roll right now.', state: prevState };
      }
      const d1 = rollDie();
      const d2 = rollDie();
      const total = d1 + d2;
      const isDoubles = d1 === d2;
      state.dice = [d1, d2];
      state.diceSeq += 1;
      state.extraTurnPending = false;

      const boardLen = getBoardSpaces(state.settings.boardMap).length;
      if (actor.inJail) {
        if (isDoubles) {
          actor.inJail = false;
          actor.jailTurns = 0;
          addLog(state, `${actor.name} rolled doubles (${d1}+${d2}) and exited Prison!`, actor.id, 'gain');
          movePlayerTo(state, actor, (actor.position + total) % boardLen, false, total);
          return {
            ok: true,
            state,
            sound: 'roll',
            bannerActorId: actor.id,
            bannerSuffix: `escaped Prison with ${d1}+${d2}!`,
          };
        }
        actor.jailTurns += 1;
        if (actor.jailTurns >= 3) {
          actor.inJail = false;
          actor.jailTurns = 0;
          addLog(state, `${actor.name} missed 3rd doubles — $50 fine and move ${total}.`, actor.id, 'pay');
          const paid = chargePlayer(state, actor.id, null, 50, 'Prison fine (3rd turn)', true);
          if (paid) movePlayerTo(state, actor, (actor.position + total) % boardLen, false, total);
          return { ok: true, state, sound: 'jail' };
        }
        addLog(state, `${actor.name} rolled ${d1}+${d2} — stays in Prison (${actor.jailTurns}/3).`, actor.id, 'info');
        state.phase = 'END_TURN';
        return { ok: true, state, sound: 'roll' };
      }

      if (isDoubles) {
        state.doublesCount += 1;
        if (state.doublesCount >= 3) {
          sendToJail(state, actor, '3 doubles in a row');
          return {
            ok: true,
            state,
            sound: 'jail',
            bannerActorId: actor.id,
            bannerSuffix: 'rolled 3 doubles → Prison!',
          };
        }
        state.extraTurnPending = true;
        addLog(state, `${actor.name} rolled doubles ${d1}+${d2} (${total}) — extra turn!`, actor.id, 'info');
      } else {
        addLog(state, `${actor.name} rolled ${d1}+${d2} (${total}).`, actor.id, 'info');
      }

      const nextPos = (actor.position + total) % boardLen;
      const passedGo = nextPos < actor.position;
      if (passedGo) {
        actor.cash += 200;
        addLog(state, `${actor.name} passed GO and collected $200.`, actor.id, 'gain');
      }
      actor.position = nextPos;
      state.activeSpaceIndex = nextPos;
      resolveLanding(state, actor, total);

      return {
        ok: true,
        state,
        sound: state.winnerId
          ? 'win'
          : state.lastCard?.seq !== prevState.lastCard?.seq
            ? 'card'
            : actor.inJail
              ? 'jail'
              : 'roll',
      };
    }

    case 'PAY_JAIL_FINE': {
      if (actor.id !== current.id || state.phase !== 'ROLL' || !actor.inJail) {
        return { ok: false, error: 'Not in Jail.', state: prevState };
      }
      if (actor.cash < 50) return { ok: false, error: 'Need $50 to leave Jail.', state: prevState };
      actor.cash -= 50;
      addBankFineToPot(state, 50, true);
      actor.inJail = false;
      actor.jailTurns = 0;
      addLog(state, `${actor.name} paid $50 to get out of prison`, actor.id, 'pay');
      return { ok: true, state, sound: 'cash' };
    }

    case 'USE_JAIL_CARD': {
      if (actor.id !== current.id || state.phase !== 'ROLL' || !actor.inJail) {
        return { ok: false, error: 'Cannot use Jail card now.', state: prevState };
      }
      if (actor.jailFreeCards <= 0) return { ok: false, error: 'No Get Out of Jail Free card.', state: prevState };
      actor.jailFreeCards -= 1;
      actor.inJail = false;
      actor.jailTurns = 0;
      if (!state.chanceDeck.includes('c5')) {
        state.chanceDeck.push('c5');
      } else if (!state.chestDeck.includes('k5')) {
        state.chestDeck.push('k5');
      }
      addLog(state, `${actor.name} used a Get Out of Jail Free card.`, actor.id, 'gain');
      return { ok: true, state, sound: 'card' };
    }

    case 'PAY_TAX_CHOICE': {
      if (state.phase !== 'DECIDE_TAX' || !state.pendingTax || state.pendingTax.playerId !== actor.id) {
        return { ok: false, error: 'No tax choice pending.', state: prevState };
      }
      const tax = state.pendingTax;
      const amount = action.choice === 'PERCENT' ? tax.percentAmount : tax.flatAmount;
      const label = action.choice === 'PERCENT' ? 'Earnings Tax (10%)' : `Earnings Tax ($${tax.flatAmount})`;
      state.pendingTax = null;
      state.phase = 'END_TURN';
      if (chargePlayer(state, actor.id, null, amount, label, true)) {
        finishLandingPhase(state);
      }
      return { ok: true, state, sound: 'cash' };
    }

    case 'BUY_PROPERTY': {
      if (actor.id !== current.id || state.phase !== 'DECIDE_BUY') {
        return { ok: false, error: 'No property to buy.', state: prevState };
      }
      const space = getBoardSpaces(state.settings.boardMap)[actor.position];
      const prop = state.properties[space.index];
      const price = space.price ?? 0;
      if (!prop || prop.ownerId || actor.cash < price) {
        return { ok: false, error: 'Not enough cash to buy.', state: prevState };
      }
      actor.cash -= price;
      prop.ownerId = actor.id;
      addLog(state, `${actor.name} bought ${space.name}`, actor.id, 'gain', space.index);
      state.phase = state.extraTurnPending ? 'ROLL' : 'END_TURN';
      return {
        ok: true,
        state,
        sound: 'buy',
        bannerActorId: actor.id,
        bannerSuffix: `bought ${space.shortName}!`,
      };
    }

    case 'DECLINE_PROPERTY': {
      if (actor.id !== current.id || state.phase !== 'DECIDE_BUY') {
        return { ok: false, error: 'No property to decline.', state: prevState };
      }
      const space = getBoardSpaces(state.settings.boardMap)[actor.position];
      if (state.settings.auctionsEnabled) {
        addLog(
          state,
          `${actor.name} declined ${space.name} — starting auction.`,
          actor.id,
          'info',
          space.index
        );
        startAuction(state, space.index, 'DECLINE');
        return { ok: true, state, sound: 'gavel' };
      }
      addLog(state, `${actor.name} passed on ${space.name}.`, actor.id, 'info', space.index);
      state.phase = state.extraTurnPending ? 'ROLL' : 'END_TURN';
      return { ok: true, state };
    }

    case 'AUCTION_BID': {
      if (state.phase !== 'AUCTION' || !state.auction) {
        return { ok: false, error: 'No active auction.', state: prevState };
      }
      const auc = state.auction;
      if (auc.highestBidderId === actor.id) {
        return { ok: false, error: 'You are already the highest bidder.', state: prevState };
      }
      const bid = Math.floor(action.amount);
      if (bid <= auc.currentBid || bid > actor.cash) {
        return { ok: false, error: `Bid must be > $${auc.currentBid} and <= $${actor.cash}.`, state: prevState };
      }
      auc.currentBid = bid;
      auc.highestBidderId = actor.id;
      auc.endsAt = Date.now() + AUCTION_DURATION_MS;
      auc.bidHistory = [
        { bidderId: actor.id, amount: bid, seq: (auc.bidHistory[0]?.seq ?? 0) + 1 },
        ...auc.bidHistory,
      ].slice(0, 6);
      return { ok: true, state, sound: 'bid' };
    }

    case 'AUCTION_PASS': {
      if (state.phase !== 'AUCTION' || !state.auction) {
        return { ok: false, error: 'No active auction.', state: prevState };
      }
      const auc = state.auction;
      auc.activeBidderIds = auc.activeBidderIds.filter((id) => id !== actor.id);
      if (auc.activeBidderIds.length === 0 || (auc.activeBidderIds.length === 1 && auc.highestBidderId !== null)) {
        finalizeAuctionState(state);
        return { ok: true, state, sound: 'gavel' };
      }
      if (auc.currentBidderIndex >= auc.activeBidderIds.length) auc.currentBidderIndex = 0;
      return { ok: true, state, sound: 'bid' };
    }

    case 'BUILD_HOUSE': {
      const check = canBuildHouseOn(state, actor.id, action.spaceIndex);
      if (!check.ok) return { ok: false, error: check.reason, state: prevState };
      const space = getBoardSpaces(state.settings.boardMap)[action.spaceIndex];
      const prop = state.properties[action.spaceIndex];
      actor.cash -= space.houseCost!;
      if (prop.houses === 4) {
        prop.houses = 5;
        state.bankHotels -= 1;
        state.bankHouses += 4;
        addLog(state, `${actor.name} built a Hotel on ${space.name}!`, actor.id, 'build', space.index);
      } else {
        prop.houses += 1;
        state.bankHouses -= 1;
        addLog(state, `${actor.name} built house #${prop.houses} on ${space.name}.`, actor.id, 'build', space.index);
      }
      return { ok: true, state, sound: 'build' };
    }

    case 'SELL_HOUSE': {
      const check = canSellHouseOn(state, actor.id, action.spaceIndex);
      if (!check.ok) return { ok: false, error: check.reason, state: prevState };
      const space = getBoardSpaces(state.settings.boardMap)[action.spaceIndex];
      const prop = state.properties[action.spaceIndex];
      const refund = Math.floor(space.houseCost! / 2);
      actor.cash += refund;
      if (prop.houses === 5) {
        prop.houses = 4;
        state.bankHotels += 1;
        state.bankHouses -= 4;
        addLog(state, `${actor.name} sold Hotel on ${space.name} for $${refund}.`, actor.id, 'gain', space.index);
      } else {
        prop.houses -= 1;
        state.bankHouses += 1;
        addLog(state, `${actor.name} sold a house on ${space.name} for $${refund}.`, actor.id, 'gain', space.index);
      }
      return { ok: true, state, sound: 'cash' };
    }

    case 'MORTGAGE': {
      const check = canMortgage(state, actor.id, action.spaceIndex);
      if (!check.ok) return { ok: false, error: check.reason, state: prevState };
      const space = getBoardSpaces(state.settings.boardMap)[action.spaceIndex];
      const prop = state.properties[action.spaceIndex];
      const value = space.mortgage ?? 0;
      prop.mortgaged = true;
      actor.cash += value;
      addLog(state, `${actor.name} mortgaged ${space.name} for $${value}.`, actor.id, 'gain', space.index);
      return { ok: true, state, sound: 'cash' };
    }

    case 'UNMORTGAGE': {
      const check = canUnmortgage(state, actor.id, action.spaceIndex);
      if (!check.ok) return { ok: false, error: check.reason, state: prevState };
      const space = getBoardSpaces(state.settings.boardMap)[action.spaceIndex];
      const prop = state.properties[action.spaceIndex];
      const cost = getUnmortgageCost(action.spaceIndex, state.settings.boardMap);
      prop.mortgaged = false;
      actor.cash -= cost;
      addLog(
        state,
        `${actor.name} lifted the mortgage of ${space.name} for $${cost}.`,
        actor.id,
        'pay',
        space.index
      );
      return { ok: true, state, sound: 'cash' };
    }

    case 'SELL_PROPERTY': {
      const check = canSellProperty(state, actor.id, action.spaceIndex);
      if (!check.ok) return { ok: false, error: check.reason, state: prevState };
      const space = getBoardSpaces(state.settings.boardMap)[action.spaceIndex];
      const prop = state.properties[action.spaceIndex];
      const refund = prop.mortgaged ? 0 : (space.mortgage ?? Math.floor((space.price ?? 0) / 2));
      prop.ownerId = null;
      prop.houses = 0;
      prop.mortgaged = false;
      actor.cash += refund;
      addLog(
        state,
        `${actor.name} sold ${space.name} for $${refund}.`,
        actor.id,
        'gain',
        space.index
      );
      return { ok: true, state, sound: 'cash' };
    }

    case 'PROPOSE_TRADE': {
      if (state.phase === 'AUCTION') return { ok: false, error: 'Finish auction first.', state: prevState };
      if (state.tradeOffer) return { ok: false, error: 'Another trade is pending.', state: prevState };
      const { toId, offerCash, requestCash, offerProps, requestProps, offerJailCards, requestJailCards } = action.offer;
      const to = getPlayerById(state, toId);
      if (!to || to.bankrupt || to.id === actor.id) return { ok: false, error: 'Invalid trade partner.', state: prevState };
      if (offerCash < 0 || requestCash < 0 || offerCash > actor.cash || requestCash > to.cash) {
        return { ok: false, error: 'Invalid cash amounts.', state: prevState };
      }
      if (offerJailCards < 0 || requestJailCards < 0 || offerJailCards > actor.jailFreeCards || requestJailCards > to.jailFreeCards) {
        return { ok: false, error: 'Invalid Jail card count.', state: prevState };
      }
      for (const idx of offerProps) {
        if (state.properties[idx]?.ownerId !== actor.id || groupHasAnyBuildings(state, idx)) {
          return { ok: false, error: 'Invalid offered property (sell set buildings first).', state: prevState };
        }
      }
      for (const idx of requestProps) {
        if (state.properties[idx]?.ownerId !== to.id || groupHasAnyBuildings(state, idx)) {
          return { ok: false, error: 'Invalid requested property.', state: prevState };
        }
      }
      if (offerCash === 0 && requestCash === 0 && offerProps.length === 0 && requestProps.length === 0 && offerJailCards === 0 && requestJailCards === 0) {
        return { ok: false, error: 'Trade offer is empty.', state: prevState };
      }
      state.tradeOffer = {
        id: `t-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        fromId: actor.id,
        toId,
        offerCash,
        requestCash,
        offerProps,
        requestProps,
        offerJailCards,
        requestJailCards,
      };
      addLog(state, `${actor.name} proposed a trade to ${to.name}.`, actor.id, 'trade');
      return { ok: true, state, sound: 'bid' };
    }

    case 'ACCEPT_TRADE': {
      const t = state.tradeOffer;
      if (!t || t.id !== action.tradeId || t.toId !== actor.id) {
        return { ok: false, error: 'No valid trade to accept.', state: prevState };
      }
      const from = getPlayerById(state, t.fromId);
      const to = actor;
      if (!from || from.bankrupt) return { ok: false, error: 'Sender no longer active.', state: prevState };

      const activeSpaces = getBoardSpaces(state.settings.boardMap);
      const toFee = t.offerProps.reduce(
        (sum, idx) =>
          sum + (state.properties[idx]?.mortgaged ? Math.ceil((activeSpaces[idx]?.mortgage ?? 0) * 0.1) : 0),
        0
      );
      const fromFee = t.requestProps.reduce(
        (sum, idx) =>
          sum + (state.properties[idx]?.mortgaged ? Math.ceil((activeSpaces[idx]?.mortgage ?? 0) * 0.1) : 0),
        0
      );

      if (from.cash + t.requestCash < t.offerCash + fromFee) {
        return { ok: false, error: 'Proposer cannot cover cash + 10% mortgage fee.', state: prevState };
      }
      if (to.cash + t.offerCash < t.requestCash + toFee) {
        return { ok: false, error: 'You cannot cover cash + 10% mortgage fee.', state: prevState };
      }

      from.cash = from.cash - t.offerCash + t.requestCash - fromFee;
      to.cash = to.cash - t.requestCash + t.offerCash - toFee;
      from.jailFreeCards = from.jailFreeCards - t.offerJailCards + t.requestJailCards;
      to.jailFreeCards = to.jailFreeCards - t.requestJailCards + t.offerJailCards;
      for (const idx of t.offerProps) state.properties[idx].ownerId = to.id;
      for (const idx of t.requestProps) state.properties[idx].ownerId = from.id;

      state.tradeOffer = null;
      addLog(state, `${to.name} accepted trade with ${from.name}!`, to.id, 'trade');
      return { ok: true, state, sound: 'buy', bannerActorId: to.id, bannerSuffix: 'accepted a trade!' };
    }

    case 'REJECT_TRADE': {
      const t = state.tradeOffer;
      if (!t || t.id !== action.tradeId || t.toId !== actor.id) {
        return { ok: false, error: 'No trade to reject.', state: prevState };
      }
      state.tradeOffer = null;
      addLog(state, `${actor.name} declined the trade offer.`, actor.id, 'trade');
      return { ok: true, state, sound: 'bid' };
    }

    case 'CANCEL_TRADE': {
      const t = state.tradeOffer;
      if (!t || t.id !== action.tradeId || t.fromId !== actor.id) {
        return { ok: false, error: 'Cannot cancel trade.', state: prevState };
      }
      state.tradeOffer = null;
      addLog(state, `${actor.name} cancelled the trade offer.`, actor.id, 'trade');
      return { ok: true, state };
    }

    case 'SETTLE_DEBT': {
      const d = state.pendingDebt;
      if (!d || d.debtorId !== actor.id) return { ok: false, error: 'No debt to settle.', state: prevState };
      if (d.payEachAmount && d.payEachAmount > 0) {
        const recipients = getActivePlayers(state).filter((p) => p.id !== actor.id);
        const owed = recipients.length * d.payEachAmount;
        if (actor.cash < owed) {
          return { ok: false, error: `Need $${owed - actor.cash} more cash.`, state: prevState };
        }
        actor.cash -= owed;
        for (const r of recipients) r.cash += d.payEachAmount;
        addLog(
          state,
          `${actor.name} paid $${d.payEachAmount} to each player ($${owed}).`,
          actor.id,
          'pay'
        );
      } else {
        if (actor.cash < d.amount) return { ok: false, error: `Need $${d.amount - actor.cash} more cash.`, state: prevState };
        actor.cash -= d.amount;
        if (d.creditorId) {
          const cred = getPlayerById(state, d.creditorId);
          if (cred && !cred.bankrupt) cred.cash += d.amount;
          addLog(state, `${actor.name} paid $${d.amount} debt to ${cred?.name ?? 'player'}.`, actor.id, 'pay');
        } else {
          addBankFineToPot(state, d.amount, true);
          addLog(state, `${actor.name} paid $${d.amount} debt to the Bank.`, actor.id, 'pay');
        }
      }
      state.pendingDebt = null;
      state.phase = state.extraTurnPending ? 'ROLL' : 'END_TURN';
      return { ok: true, state, sound: 'cash' };
    }

    case 'DECLARE_BANKRUPTCY': {
      if (state.pendingDebt && state.pendingDebt.debtorId === actor.id) {
        completeBankruptcy(state, actor.id, state.pendingDebt.creditorId, { skipAuction: true });
      } else {
        completeBankruptcy(state, actor.id, null, { skipAuction: true });
      }
      return {
        ok: true,
        state,
        sound: state.winnerId ? 'win' : 'jail',
        bannerActorId: actor.id,
        bannerSuffix: 'went bankrupt!',
      };
    }

    case 'EXTEND_TURN_TIME': {
      if (actor.id !== current.id || state.turnTimeExtended) {
        return { ok: false, error: 'Already extended this turn.', state: prevState };
      }
      state.turnDeadline = Math.max(state.turnDeadline, Date.now()) + TURN_EXTEND_MS;
      state.turnTimeExtended = true;
      addLog(state, `${actor.name} got +1 min of extra time.`, actor.id, 'info');
      return { ok: true, state };
    }

    case 'GIVE_EXTRA_TIME': {
      if (action.targetId !== current.id || actor.id === current.id || state.turnTimeExtended) {
        return { ok: false, error: 'Cannot give extra time right now.', state: prevState };
      }
      state.turnDeadline = Math.max(state.turnDeadline, Date.now()) + TURN_EXTEND_MS;
      state.turnTimeExtended = true;
      addLog(state, `${actor.name} gave ${current.name} +1 min of extra time.`, actor.id, 'info');
      return { ok: true, state };
    }

    case 'END_TURN': {
      if (actor.id !== current.id || state.phase !== 'END_TURN') {
        return { ok: false, error: 'Cannot end turn yet.', state: prevState };
      }
      advanceTurnPointer(state);
      return { ok: true, state };
    }
  }
}

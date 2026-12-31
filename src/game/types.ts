export type ColorGroup =
  | 'BROWN'
  | 'LIGHT_BLUE'
  | 'PINK'
  | 'ORANGE'
  | 'RED'
  | 'YELLOW'
  | 'GREEN'
  | 'DARK_BLUE'
  | 'TEAL'
  | 'INDIGO'
  | 'RAILROAD'
  | 'UTILITY';

export type SpaceKind =
  | 'GO'
  | 'STREET'
  | 'RAILROAD'
  | 'UTILITY'
  | 'CHANCE'
  | 'CHEST'
  | 'TAX'
  | 'TAX_REFUND'
  | 'JAIL'
  | 'FREE_PARKING'
  | 'GO_TO_JAIL';

export type CountryCode =
  | 'BR'
  | 'IL'
  | 'IN'
  | 'IT'
  | 'DE'
  | 'CN'
  | 'FR'
  | 'JP'
  | 'GB'
  | 'US'
  | 'CA'
  | 'TR'
  | 'RO'
  | 'IE'
  | 'JO'
  | 'PE'
  | 'MX';

export type AppearanceSkinId =
  | 'classic'
  | 'santa'
  | 'navy'
  | 'red-wine'
  | 'cloud'
  | 'lilac'
  | 'bomb'
  | 'apple'
  | 'poop'
  | 'strawberry'
  | 'fire'
  | 'lemon';

export type TeamId = 'ICE' | 'FIRE' | 'MINT' | 'GOLD';

export interface BoardSpace {
  index: number;
  name: string;
  shortName: string;
  kind: SpaceKind;
  group?: ColorGroup;
  price?: number;
  mortgage?: number;
  houseCost?: number;
  // [base, 1H, 2H, 3H, 4H, Hotel]
  rent?: [number, number, number, number, number, number];
  taxAmount?: number;
  refundAmount?: number;
  utilityIcon?: 'POWER' | 'WATER' | 'GAS';
  countryCode?: CountryCode;
}

export type CardDeckType = 'CHANCE' | 'CHEST';

export type CardEffect =
  | { kind: 'ADVANCE_TO'; target: number; collectGo: boolean }
  | { kind: 'GO_TO_JAIL' }
  | { kind: 'BACK_SPACES'; amount: number }
  | { kind: 'NEAREST_RAILROAD' }
  | { kind: 'NEAREST_UTILITY' }
  | { kind: 'GAIN'; amount: number }
  | { kind: 'PAY'; amount: number }
  | { kind: 'PAY_EACH'; amount: number }
  | { kind: 'COLLECT_EACH'; amount: number }
  | { kind: 'REPAIRS'; perHouse: number; perHotel: number }
  | { kind: 'JAIL_FREE' };

export interface ActionCard {
  id: string;
  deck: CardDeckType;
  text: string;
  effect: CardEffect;
}

export interface PropertyState {
  ownerId: string | null;
  houses: number; // 0..4, 5 = hotel
  mortgaged: boolean;
}

export interface PlayerState {
  id: string;
  name: string;
  isBot: boolean;
  color: string;
  skin?: AppearanceSkinId;
  team?: TeamId;
  tokenShape: 'crown' | 'car' | 'hat' | 'ship' | 'star' | 'hex';
  cash: number;
  position: number;
  inJail: boolean;
  jailTurns: number;
  jailFreeCards: number;
  bankrupt: boolean;
  seatIndex: number;
  turnsSurvived?: number;
}

export type BoardMapId =
  | 'CLASSIC'
  | 'WORLD_WONDERS'
  | 'WORLD'
  | 'DEATH_VALLEY'
  | 'LUCKY_WHEEL'
  | 'DHAKA';

export interface GameSettings {
  maxPlayers: number; // 2..8
  privateRoom: boolean;
  allowBots: boolean;
  teamsMode: boolean;
  boardMap: BoardMapId;
  doubleRentFullSet: boolean;
  freeParkingJackpot: boolean; // Vacation cash
  auctionsEnabled: boolean;
  noRentInJail: boolean;
  mortgageEnabled: boolean;
  evenBuilding: boolean;
  startingCash: 500 | 1000 | 1500 | 2000 | 2500 | 3000 | 5000 | 8000;
  randomizeOrder: boolean;
  incomeTaxChoice: boolean;
  doubleOnGo: boolean;
}

export const DEFAULT_GAME_SETTINGS: GameSettings = {
  maxPlayers: 2,
  privateRoom: false,
  allowBots: true,
  teamsMode: false,
  boardMap: 'CLASSIC',
  doubleRentFullSet: true,
  freeParkingJackpot: true,
  auctionsEnabled: true,
  noRentInJail: true,
  mortgageEnabled: true,
  evenBuilding: true,
  startingCash: 2000,
  randomizeOrder: true,
  incomeTaxChoice: true,
  doubleOnGo: true,
};

export interface AuctionBidEntry {
  bidderId: string;
  amount: number;
  seq: number;
}

export interface AuctionState {
  spaceIndex: number;
  currentBid: number;
  highestBidderId: string | null;
  activeBidderIds: string[];
  currentBidderIndex: number;
  source: 'DECLINE' | 'BANKRUPTCY';
  queue: number[];
  bidHistory: AuctionBidEntry[];
  endsAt: number;
}

export interface PendingDebt {
  debtorId: string;
  creditorId: string | null;
  amount: number;
  reason: string;
  payEachAmount?: number;
}

export interface PendingTaxChoice {
  playerId: string;
  flatAmount: number;
  percentAmount: number;
}

export interface TradeOffer {
  id: string;
  fromId: string;
  toId: string;
  offerCash: number;
  requestCash: number;
  offerProps: number[];
  requestProps: number[];
  offerJailCards: number;
  requestJailCards: number;
}

export interface LogEntry {
  id: number;
  text: string;
  actorId?: string;
  spaceIndex?: number;
  tone?: 'info' | 'gain' | 'pay' | 'alert' | 'build' | 'trade';
}

export type TurnPhase =
  | 'ROLL'
  | 'DECIDE_BUY'
  | 'DECIDE_TAX'
  | 'AUCTION'
  | 'PAY_DEBT'
  | 'END_TURN'
  | 'GAME_OVER';

export interface LastCardDrawn {
  deck: CardDeckType;
  text: string;
  byPlayerId: string;
  seq: number;
}

export interface GameState {
  phase: TurnPhase;
  settings: GameSettings;
  players: PlayerState[];
  currentPlayerIndex: number;
  dice: [number, number];
  diceSeq: number;
  doublesCount: number;
  extraTurnPending: boolean;
  properties: Record<number, PropertyState>;
  bankHouses: number;
  bankHotels: number;
  freeParkingPot: number;
  chanceDeck: string[];
  chestDeck: string[];
  activeSpaceIndex: number | null;
  auction: AuctionState | null;
  pendingDebt: PendingDebt | null;
  pendingTax: PendingTaxChoice | null;
  tradeOffer: TradeOffer | null;
  lastCard: LastCardDrawn | null;
  winnerId: string | null;
  winnerTeam?: TeamId | null;
  log: LogEntry[];
  nextLogId: number;
  turnNumber: number;
  turnDeadline: number;
  turnTimeExtended: boolean;
  timedOutPlayerIds?: string[];
}

export interface LobbySeat {
  seatIndex: number;
  userId: string;
  isBot: boolean;
  color: string;
  skin?: AppearanceSkinId;
  tokenShape: PlayerState['tokenShape'];
  team?: TeamId;
}

export interface TeamRequest {
  id: string;
  fromId: string;
  toId: string;
  createdAt: number;
}

export interface LobbyState {
  isOpen: boolean;
  hostId: string;
  maxPlayers: number;
  fillWithBots: boolean;
  settings: GameSettings;
  seats: LobbySeat[];
  spectators: string[];
  kickedUntilById: Record<string, number>;
  started: boolean;
  teamPairs?: Array<[string, string]>;
  teamRequests?: TeamRequest[];
}

export interface BannerEvent {
  seq: number;
  actorId?: string;
  actorName?: string;
  actorIsBot?: boolean;
  prefix?: string;
  suffix: string;
}

export type AppScreen = 'TITLE' | 'LOBBY' | 'GAME';

export type GameAction =
  | { type: 'ROLL_DICE' }
  | { type: 'PAY_JAIL_FINE' }
  | { type: 'USE_JAIL_CARD' }
  | { type: 'BUY_PROPERTY' }
  | { type: 'DECLINE_PROPERTY' }
  | { type: 'PAY_TAX_CHOICE'; choice: 'FLAT' | 'PERCENT' }
  | { type: 'AUCTION_BID'; amount: number }
  | { type: 'AUCTION_PASS' }
  | { type: 'AUCTION_FINALIZE' }
  | { type: 'BUILD_HOUSE'; spaceIndex: number }
  | { type: 'SELL_HOUSE'; spaceIndex: number }
  | { type: 'MORTGAGE'; spaceIndex: number }
  | { type: 'UNMORTGAGE'; spaceIndex: number }
  | { type: 'SELL_PROPERTY'; spaceIndex: number }
  | { type: 'PROPOSE_TRADE'; offer: Omit<TradeOffer, 'id' | 'fromId'> }
  | { type: 'ACCEPT_TRADE'; tradeId: string }
  | { type: 'REJECT_TRADE'; tradeId: string }
  | { type: 'CANCEL_TRADE'; tradeId: string }
  | { type: 'SETTLE_DEBT' }
  | { type: 'DECLARE_BANKRUPTCY' }
  | { type: 'PLAYER_TIMEOUT'; playerId: string }
  | { type: 'EXTEND_TURN_TIME' }
  | { type: 'GIVE_EXTRA_TIME'; targetId: string }
  | { type: 'END_TURN' };

export type F4TMessagePayload =
  | { type: 'REQ_SYNC' }
  | { type: 'REQ_JOIN' }
  | { type: 'REQ_LEAVE' }
  | { type: 'REQ_SWAP_SEAT'; targetSeat: number }
  | { type: 'REQ_SET_COLOR'; color: string; skin?: AppearanceSkinId }
  | { type: 'REQ_TEAM_SEND'; targetId: string }
  | { type: 'REQ_TEAM_ACCEPT'; requestId: string }
  | { type: 'REQ_TEAM_REJECT'; requestId: string }
  | { type: 'REQ_TEAM_LEAVE' }
  | { type: 'REQ_ACTION'; action: GameAction }
  | { type: 'LOBBY_SYNC'; lobby: LobbyState }
  | { type: 'STATE_SYNC'; lobby: LobbyState; game: GameState | null }
  | { type: 'EVENT_BANNER'; banner: BannerEvent }
  | { type: 'KICKED'; until: number }
  | { type: 'RETURN_TO_TITLE' };

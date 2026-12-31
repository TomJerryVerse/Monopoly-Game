import {
  ActionCard,
  AppearanceSkinId,
  BoardMapId,
  BoardSpace,
  ColorGroup,
  CountryCode,
  PlayerState,
} from './types';

export const PLAYER_COLORS = [
  '#ff1e1e', // 1. Red
  '#ffe600', // 2. Yellow
  '#00c853', // 3. Green
  '#00e5ff', // 4. Cyan
  '#2962ff', // 5. Blue
  '#b03bff', // 6. Purple
  '#ff2da6', // 7. Pink
  '#ffffff', // 8. White
] as const;

export const PLAYER_COLOR_NAMES: Record<(typeof PLAYER_COLORS)[number], string> = {
  '#ff1e1e': 'Red',
  '#ffe600': 'Yellow',
  '#00c853': 'Green',
  '#00e5ff': 'Cyan',
  '#2962ff': 'Blue',
  '#b03bff': 'Purple',
  '#ff2da6': 'Pink',
  '#ffffff': 'White',
};

export interface PlayerSkinMeta {
  id: Exclude<AppearanceSkinId, 'classic'>;
  label: string;
  color: string;
}

export const PLAYER_SKINS: PlayerSkinMeta[] = [
  { id: 'santa', label: 'Santa Claus', color: '#e5484d' },
  { id: 'navy', label: 'Navy', color: '#2744a8' },
  { id: 'red-wine', label: 'Red Wine', color: '#5c1f1f' },
  { id: 'cloud', label: 'Cloud', color: '#cfd8e3' },
  { id: 'lilac', label: 'Lilac', color: '#b48bff' },
  { id: 'bomb', label: 'Bomb', color: '#4c4654' },
  { id: 'apple', label: 'Apple', color: '#64d158' },
  { id: 'poop', label: 'Poop', color: '#7d4a26' },
  { id: 'strawberry', label: 'Strawberry', color: '#e04f56' },
  { id: 'fire', label: 'Fire', color: '#ff6f2c' },
  { id: 'lemon', label: 'Lemon', color: '#ffe12b' },
];

export const TOKEN_SHAPES: PlayerState['tokenShape'][] = [
  'crown',
  'car',
  'hat',
  'ship',
  'star',
  'hex',
];

export const GROUP_ORDER: ColorGroup[] = [
  'BROWN',
  'LIGHT_BLUE',
  'TEAL',
  'PINK',
  'ORANGE',
  'RED',
  'YELLOW',
  'INDIGO',
  'GREEN',
  'DARK_BLUE',
  'RAILROAD',
  'UTILITY',
];

export const GROUP_COLORS: Record<ColorGroup, string> = {
  BROWN: '#9b6b4b',
  LIGHT_BLUE: '#76c7f0',
  TEAL: '#14b8a6',
  PINK: '#d95a9d',
  ORANGE: '#f79a3e',
  RED: '#e84c52',
  YELLOW: '#f5d547',
  INDIGO: '#818cf8',
  GREEN: '#35b970',
  DARK_BLUE: '#628cf5',
  RAILROAD: '#5d5378',
  UTILITY: '#4b8fa8',
};

export const GROUP_TEXT_COLORS: Record<ColorGroup, string> = {
  BROWN: '#ffffff',
  LIGHT_BLUE: '#162028',
  TEAL: '#062622',
  PINK: '#ffffff',
  ORANGE: '#1a1204',
  RED: '#ffffff',
  YELLOW: '#1a1904',
  INDIGO: '#14152e',
  GREEN: '#ffffff',
  DARK_BLUE: '#ffffff',
  RAILROAD: '#ffffff',
  UTILITY: '#ffffff',
};

export const GROUP_LABELS: Record<ColorGroup, string> = {
  BROWN: 'Brown',
  LIGHT_BLUE: 'Light Blue',
  TEAL: 'Teal',
  PINK: 'Pink',
  ORANGE: 'Orange',
  RED: 'Red',
  YELLOW: 'Yellow',
  INDIGO: 'Indigo',
  GREEN: 'Green',
  DARK_BLUE: 'Dark Blue',
  RAILROAD: 'Airports',
  UTILITY: 'Utilities',
};

/**
 * Classic 40-space board (default) matching user reference layout:
 * Salvador/Rio, Tel Aviv/Haifa/Jerusalem, Venice/Milan/Rome, Frankfurt/Munich/Berlin,
 * Shenzhen/Beijing/Shanghai, Lyon/Toulouse/Paris, Liverpool/Manchester/London, San Francisco/New York.
 */
export const BOARD_SPACES: BoardSpace[] = [
  { index: 0, name: 'START', shortName: 'START', kind: 'GO' },
  {
    index: 1,
    name: 'Salvador',
    shortName: 'Salvador',
    kind: 'STREET',
    group: 'BROWN',
    countryCode: 'BR',
    price: 60,
    mortgage: 30,
    houseCost: 50,
    rent: [2, 10, 30, 90, 160, 250],
  },
  { index: 2, name: 'Treasure', shortName: 'Treasure', kind: 'CHEST' },
  {
    index: 3,
    name: 'Rio',
    shortName: 'Rio',
    kind: 'STREET',
    group: 'BROWN',
    countryCode: 'BR',
    price: 60,
    mortgage: 30,
    houseCost: 50,
    rent: [4, 20, 60, 180, 320, 450],
  },
  { index: 4, name: 'Earnings Tax', shortName: 'Earnings Tax', kind: 'TAX', taxAmount: 200 },
  {
    index: 5,
    name: 'TLV Airport',
    shortName: 'TLV Airport',
    kind: 'RAILROAD',
    group: 'RAILROAD',
    price: 200,
    mortgage: 100,
  },
  {
    index: 6,
    name: 'Tel Aviv',
    shortName: 'Tel Aviv',
    kind: 'STREET',
    group: 'LIGHT_BLUE',
    countryCode: 'IL',
    price: 100,
    mortgage: 50,
    houseCost: 50,
    rent: [6, 30, 90, 270, 400, 550],
  },
  {
    index: 7,
    name: 'Haifa',
    shortName: 'Haifa',
    kind: 'STREET',
    group: 'LIGHT_BLUE',
    countryCode: 'IL',
    price: 110,
    mortgage: 55,
    houseCost: 50,
    rent: [6, 30, 90, 270, 400, 550],
  },
  { index: 8, name: 'Surprise', shortName: 'Surprise', kind: 'CHANCE' },
  {
    index: 9,
    name: 'Jerusalem',
    shortName: 'Jerusalem',
    kind: 'STREET',
    group: 'LIGHT_BLUE',
    countryCode: 'IL',
    price: 120,
    mortgage: 60,
    houseCost: 50,
    rent: [8, 40, 100, 300, 450, 600],
  },
  { index: 10, name: 'In Prison / Passing by', shortName: 'In Prison', kind: 'JAIL' },
  {
    index: 11,
    name: 'Venice',
    shortName: 'Venice',
    kind: 'STREET',
    group: 'PINK',
    countryCode: 'IT',
    price: 130,
    mortgage: 65,
    houseCost: 100,
    rent: [10, 50, 150, 450, 625, 750],
  },
  {
    index: 12,
    name: 'Power Company',
    shortName: 'Power Company',
    kind: 'UTILITY',
    group: 'UTILITY',
    utilityIcon: 'POWER',
    price: 150,
    mortgage: 75,
  },
  {
    index: 13,
    name: 'Milan',
    shortName: 'Milan',
    kind: 'STREET',
    group: 'PINK',
    countryCode: 'IT',
    price: 140,
    mortgage: 70,
    houseCost: 100,
    rent: [10, 50, 150, 450, 625, 750],
  },
  {
    index: 14,
    name: 'Rome',
    shortName: 'Rome',
    kind: 'STREET',
    group: 'PINK',
    countryCode: 'IT',
    price: 160,
    mortgage: 80,
    houseCost: 100,
    rent: [12, 60, 180, 500, 700, 900],
  },
  {
    index: 15,
    name: 'MUC Airport',
    shortName: 'MUC Airport',
    kind: 'RAILROAD',
    group: 'RAILROAD',
    price: 200,
    mortgage: 100,
  },
  {
    index: 16,
    name: 'Frankfurt',
    shortName: 'Frankfurt',
    kind: 'STREET',
    group: 'ORANGE',
    countryCode: 'DE',
    price: 180,
    mortgage: 90,
    houseCost: 100,
    rent: [14, 70, 200, 550, 750, 950],
  },
  { index: 17, name: 'Treasure', shortName: 'Treasure', kind: 'CHEST' },
  {
    index: 18,
    name: 'Munich',
    shortName: 'Munich',
    kind: 'STREET',
    group: 'ORANGE',
    countryCode: 'DE',
    price: 190,
    mortgage: 95,
    houseCost: 100,
    rent: [14, 70, 200, 550, 750, 950],
  },
  {
    index: 19,
    name: 'Berlin',
    shortName: 'Berlin',
    kind: 'STREET',
    group: 'ORANGE',
    countryCode: 'DE',
    price: 200,
    mortgage: 100,
    houseCost: 100,
    rent: [16, 80, 220, 600, 800, 1000],
  },
  { index: 20, name: 'Vacation', shortName: 'Vacation', kind: 'FREE_PARKING' },
  {
    index: 21,
    name: 'Shenzhen',
    shortName: 'Shenzhen',
    kind: 'STREET',
    group: 'RED',
    countryCode: 'CN',
    price: 210,
    mortgage: 105,
    houseCost: 150,
    rent: [18, 90, 250, 700, 875, 1050],
  },
  { index: 22, name: 'Surprise', shortName: 'Surprise', kind: 'CHANCE' },
  {
    index: 23,
    name: 'Beijing',
    shortName: 'Beijing',
    kind: 'STREET',
    group: 'RED',
    countryCode: 'CN',
    price: 220,
    mortgage: 110,
    houseCost: 150,
    rent: [18, 90, 250, 700, 875, 1050],
  },
  {
    index: 24,
    name: 'Shanghai',
    shortName: 'Shanghai',
    kind: 'STREET',
    group: 'RED',
    countryCode: 'CN',
    price: 240,
    mortgage: 120,
    houseCost: 150,
    rent: [20, 100, 300, 750, 925, 1100],
  },
  {
    index: 25,
    name: 'CDG Airport',
    shortName: 'CDG Airport',
    kind: 'RAILROAD',
    group: 'RAILROAD',
    price: 200,
    mortgage: 100,
  },
  {
    index: 26,
    name: 'Lyon',
    shortName: 'Lyon',
    kind: 'STREET',
    group: 'YELLOW',
    countryCode: 'FR',
    price: 260,
    mortgage: 130,
    houseCost: 150,
    rent: [22, 110, 330, 800, 975, 1150],
  },
  {
    index: 27,
    name: 'Water Company',
    shortName: 'Water Company',
    kind: 'UTILITY',
    group: 'UTILITY',
    utilityIcon: 'WATER',
    price: 150,
    mortgage: 75,
  },
  {
    index: 28,
    name: 'Toulouse',
    shortName: 'Toulouse',
    kind: 'STREET',
    group: 'YELLOW',
    countryCode: 'FR',
    price: 270,
    mortgage: 135,
    houseCost: 150,
    rent: [22, 110, 330, 800, 975, 1150],
  },
  {
    index: 29,
    name: 'Paris',
    shortName: 'Paris',
    kind: 'STREET',
    group: 'YELLOW',
    countryCode: 'FR',
    price: 280,
    mortgage: 140,
    houseCost: 150,
    rent: [24, 120, 360, 850, 1025, 1200],
  },
  { index: 30, name: 'Go to prison', shortName: 'Go to prison', kind: 'GO_TO_JAIL' },
  {
    index: 31,
    name: 'Liverpool',
    shortName: 'Liverpool',
    kind: 'STREET',
    group: 'GREEN',
    countryCode: 'GB',
    price: 290,
    mortgage: 145,
    houseCost: 200,
    rent: [26, 130, 390, 900, 1100, 1275],
  },
  {
    index: 32,
    name: 'Manchester',
    shortName: 'Manchester',
    kind: 'STREET',
    group: 'GREEN',
    countryCode: 'GB',
    price: 300,
    mortgage: 150,
    houseCost: 200,
    rent: [26, 130, 390, 900, 1100, 1275],
  },
  { index: 33, name: 'Treasure', shortName: 'Treasure', kind: 'CHEST' },
  {
    index: 34,
    name: 'London',
    shortName: 'London',
    kind: 'STREET',
    group: 'GREEN',
    countryCode: 'GB',
    price: 320,
    mortgage: 160,
    houseCost: 200,
    rent: [28, 150, 450, 1000, 1200, 1400],
  },
  {
    index: 35,
    name: 'JFK Airport',
    shortName: 'JFK Airport',
    kind: 'RAILROAD',
    group: 'RAILROAD',
    price: 200,
    mortgage: 100,
  },
  { index: 36, name: 'Surprise', shortName: 'Surprise', kind: 'CHANCE' },
  {
    index: 37,
    name: 'San Francisco',
    shortName: 'San Francisco',
    kind: 'STREET',
    group: 'DARK_BLUE',
    countryCode: 'US',
    price: 360,
    mortgage: 180,
    houseCost: 200,
    rent: [35, 175, 500, 1100, 1300, 1500],
  },
  { index: 38, name: 'Premium Tax', shortName: 'Premium Tax', kind: 'TAX', taxAmount: 75 },
  {
    index: 39,
    name: 'New York',
    shortName: 'New York',
    kind: 'STREET',
    group: 'DARK_BLUE',
    countryCode: 'US',
    price: 400,
    mortgage: 200,
    houseCost: 200,
    rent: [50, 200, 600, 1400, 1700, 2000],
  },
];

/* Expanded 48-space 13×13 Mr. Worldwide board matching user screenshot exactly */
const WORLD_SPACES: BoardSpace[] = [
  { index: 0, name: 'START', shortName: 'START', kind: 'GO' },
  { index: 1, name: 'Salvador', shortName: 'Salvador', kind: 'STREET', group: 'BROWN', countryCode: 'BR', price: 60, mortgage: 30, houseCost: 50, rent: [2, 10, 30, 90, 160, 250] },
  { index: 2, name: 'Treasure', shortName: 'Treasure', kind: 'CHEST' },
  { index: 3, name: 'Rio', shortName: 'Rio', kind: 'STREET', group: 'BROWN', countryCode: 'BR', price: 60, mortgage: 30, houseCost: 50, rent: [4, 20, 60, 180, 320, 450] },
  { index: 4, name: 'Earnings Tax', shortName: 'Earnings Tax', kind: 'TAX', taxAmount: 200 },
  { index: 5, name: 'Tel Aviv', shortName: 'Tel Aviv', kind: 'STREET', group: 'LIGHT_BLUE', countryCode: 'IL', price: 100, mortgage: 50, houseCost: 50, rent: [6, 30, 90, 270, 400, 550] },
  { index: 6, name: 'TLV Airport', shortName: 'TLV Airport', kind: 'RAILROAD', group: 'RAILROAD', price: 200, mortgage: 100 },
  { index: 7, name: 'Haifa', shortName: 'Haifa', kind: 'STREET', group: 'LIGHT_BLUE', countryCode: 'IL', price: 100, mortgage: 50, houseCost: 50, rent: [6, 30, 90, 270, 400, 550] },
  { index: 8, name: 'Jerusalem', shortName: 'Jerusalem', kind: 'STREET', group: 'LIGHT_BLUE', countryCode: 'IL', price: 110, mortgage: 55, houseCost: 50, rent: [8, 40, 100, 300, 450, 600] },
  { index: 9, name: 'Surprise', shortName: 'Surprise', kind: 'CHANCE' },
  { index: 10, name: 'Mumbai', shortName: 'Mumbai', kind: 'STREET', group: 'TEAL', countryCode: 'IN', price: 120, mortgage: 60, houseCost: 75, rent: [9, 45, 130, 380, 520, 680] },
  { index: 11, name: 'New Delhi', shortName: 'New Delhi', kind: 'STREET', group: 'TEAL', countryCode: 'IN', price: 130, mortgage: 65, houseCost: 75, rent: [10, 50, 140, 420, 580, 720] },
  { index: 12, name: 'In Prison / Passing by', shortName: 'In Prison', kind: 'JAIL' },
  { index: 13, name: 'Venice', shortName: 'Venice', kind: 'STREET', group: 'PINK', countryCode: 'IT', price: 140, mortgage: 70, houseCost: 100, rent: [10, 50, 150, 450, 625, 750] },
  { index: 14, name: 'Bologna', shortName: 'Bologna', kind: 'STREET', group: 'PINK', countryCode: 'IT', price: 140, mortgage: 70, houseCost: 100, rent: [10, 50, 150, 450, 625, 750] },
  { index: 15, name: 'Power Company', shortName: 'Power Company', kind: 'UTILITY', group: 'UTILITY', utilityIcon: 'POWER', price: 150, mortgage: 75 },
  { index: 16, name: 'Milan', shortName: 'Milan', kind: 'STREET', group: 'PINK', countryCode: 'IT', price: 160, mortgage: 80, houseCost: 100, rent: [12, 60, 180, 500, 700, 900] },
  { index: 17, name: 'Rome', shortName: 'Rome', kind: 'STREET', group: 'PINK', countryCode: 'IT', price: 160, mortgage: 80, houseCost: 100, rent: [12, 60, 180, 500, 700, 900] },
  { index: 18, name: 'MUC Airport', shortName: 'MUC Airport', kind: 'RAILROAD', group: 'RAILROAD', price: 200, mortgage: 100 },
  { index: 19, name: 'Frankfurt', shortName: 'Frankfurt', kind: 'STREET', group: 'ORANGE', countryCode: 'DE', price: 180, mortgage: 90, houseCost: 100, rent: [14, 70, 200, 550, 750, 950] },
  { index: 20, name: 'Treasure', shortName: 'Treasure', kind: 'CHEST' },
  { index: 21, name: 'Munich', shortName: 'Munich', kind: 'STREET', group: 'ORANGE', countryCode: 'DE', price: 180, mortgage: 90, houseCost: 100, rent: [14, 70, 200, 550, 750, 950] },
  { index: 22, name: 'Gas Company', shortName: 'Gas Company', kind: 'UTILITY', group: 'UTILITY', utilityIcon: 'GAS', price: 150, mortgage: 75 },
  { index: 23, name: 'Berlin', shortName: 'Berlin', kind: 'STREET', group: 'ORANGE', countryCode: 'DE', price: 200, mortgage: 100, houseCost: 100, rent: [16, 80, 220, 600, 800, 1000] },
  { index: 24, name: 'Vacation', shortName: 'Vacation', kind: 'FREE_PARKING' },
  { index: 25, name: 'Shenzhen', shortName: 'Shenzhen', kind: 'STREET', group: 'RED', countryCode: 'CN', price: 220, mortgage: 110, houseCost: 150, rent: [18, 90, 250, 700, 875, 1050] },
  { index: 26, name: 'Surprise', shortName: 'Surprise', kind: 'CHANCE' },
  { index: 27, name: 'Beijing', shortName: 'Beijing', kind: 'STREET', group: 'RED', countryCode: 'CN', price: 220, mortgage: 110, houseCost: 150, rent: [18, 90, 250, 700, 875, 1050] },
  { index: 28, name: 'Treasure', shortName: 'Treasure', kind: 'CHEST' },
  { index: 29, name: 'Shanghai', shortName: 'Shanghai', kind: 'STREET', group: 'RED', countryCode: 'CN', price: 240, mortgage: 120, houseCost: 150, rent: [20, 100, 300, 750, 925, 1100] },
  { index: 30, name: 'CDG Airport', shortName: 'CDG Airport', kind: 'RAILROAD', group: 'RAILROAD', price: 200, mortgage: 100 },
  { index: 31, name: 'Toulouse', shortName: 'Toulouse', kind: 'STREET', group: 'YELLOW', countryCode: 'FR', price: 260, mortgage: 130, houseCost: 150, rent: [22, 110, 330, 800, 975, 1150] },
  { index: 32, name: 'Paris', shortName: 'Paris', kind: 'STREET', group: 'YELLOW', countryCode: 'FR', price: 260, mortgage: 130, houseCost: 150, rent: [22, 110, 330, 800, 975, 1150] },
  { index: 33, name: 'Water Company', shortName: 'Water Company', kind: 'UTILITY', group: 'UTILITY', utilityIcon: 'WATER', price: 150, mortgage: 75 },
  { index: 34, name: 'Yokohama', shortName: 'Yokohama', kind: 'STREET', group: 'INDIGO', countryCode: 'JP', price: 280, mortgage: 140, houseCost: 150, rent: [24, 120, 360, 850, 1025, 1200] },
  { index: 35, name: 'Tokyo', shortName: 'Tokyo', kind: 'STREET', group: 'INDIGO', countryCode: 'JP', price: 280, mortgage: 140, houseCost: 150, rent: [24, 120, 360, 850, 1025, 1200] },
  { index: 36, name: 'Go to prison', shortName: 'Go to prison', kind: 'GO_TO_JAIL' },
  { index: 37, name: 'Liverpool', shortName: 'Liverpool', kind: 'STREET', group: 'GREEN', countryCode: 'GB', price: 300, mortgage: 150, houseCost: 200, rent: [26, 130, 390, 900, 1100, 1275] },
  { index: 38, name: 'Manchester', shortName: 'Manchester', kind: 'STREET', group: 'GREEN', countryCode: 'GB', price: 300, mortgage: 150, houseCost: 200, rent: [26, 130, 390, 900, 1100, 1275] },
  { index: 39, name: 'Treasure', shortName: 'Treasure', kind: 'CHEST' },
  { index: 40, name: 'Birmingham', shortName: 'Birmingham', kind: 'STREET', group: 'GREEN', countryCode: 'GB', price: 320, mortgage: 160, houseCost: 200, rent: [28, 150, 450, 1000, 1200, 1400] },
  { index: 41, name: 'London', shortName: 'London', kind: 'STREET', group: 'GREEN', countryCode: 'GB', price: 320, mortgage: 160, houseCost: 200, rent: [28, 150, 450, 1000, 1200, 1400] },
  { index: 42, name: 'JFK Airport', shortName: 'JFK Airport', kind: 'RAILROAD', group: 'RAILROAD', price: 200, mortgage: 100 },
  { index: 43, name: 'Los Angeles', shortName: 'Los Angeles', kind: 'STREET', group: 'DARK_BLUE', countryCode: 'US', price: 350, mortgage: 175, houseCost: 200, rent: [35, 175, 500, 1100, 1300, 1500] },
  { index: 44, name: 'Surprise', shortName: 'Surprise', kind: 'CHANCE' },
  { index: 45, name: 'San Francisco', shortName: 'San Francisco', kind: 'STREET', group: 'DARK_BLUE', countryCode: 'US', price: 360, mortgage: 180, houseCost: 200, rent: [35, 175, 500, 1100, 1300, 1500] },
  { index: 46, name: 'Premium Tax', shortName: 'Premium Tax', kind: 'TAX', taxAmount: 75 },
  { index: 47, name: 'New York', shortName: 'New York', kind: 'STREET', group: 'DARK_BLUE', countryCode: 'US', price: 400, mortgage: 200, houseCost: 200, rent: [50, 200, 600, 1400, 1700, 2000] },
];

/* High-stakes 40-space Death Valley board matching user screenshot exactly */
const DEATH_VALLEY_SPACES: BoardSpace[] = [
  { index: 0, name: 'START', shortName: 'START', kind: 'GO' },
  { index: 1, name: 'Ottawa', shortName: 'Ottawa', kind: 'STREET', group: 'BROWN', countryCode: 'CA', price: 60, mortgage: 30, houseCost: 50, rent: [2, 10, 30, 90, 160, 250] },
  { index: 2, name: 'Treasure', shortName: 'Treasure', kind: 'CHEST' },
  { index: 3, name: 'Quebec City', shortName: 'Quebec City', kind: 'STREET', group: 'BROWN', countryCode: 'CA', price: 60, mortgage: 30, houseCost: 50, rent: [4, 20, 60, 180, 320, 450] },
  { index: 4, name: 'Earnings Tax', shortName: 'Earnings Tax', kind: 'TAX', taxAmount: 200 },
  { index: 5, name: 'YYZ Airport', shortName: 'YYZ Airport', kind: 'RAILROAD', group: 'RAILROAD', price: 200, mortgage: 100 },
  { index: 6, name: 'Montreal', shortName: 'Montreal', kind: 'STREET', group: 'LIGHT_BLUE', countryCode: 'CA', price: 100, mortgage: 50, houseCost: 50, rent: [6, 30, 90, 270, 400, 550] },
  { index: 7, name: 'Surprise', shortName: 'Surprise', kind: 'CHANCE' },
  { index: 8, name: 'Vancouver', shortName: 'Vancouver', kind: 'STREET', group: 'LIGHT_BLUE', countryCode: 'CA', price: 100, mortgage: 50, houseCost: 50, rent: [6, 30, 90, 270, 400, 550] },
  { index: 9, name: 'Toronto', shortName: 'Toronto', kind: 'STREET', group: 'LIGHT_BLUE', countryCode: 'CA', price: 120, mortgage: 60, houseCost: 50, rent: [8, 40, 100, 300, 450, 600] },
  { index: 10, name: 'In Prison / Passing by', shortName: 'In Prison', kind: 'JAIL' },
  { index: 11, name: 'Wolfsburg', shortName: 'Wolfsburg', kind: 'STREET', group: 'PINK', countryCode: 'DE', price: 140, mortgage: 70, houseCost: 100, rent: [10, 50, 150, 450, 625, 750] },
  { index: 12, name: 'Power Company', shortName: 'Power Company', kind: 'UTILITY', group: 'UTILITY', utilityIcon: 'POWER', price: 150, mortgage: 75 },
  { index: 13, name: 'Cologne', shortName: 'Cologne', kind: 'STREET', group: 'PINK', countryCode: 'DE', price: 140, mortgage: 70, houseCost: 100, rent: [10, 50, 150, 450, 625, 750] },
  { index: 14, name: 'Hamburg', shortName: 'Hamburg', kind: 'STREET', group: 'PINK', countryCode: 'DE', price: 160, mortgage: 80, houseCost: 100, rent: [12, 60, 180, 500, 700, 900] },
  { index: 15, name: 'MUC Airport', shortName: 'MUC Airport', kind: 'RAILROAD', group: 'RAILROAD', price: 200, mortgage: 100 },
  { index: 16, name: 'Frankfurt', shortName: 'Frankfurt', kind: 'STREET', group: 'ORANGE', countryCode: 'DE', price: 180, mortgage: 90, houseCost: 100, rent: [14, 70, 200, 550, 750, 950] },
  { index: 17, name: 'Treasure', shortName: 'Treasure', kind: 'CHEST' },
  { index: 18, name: 'Munich', shortName: 'Munich', kind: 'STREET', group: 'ORANGE', countryCode: 'DE', price: 180, mortgage: 90, houseCost: 100, rent: [14, 70, 200, 550, 750, 950] },
  { index: 19, name: 'Berlin', shortName: 'Berlin', kind: 'STREET', group: 'ORANGE', countryCode: 'DE', price: 200, mortgage: 100, houseCost: 100, rent: [16, 80, 220, 600, 800, 1000] },
  { index: 20, name: 'Vacation', shortName: 'Vacation', kind: 'FREE_PARKING' },
  { index: 21, name: 'Glasgow', shortName: 'Glasgow', kind: 'STREET', group: 'RED', countryCode: 'GB', price: 220, mortgage: 110, houseCost: 150, rent: [18, 90, 250, 700, 875, 1050] },
  { index: 22, name: 'Surprise', shortName: 'Surprise', kind: 'CHANCE' },
  { index: 23, name: 'Cambridge', shortName: 'Cambridge', kind: 'STREET', group: 'RED', countryCode: 'GB', price: 220, mortgage: 110, houseCost: 150, rent: [18, 90, 250, 700, 875, 1050] },
  { index: 24, name: 'Liverpool', shortName: 'Liverpool', kind: 'STREET', group: 'RED', countryCode: 'GB', price: 240, mortgage: 120, houseCost: 150, rent: [20, 100, 300, 750, 925, 1100] },
  { index: 25, name: 'LHR Airport', shortName: 'LHR Airport', kind: 'RAILROAD', group: 'RAILROAD', price: 200, mortgage: 100 },
  { index: 26, name: 'Birmingham', shortName: 'Birmingham', kind: 'STREET', group: 'YELLOW', countryCode: 'GB', price: 260, mortgage: 130, houseCost: 150, rent: [22, 110, 330, 800, 975, 1150] },
  { index: 27, name: 'Manchester', shortName: 'Manchester', kind: 'STREET', group: 'YELLOW', countryCode: 'GB', price: 260, mortgage: 130, houseCost: 150, rent: [22, 110, 330, 800, 975, 1150] },
  { index: 28, name: 'Water Company', shortName: 'Water Company', kind: 'UTILITY', group: 'UTILITY', utilityIcon: 'WATER', price: 150, mortgage: 75 },
  { index: 29, name: 'London', shortName: 'London', kind: 'STREET', group: 'YELLOW', countryCode: 'GB', price: 280, mortgage: 140, houseCost: 150, rent: [24, 120, 360, 850, 1025, 1200] },
  { index: 30, name: 'Go to prison', shortName: 'Go to prison', kind: 'GO_TO_JAIL' },
  { index: 31, name: 'Boston', shortName: 'Boston', kind: 'STREET', group: 'GREEN', countryCode: 'US', price: 300, mortgage: 150, houseCost: 200, rent: [26, 130, 390, 900, 1100, 1275] },
  { index: 32, name: 'Seattle', shortName: 'Seattle', kind: 'STREET', group: 'GREEN', countryCode: 'US', price: 300, mortgage: 150, houseCost: 200, rent: [26, 130, 390, 900, 1100, 1275] },
  { index: 33, name: 'Treasure', shortName: 'Treasure', kind: 'CHEST' },
  { index: 34, name: 'Chicago', shortName: 'Chicago', kind: 'STREET', group: 'GREEN', countryCode: 'US', price: 320, mortgage: 160, houseCost: 200, rent: [28, 150, 450, 1000, 1200, 1400] },
  { index: 35, name: 'JFK Airport', shortName: 'JFK Airport', kind: 'RAILROAD', group: 'RAILROAD', price: 200, mortgage: 100 },
  { index: 36, name: 'Surprise', shortName: 'Surprise', kind: 'CHANCE' },
  { index: 37, name: 'San Francisco', shortName: 'San Francisco', kind: 'STREET', group: 'DARK_BLUE', countryCode: 'US', price: 350, mortgage: 175, houseCost: 200, rent: [35, 175, 500, 1100, 1300, 1500] },
  { index: 38, name: 'Premium Tax', shortName: 'Premium Tax', kind: 'TAX', taxAmount: 75 },
  { index: 39, name: 'New York', shortName: 'New York', kind: 'STREET', group: 'DARK_BLUE', countryCode: 'US', price: 400, mortgage: 200, houseCost: 200, rent: [50, 200, 600, 1400, 1700, 2000] },
];

/* Compact 12-space 4×4 World Wonders board matching image_711f13f6.png */
const WORLD_WONDERS_SPACES: BoardSpace[] = [
  { index: 0, name: 'START', shortName: 'START', kind: 'GO' },
  { index: 1, name: 'Surprise', shortName: 'Surprise', kind: 'CHANCE' },
  {
    index: 2,
    name: 'Petra',
    shortName: 'Petra',
    kind: 'STREET',
    group: 'BROWN',
    countryCode: 'JO',
    price: 2000,
    mortgage: 1000,
    houseCost: 500,
    rent: [220, 480, 760, 1120, 1500, 2100],
  },
  { index: 3, name: 'In Prison / Passing by', shortName: 'In Prison', kind: 'JAIL' },
  {
    index: 4,
    name: 'Machu Picchu',
    shortName: 'Machu Picchu',
    kind: 'STREET',
    group: 'PINK',
    countryCode: 'PE',
    price: 2200,
    mortgage: 1100,
    houseCost: 600,
    rent: [240, 520, 820, 1200, 1650, 2300],
  },
  {
    index: 5,
    name: 'Christ the Redeemer',
    shortName: 'Christ the Redeemer',
    kind: 'STREET',
    group: 'LIGHT_BLUE',
    countryCode: 'BR',
    price: 2400,
    mortgage: 1200,
    houseCost: 600,
    rent: [260, 560, 880, 1320, 1800, 2500],
  },
  { index: 6, name: 'Vacation', shortName: 'Vacation', kind: 'FREE_PARKING' },
  {
    index: 7,
    name: 'Chichén Itzá',
    shortName: 'Chichén Itzá',
    kind: 'STREET',
    group: 'GREEN',
    countryCode: 'MX',
    price: 2600,
    mortgage: 1300,
    houseCost: 700,
    rent: [290, 620, 960, 1440, 1950, 2700],
  },
  {
    index: 8,
    name: 'Taj Mahal',
    shortName: 'Taj Mahal',
    kind: 'STREET',
    group: 'DARK_BLUE',
    countryCode: 'IN',
    price: 2800,
    mortgage: 1400,
    houseCost: 750,
    rent: [320, 680, 1080, 1580, 2150, 2900],
  },
  { index: 9, name: 'Go to prison', shortName: 'Go to prison', kind: 'GO_TO_JAIL' },
  {
    index: 10,
    name: 'Colosseum',
    shortName: 'Colosseum',
    kind: 'STREET',
    group: 'BROWN',
    countryCode: 'IT',
    price: 3000,
    mortgage: 1500,
    houseCost: 800,
    rent: [350, 740, 1180, 1740, 2350, 3200],
  },
  {
    index: 11,
    name: 'Great Wall of China',
    shortName: 'Great Wall of China',
    kind: 'STREET',
    group: 'PINK',
    countryCode: 'CN',
    price: 3200,
    mortgage: 1600,
    houseCost: 850,
    rent: [390, 820, 1280, 1880, 2550, 3500],
  },
];

/* High-action 40-space Lucky Wheel board matching image_120c4a87.png */
const LUCKY_WHEEL_SPACES: BoardSpace[] = [
  { index: 0, name: 'START', shortName: 'START', kind: 'GO' },
  { index: 1, name: 'Antalya', shortName: 'Antalya', kind: 'STREET', group: 'BROWN', countryCode: 'TR', price: 60, mortgage: 30, houseCost: 50, rent: [4, 20, 60, 180, 320, 450] },
  { index: 2, name: 'Istanbul', shortName: 'Istanbul', kind: 'STREET', group: 'BROWN', countryCode: 'TR', price: 80, mortgage: 40, houseCost: 50, rent: [6, 30, 90, 240, 380, 520] },
  { index: 3, name: 'Brasov', shortName: 'Brasov', kind: 'STREET', group: 'LIGHT_BLUE', countryCode: 'RO', price: 100, mortgage: 50, houseCost: 50, rent: [6, 30, 90, 270, 400, 550] },
  { index: 4, name: 'Bucharest', shortName: 'Bucharest', kind: 'STREET', group: 'LIGHT_BLUE', countryCode: 'RO', price: 120, mortgage: 60, houseCost: 50, rent: [8, 40, 100, 300, 450, 600] },
  { index: 5, name: 'TLV Airport', shortName: 'TLV Airport', kind: 'RAILROAD', group: 'RAILROAD', price: 200, mortgage: 100 },
  { index: 6, name: 'Milan', shortName: 'Milan', kind: 'STREET', group: 'PINK', countryCode: 'IT', price: 140, mortgage: 70, houseCost: 100, rent: [10, 50, 150, 450, 625, 750] },
  { index: 7, name: 'Rome', shortName: 'Rome', kind: 'STREET', group: 'PINK', countryCode: 'IT', price: 160, mortgage: 80, houseCost: 100, rent: [12, 60, 180, 500, 700, 900] },
  { index: 8, name: 'Munich', shortName: 'Munich', kind: 'STREET', group: 'ORANGE', countryCode: 'DE', price: 180, mortgage: 90, houseCost: 100, rent: [14, 70, 200, 550, 750, 950] },
  { index: 9, name: 'Berlin', shortName: 'Berlin', kind: 'STREET', group: 'ORANGE', countryCode: 'DE', price: 200, mortgage: 100, houseCost: 100, rent: [16, 80, 220, 600, 800, 1000] },
  { index: 10, name: 'In Prison / Passing by', shortName: 'In Prison', kind: 'JAIL' },
  { index: 11, name: 'Treasure', shortName: 'Treasure', kind: 'CHEST' },
  { index: 12, name: 'Earnings Tax', shortName: 'Earnings Tax', kind: 'TAX', taxAmount: 200 },
  { index: 13, name: 'Surprise', shortName: 'Surprise', kind: 'CHANCE' },
  { index: 14, name: 'Treasure', shortName: 'Treasure', kind: 'CHEST' },
  { index: 15, name: 'MUC Airport', shortName: 'MUC Airport', kind: 'RAILROAD', group: 'RAILROAD', price: 200, mortgage: 100 },
  { index: 16, name: 'Surprise', shortName: 'Surprise', kind: 'CHANCE' },
  { index: 17, name: 'Treasure', shortName: 'Treasure', kind: 'CHEST' },
  { index: 18, name: 'Premium Tax', shortName: 'Premium Tax', kind: 'TAX', taxAmount: 75 },
  { index: 19, name: 'Surprise', shortName: 'Surprise', kind: 'CHANCE' },
  { index: 20, name: 'Vacation', shortName: 'Vacation', kind: 'FREE_PARKING' },
  { index: 21, name: 'Beijing', shortName: 'Beijing', kind: 'STREET', group: 'RED', countryCode: 'CN', price: 220, mortgage: 110, houseCost: 150, rent: [18, 90, 250, 700, 875, 1050] },
  { index: 22, name: 'Shanghai', shortName: 'Shanghai', kind: 'STREET', group: 'RED', countryCode: 'CN', price: 240, mortgage: 120, houseCost: 150, rent: [20, 100, 300, 750, 925, 1100] },
  { index: 23, name: 'Belfast', shortName: 'Belfast', kind: 'STREET', group: 'YELLOW', countryCode: 'IE', price: 260, mortgage: 130, houseCost: 150, rent: [22, 110, 330, 800, 975, 1150] },
  { index: 24, name: 'Dublin', shortName: 'Dublin', kind: 'STREET', group: 'YELLOW', countryCode: 'IE', price: 280, mortgage: 140, houseCost: 150, rent: [24, 120, 360, 850, 1025, 1200] },
  { index: 25, name: 'CDG Airport', shortName: 'CDG Airport', kind: 'RAILROAD', group: 'RAILROAD', price: 200, mortgage: 100 },
  { index: 26, name: 'Manchester', shortName: 'Manchester', kind: 'STREET', group: 'GREEN', countryCode: 'GB', price: 300, mortgage: 150, houseCost: 200, rent: [26, 130, 390, 900, 1100, 1275] },
  { index: 27, name: 'London', shortName: 'London', kind: 'STREET', group: 'GREEN', countryCode: 'GB', price: 320, mortgage: 160, houseCost: 200, rent: [28, 150, 450, 1000, 1200, 1400] },
  { index: 28, name: 'San Francisco', shortName: 'San Francisco', kind: 'STREET', group: 'DARK_BLUE', countryCode: 'US', price: 350, mortgage: 175, houseCost: 200, rent: [35, 175, 500, 1100, 1300, 1500] },
  { index: 29, name: 'New York', shortName: 'New York', kind: 'STREET', group: 'DARK_BLUE', countryCode: 'US', price: 400, mortgage: 200, houseCost: 200, rent: [50, 200, 600, 1400, 1700, 2000] },
  { index: 30, name: 'Go to prison', shortName: 'Go to prison', kind: 'GO_TO_JAIL' },
  { index: 31, name: 'Treasure', shortName: 'Treasure', kind: 'CHEST' },
  { index: 32, name: 'Surprise', shortName: 'Surprise', kind: 'CHANCE' },
  { index: 33, name: 'Premium Tax', shortName: 'Premium Tax', kind: 'TAX', taxAmount: 75 },
  { index: 34, name: 'Treasure', shortName: 'Treasure', kind: 'CHEST' },
  { index: 35, name: 'JFK Airport', shortName: 'JFK Airport', kind: 'RAILROAD', group: 'RAILROAD', price: 200, mortgage: 100 },
  { index: 36, name: 'Surprise', shortName: 'Surprise', kind: 'CHANCE' },
  { index: 37, name: 'Tax Refund', shortName: 'Tax Refund', kind: 'TAX_REFUND', refundAmount: 50 },
  { index: 38, name: 'Treasure', shortName: 'Treasure', kind: 'CHEST' },
  { index: 39, name: 'Surprise', shortName: 'Surprise', kind: 'CHANCE' },
];

export const CHANCE_CARDS: ActionCard[] = [
  { id: 'c1', deck: 'CHANCE', text: 'Advance to START. (Collect $200)', effect: { kind: 'ADVANCE_TO', target: 0, collectGo: true } },
  { id: 'c2', deck: 'CHANCE', text: 'Advance to the nearest Railroad / Airport. If owned, pay twice the rental.', effect: { kind: 'NEAREST_RAILROAD' } },
  { id: 'c3', deck: 'CHANCE', text: 'Advance to the nearest Utility. If owned, throw dice and pay 10× amount.', effect: { kind: 'NEAREST_UTILITY' } },
  { id: 'c4', deck: 'CHANCE', text: 'Bank pays you dividend of $50.', effect: { kind: 'GAIN', amount: 50 } },
  { id: 'c5', deck: 'CHANCE', text: 'Get Out of Prison Free. Keep until needed or traded.', effect: { kind: 'JAIL_FREE' } },
  { id: 'c6', deck: 'CHANCE', text: 'Go Back 3 Spaces.', effect: { kind: 'BACK_SPACES', amount: 3 } },
  { id: 'c7', deck: 'CHANCE', text: 'Go to Prison. Do not pass START, do not collect $200.', effect: { kind: 'GO_TO_JAIL' } },
  { id: 'c8', deck: 'CHANCE', text: 'Make general repairs: $25 per house, $100 per hotel.', effect: { kind: 'REPAIRS', perHouse: 25, perHotel: 100 } },
  { id: 'c9', deck: 'CHANCE', text: 'Speeding fine $15.', effect: { kind: 'PAY', amount: 15 } },
  { id: 'c10', deck: 'CHANCE', text: 'Pay each player $50.', effect: { kind: 'PAY_EACH', amount: 50 } },
  { id: 'c11', deck: 'CHANCE', text: 'Your building loan matures. Collect $150.', effect: { kind: 'GAIN', amount: 150 } },
  { id: 'c12', deck: 'CHANCE', text: 'Lucky bonus! Collect $100.', effect: { kind: 'GAIN', amount: 100 } },
];

export const CHEST_CARDS: ActionCard[] = [
  { id: 'k1', deck: 'CHEST', text: 'Travel to START. (Collect $200)', effect: { kind: 'ADVANCE_TO', target: 0, collectGo: true } },
  { id: 'k2', deck: 'CHEST', text: 'Bank error in your favor. Collect $200.', effect: { kind: 'GAIN', amount: 200 } },
  { id: 'k3', deck: 'CHEST', text: 'Doctor’s fee. Pay $50.', effect: { kind: 'PAY', amount: 50 } },
  { id: 'k4', deck: 'CHEST', text: 'From sale of stock you get $50.', effect: { kind: 'GAIN', amount: 50 } },
  { id: 'k5', deck: 'CHEST', text: 'Get Out of Prison Free. Keep until needed or traded.', effect: { kind: 'JAIL_FREE' } },
  { id: 'k6', deck: 'CHEST', text: 'Go to Prison. Do not pass START, do not collect $200.', effect: { kind: 'GO_TO_JAIL' } },
  { id: 'k7', deck: 'CHEST', text: 'Holiday fund matures. Receive $100.', effect: { kind: 'GAIN', amount: 100 } },
  { id: 'k8', deck: 'CHEST', text: 'Income tax refund. Collect $20.', effect: { kind: 'GAIN', amount: 20 } },
  { id: 'k9', deck: 'CHEST', text: 'It is your birthday. Collect $10 from every player.', effect: { kind: 'COLLECT_EACH', amount: 10 } },
  { id: 'k10', deck: 'CHEST', text: 'Life insurance matures. Collect $100.', effect: { kind: 'GAIN', amount: 100 } },
  { id: 'k11', deck: 'CHEST', text: 'Pay hospital fees of $100.', effect: { kind: 'PAY', amount: 100 } },
  { id: 'k12', deck: 'CHEST', text: 'Pay school fees of $50.', effect: { kind: 'PAY', amount: 50 } },
  { id: 'k13', deck: 'CHEST', text: 'Receive $25 consultancy fee.', effect: { kind: 'GAIN', amount: 25 } },
  { id: 'k14', deck: 'CHEST', text: 'Street repair assessment: $40 per house, $115 per hotel.', effect: { kind: 'REPAIRS', perHouse: 40, perHotel: 115 } },
  { id: 'k15', deck: 'CHEST', text: 'You won second prize in a contest. Collect $10.', effect: { kind: 'GAIN', amount: 10 } },
  { id: 'k16', deck: 'CHEST', text: 'You inherit $100.', effect: { kind: 'GAIN', amount: 100 } },
];

export const ALL_CARDS_BY_ID: Record<string, ActionCard> = Object.fromEntries(
  [...CHANCE_CARDS, ...CHEST_CARDS].map((c) => [c.id, c])
);

export function isOwnableSpace(space: BoardSpace): boolean {
  return space.kind === 'STREET' || space.kind === 'RAILROAD' || space.kind === 'UTILITY';
}

export interface BoardMapMeta {
  id: BoardMapId;
  label: string;
  subtitle: string;
  featured?: boolean;
}

export const BOARD_MAPS: BoardMapMeta[] = [
  { id: 'CLASSIC', label: 'Classic', subtitle: 'Original global cities & airports', featured: true },
  { id: 'WORLD_WONDERS', label: 'World Wonders', subtitle: 'Compact 4×4 luxury landmarks', featured: true },
  { id: 'WORLD', label: 'Mr. Worldwide', subtitle: 'Expanded 48-tile world board', featured: true },
  { id: 'DEATH_VALLEY', label: 'Death Valley', subtitle: 'High-stakes NA & Europe capitals', featured: true },
  { id: 'LUCKY_WHEEL', label: 'Lucky Wheel', subtitle: 'Surprise, Treasure & Tax Refunds', featured: true },
  { id: 'DHAKA', label: 'Dhaka', subtitle: 'Popular Dhaka neighborhoods & metro' },
];

type OverrideTuple = [string, string, CountryCode?, BoardSpace['utilityIcon']?];

const DHAKA_OVERRIDES: Record<number, OverrideTuple> = {
  1: ['Old Dhaka Lane', 'Old Dhaka'],
  3: ['Sadarghat Rd', 'Sadarghat'],
  5: ['Kamalapur Rail', 'Kamalapur'],
  6: ['Jatrabari Ave', 'Jatrabari'],
  7: ['Mirpur 10', 'Mirpur 10'],
  9: ['Mohammadpur', 'Mohmdpur'],
  11: ['Farmgate Place', 'Farmgate'],
  12: ['DESCO Power', 'DESCO', undefined, 'POWER'],
  13: ['Shahbagh Ave', 'Shahbagh'],
  14: ['TSC Square', 'TSC Sq'],
  15: ['Uttara Metro', 'Uttara MR'],
  16: ['Dhanmondi 27', 'Dhanmondi'],
  18: ['Lalmatia Row', 'Lalmatia'],
  19: ['Panthapath', 'Panthapath'],
  21: ['Motijheel Hub', 'Motijheel'],
  23: ['Paltan Avenue', 'Paltan'],
  24: ['Hatirjheel Rd', 'Hatirjheel'],
  25: ['Airport Rail', 'Airport R'],
  26: ['Uttara Sector 7', 'Uttara 7'],
  27: ['WASA Water', 'WASA', undefined, 'WATER'],
  28: ['Bashundhara R/A', 'Bashndhra'],
  29: ['Niketan Ave', 'Niketan'],
  31: ['Banani Road 11', 'Banani 11'],
  32: ['Mohakhali DOHS', 'Mohakhali'],
  34: ['Baridhara Park', 'Baridhara'],
  35: ['Metro Line 6', 'MRT Line 6'],
  37: ['Gulshan 1', 'Gulshan 1'],
  39: ['Gulshan 2', 'Gulshan 2'],
};

const DHAKA_SPACES: BoardSpace[] = BOARD_SPACES.map((s) => {
  const ov = DHAKA_OVERRIDES[s.index];
  if (!ov) return s;
  return {
    ...s,
    name: ov[0],
    shortName: ov[1],
    countryCode: undefined,
    utilityIcon: ov[3] ?? s.utilityIcon,
  };
});

const MAP_CACHE: Record<BoardMapId, BoardSpace[]> = {
  CLASSIC: BOARD_SPACES,
  WORLD_WONDERS: WORLD_WONDERS_SPACES,
  WORLD: WORLD_SPACES,
  DEATH_VALLEY: DEATH_VALLEY_SPACES,
  LUCKY_WHEEL: LUCKY_WHEEL_SPACES,
  DHAKA: DHAKA_SPACES,
};

export function getBoardSpaces(mapId: BoardMapId = 'CLASSIC'): BoardSpace[] {
  return MAP_CACHE[mapId] ?? BOARD_SPACES;
}

export function getGroupMembers(mapId: BoardMapId, group: ColorGroup): number[] {
  return getBoardSpaces(mapId)
    .filter((s) => s.group === group)
    .map((s) => s.index);
}

export const GROUP_MEMBERS: Record<ColorGroup, number[]> = BOARD_SPACES.reduce(
  (acc, space) => {
    if (space.group) {
      acc[space.group] = acc[space.group] ?? [];
      acc[space.group].push(space.index);
    }
    return acc;
  },
  {} as Record<ColorGroup, number[]>
);

export function getBoardGridSize(mapId: BoardMapId): number {
  if (mapId === 'WORLD_WONDERS') return 4;
  if (mapId === 'WORLD') return 13;
  return 11;
}

export function getJailSpaceIndex(mapId: BoardMapId): number {
  if (mapId === 'WORLD_WONDERS') return 3;
  if (mapId === 'WORLD') return 12;
  return 10;
}

export function getSpaceGridPosition(
  index: number,
  mapId: BoardMapId = 'CLASSIC'
): {
  row: number;
  col: number;
  side: 'bottom' | 'left' | 'top' | 'right' | 'corner';
} {
  if (mapId === 'WORLD_WONDERS') {
    if (index === 0) return { row: 1, col: 1, side: 'corner' };
    if (index === 1 || index === 2) return { row: 1, col: 1 + index, side: 'top' };
    if (index === 3) return { row: 1, col: 4, side: 'corner' };
    if (index === 4 || index === 5) return { row: 1 + (index - 3), col: 4, side: 'right' };
    if (index === 6) return { row: 4, col: 4, side: 'corner' };
    if (index === 7 || index === 8) return { row: 4, col: 4 - (index - 6), side: 'bottom' };
    if (index === 9) return { row: 4, col: 1, side: 'corner' };
    return { row: 4 - (index - 9), col: 1, side: 'left' };
  }

  if (mapId === 'WORLD') {
    if (index === 0) return { row: 1, col: 1, side: 'corner' };
    if (index > 0 && index < 12) return { row: 1, col: 1 + index, side: 'top' };
    if (index === 12) return { row: 1, col: 13, side: 'corner' };
    if (index > 12 && index < 24) return { row: 1 + (index - 12), col: 13, side: 'right' };
    if (index === 24) return { row: 13, col: 13, side: 'corner' };
    if (index > 24 && index < 36) return { row: 13, col: 13 - (index - 24), side: 'bottom' };
    if (index === 36) return { row: 13, col: 1, side: 'corner' };
    return { row: 13 - (index - 36), col: 1, side: 'left' };
  }

  if (index === 0) return { row: 1, col: 1, side: 'corner' };
  if (index > 0 && index < 10) return { row: 1, col: 1 + index, side: 'top' };
  if (index === 10) return { row: 1, col: 11, side: 'corner' };
  if (index > 10 && index < 20) return { row: 1 + (index - 10), col: 11, side: 'right' };
  if (index === 20) return { row: 11, col: 11, side: 'corner' };
  if (index > 20 && index < 30) return { row: 11, col: 11 - (index - 20), side: 'bottom' };
  if (index === 30) return { row: 11, col: 1, side: 'corner' };
  return { row: 11 - (index - 30), col: 1, side: 'left' };
}

export function isAirportMap(mapId: BoardMapId): boolean {
  return (
    mapId === 'CLASSIC' ||
    mapId === 'WORLD_WONDERS' ||
    mapId === 'WORLD' ||
    mapId === 'DEATH_VALLEY' ||
    mapId === 'LUCKY_WHEEL'
  );
}

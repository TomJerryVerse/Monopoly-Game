import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_GAME_SETTINGS } from './types';
import { applyGameAction, createInitialGameState } from './engine';
import { PLAYER_COLORS, TOKEN_SHAPES } from './boardData';

test('DEFAULT_GAME_SETTINGS enables all gameplay rules and defaults starting cash to $2000', () => {
  assert.equal(DEFAULT_GAME_SETTINGS.maxPlayers, 2);
  assert.equal(DEFAULT_GAME_SETTINGS.startingCash, 2000);
  assert.equal(DEFAULT_GAME_SETTINGS.doubleRentFullSet, true);
  assert.equal(DEFAULT_GAME_SETTINGS.freeParkingJackpot, true);
  assert.equal(DEFAULT_GAME_SETTINGS.auctionsEnabled, true);
  assert.equal(DEFAULT_GAME_SETTINGS.noRentInJail, true);
  assert.equal(DEFAULT_GAME_SETTINGS.mortgageEnabled, true);
  assert.equal(DEFAULT_GAME_SETTINGS.evenBuilding, true);
  assert.equal(DEFAULT_GAME_SETTINGS.randomizeOrder, true);
  assert.equal(DEFAULT_GAME_SETTINGS.incomeTaxChoice, true);
  assert.equal(DEFAULT_GAME_SETTINGS.doubleOnGo, true);
});

test('createInitialGameState starts players with $2000 by default', () => {
  const seats = [
    { seatIndex: 0, userId: 'p1', isBot: false, color: PLAYER_COLORS[0], tokenShape: TOKEN_SHAPES[0] },
    { seatIndex: 1, userId: 'p2', isBot: true, color: PLAYER_COLORS[1], tokenShape: TOKEN_SHAPES[1] },
  ];
  const state = createInitialGameState(seats, { p1: 'Alice', p2: 'Bot 1' });
  assert.equal(state.settings.startingCash, 2000);
  assert.equal(state.players.length, 2);
  for (const player of state.players) {
    assert.equal(player.cash, 2000);
  }
});

test('teamsMode assigns alternating ICE and FIRE teams and wins when only one team remains', () => {
  const seats = [
    { seatIndex: 0, userId: 'p1', isBot: false, color: PLAYER_COLORS[0], tokenShape: TOKEN_SHAPES[0] },
    { seatIndex: 1, userId: 'p2', isBot: true, color: PLAYER_COLORS[1], tokenShape: TOKEN_SHAPES[1] },
    { seatIndex: 2, userId: 'p3', isBot: true, color: PLAYER_COLORS[2], tokenShape: TOKEN_SHAPES[2] },
    { seatIndex: 3, userId: 'p4', isBot: true, color: PLAYER_COLORS[3], tokenShape: TOKEN_SHAPES[3] },
  ];
  const state = createInitialGameState(
    seats,
    { p1: 'A', p2: 'B', p3: 'C', p4: 'D' },
    { ...DEFAULT_GAME_SETTINGS, teamsMode: true, randomizeOrder: false }
  );
  assert.equal(state.players[0].team, 'ICE');
  assert.equal(state.players[1].team, 'FIRE');
  assert.equal(state.players[2].team, 'ICE');
  assert.equal(state.players[3].team, 'FIRE');

  // Eliminating both FIRE players ends the match with ICE winning
  const r1 = applyGameAction(state, 'p2', { type: 'DECLARE_BANKRUPTCY' });
  assert.equal(r1.ok, true);
  assert.equal(r1.state.phase !== 'GAME_OVER', true);
  const r2 = applyGameAction(r1.state, 'p4', { type: 'DECLARE_BANKRUPTCY' });
  assert.equal(r2.ok, true);
  assert.equal(r2.state.phase, 'GAME_OVER');
  assert.equal(r2.state.winnerTeam, 'ICE');
});

test('doubleOnGo pays $400 (not $600) when advancing to GO via Chance card', () => {
  const seats = [
    { seatIndex: 0, userId: 'p1', isBot: false, color: PLAYER_COLORS[0], tokenShape: TOKEN_SHAPES[0] },
    { seatIndex: 1, userId: 'p2', isBot: true, color: PLAYER_COLORS[1], tokenShape: TOKEN_SHAPES[1] },
  ];
  const state = createInitialGameState(
    seats,
    { p1: 'Alice', p2: 'Bot 1' },
    { ...DEFAULT_GAME_SETTINGS, doubleOnGo: true, randomizeOrder: false }
  );
  // Force Advance to GO cards ('c1' Chance / 'k1' Chest) and roll until landing on one
  const base = state.players[0].cash;
  let sawCard = false;
  for (let i = 0; i < 80 && !sawCard; i++) {
    const s = structuredClone(state);
    s.players[0].position = 1;
    s.chanceDeck = ['c1'];
    s.chestDeck = ['k1'];
    const res = applyGameAction(s, 'p1', { type: 'ROLL_DICE' });
    assert.equal(res.ok, true);
    if (res.state.lastCard?.deck === 'CHANCE' || res.state.lastCard?.deck === 'CHEST') {
      assert.equal(res.state.players[0].position, 0);
      assert.equal(res.state.players[0].cash, base + 400);
      sawCard = true;
    }
  }
  assert.equal(sawCard, true);
});

test('USE_JAIL_CARD returns c5/k5 rather than repairs card c8', () => {
  const seats = [
    { seatIndex: 0, userId: 'p1', isBot: false, color: PLAYER_COLORS[0], tokenShape: TOKEN_SHAPES[0] },
    { seatIndex: 1, userId: 'p2', isBot: true, color: PLAYER_COLORS[1], tokenShape: TOKEN_SHAPES[1] },
  ];
  const state = createInitialGameState(
    seats,
    { p1: 'Alice', p2: 'Bot 1' },
    { ...DEFAULT_GAME_SETTINGS, randomizeOrder: false }
  );
  state.players[0].inJail = true;
  state.players[0].jailFreeCards = 2;
  state.chanceDeck = state.chanceDeck.filter((id) => id !== 'c5' && id !== 'c8');
  state.chestDeck = state.chestDeck.filter((id) => id !== 'k5');

  const r1 = applyGameAction(state, 'p1', { type: 'USE_JAIL_CARD' });
  assert.equal(r1.ok, true);
  assert.equal(r1.state.chanceDeck.includes('c5'), true);
  assert.equal(r1.state.chanceDeck.includes('c8'), false);

  r1.state.players[0].inJail = true;
  const r2 = applyGameAction(r1.state, 'p1', { type: 'USE_JAIL_CARD' });
  assert.equal(r2.ok, true);
  assert.equal(r2.state.chestDeck.includes('k5'), true);
  assert.equal(r2.state.chanceDeck.includes('c8'), false);
});

test('PAY_EACH shortfall conserves money on both settle and bankruptcy', () => {
  const seats = [
    { seatIndex: 0, userId: 'p1', isBot: false, color: PLAYER_COLORS[0], tokenShape: TOKEN_SHAPES[0] },
    { seatIndex: 1, userId: 'p2', isBot: true, color: PLAYER_COLORS[1], tokenShape: TOKEN_SHAPES[1] },
    { seatIndex: 2, userId: 'p3', isBot: true, color: PLAYER_COLORS[2], tokenShape: TOKEN_SHAPES[2] },
  ];
  const baseState = createInitialGameState(
    seats,
    { p1: 'Alice', p2: 'Bot 1', p3: 'Bot 2' },
    { ...DEFAULT_GAME_SETTINGS, randomizeOrder: false }
  );
  // Force c10 (Pay each player $50) when Alice only has $40
  let shortfallState = null;
  for (let i = 0; i < 100 && !shortfallState; i++) {
    const s = structuredClone(baseState);
    s.players[0].position = 1;
    s.players[0].cash = 40;
    s.chanceDeck = ['c10'];
    s.chestDeck = ['k1'];
    const totalBefore = s.players.reduce((sum, p) => sum + p.cash, 0) + s.freeParkingPot;
    const res = applyGameAction(s, 'p1', { type: 'ROLL_DICE' });
    if (res.ok && res.state.pendingDebt?.payEachAmount === 50) {
      const totalDuring = res.state.players.reduce((sum, p) => sum + p.cash, 0) + res.state.freeParkingPot;
      assert.equal(totalDuring, totalBefore);
      shortfallState = { state: res.state, totalBefore };
    }
  }
  assert.ok(shortfallState, 'expected PAY_EACH shortfall state');

  // Path A: player raises $100 and settles debt — total money unchanged
  const settleInput = structuredClone(shortfallState.state);
  settleInput.players[0].cash += 100;
  const settled = applyGameAction(settleInput, 'p1', { type: 'SETTLE_DEBT' });
  assert.equal(settled.ok, true);
  const totalAfterSettle =
    settled.state.players.reduce((sum, p) => sum + p.cash, 0) + settled.state.freeParkingPot;
  assert.equal(totalAfterSettle, shortfallState.totalBefore + 100);
  assert.equal(settled.state.freeParkingPot, 0);

  // Path B: player declares bankruptcy — remaining cash split without minting money
  const bankrupt = applyGameAction(shortfallState.state, 'p1', { type: 'DECLARE_BANKRUPTCY' });
  assert.equal(bankrupt.ok, true);
  const totalAfterBankrupt =
    bankrupt.state.players.reduce((sum, p) => sum + p.cash, 0) + bankrupt.state.freeParkingPot;
  assert.equal(totalAfterBankrupt, shortfallState.totalBefore);
});

test('out-of-turn bankruptcy preserves active player phase and pending tax', () => {
  const seats = [
    { seatIndex: 0, userId: 'p1', isBot: false, color: PLAYER_COLORS[0], tokenShape: TOKEN_SHAPES[0] },
    { seatIndex: 1, userId: 'p2', isBot: true, color: PLAYER_COLORS[1], tokenShape: TOKEN_SHAPES[1] },
    { seatIndex: 2, userId: 'p3', isBot: true, color: PLAYER_COLORS[2], tokenShape: TOKEN_SHAPES[2] },
  ];
  const state = createInitialGameState(
    seats,
    { p1: 'Alice', p2: 'Bot 1', p3: 'Bot 2' },
    { ...DEFAULT_GAME_SETTINGS, randomizeOrder: false }
  );
  state.currentPlayerIndex = 0;
  state.phase = 'DECIDE_TAX';
  state.pendingTax = { playerId: 'p1', flatAmount: 200, percentAmount: 180 };

  const res = applyGameAction(state, 'p3', { type: 'DECLARE_BANKRUPTCY' });
  assert.equal(res.ok, true);
  assert.equal(res.state.phase, 'DECIDE_TAX');
  assert.deepEqual(res.state.pendingTax, { playerId: 'p1', flatAmount: 200, percentAmount: 180 });
  assert.equal(res.state.players[2].bankrupt, true);
});

test('PAY_TAX_CHOICE logs Earnings Tax with dynamic flatAmount', () => {
  const seats = [
    { seatIndex: 0, userId: 'p1', isBot: false, color: PLAYER_COLORS[0], tokenShape: TOKEN_SHAPES[0] },
    { seatIndex: 1, userId: 'p2', isBot: true, color: PLAYER_COLORS[1], tokenShape: TOKEN_SHAPES[1] },
  ];
  const state = createInitialGameState(
    seats,
    { p1: 'Alice', p2: 'Bot 1' },
    { ...DEFAULT_GAME_SETTINGS, randomizeOrder: false }
  );
  state.phase = 'DECIDE_TAX';
  state.pendingTax = { playerId: 'p1', flatAmount: 300, percentAmount: 200 };

  const res = applyGameAction(state, 'p1', { type: 'PAY_TAX_CHOICE', choice: 'FLAT' });
  assert.equal(res.ok, true);
  assert.equal(res.state.players[0].cash, 1700);
  const hasEarningsTaxLog = res.state.log.some((entry) => /Earnings Tax \(\$300\)/.test(entry.text));
  assert.equal(hasEarningsTaxLog, true);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_GAME_SETTINGS } from './types';
import { applyGameAction, createInitialGameState } from './engine';
import { PLAYER_COLORS, TOKEN_SHAPES } from './boardData';

test('DEFAULT_GAME_SETTINGS enables all gameplay rules and defaults starting cash to $2000', () => {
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


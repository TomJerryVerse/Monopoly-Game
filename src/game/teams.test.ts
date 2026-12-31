import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_GAME_SETTINGS, LobbyState } from './types';
import {
  acceptTeamRequest,
  buildTeamMapFromPairs,
  clearTeamState,
  getPlayerTeamInfo,
  leaveTeam,
  pruneTeamStateForUser,
  rejectTeamRequest,
  sendTeamRequest,
} from './teams';
import { applyGameAction, createInitialGameState } from './engine';
import { PLAYER_COLORS, TOKEN_SHAPES } from './boardData';

function makeLobby(teamsMode: boolean, userIds: string[]): LobbyState {
  return {
    isOpen: true,
    hostId: userIds[0],
    maxPlayers: Math.max(2, userIds.length),
    fillWithBots: false,
    settings: { ...DEFAULT_GAME_SETTINGS, teamsMode },
    seats: userIds.map((userId, seatIndex) => ({
      seatIndex,
      userId,
      isBot: false,
      color: PLAYER_COLORS[seatIndex % PLAYER_COLORS.length],
      tokenShape: TOKEN_SHAPES[seatIndex % TOKEN_SHAPES.length],
    })),
    spectators: [],
    kickedUntilById: {},
    started: false,
    teamPairs: [],
    teamRequests: [],
  };
}

test('blocks all team requests when host has Teams Mode OFF', () => {
  const lobby = makeLobby(false, ['p1', 'p2']);
  const res = sendTeamRequest(lobby, 'p1', 'p2', 1000);
  assert.equal(res.ok, false);
  assert.equal((res.lobby.teamRequests ?? []).length, 0);
  assert.equal((res.lobby.teamPairs ?? []).length, 0);
});

test('allows free players to send, accept, reject, and prevents non-recipient accept', () => {
  let lobby = makeLobby(true, ['p1', 'p2', 'p3', 'p4']);

  // p1 requests p2
  const s1 = sendTeamRequest(lobby, 'p1', 'p2', 1000);
  assert.equal(s1.ok, true);
  const req12 = s1.lobby.teamRequests![0];
  assert.equal(req12.fromId, 'p1');
  assert.equal(req12.toId, 'p2');

  // p3 cannot accept p1->p2 request
  const badAccept = acceptTeamRequest(s1.lobby, 'p3', req12.id);
  assert.equal(badAccept.ok, false);
  assert.equal(badAccept.lobby.teamPairs?.length, 0);

  // p1 cannot self-accept
  const selfAccept = acceptTeamRequest(s1.lobby, 'p1', req12.id);
  assert.equal(selfAccept.ok, false);

  // p2 rejects -> nobody is paired
  const rej = rejectTeamRequest(s1.lobby, 'p2', req12.id);
  assert.equal(rej.ok, true);
  assert.equal(rej.lobby.teamRequests?.length, 0);
  assert.equal(rej.lobby.teamPairs?.length, 0);
  assert.equal(getPlayerTeamInfo(rej.lobby, 'p1'), null);
  assert.equal(getPlayerTeamInfo(rej.lobby, 'p2'), null);

  // p1 requests p2 again, p3 requests p2 too
  const s2 = sendTeamRequest(rej.lobby, 'p1', 'p2', 2000);
  const s3 = sendTeamRequest(s2.lobby, 'p3', 'p2', 2001);
  assert.equal(s3.lobby.teamRequests?.length, 2);

  // p2 accepts p1 -> p1+p2 become ICE, and p3->p2 pending request is cleared
  const reqId = s3.lobby.teamRequests!.find((r) => r.fromId === 'p1')!.id;
  const acc = acceptTeamRequest(s3.lobby, 'p2', reqId);
  assert.equal(acc.ok, true);
  assert.equal(acc.lobby.teamRequests?.length, 0);
  assert.equal(getPlayerTeamInfo(acc.lobby, 'p1')?.teamId, 'ICE');
  assert.equal(getPlayerTeamInfo(acc.lobby, 'p2')?.teamId, 'ICE');
  assert.equal(getPlayerTeamInfo(acc.lobby, 'p3'), null);

  // Nobody can request p1 or p2 while paired
  const blocked = sendTeamRequest(acc.lobby, 'p3', 'p1', 3000);
  assert.equal(blocked.ok, false);

  // p3 and p4 can still pair as FIRE
  const s4 = sendTeamRequest(acc.lobby, 'p3', 'p4', 3001);
  const acc2 = acceptTeamRequest(s4.lobby, 'p4', s4.lobby.teamRequests![0].id);
  assert.equal(acc2.ok, true);
  assert.equal(getPlayerTeamInfo(acc2.lobby, 'p3')?.teamId, 'FIRE');
  assert.equal(getPlayerTeamInfo(acc2.lobby, 'p4')?.teamId, 'FIRE');

  // Leave team makes p1 & p2 free again while p3 & p4 stay teammates
  const left = leaveTeam(acc2.lobby, 'p1');
  assert.equal(left.ok, true);
  assert.equal(getPlayerTeamInfo(left.lobby, 'p1'), null);
  assert.equal(getPlayerTeamInfo(left.lobby, 'p2'), null);
  assert.equal(getPlayerTeamInfo(left.lobby, 'p3')?.partnerId, 'p4');
  assert.equal(
    getPlayerTeamInfo(left.lobby, 'p3')?.teamId,
    getPlayerTeamInfo(left.lobby, 'p4')?.teamId
  );

  // Clearing when host disables Teams Mode wipes pairs & requests
  const withReq = sendTeamRequest(left.lobby, 'p1', 'p2', 4000).lobby;
  const cleared = clearTeamState(withReq);
  assert.equal(cleared.teamPairs?.length, 0);
  assert.equal(cleared.teamRequests?.length, 0);
});

test('pruneTeamStateForUser removes pairs and pending requests on leave/kick', () => {
  let lobby = makeLobby(true, ['p1', 'p2', 'p3', 'p4']);
  lobby = sendTeamRequest(lobby, 'p1', 'p2', 1000).lobby;
  lobby = acceptTeamRequest(lobby, 'p2', lobby.teamRequests![0].id).lobby;
  lobby = sendTeamRequest(lobby, 'p3', 'p4', 1001).lobby;

  const pruned1 = pruneTeamStateForUser(lobby, 'p1');
  assert.equal(pruned1.teamPairs?.length, 0);
  assert.equal(pruned1.teamRequests?.length, 1);

  const pruned2 = pruneTeamStateForUser(pruned1, 'p4');
  assert.equal(pruned2.teamRequests?.length, 0);
});

test('supports 3+ independent pairs (ICE, FIRE, MINT) and keeps unpaired players solo', () => {
  const lobby = makeLobby(true, ['p1', 'p2', 'p3', 'p4', 'p5', 'p6']);
  const explicitTeams = buildTeamMapFromPairs([
    ['p1', 'p2'],
    ['p3', 'p4'],
    ['p5', 'p6'],
  ]);
  assert.equal(explicitTeams.p1, 'ICE');
  assert.equal(explicitTeams.p2, 'ICE');
  assert.equal(explicitTeams.p3, 'FIRE');
  assert.equal(explicitTeams.p4, 'FIRE');
  assert.equal(explicitTeams.p5, 'MINT');
  assert.equal(explicitTeams.p6, 'MINT');

  // Partial team game: p1+p2 teamed up, p3 solo (rejected teaming)
  const soloLobby = makeLobby(true, ['p1', 'p2', 'p3']);
  const state = createInitialGameState(
    soloLobby.seats,
    { p1: 'A', p2: 'B', p3: 'C' },
    { ...DEFAULT_GAME_SETTINGS, teamsMode: true, randomizeOrder: false },
    { explicitTeams: buildTeamMapFromPairs([['p1', 'p2']]) }
  );
  assert.equal(state.players[0].team, 'ICE');
  assert.equal(state.players[1].team, 'ICE');
  assert.equal(state.players[2].team, undefined);

  // Eliminating p2 still leaves p1 (ICE) vs p3 (solo) -> NOT game over yet
  const r1 = applyGameAction(state, 'p2', { type: 'DECLARE_BANKRUPTCY' });
  assert.equal(r1.ok, true);
  assert.notEqual(r1.state.phase, 'GAME_OVER');

  // Eliminating p3 leaves p1 as sole survivor -> ICE wins
  const r2 = applyGameAction(r1.state, 'p3', { type: 'DECLARE_BANKRUPTCY' });
  assert.equal(r2.ok, true);
  assert.equal(r2.state.phase, 'GAME_OVER');
  assert.equal(r2.state.winnerTeam, 'ICE');
});

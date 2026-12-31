import type { LobbyState, TeamId, TeamRequest } from './types';

export const TEAM_ORDER: TeamId[] = ['ICE', 'FIRE', 'MINT', 'GOLD'];

export interface TeamVisualMeta {
  id: TeamId;
  shortLabel: string;
  label: string;
  accent: string;
  borderClass: string;
  badgeClass: string;
  chipClass: string;
  victoryClass: string;
}

export const TEAM_META: Record<TeamId, TeamVisualMeta> = {
  ICE: {
    id: 'ICE',
    shortLabel: 'Ice',
    label: 'Blue Ice',
    accent: '#38bdf8',
    borderClass: 'border-[#3b82f6]/50',
    badgeClass: 'border border-[#3b82f6]/45 bg-[#3b82f6]/15 text-[#93c5fd]',
    chipClass: 'bg-[#38bdf8] text-[#082f49]',
    victoryClass: 'border-[#38bdf8]/50 bg-[#0c4a6e]/50 text-[#bae6fd]',
  },
  FIRE: {
    id: 'FIRE',
    shortLabel: 'Fire',
    label: 'Orange Fire',
    accent: '#fb923c',
    borderClass: 'border-[#f97316]/50',
    badgeClass: 'border border-[#f97316]/45 bg-[#f97316]/15 text-[#fdba74]',
    chipClass: 'bg-[#fb923c] text-[#431407]',
    victoryClass: 'border-[#fb923c]/50 bg-[#7c2d12]/50 text-[#fed7aa]',
  },
  MINT: {
    id: 'MINT',
    shortLabel: 'Mint',
    label: 'Green Mint',
    accent: '#34d399',
    borderClass: 'border-[#10b981]/50',
    badgeClass: 'border border-[#10b981]/45 bg-[#10b981]/15 text-[#6ee7b7]',
    chipClass: 'bg-[#34d399] text-[#052e16]',
    victoryClass: 'border-[#34d399]/50 bg-[#064e3b]/50 text-[#a7f3d0]',
  },
  GOLD: {
    id: 'GOLD',
    shortLabel: 'Gold',
    label: 'Gold',
    accent: '#facc15',
    borderClass: 'border-[#eab308]/50',
    badgeClass: 'border border-[#eab308]/45 bg-[#eab308]/15 text-[#fde047]',
    chipClass: 'bg-[#facc15] text-[#422006]',
    victoryClass: 'border-[#facc15]/50 bg-[#713f12]/50 text-[#fef08a]',
  },
};

export interface TeamMutationResult {
  ok: boolean;
  lobby: LobbyState;
  error?: string;
}

export interface PlayerTeamInfo {
  teamId: TeamId;
  partnerId: string;
  pairIndex: number;
}

export function getTeamPairs(lobby: LobbyState): Array<[string, string]> {
  return lobby.teamPairs ?? [];
}

export function getTeamRequests(lobby: LobbyState): TeamRequest[] {
  return lobby.teamRequests ?? [];
}

export function isPlayerSeated(lobby: LobbyState, userId: string): boolean {
  return lobby.seats.some((s) => s.userId === userId);
}

export function getPlayerTeamInfo(lobby: LobbyState, userId: string): PlayerTeamInfo | null {
  if (!lobby.settings.teamsMode) return null;
  const pairs = getTeamPairs(lobby);
  for (let i = 0; i < pairs.length; i++) {
    const [a, b] = pairs[i];
    if (a === userId) {
      return {
        teamId: TEAM_ORDER[i % TEAM_ORDER.length],
        partnerId: b,
        pairIndex: i,
      };
    }
    if (b === userId) {
      return {
        teamId: TEAM_ORDER[i % TEAM_ORDER.length],
        partnerId: a,
        pairIndex: i,
      };
    }
  }
  return null;
}

export function isPlayerFreeForTeam(lobby: LobbyState, userId: string): boolean {
  return (
    lobby.settings.teamsMode &&
    !lobby.started &&
    isPlayerSeated(lobby, userId) &&
    getPlayerTeamInfo(lobby, userId) === null
  );
}

export function buildTeamMapFromPairs(
  pairs: Array<[string, string]>
): Record<string, TeamId> {
  const map: Record<string, TeamId> = {};
  for (let i = 0; i < pairs.length; i++) {
    const teamId = TEAM_ORDER[i % TEAM_ORDER.length];
    const [a, b] = pairs[i];
    map[a] = teamId;
    map[b] = teamId;
  }
  return map;
}

export function clearTeamState(lobby: LobbyState): LobbyState {
  return {
    ...lobby,
    teamPairs: [],
    teamRequests: [],
  };
}

export function pruneTeamStateForUser(lobby: LobbyState, userId: string): LobbyState {
  const nextPairs = getTeamPairs(lobby).filter(([a, b]) => a !== userId && b !== userId);
  const nextRequests = getTeamRequests(lobby).filter(
    (r) => r.fromId !== userId && r.toId !== userId
  );
  return {
    ...lobby,
    teamPairs: nextPairs,
    teamRequests: nextRequests,
  };
}

export function sendTeamRequest(
  lobby: LobbyState,
  fromId: string,
  toId: string,
  now: number = Date.now()
): TeamMutationResult {
  if (!lobby.isOpen || lobby.started) {
    return { ok: false, lobby, error: 'Teams can only be changed before the match starts.' };
  }
  if (!lobby.settings.teamsMode) {
    return { ok: false, lobby, error: 'Host must turn on Teams Mode first.' };
  }
  if (!fromId || !toId || fromId === toId) {
    return { ok: false, lobby, error: 'Choose another player to team up with.' };
  }
  if (!isPlayerSeated(lobby, fromId) || !isPlayerSeated(lobby, toId)) {
    return { ok: false, lobby, error: 'Both players must be seated in the lobby.' };
  }
  if (getPlayerTeamInfo(lobby, fromId)) {
    return { ok: false, lobby, error: 'Leave your current team before sending a new request.' };
  }
  if (getPlayerTeamInfo(lobby, toId)) {
    return { ok: false, lobby, error: 'That player is already in a team.' };
  }

  const existing = getTeamRequests(lobby);
  if (existing.some((r) => r.fromId === fromId && r.toId === toId)) {
    return { ok: false, lobby, error: 'Team request already sent.' };
  }

  // Replace any older outgoing request from the same sender to keep the lobby clean
  const filtered = existing.filter((r) => r.fromId !== fromId);
  const req: TeamRequest = {
    id: `tr-${now}-${Math.random().toString(36).slice(2, 7)}`,
    fromId,
    toId,
    createdAt: now,
  };

  return {
    ok: true,
    lobby: {
      ...lobby,
      teamPairs: getTeamPairs(lobby),
      teamRequests: [...filtered, req],
    },
  };
}

export function acceptTeamRequest(
  lobby: LobbyState,
  actorId: string,
  requestId: string
): TeamMutationResult {
  if (!lobby.isOpen || lobby.started) {
    return { ok: false, lobby, error: 'Match has already started.' };
  }
  if (!lobby.settings.teamsMode) {
    return { ok: false, lobby, error: 'Host turned off Teams Mode.' };
  }

  const requests = getTeamRequests(lobby);
  const req = requests.find((r) => r.id === requestId);
  if (!req) {
    return { ok: false, lobby, error: 'This team request is no longer active.' };
  }
  if (req.toId !== actorId) {
    return { ok: false, lobby, error: 'Only the invited player can accept this request.' };
  }
  if (!isPlayerSeated(lobby, req.fromId) || !isPlayerSeated(lobby, req.toId)) {
    return {
      ok: false,
      lobby: {
        ...lobby,
        teamRequests: requests.filter((r) => r.id !== requestId),
      },
      error: 'One of the players is no longer seated.',
    };
  }
  if (getPlayerTeamInfo(lobby, req.fromId) || getPlayerTeamInfo(lobby, req.toId)) {
    return {
      ok: false,
      lobby: {
        ...lobby,
        teamRequests: requests.filter((r) => r.id !== requestId),
      },
      error: 'One of the players is already in a team.',
    };
  }

  const nextPairs: Array<[string, string]> = [
    ...getTeamPairs(lobby),
    [req.fromId, req.toId],
  ];
  const nextRequests = requests.filter(
    (r) =>
      r.fromId !== req.fromId &&
      r.toId !== req.fromId &&
      r.fromId !== req.toId &&
      r.toId !== req.toId
  );

  return {
    ok: true,
    lobby: {
      ...lobby,
      teamPairs: nextPairs,
      teamRequests: nextRequests,
    },
  };
}

export function rejectTeamRequest(
  lobby: LobbyState,
  actorId: string,
  requestId: string
): TeamMutationResult {
  const requests = getTeamRequests(lobby);
  const req = requests.find((r) => r.id === requestId);
  if (!req) {
    return { ok: false, lobby, error: 'This team request is no longer active.' };
  }
  if (req.toId !== actorId && req.fromId !== actorId) {
    return { ok: false, lobby, error: 'Not allowed to update this team request.' };
  }

  return {
    ok: true,
    lobby: {
      ...lobby,
      teamPairs: getTeamPairs(lobby),
      teamRequests: requests.filter((r) => r.id !== requestId),
    },
  };
}

export function leaveTeam(lobby: LobbyState, userId: string): TeamMutationResult {
  if (!lobby.isOpen || lobby.started) {
    return { ok: false, lobby, error: 'Match has already started.' };
  }
  if (!getPlayerTeamInfo(lobby, userId)) {
    return { ok: false, lobby, error: 'You are not in a team.' };
  }
  return {
    ok: true,
    lobby: pruneTeamStateForUser(lobby, userId),
  };
}

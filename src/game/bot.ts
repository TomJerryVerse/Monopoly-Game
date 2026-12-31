import { getBoardSpaces, getGroupMembers } from './boardData';
import {
  canBuildHouseOn,
  canMortgage,
  canSellHouseOn,
  canUnmortgage,
  getCurrentPlayer,
  getPlayerById,
} from './engine';
import { GameAction, GameState } from './types';

export function getNextBotMove(state: GameState): { botId: string; action: GameAction } | null {
  if (state.phase === 'GAME_OVER') return null;

  const spaces = getBoardSpaces(state.settings.boardMap);

  if (state.tradeOffer) {
    const recipient = getPlayerById(state, state.tradeOffer.toId);
    if (recipient?.isBot && !recipient.bankrupt) {
      const t = state.tradeOffer;
      const offerVal =
        t.offerCash +
        t.offerJailCards * 40 +
        t.offerProps.reduce(
          (s, i) => s + (spaces[i]?.price ?? 0) * (state.properties[i]?.mortgaged ? 0.55 : 1),
          0
        );
      const reqVal =
        t.requestCash +
        t.requestJailCards * 50 +
        t.requestProps.reduce(
          (s, i) => s + (spaces[i]?.price ?? 0) * (state.properties[i]?.mortgaged ? 0.6 : 1.1),
          0
        );
      if (offerVal >= reqVal * 1.05 && recipient.cash + t.offerCash >= t.requestCash + 120) {
        return { botId: recipient.id, action: { type: 'ACCEPT_TRADE', tradeId: t.id } };
      }
      return { botId: recipient.id, action: { type: 'REJECT_TRADE', tradeId: t.id } };
    }
    return null;
  }

  if (state.phase === 'DECIDE_TAX' && state.pendingTax) {
    const bot = getPlayerById(state, state.pendingTax.playerId);
    if (!bot || !bot.isBot) return null;
    const choice = state.pendingTax.percentAmount < state.pendingTax.flatAmount ? 'PERCENT' : 'FLAT';
    return { botId: bot.id, action: { type: 'PAY_TAX_CHOICE', choice } };
  }

  if (state.phase === 'AUCTION' && state.auction) {
    const auc = state.auction;
    const space = spaces[auc.spaceIndex];
    const basePrice = space?.price ?? 100;

    const candidates = state.players.filter(
      (p) => p.isBot && !p.bankrupt && p.id !== auc.highestBidderId
    );
    if (candidates.length === 0) return null;

    for (const bot of candidates) {
      const groupCount = space?.group
        ? getGroupMembers(state.settings.boardMap, space.group).filter(
            (idx) => state.properties[idx]?.ownerId === bot.id
          ).length
        : 0;
      const maxWilling = Math.min(
        bot.cash - 70,
        Math.round(basePrice * (groupCount > 0 ? 1.18 : 0.86))
      );
      const bump =
        auc.currentBid < basePrice * 0.5
          ? Math.max(10, Math.round((basePrice * 0.12) / 5) * 5)
          : auc.currentBid < basePrice * 0.85
            ? Math.max(10, Math.round((basePrice * 0.08) / 5) * 5)
            : 10;
      const nextBid = auc.currentBid === 0 ? Math.max(10, bump) : auc.currentBid + bump;
      if (nextBid <= maxWilling && nextBid <= bot.cash) {
        return { botId: bot.id, action: { type: 'AUCTION_BID', amount: nextBid } };
      }
    }
    return null;
  }

  if (state.phase === 'PAY_DEBT' && state.pendingDebt) {
    const bot = getPlayerById(state, state.pendingDebt.debtorId);
    if (!bot || !bot.isBot) return null;
    if (bot.cash >= state.pendingDebt.amount) {
      return { botId: bot.id, action: { type: 'SETTLE_DEBT' } };
    }
    for (const space of spaces) {
      if (canSellHouseOn(state, bot.id, space.index).ok) {
        return { botId: bot.id, action: { type: 'SELL_HOUSE', spaceIndex: space.index } };
      }
    }
    for (const space of spaces) {
      if (canMortgage(state, bot.id, space.index).ok) {
        return { botId: bot.id, action: { type: 'MORTGAGE', spaceIndex: space.index } };
      }
    }
    return { botId: bot.id, action: { type: 'DECLARE_BANKRUPTCY' } };
  }

  const current = getCurrentPlayer(state);
  if (!current || !current.isBot || current.bankrupt) return null;

  if (state.phase === 'ROLL') {
    if (current.inJail) {
      if (current.jailFreeCards > 0) return { botId: current.id, action: { type: 'USE_JAIL_CARD' } };
      if (current.cash >= 250 && current.jailTurns >= 1) return { botId: current.id, action: { type: 'PAY_JAIL_FINE' } };
    }
    return { botId: current.id, action: { type: 'ROLL_DICE' } };
  }

  if (state.phase === 'DECIDE_BUY') {
    const space = spaces[current.position];
    const price = space?.price ?? 0;
    const ownsInGroup = space?.group
      ? getGroupMembers(state.settings.boardMap, space.group).some(
          (idx) => state.properties[idx]?.ownerId === current.id
        )
      : false;
    const reserve = ownsInGroup ? 40 : 120;
    if (current.cash >= price + reserve) {
      return { botId: current.id, action: { type: 'BUY_PROPERTY' } };
    }
    return { botId: current.id, action: { type: 'DECLINE_PROPERTY' } };
  }

  if (state.phase === 'END_TURN') {
    for (const space of spaces) {
      if (current.cash > 450 && canUnmortgage(state, current.id, space.index).ok) {
        return { botId: current.id, action: { type: 'UNMORTGAGE', spaceIndex: space.index } };
      }
    }
    for (const space of spaces) {
      const check = canBuildHouseOn(state, current.id, space.index);
      if (check.ok && current.cash - (space.houseCost ?? 0) >= 200) {
        return { botId: current.id, action: { type: 'BUILD_HOUSE', spaceIndex: space.index } };
      }
    }
    return { botId: current.id, action: { type: 'END_TURN' } };
  }

  return null;
}

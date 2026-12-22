// BotArena built-in bots. The bot interface: a bot is an object with an id,
// a name, a one-line strategy note and bid(state), where state is the visible
// state of one order ({ orderIndex, ordersLeft, size, ceiling, cost,
// myCapacity, myScore, opponentScore, seat, playing, rng }). bid returns one
// hidden integer bid, or null to pass. A bid only counts when it is above
// cost, not above the ceiling, and the bot has the capacity. Every built-in
// bot is deterministic: the only randomness available is state.rng, seeded
// from the duel seed, so a replay always reproduces the same bids.

function clampBid(state, bid) {
  if (state.myCapacity < state.size) return null;
  if (state.ceiling <= state.cost) return null;
  return Math.max(state.cost + 1, Math.min(state.ceiling, Math.round(bid)));
}

var botSprint = {
  id: 'sprint',
  name: 'Sprint',
  note: 'Bids cost + 1 to win volume; earns 1 point an order, spends capacity fast.',
  bid: function (state) { return clampBid(state, state.cost + 1); },
};

var botMarge = {
  id: 'marge',
  name: 'Marge',
  note: 'Bids for margin: 70% of the way from cost to ceiling, passes thin orders.',
  bid: function (state) {
    if (state.ceiling - state.cost < 4) return null;
    return clampBid(state, state.cost + (state.ceiling - state.cost) * 0.7);
  },
};

var botTaktikV1 = {
  id: 'taktik-v1',
  name: 'Taktik v1',
  note: 'Adapts to capacity left: bids low while capacity is plentiful, raises as it runs low.',
  bid: function (state) {
    var share = state.myCapacity / 24;
    var margin = share > 0.6 ? 2 : share > 0.35 ? 4 : 7;
    return clampBid(state, state.cost + margin);
  },
};

var botTaktikV2 = {
  id: 'taktik-v2',
  name: 'Taktik v2',
  note: 'v1 plus order economics: skips big low-ceiling orders, prices scarce capacity per order left.',
  bid: function (state) {
    var perOrder = state.myCapacity / Math.max(1, state.ordersLeft);
    if (state.size >= 4 && state.ceiling - state.cost <= 3 && state.ordersLeft > 6) return null;
    var margin = perOrder > 1.2 ? 2 : perOrder > 0.7 ? 4 : perOrder > 0.4 ? 6 : 9;
    if (state.ordersLeft <= 3 && state.myCapacity >= state.size) margin = 1;
    return clampBid(state, state.cost + margin);
  },
};

var botZufallFix = {
  id: 'zufall-fix',
  name: 'Zufall-fix',
  note: 'Seeded pseudo-random bid between cost + 1 and the ceiling; same seed, same bids.',
  bid: function (state) {
    if (state.myCapacity < state.size || state.ceiling <= state.cost) return null;
    if (state.rng() < 0.15) return null;
    return state.cost + 1 + Math.floor(state.rng() * (state.ceiling - state.cost));
  },
};

var botSniper = {
  id: 'sniper',
  name: 'Sniper',
  note: 'Passes unless the ceiling leaves at least 8 points of margin, then bids cost + 2.',
  bid: function (state) {
    if (state.ceiling - state.cost < 8) return null;
    return clampBid(state, state.cost + 2);
  },
};

var BUILT_IN_BOTS = [botSprint, botMarge, botTaktikV1, botTaktikV2, botZufallFix, botSniper];

function botById(id) {
  for (var i = 0; i < BUILT_IN_BOTS.length; i++) {
    if (BUILT_IN_BOTS[i].id === id) return BUILT_IN_BOTS[i];
  }
  return BUILT_IN_BOTS[0];
}

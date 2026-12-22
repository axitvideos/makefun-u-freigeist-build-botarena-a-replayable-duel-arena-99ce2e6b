// BotArena duel engine: sealed-bid delivery orders, fully deterministic.
// A duel is 30 orders played twice with the seats swapped. Every order needs
// 1-5 capacity units and pays at most 8-28 points (its price ceiling).
// Each bot starts each playing with 24 capacity units. A bid is valid only
// above the bot's cost (3 points per capacity unit), not above the ceiling,
// and only with enough capacity left. The lowest valid bid wins the order;
// on equal bids the fixed seat priority decides: seat 0 (the first seat)
// wins ties, in both playings. The winner spends the capacity and earns
// its own bid minus its cost. No valid bid: the order goes to nobody.
// The same seed and the same two bots always produce the same duel log.

var COST_PER_UNIT = 3;
var START_CAPACITY = 24;
var ORDERS_PER_DUEL = 30;
var TIE_SEAT = 0; // fixed seat priority on equal bids, shown in the app

function seedToInt(seed) {
  var text = String(seed);
  var h = 2166136261;
  for (var i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mulberry32(state) {
  var a = state >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) >>> 0;
    var t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function generateOrders(seed) {
  var rng = mulberry32(seedToInt('orders:' + seed));
  var orders = [];
  for (var i = 0; i < ORDERS_PER_DUEL; i++) {
    var size = 1 + Math.floor(rng() * 5);
    var ceiling = 8 + Math.floor(rng() * 21); // 8..28 points at most
    orders.push({ index: i, size: size, ceiling: ceiling, cost: COST_PER_UNIT * size });
  }
  return orders;
}

function validBid(bid, order, capacity) {
  return Number.isInteger(bid) && bid > order.cost && bid <= order.ceiling && capacity >= order.size;
}

function explainOrder(order, bids, winnerSeat) {
  if (winnerSeat === null) {
    if (order.ceiling <= order.cost) {
      return 'No valid bid possible: ceiling ' + order.ceiling + ' is not above cost ' + order.cost + ', so the order goes to nobody.';
    }
    return 'Neither bot made a valid bid, so the order goes to nobody.';
  }
  var other = 1 - winnerSeat;
  if (bids[other] === null || bids[other] === undefined) {
    return 'Seat ' + winnerSeat + ' bid ' + bids[winnerSeat] + '; seat ' + other + ' passed or bid invalid, so seat ' + winnerSeat + ' takes it.';
  }
  if (bids[0] === bids[1]) {
    return 'Equal bids at ' + bids[0] + ': fixed seat priority gives the order to seat ' + TIE_SEAT + '.';
  }
  return 'Lowest valid bid wins: ' + bids[winnerSeat] + ' beats ' + bids[other] + '.';
}

// One playing of the order sequence. seatBots[0] sits in seat 0, seatBots[1]
// in seat 1. Each bot is a function(state) -> integer bid or null (pass).
function playSequence(orders, seatBots, seed, playing) {
  var capacity = [START_CAPACITY, START_CAPACITY];
  var score = [0, 0];
  var rngs = [
    mulberry32(seedToInt('bot:' + seed + ':' + playing + ':0')),
    mulberry32(seedToInt('bot:' + seed + ':' + playing + ':1')),
  ];
  var events = [];
  for (var i = 0; i < orders.length; i++) {
    var order = orders[i];
    var bids = [null, null];
    var raw = [null, null];
    for (var seat = 0; seat < 2; seat++) {
      var state = {
        orderIndex: i,
        ordersLeft: orders.length - i,
        size: order.size,
        ceiling: order.ceiling,
        cost: order.cost,
        myCapacity: capacity[seat],
        myScore: score[seat],
        opponentScore: score[1 - seat],
        seat: seat,
        playing: playing,
        rng: rngs[seat],
      };
      var answer = seatBots[seat].bid(state);
      raw[seat] = answer === undefined ? null : answer;
      bids[seat] = validBid(answer, order, capacity[seat]) ? answer : null;
    }
    var winnerSeat = null;
    if (bids[0] !== null && bids[1] !== null) {
      winnerSeat = bids[0] < bids[1] ? 0 : bids[1] < bids[0] ? 1 : TIE_SEAT;
    } else if (bids[0] !== null) winnerSeat = 0;
    else if (bids[1] !== null) winnerSeat = 1;
    var earned = 0;
    if (winnerSeat !== null) {
      earned = bids[winnerSeat] - order.cost;
      capacity[winnerSeat] -= order.size;
      score[winnerSeat] += earned;
    }
    events.push({
      playing: playing,
      orderIndex: i,
      size: order.size,
      ceiling: order.ceiling,
      cost: order.cost,
      bids: bids.slice(),
      rawBids: raw.slice(),
      winnerSeat: winnerSeat,
      earned: earned,
      capacityAfter: capacity.slice(),
      scoreAfter: score.slice(),
      why: explainOrder(order, bids, winnerSeat),
    });
  }
  return { events: events, score: score.slice(), capacityLeft: capacity.slice() };
}

function hashDuelLog(log) {
  var text = JSON.stringify(log);
  var h1 = 2166136261;
  var h2 = 42424242;
  for (var i = 0; i < text.length; i++) {
    h1 ^= text.charCodeAt(i);
    h1 = Math.imul(h1, 16777619);
    h2 = Math.imul(h2 ^ text.charCodeAt(i), 2654435761);
  }
  function hex(n) { return ('00000000' + (n >>> 0).toString(16)).slice(-8); }
  return hex(h1) + hex(h2);
}

// A full duel: the order sequence played twice, seats swapped the second
// time. Bot A and bot B keep their identity; totals decide the winner.
function runDuel(seed, botA, botB) {
  var orders = generateOrders(seed);
  var first = playSequence(orders, [botA, botB], seed, 1);
  var second = playSequence(orders, [botB, botA], seed, 2);
  var totalA = first.score[0] + second.score[1];
  var totalB = first.score[1] + second.score[0];
  var log = {
    format: 'botarena-duel/1',
    seed: String(seed),
    bots: [botA.id, botB.id],
    tieSeat: TIE_SEAT,
    orders: orders,
    playings: [
      { seats: [botA.id, botB.id], events: first.events, score: first.score },
      { seats: [botB.id, botA.id], events: second.events, score: second.score },
    ],
    totals: [totalA, totalB],
    winner: totalA > totalB ? botA.id : totalB > totalA ? botB.id : null,
  };
  log.hash = hashDuelLog(log);
  return log;
}

function exportDuelLogJson(log) {
  return JSON.stringify(log, null, 2);
}

function importDuelLogJson(text) {
  var log = JSON.parse(text);
  if (!log || log.format !== 'botarena-duel/1' || !Array.isArray(log.playings)) {
    throw new Error('Not a botarena-duel/1 log.');
  }
  var claimed = log.hash;
  var copy = JSON.parse(JSON.stringify(log));
  delete copy.hash;
  if (hashDuelLog(copy) !== claimed) throw new Error('Log hash mismatch: the log was changed.');
  return log;
}

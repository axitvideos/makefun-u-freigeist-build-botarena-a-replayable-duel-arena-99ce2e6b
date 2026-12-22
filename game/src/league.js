// BotArena league tools: the round-robin leaderboard and the version
// comparison. Both run real duels through runDuel on fixed seeds, so every
// number on screen can be replayed from its seed.

var LEAGUE_SEEDS = ['arena-1', 'arena-2', 'arena-3'];

// Round-robin of all built-in bots: each pair duels on each league seed,
// and every duel already plays the sequence twice with seats swapped.
// League points: 3 per duel win, 1 per draw.
function runLeaderboard(bots, seeds) {
  var table = {};
  bots.forEach(function (bot) {
    table[bot.id] = { id: bot.id, name: bot.name, played: 0, wins: 0, draws: 0, losses: 0, points: 0, scoreSum: 0 };
  });
  var duels = [];
  for (var i = 0; i < bots.length; i++) {
    for (var j = i + 1; j < bots.length; j++) {
      seeds.forEach(function (seed) {
        var log = runDuel(seed + ':' + bots[i].id + '-vs-' + bots[j].id, bots[i], bots[j]);
        duels.push(log);
        var a = table[bots[i].id];
        var b = table[bots[j].id];
        a.played++; b.played++;
        a.scoreSum += log.totals[0];
        b.scoreSum += log.totals[1];
        if (log.winner === bots[i].id) { a.wins++; b.losses++; a.points += 3; }
        else if (log.winner === bots[j].id) { b.wins++; a.losses++; b.points += 3; }
        else { a.draws++; b.draws++; a.points += 1; b.points += 1; }
      });
    }
  }
  var rows = Object.keys(table).map(function (id) {
    var row = table[id];
    row.averageScore = row.played ? row.scoreSum / row.played : 0;
    return row;
  });
  rows.sort(function (x, y) {
    return y.points - x.points || y.averageScore - x.averageScore || x.name.localeCompare(y.name);
  });
  return { rows: rows, duels: duels, seeds: seeds.slice() };
}

// Version comparison: bot X and bot Y each face the same three opponents on
// the same seeds. Reports the score difference per opponent and every order
// whose result (winner or earned points) changed between the two versions.
function compareBotVersions(botX, botY, opponents, seeds) {
  var perOpponent = [];
  var changedOrders = [];
  var totalX = 0;
  var totalY = 0;
  opponents.forEach(function (opponent) {
    var sumX = 0;
    var sumY = 0;
    seeds.forEach(function (seed) {
      var duelSeed = seed + ':vs-' + opponent.id;
      var logX = runDuel(duelSeed, botX, opponent);
      var logY = runDuel(duelSeed, botY, opponent);
      sumX += logX.totals[0];
      sumY += logY.totals[0];
      for (var p = 0; p < 2; p++) {
        for (var e = 0; e < logX.playings[p].events.length; e++) {
          var ex = logX.playings[p].events[e];
          var ey = logY.playings[p].events[e];
          var seatX = p === 0 ? 0 : 1;
          var wonX = ex.winnerSeat === seatX;
          var wonY = ey.winnerSeat === seatX;
          if (wonX !== wonY || (wonX && ex.earned !== ey.earned)) {
            changedOrders.push({
              opponent: opponent.name,
              seed: duelSeed,
              playing: p + 1,
              orderIndex: ex.orderIndex,
              size: ex.size,
              ceiling: ex.ceiling,
              xBid: ex.bids[seatX],
              yBid: ey.bids[seatX],
              xResult: wonX ? '+' + ex.earned : 'lost',
              yResult: wonY ? '+' + ey.earned : 'lost',
            });
          }
        }
      }
    });
    totalX += sumX;
    totalY += sumY;
    perOpponent.push({ opponent: opponent.name, xScore: sumX, yScore: sumY, difference: sumY - sumX });
  });
  return {
    x: botX, y: botY, opponents: opponents, seeds: seeds.slice(),
    perOpponent: perOpponent, changedOrders: changedOrders,
    totalX: totalX, totalY: totalY, difference: totalY - totalX,
  };
}

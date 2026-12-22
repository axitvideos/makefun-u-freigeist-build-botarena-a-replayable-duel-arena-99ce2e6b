// BotArena screens: Arena (live duel), Replay, Leaderboard, version
// comparison and the developer page. Every screen is driven by the real
// engine in engine.js — nothing here is a mock-up.

function el(id) { return document.getElementById(id); }

function fillBotSelect(select, selectedId) {
  select.innerHTML = '';
  BUILT_IN_BOTS.forEach(function (bot) {
    var option = document.createElement('option');
    option.value = bot.id;
    option.textContent = bot.name;
    if (bot.id === selectedId) option.selected = true;
    select.appendChild(option);
  });
}

function flatEvents(log) {
  var flat = [];
  log.playings.forEach(function (playing, p) {
    playing.events.forEach(function (event) {
      flat.push({ playing: p, event: event, seats: playing.seats });
    });
  });
  return flat;
}

function botCardHtml(bot, seat, event, isWinner) {
  var bid = event ? event.bids[seat] : null;
  var capacity = event ? event.capacityAfter[seat] : START_CAPACITY;
  var score = event ? event.scoreAfter[seat] : 0;
  var bidHtml = bid === null
    ? '<div class="bid pass">PASS</div>'
    : '<div class="bid">' + bid + '</div>';
  return '<div class="botcard' + (isWinner ? ' winner' : '') + '">'
    + '<div class="seat">SEAT ' + seat + (seat === TIE_SEAT ? ' · WINS TIES' : '') + '</div>'
    + '<div class="name">' + bot.name + '</div>'
    + '<div class="note">' + bot.note + '</div>'
    + '<div class="bidrow">' + bidHtml + '<div class="bidlab">hidden<br>bid</div></div>'
    + '<div class="stats">'
    + '<div><span class="lab">Capacity left</span><b>' + capacity + ' / 24</b></div>'
    + '<div><span class="lab">Score</span><b>' + score + '</b></div>'
    + '</div>'
    + '<div class="capbar"><i style="width:' + Math.round(capacity / 24 * 100) + '%"></i></div>'
    + '</div>';
}

function stageHtml(log, step) {
  var flat = flatEvents(log);
  var item = flat[Math.min(step, flat.length - 1)];
  var event = item.event;
  var seatBots = item.seats.map(botById);
  var crates = '';
  for (var i = 0; i < event.size; i++) crates += '▦';
  var winnerText = event.winnerSeat === null
    ? 'Nobody takes it'
    : seatBots[event.winnerSeat].name + ' wins +' + event.earned;
  return {
    item: item,
    html: botCardHtml(seatBots[0], 0, event, event.winnerSeat === 0)
      + '<div class="ordercard"><div class="lab">ORDER ' + (event.orderIndex + 1) + ' / 30 · PLAYING ' + (item.playing + 1) + '</div>'
      + '<div class="big">' + event.size + ' units</div>'
      + '<div class="crates">' + crates + '</div>'
      + '<div class="row"><div>CEILING<b>' + event.ceiling + '</b></div>'
      + '<div>COST<b>' + event.cost + '</b></div></div>'
      + '<div class="why" style="text-align:center;font-weight:900">' + winnerText + '</div></div>'
      + botCardHtml(seatBots[1], 1, event, event.winnerSeat === 1),
  };
}

function stripHtml(log, playing, step) {
  var html = '';
  log.playings[playing].events.forEach(function (event, i) {
    var cls = event.winnerSeat === null ? 'none' : (playing === 0 ? (event.winnerSeat === 0 ? 'a' : 'b') : (event.winnerSeat === 1 ? 'a' : 'b'));
    var now = step === playing * 30 + i ? ' now' : '';
    html += '<i class="' + cls + now + '" title="Order ' + (i + 1) + '"></i>';
  });
  return html;
}

var arena = { log: null, step: 0, timer: null };
var replay = { log: null, step: 0 };

function renderArena() {
  var log = arena.log;
  var stage = stageHtml(log, arena.step);
  el('arenaStage').innerHTML = stage.html;
  el('arenaSeed').textContent = log.seed;
  el('arenaHash').textContent = log.hash;
  var item = stage.item;
  var done = arena.step >= 59;
  el('arenaProgress').textContent = 'Playing ' + (item.playing + 1) + ' of 2 · Order '
    + (item.event.orderIndex + 1) + ' of 30 · Final totals (both playings): '
    + botById(log.bots[0]).name + ' ' + log.totals[0] + ' — ' + log.totals[1] + ' ' + botById(log.bots[1]).name
    + (done ? (log.winner ? ' · Winner: ' + botById(log.winner).name : ' · Draw') : '');
  el('arenaWhy').textContent = item.event.why;
  el('strip1').innerHTML = stripHtml(log, 0, arena.step);
  el('strip2').innerHTML = stripHtml(log, 1, arena.step);
  el('stepBack').disabled = arena.step <= 0;
  el('stepFwd').disabled = arena.step >= 59;
}

function newArenaDuel(step) {
  arena.log = runDuel(el('seedInput').value || 'final-42', botById(el('botA').value), botById(el('botB').value));
  arena.step = step || 0;
  stopPlay();
  renderArena();
}

function stopPlay() {
  if (arena.timer) { clearInterval(arena.timer); arena.timer = null; }
  el('playPause').textContent = '▶ Play';
}

function renderReplay() {
  var log = replay.log;
  var stage = stageHtml(log, replay.step);
  el('replayStage').innerHTML = stage.html;
  el('replayBigSeed').textContent = log.seed;
  el('replayBigHash').textContent = log.hash;
  var item = stage.item;
  el('replayProgress').textContent = botById(log.bots[0]).name + ' vs ' + botById(log.bots[1]).name
    + ' · Playing ' + (item.playing + 1) + ' · Order ' + (item.event.orderIndex + 1) + ' / 30'
    + ' · Final totals ' + log.totals[0] + ' — ' + log.totals[1]
    + (log.winner ? ' · Winner ' + botById(log.winner).name : ' · Draw');
  el('replayWhy').textContent = 'Why: ' + item.event.why;
  var html = '';
  flatEvents(log).forEach(function (entry, i) {
    var e = entry.event;
    var winner = e.winnerSeat === null ? 'nobody' : botById(entry.seats[e.winnerSeat]).name + ' +' + e.earned;
    html += '<div data-step="' + i + '" class="' + (i === replay.step ? 'now' : '') + '">'
      + 'P' + (entry.playing + 1) + ' #' + (e.orderIndex + 1) + ' size ' + e.size + ' ceil ' + e.ceiling
      + ' bids ' + (e.bids[0] === null ? '—' : e.bids[0]) + '/' + (e.bids[1] === null ? '—' : e.bids[1])
      + ' → ' + winner + '</div>';
  });
  el('replayEvents').innerHTML = html;
  Array.prototype.forEach.call(el('replayEvents').children, function (node) {
    node.addEventListener('click', function () {
      replay.step = Number(node.getAttribute('data-step'));
      renderReplay();
    });
  });
  el('replayBack').disabled = replay.step <= 0;
  el('replayFwd').disabled = replay.step >= 59;
}

function openReplay(step) {
  replay.log = runDuel(el('replaySeed').value || 'final-42', botById(el('replayA').value), botById(el('replayB').value));
  replay.step = step || 0;
  renderReplay();
}

function renderLeaderboard() {
  var league = runLeaderboard(BUILT_IN_BOTS, LEAGUE_SEEDS);
  el('leagueSub').textContent = BUILT_IN_BOTS.length + ' built-in bots · '
    + league.duels.length + ' duels · each pair on seeds ' + LEAGUE_SEEDS.join(', ')
    + ' · seats swapped inside every duel.';
  var html = '<table><tr><th>#</th><th>Bot</th><th class="num">Played</th><th class="num">Wins</th>'
    + '<th class="num">Draws</th><th class="num">Losses</th><th class="num">League points</th><th class="num">Average score</th></tr>';
  league.rows.forEach(function (row, i) {
    html += '<tr class="' + (i === 0 ? 'first' : '') + '"><td>' + (i + 1) + '</td><td><b>' + row.name + '</b></td>'
      + '<td class="num">' + row.played + '</td><td class="num">' + row.wins + '</td>'
      + '<td class="num">' + row.draws + '</td><td class="num">' + row.losses + '</td>'
      + '<td class="num"><b>' + row.points + '</b></td><td class="num">' + row.averageScore.toFixed(1) + '</td></tr>';
  });
  el('leagueTable').innerHTML = html + '</table>';
}

function renderCompare() {
  var botX = botById(el('compareX').value);
  var botY = botById(el('compareY').value);
  var opponents = [botSprint, botMarge, botSniper];
  var result = compareBotVersions(botX, botY, opponents, LEAGUE_SEEDS);
  var diffClass = result.difference > 0 ? 'pos' : result.difference < 0 ? 'neg' : '';
  var html = '<div class="cards">'
    + '<div class="card"><div class="lab">' + botX.name + ' total</div><div class="big">' + result.totalX + '</div></div>'
    + '<div class="card"><div class="lab">' + botY.name + ' total</div><div class="big">' + result.totalY + '</div></div>'
    + '<div class="card"><div class="lab">Difference (Y − X)</div><div class="big ' + diffClass + '">'
    + (result.difference > 0 ? '+' : '') + result.difference + '</div></div></div>';
  html += '<table><tr><th>Opponent (same seeds ' + LEAGUE_SEEDS.join(', ') + ')</th>'
    + '<th class="num">' + botX.name + '</th><th class="num">' + botY.name + '</th><th class="num">Difference</th></tr>';
  result.perOpponent.forEach(function (row) {
    html += '<tr><td><b>' + row.opponent + '</b></td><td class="num">' + row.xScore + '</td>'
      + '<td class="num">' + row.yScore + '</td><td class="num">' + (row.difference > 0 ? '+' : '') + row.difference + '</td></tr>';
  });
  html += '</table>';
  html += '<h2 style="margin-top:20px;font-size:24px">Orders where the result changed (' + result.changedOrders.length + ')</h2>';
  html += '<div class="scroll"><table><tr><th>Opponent</th><th>Seed</th><th class="num">Playing</th><th class="num">Order</th>'
    + '<th class="num">Size / ceiling</th><th class="num">' + botX.name + ' bid → result</th><th class="num">' + botY.name + ' bid → result</th></tr>';
  result.changedOrders.slice(0, 40).forEach(function (row) {
    html += '<tr><td>' + row.opponent + '</td><td>' + row.seed + '</td><td class="num">' + row.playing + '</td>'
      + '<td class="num">' + (row.orderIndex + 1) + '</td><td class="num">' + row.size + ' / ' + row.ceiling + '</td>'
      + '<td class="num">' + (row.xBid === null ? 'pass' : row.xBid) + ' → ' + row.xResult + '</td>'
      + '<td class="num">' + (row.yBid === null ? 'pass' : row.yBid) + ' → ' + row.yResult + '</td></tr>';
  });
  el('compareOut').innerHTML = html + '</table></div>';
}

function renderDeveloper() {
  var html = '<table><tr><th>Built-in bot</th><th>Strategy</th></tr>';
  BUILT_IN_BOTS.forEach(function (bot) {
    html += '<tr><td><b>' + bot.name + '</b></td><td>' + bot.note + '</td></tr>';
  });
  el('botList').innerHTML = html + '</table>';
}

function showView(name) {
  Array.prototype.forEach.call(document.querySelectorAll('#tabs button'), function (button) {
    button.classList.toggle('active', button.getAttribute('data-view') === name);
  });
  Array.prototype.forEach.call(document.querySelectorAll('.view'), function (view) {
    view.classList.toggle('active', view.id === 'view-' + name);
  });
  if (name === 'leaderboard') renderLeaderboard();
  if (name === 'compare') renderCompare();
  if (name === 'developer') renderDeveloper();
}

function initBotArena() {
  fillBotSelect(el('botA'), 'sprint');
  fillBotSelect(el('botB'), 'taktik-v2');
  fillBotSelect(el('replayA'), 'sprint');
  fillBotSelect(el('replayB'), 'taktik-v2');
  fillBotSelect(el('compareX'), 'taktik-v1');
  fillBotSelect(el('compareY'), 'taktik-v2');
  Array.prototype.forEach.call(document.querySelectorAll('#tabs button'), function (button) {
    button.addEventListener('click', function () { showView(button.getAttribute('data-view')); });
  });
  el('newDuel').addEventListener('click', function () { newArenaDuel(0); });
  el('stepFwd').addEventListener('click', function () { stopPlay(); arena.step = Math.min(59, arena.step + 1); renderArena(); });
  el('stepBack').addEventListener('click', function () { stopPlay(); arena.step = Math.max(0, arena.step - 1); renderArena(); });
  el('playPause').addEventListener('click', function () {
    if (arena.timer) { stopPlay(); return; }
    if (arena.step >= 59) arena.step = 0;
    el('playPause').textContent = '❚❚ Pause';
    arena.timer = setInterval(function () {
      arena.step++;
      renderArena();
      if (arena.step >= 59) stopPlay();
    }, 650);
  });
  el('openReplay').addEventListener('click', function () { openReplay(0); });
  el('replayFwd').addEventListener('click', function () { replay.step = Math.min(59, replay.step + 1); renderReplay(); });
  el('replayBack').addEventListener('click', function () { replay.step = Math.max(0, replay.step - 1); renderReplay(); });
  el('runCompare').addEventListener('click', renderCompare);
  el('exportLog').addEventListener('click', function () {
    el('logText').value = exportDuelLogJson(arena.log);
    el('logStatus').textContent = 'Exported duel ' + arena.log.seed + ' · hash ' + arena.log.hash
      + ' · ' + arena.log.totals[0] + ' — ' + arena.log.totals[1] + '.';
  });
  el('importLog').addEventListener('click', function () {
    try {
      var log = importDuelLogJson(el('logText').value);
      replay.log = log;
      replay.step = 0;
      el('replaySeed').value = log.seed;
      fillBotSelect(el('replayA'), log.bots[0]);
      fillBotSelect(el('replayB'), log.bots[1]);
      renderReplay();
      el('logStatus').textContent = 'Hash verified. Imported duel ' + log.seed + ' is open in Replay.';
      showView('replay');
    } catch (err) {
      el('logStatus').textContent = 'Import refused: ' + err.message;
    }
  });
  newArenaDuel(8);
  openReplay(42);
  var shot = new URLSearchParams(location.search).get('shot');
  if (shot === 'replay') showView('replay');
  else if (shot === 'leaderboard') showView('leaderboard');
  else if (shot === 'compare') showView('compare');
  else showView('arena');
  window.__shotReady = true;
}

document.addEventListener('DOMContentLoaded', initBotArena);

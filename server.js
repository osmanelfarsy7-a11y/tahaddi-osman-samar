'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const PORT = process.env.PORT || 3000;
const PUBLIC_DIR = __dirname;
const MAX_STEP = 8;
const CODE_ALPHABET = 'ACDEFHJKLMNPQRTUVWXY23456789';

/* ------------------------------------------------------------------ content */

const QUESTIONS = [
  { q: 'مين بيصحى الأول في يوم الإجازة؟', opts: ['عثمان', 'سمر', 'بنصحى مع بعض'] },
  { q: 'إيه أكتر حاجة بترّيحك بعد يوم طويل؟', opts: ['كوباية شاي في هدوء', 'حد يسمعني وأنا بحكي', 'نومة بدري'] },
  { q: 'لو عندك يوم فاضي من غير أي مشاغل، هتعمله إيه؟', opts: ['مشوار على البحر', 'قعدة في البيت مفيش حركة', 'زيارة للأهل'] },
  { q: 'إيه اللي بيضحّكك من قلبك؟', opts: ['نكتة سخيفة', 'موقف محرج افتكرناه', 'تعليق حد مننا بيقول حاجة غريبة'] },
  { q: 'مين بيسهر أكتر؟', opts: ['عثمان', 'سمر', 'بننام مع بعض'] },
  { q: 'إيه أحب حاجة في يوم الجمعة؟', opts: ['الفطار', 'القيلولة', 'لمة العيلة'] },
  { q: 'لو زهقت، أول حاجة بتعملها إيه؟', opts: ['تفتح الموبايل', 'تنزل تتمشى', 'تتكلم مع حد قريب'] },
  { q: 'إيه اللي بيعصّبك بسرعة؟', opts: ['الزحمة', 'حد مبيسمعش الكلام', 'حاجة متأخرة'] },
  { q: 'مين بيقول «آسف» الأول بعد الخناقة؟', opts: ['عثمان', 'سمر', 'اللي يهدى الأول'] },
  { q: 'إيه أكتر حاجة بتخاف منها؟', opts: ['إننا نزعل من بعض', 'الفلوس', 'إن حد فينا يتعب'] },
  { q: 'إيه أحب أكلة عندك؟', opts: ['محشي', 'كشري', 'مشويات'] },
  { q: 'لو سافرنا بكرة، تختار فين؟', opts: ['البحر', 'الجبل', 'مكان جديد منعرفهوش'] },
  { q: 'إيه اللي بيخليك تحس إنك محبوب؟', opts: ['حضن', 'كلام حلو', 'حد يفتكرني بحاجة صغيرة'] },
  { q: 'مين بيصرف أكتر في البيت؟', opts: ['عثمان', 'سمر', 'الاتنين زي بعض'] },
  { q: 'إيه أحب حاجة في شكلي؟', opts: ['ضحكتي', 'عنيّا', 'طريقتك في الكلام'] },
  { q: 'إيه أحلى ذكرى بينا؟', opts: ['أول مرة اتكلمنا', 'يوم الفرح', 'مشوار بسيط فاكره'] },
  { q: 'إيه أكتر حاجة عايز تتعلمها؟', opts: ['حاجة في الشغل', 'لغة جديدة', 'حاجة بإيدك'] },
  { q: 'لو زعلنا من بعض، إيه أسرع حاجة ترجّعك؟', opts: ['حضن من غير كلام', 'كلمة حلوة', 'إننا نقعد نتكلم'] },
];

const ACTIONS = [
  { m: 'قولها حاجة بتحبها فيها، حاجة مش قلتلهاش قبل كده.', f: 'قوله حاجة بتحبها فيه، حاجة مش قلتلهاش قبل كده.' },
  { m: 'ابعتلها فويس نوت صغير تقولها فيه إنك مبسوط إنها معاك.', f: 'ابعتي له فويس نوت صغير تقوليله فيه إنك مبسوطة إنه معاك.' },
  { m: 'فكّرها بذكرى حلوة بينكم وقولها إنت فاكرها ليه.', f: 'فكّريه بذكرى حلوة بينكم وقوليله إنتي فاكراها ليه.' },
  { m: 'قولها حاجة واحدة نفسك تعملوها مع بعض قريب.', f: 'قوليله حاجة واحدة نفسك تعملوها مع بعض قريب.' },
  { m: 'اسألها عن حاجة في يومها، واسمعلها للآخر من غير ما تقاطعها.', f: 'اسأليه عن حاجة في يومه، واسمعه للآخر من غير ما تقاطعيه.' },
  { m: 'قولها إيه أول حاجة عجبتك فيها.', f: 'قوليله إيه أول حاجة عجبتك فيه.' },
  { m: 'ابعتلها إيموجي واحد بس يعبّر عن اللي حاسه دلوقتي، من غير كلام.', f: 'ابعتي له إيموجي واحد بس يعبّر عن اللي حاساه دلوقتي، من غير كلام.' },
  { m: 'قولها حاجة صغيرة هي بتعملها وبتفرق معاك.', f: 'قوليله حاجة صغيرة هو بيعملها وبتفرق معاكي.' },
  { m: 'وعدها بحاجة بسيطة هتعملها بكرة، ووفّي بالوعد.', f: 'وعديه بحاجة بسيطة هتعمليها بكرة، ووفّي بالوعد.' },
  { m: 'قولها إنت فخور بيها في إيه.', f: 'قوليله إنتي فخورة بيه في إيه.' },
  { m: 'افتكر حاجة عملتها عشانك واشكرها عليها.', f: 'افتكري حاجة عملها عشانك واشكريه عليها.' },
  { m: 'قولها حاجة نفسك تقولها من زمان ومقلتهاش.', f: 'قوليله حاجة نفسك تقوليها من زمان ومقولتيهاش.' },
];

/* ------------------------------------------------------------------- state */

const rooms = new Map();
const streams = new Map(); // code -> Set({role, res})
const offlineTimers = new Map(); // code:role -> timeout

function shuffle(a) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
function range(n) { return Array.from({ length: n }, (_, i) => i); }
function newToken() { return crypto.randomBytes(16).toString('hex'); }

function newCode() {
  for (;;) {
    let c = '';
    for (let i = 0; i < 5; i++) c += CODE_ALPHABET[Math.floor(Math.random() * CODE_ALPHABET.length)];
    if (!rooms.has(c)) return c;
  }
}

function makeRoom() {
  const room = {
    code: newCode(),
    created: Date.now(),
    host: { name: 'عثمان', token: newToken(), step: 0, online: false },
    guest: { name: 'سمر', token: null, step: 0, online: false },
    phase: 'waiting', // waiting | ready | playing | reveal | done
    turn: 'host',
    card: null,
    winner: null,
    count: 0,
    deckQ: shuffle(range(QUESTIONS.length)),
    deckA: shuffle(range(ACTIONS.length)),
    lastActive: Date.now(),
  };
  rooms.set(room.code, room);
  return room;
}

function other(role) { return role === 'host' ? 'guest' : 'host'; }

function roleOf(room, token) {
  if (!token) return null;
  if (room.host.token === token) return 'host';
  if (room.guest.token && room.guest.token === token) return 'guest';
  return null;
}

function draw(room) {
  room.count += 1;
  const actor = room.turn;
  const useAction = room.count % 3 === 0;
  if (useAction) {
    if (!room.deckA.length) room.deckA = shuffle(range(ACTIONS.length));
    room.card = { kind: 'action', i: room.deckA.pop(), actor, done: false };
  } else {
    if (!room.deckQ.length) room.deckQ = shuffle(range(QUESTIONS.length));
    room.card = { kind: 'question', i: room.deckQ.pop(), actor, answers: { host: null, guest: null } };
  }
  room.phase = 'playing';
}

function score(room, role) {
  room[role].step = Math.min(MAX_STEP, room[role].step + 1);
  if (room[role].step >= MAX_STEP) {
    room.winner = role;
    room.phase = 'done';
    return true;
  }
  return false;
}

function state(room, role) {
  const card = room.card;
  let out = null;
  if (card) {
    const revealed = room.phase === 'reveal' || room.phase === 'done';
    if (card.kind === 'question') {
      const q = QUESTIONS[card.i];
      out = {
        kind: 'question',
        actor: card.actor,
        q: q.q,
        opts: q.opts,
        mine: card.answers[role],
        theyAnswered: card.answers[other(role)] !== null,
        revealed,
        answers: revealed ? { host: card.answers.host, guest: card.answers.guest } : null,
        matched: revealed ? card.answers.host === card.answers.guest : null,
      };
    } else {
      const a = ACTIONS[card.i];
      out = {
        kind: 'action',
        actor: card.actor,
        text: card.actor === 'host' ? a.m : a.f,
        done: card.done,
        revealed,
      };
    }
  }
  return {
    code: room.code,
    role,
    names: { host: room.host.name, guest: room.guest.name },
    steps: { host: room.host.step, guest: room.guest.step },
    online: { host: room.host.online, guest: room.guest.online },
    phase: room.phase,
    turn: room.turn,
    card: out,
    winner: room.winner,
    maxStep: MAX_STEP,
    guestJoined: Boolean(room.guest.token),
  };
}

/* ---------------------------------------------------------------- delivery */

function send(res, data) {
  res.write('data: ' + JSON.stringify(data) + '\n\n');
}

function broadcast(room) {
  const set = streams.get(room.code);
  if (!set) return;
  for (const client of set) {
    try { send(client.res, state(room, client.role)); } catch (e) { /* ignore */ }
  }
}

function setOnline(room, role, online) {
  room[role].online = online;
  broadcast(room);
}

function addStream(room, role, res) {
  res.writeHead(200, {
    'Content-Type': 'text/event-stream; charset=utf-8',
    'Cache-Control': 'no-cache, no-transform',
    Connection: 'keep-alive',
    'X-Accel-Buffering': 'no',
  });
  res.write('retry: 1500\n\n');
  let set = streams.get(room.code);
  if (!set) { set = new Set(); streams.set(room.code, set); }
  const client = { role, res };
  set.add(client);

  const timerKey = room.code + ':' + role;
  const pending = offlineTimers.get(timerKey);
  if (pending) { clearTimeout(pending); offlineTimers.delete(timerKey); }
  if (!room[role].online) setOnline(room, role, true);
  send(res, state(room, role));

  const ping = setInterval(() => {
    try { res.write(': ping\n\n'); } catch (e) { /* ignore */ }
  }, 25000);

  res.on('close', () => {
    clearInterval(ping);
    set.delete(client);
    if (!set.size) streams.delete(room.code);
    const stillThere = set.size && Array.from(set).some((c) => c.role === role);
    if (!stillThere) {
      const t = setTimeout(() => {
        offlineTimers.delete(timerKey);
        const s = streams.get(room.code);
        const connected = s && Array.from(s).some((c) => c.role === role);
        if (!connected) setOnline(room, role, false);
      }, 4000);
      offlineTimers.set(timerKey, t);
    }
  });
}

/* -------------------------------------------------------------------- http */

function json(res, code, body) {
  const payload = JSON.stringify(body);
  res.writeHead(code, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'Content-Length': Buffer.byteLength(payload),
  });
  res.end(payload);
}

function readBody(req) {
  return new Promise((resolve) => {
    let data = '';
    req.on('data', (chunk) => {
      data += chunk;
      if (data.length > 1e6) req.destroy();
    });
    req.on('end', () => {
      try { resolve(data ? JSON.parse(data) : {}); } catch (e) { resolve({}); }
    });
    req.on('error', () => resolve({}));
  });
}

function serveIndex(res) {
  fs.readFile(path.join(PUBLIC_DIR, 'index.html'), (err, buf) => {
    if (err) { res.writeHead(500); res.end('error'); return; }
    res.writeHead(200, {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store',
    });
    res.end(buf);
  });
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  const p = url.pathname;

  if (req.method === 'GET' && (p === '/' || p === '/index.html' || p.startsWith('/j/'))) {
    serveIndex(res);
    return;
  }

  if (req.method === 'GET' && p === '/health') {
    json(res, 200, { ok: true, rooms: rooms.size });
    return;
  }

  if (req.method === 'GET' && p === '/api/state') {
    const room = rooms.get((url.searchParams.get('code') || '').toUpperCase());
    const role = room && roleOf(room, url.searchParams.get('token'));
    if (!room || !role) { json(res, 404, { error: 'notfound' }); return; }
    room.lastActive = Date.now();
    json(res, 200, state(room, role));
    return;
  }

  if (req.method === 'GET' && p === '/api/stream') {
    const room = rooms.get((url.searchParams.get('code') || '').toUpperCase());
    const role = room && roleOf(room, url.searchParams.get('token'));
    if (!room || !role) { json(res, 404, { error: 'notfound' }); return; }
    room.lastActive = Date.now();
    addStream(room, role, res);
    return;
  }

  if (req.method === 'POST') {
    const body = await readBody(req);

    if (p === '/api/room') {
      const room = makeRoom();
      json(res, 200, { code: room.code, token: room.host.token, role: 'host' });
      return;
    }

    const room = rooms.get((body.code || '').toUpperCase());
    if (!room) { json(res, 404, { error: 'notfound' }); return; }
    room.lastActive = Date.now();

    if (p === '/api/join') {
      if (room.guest.token) { json(res, 409, { error: 'full' }); return; }
      room.guest.token = newToken();
      if (room.phase === 'waiting') room.phase = 'ready';
      broadcast(room);
      json(res, 200, { code: room.code, token: room.guest.token, role: 'guest' });
      return;
    }

    const role = roleOf(room, body.token);
    if (!role) { json(res, 403, { error: 'forbidden' }); return; }

    if (p === '/api/start') {
      if (!room.guest.token) { json(res, 409, { error: 'noguest' }); return; }
      if (room.phase === 'ready' || room.phase === 'waiting') {
        room.turn = 'host';
        room.count = 0;
        draw(room);
        broadcast(room);
      }
      json(res, 200, state(room, role));
      return;
    }

    if (p === '/api/answer') {
      const card = room.card;
      const opt = body.option;
      if (room.phase === 'playing' && card && card.kind === 'question' &&
          typeof opt === 'number' && opt >= 0 && opt < QUESTIONS[card.i].opts.length &&
          card.answers[role] === null) {
        card.answers[role] = opt;
        if (card.answers.host !== null && card.answers.guest !== null) {
          const matched = card.answers.host === card.answers.guest;
          if (matched) {
            const won = score(room, card.actor);
            if (!won) room.phase = 'reveal';
          } else {
            room.phase = 'reveal';
          }
        }
        broadcast(room);
      }
      json(res, 200, state(room, role));
      return;
    }

    if (p === '/api/done') {
      const card = room.card;
      if (room.phase === 'playing' && card && card.kind === 'action' && card.actor === role && !card.done) {
        card.done = true;
        const won = score(room, role);
        if (!won) room.phase = 'reveal';
        broadcast(room);
      }
      json(res, 200, state(room, role));
      return;
    }

    if (p === '/api/skip') {
      const card = room.card;
      if (room.phase === 'playing' && card && card.kind === 'action' && card.actor === role) {
        room.phase = 'reveal';
        broadcast(room);
      }
      json(res, 200, state(room, role));
      return;
    }

    if (p === '/api/next') {
      if (room.phase === 'reveal') {
        room.turn = other(room.turn);
        draw(room);
        broadcast(room);
      }
      json(res, 200, state(room, role));
      return;
    }

    if (p === '/api/restart') {
      room.host.step = 0;
      room.guest.step = 0;
      room.winner = null;
      room.count = 0;
      room.turn = 'host';
      room.deckQ = shuffle(range(QUESTIONS.length));
      room.deckA = shuffle(range(ACTIONS.length));
      room.card = null;
      if (room.guest.token) draw(room);
      else room.phase = 'waiting';
      broadcast(room);
      json(res, 200, state(room, role));
      return;
    }

    json(res, 404, { error: 'unknown' });
    return;
  }

  res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end('not found');
});

setInterval(() => {
  const cutoff = Date.now() - 12 * 60 * 60 * 1000;
  for (const [code, room] of rooms) {
    if (room.lastActive < cutoff) rooms.delete(code);
  }
}, 60 * 60 * 1000).unref();

server.listen(PORT, () => {
  console.log('tahaddi listening on ' + PORT);
});

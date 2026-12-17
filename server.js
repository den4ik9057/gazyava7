const WebSocket = require('ws');

const PORT = process.env.PORT || 8080;
const wss = new WebSocket.Server({ port: PORT });

const players = new Map();

function broadcast(dataObj, excludeWs = null) {
  const payload = JSON.stringify(dataObj);
  wss.clients.forEach((client) => {
    if (client !== excludeWs && client.readyState === WebSocket.OPEN) {
      client.send(payload);
    }
  });
}

wss.on('connection', (ws) => {
  const id = 'u_' + Math.random().toString(36).slice(2, 9);
  players.set(id, {
    id,
    nick: 'Игрок',
    color: '#ff5500',
    x: 0,
    y: 0,
    z: 12,
    heading: Math.PI,
    wheelie: false
  });

  // Отправляем новичку его ID и список уже зашедших игроков
  const snapshot = [];
  players.forEach((p, pid) => {
    if (pid !== id) snapshot.push(p);
  });
  ws.send(JSON.stringify({ type: 'welcome', id, players: snapshot }));
  broadcast({ type: 'join', player: players.get(id) }, ws);

  ws.on('message', (raw) => {
    try {
      const msg = JSON.parse(raw.toString());
      if (msg.type === 'state') {
        const cur = players.get(id);
        if (!cur) return;
        cur.nick = typeof msg.nick === 'string' ? msg.nick.slice(0, 18) : cur.nick;
        cur.color = typeof msg.color === 'string' ? msg.color : cur.color;
        cur.x = Number(msg.x) || 0;
        cur.y = Number(msg.y) || 0;
        cur.z = Number(msg.z) || 0;
        cur.heading = Number(msg.heading) || 0;
        cur.wheelie = Boolean(msg.wheelie);
        broadcast({ type: 'state', player: cur }, ws);
      }
    } catch (_) {}
  });

  ws.on('close', () => {
    players.delete(id);
    broadcast({ type: 'leave', id });
  });
});

console.log(`ГАЗЯВА 7 WebSocket сервер запущен на порту ${PORT}`);
import { makeCode, peerId, validMessage } from './protocol.js';

const Peer = () => window.Peer;
// Both sides send their position many times a second, so silence means the other device has gone.
const GONE = 12000, STALE = 3000;

// Host: waits for one other player. Returns a handle with send() and close().
export function host(wanted, { onCode, onJoin, onMessage, onLeave, onError }) {
  let peer, conn = null, closed = false, heardAt = 0;
  const drop = () => { const c = conn; conn = null; c?.close(); onLeave(); };
  const watch = setInterval(() => { if (conn && Date.now() - heardAt > GONE) drop(); }, 1000);
  const open = (code, tries) => {
    peer = new (Peer())(peerId(code));
    peer.on('open', () => onCode(code));
    peer.on('connection', c => {
      c.on('open', () => {
        if (conn && Date.now() - heardAt > STALE) drop(); // the same friend coming back
        if (conn) { c.send({ t: 'full' }); setTimeout(() => c.close(), 500); return; }
        conn = c; heardAt = Date.now(); onJoin();
      });
      c.on('data', m => { if (c === conn && validMessage(m)) { heardAt = Date.now(); onMessage(m); } });
      c.on('close', () => { if (c === conn) { conn = null; onLeave(); } });
    });
    peer.on('disconnected', () => { if (!closed && !peer.destroyed) setTimeout(() => !peer.destroyed && peer.reconnect(), 2000); });
    peer.on('error', e => {
      if (e.type === 'unavailable-id' && tries < 3) { peer.destroy(); open(makeCode(), tries + 1); }
      else if (!conn) onError(e.type);
    });
  };
  open(wanted || makeCode(), 0);
  return {
    send: m => { if (conn && conn.open) conn.send(m); },
    close: () => { closed = true; clearInterval(watch); peer.destroy(); },
  };
}

export function join(code, { onMessage, onLeave, onError }) {
  const peer = new (Peer())();
  let conn = null, heard = false, over = false, heardAt = 0, watch = 0;
  const fail = why => { if (over) return; over = true; clearTimeout(timer); clearInterval(watch); peer.destroy(); (heard ? onLeave : onError)(why); };
  const timer = setTimeout(() => fail('timeout'), 15000);
  peer.on('open', () => {
    conn = peer.connect(peerId(code), { reliable: true });
    conn.on('data', m => {
      if (!validMessage(m)) return;
      heardAt = Date.now();
      if (m.t === 'full') return fail('full');
      if (m.t === 'welcome') {
        heard = true; clearTimeout(timer);
        watch ||= setInterval(() => { if (Date.now() - heardAt > GONE) fail('closed'); }, 1000);
      }
      onMessage(m);
    });
    conn.on('close', () => fail('closed'));
  });
  peer.on('error', e => fail(e.type));
  return {
    send: m => { if (conn && conn.open) conn.send(m); },
    close: () => { over = true; clearTimeout(timer); clearInterval(watch); peer.destroy(); },
  };
}

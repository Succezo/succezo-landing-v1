// ============================================================
//  BOOKME BACKEND – Embedded Video Conferencing
//  Providers: Jitsi Meet, Whereby
// ============================================================

const VIDEO_SCHEMA = `
CREATE TABLE IF NOT EXISTS video_rooms (
  id                    TEXT PRIMARY KEY,
  page_id               TEXT NOT NULL,
  booking_id            TEXT,
  meeting_id            TEXT DEFAULT '',
  provider              TEXT NOT NULL CHECK(provider IN ('jitsi','whereby','custom')),
  room_name             TEXT DEFAULT '',
  room_url              TEXT DEFAULT '',
  host_url              TEXT DEFAULT '',
  password              TEXT DEFAULT '',
  max_participants      INTEGER DEFAULT 10,
  current_participants  INTEGER DEFAULT 0,
  started_at            TEXT,
  ended_at              TEXT,
  recording_url         TEXT DEFAULT '',
  status                TEXT DEFAULT 'waiting' CHECK(status IN ('waiting','active','ended')),
  settings              TEXT DEFAULT '{}',
  created_at            TEXT DEFAULT (datetime('now')),
  FOREIGN KEY (page_id) REFERENCES pages(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS video_participants (
  id                TEXT PRIMARY KEY,
  room_id           TEXT NOT NULL,
  customer_id       TEXT,
  name              TEXT NOT NULL,
  email             TEXT DEFAULT '',
  joined_at         TEXT DEFAULT (datetime('now')),
  left_at           TEXT,
  is_host           INTEGER DEFAULT 0,
  is_muted          INTEGER DEFAULT 0,
  is_video_on       INTEGER DEFAULT 1,
  duration_seconds  INTEGER DEFAULT 0,
  FOREIGN KEY (room_id) REFERENCES video_rooms(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS video_recordings (
  id                 TEXT PRIMARY KEY,
  room_id            TEXT NOT NULL,
  page_id            TEXT NOT NULL,
  recording_url      TEXT DEFAULT '',
  duration_seconds   INTEGER DEFAULT 0,
  size_bytes         INTEGER DEFAULT 0,
  transcript         TEXT DEFAULT '[]',
  recording_provider TEXT DEFAULT '',
  created_at         TEXT DEFAULT (datetime('now')),
  FOREIGN KEY (room_id) REFERENCES video_rooms(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS video_widget_config (
  id                TEXT PRIMARY KEY,
  page_id           TEXT NOT NULL UNIQUE,
  provider          TEXT DEFAULT 'jitsi',
  domain            TEXT DEFAULT 'meet.jit.si',
  theme             TEXT DEFAULT 'light',
  show_recording    INTEGER DEFAULT 1,
  allow_chat        INTEGER DEFAULT 1,
  allow_screen_share INTEGER DEFAULT 1,
  lobby_enabled     INTEGER DEFAULT 1,
  mute_on_join      INTEGER DEFAULT 0,
  video_on_join     INTEGER DEFAULT 1,
  waiting_room      INTEGER DEFAULT 1,
  custom_logo_url   TEXT DEFAULT '',
  primary_color     TEXT DEFAULT '#0ea5e9',
  created_at        TEXT DEFAULT (datetime('now')),
  FOREIGN KEY (page_id) REFERENCES pages(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS video_room_bookings (
  id         TEXT PRIMARY KEY,
  room_id    TEXT NOT NULL,
  booking_id TEXT NOT NULL,
  FOREIGN KEY (room_id) REFERENCES video_rooms(id) ON DELETE CASCADE
);
`;

db.exec(VIDEO_SCHEMA);

// ==================== SECTION B: PROVIDER CONFIG HELPERS ====================

function getVideoProviderConfig(pageId) {
  return db.prepare('SELECT * FROM video_widget_config WHERE page_id=?').get(pageId);
}

function getOrCreateWidgetConfig(pageId) {
  let cfg = db.prepare('SELECT * FROM video_widget_config WHERE page_id=?').get(pageId);
  if (!cfg) {
    const id = uuidv4();
    db.prepare('INSERT INTO video_widget_config (id, page_id) VALUES (?,?)').run(id, pageId);
    cfg = db.prepare('SELECT * FROM video_widget_config WHERE id=?').get(id);
  }
  return cfg;
}

// ==================== SECTION C: JITSI INTEGRATION ====================

const JITSI_DEFAULT_DOMAIN = 'meet.jit.si';

function generateRoomName(pageId) {
  return 'bookme-' + pageId + '-' + crypto.randomBytes(8).toString('hex');
}

function buildJitsiUrl(roomName, domain, subject, password) {
  const base = 'https://' + domain + '/' + roomName;
  const params = new URLSearchParams();
  if (subject) params.set('subject', subject);
  if (password) params.set('password', password);
  const qs = params.toString();
  return qs ? base + '?' + qs : base;
}

function generateJitsiToken(roomName, displayName, isHost, appId, appSecret) {
  if (!appId || !appSecret) return null;
  const now = Math.floor(Date.now() / 1000);
  const payload = {
    aud: 'jitsi',
    sub: appId,
    room: roomName,
    exp: now + 3600,
    nbf: now - 10,
    iss: appId,
    context: {
      user: {
        id: isHost ? 'host' : 'guest',
        name: displayName,
        role: isHost ? 'moderator' : 'member'
      },
      features: { recording: 1, livestreaming: 1 }
    }
  };
  return jwt.sign(payload, appSecret, { algorithm: 'HS256' });
}

function createJitsiRoom(pageId, bookingId, title, maxParticipants) {
  const cfg = getOrCreateWidgetConfig(pageId);
  const roomName = generateRoomName(pageId);
  const domain = cfg.domain || JITSI_DEFAULT_DOMAIN;
  const subject = title || 'BookMe Meeting';
  const settings = JSON.parse(cfg.settings || '{}');
  const password = settings.lobby_enabled ? crypto.randomBytes(4).toString('hex') : '';
  const roomUrl = buildJitsiUrl(roomName, domain, subject, password);
  const hostUrl = roomUrl;
  let jwtAppId = '';
  let jwtAppSecret = '';
  const provider = db.prepare('SELECT * FROM meeting_providers WHERE page_id=? AND provider="jitsi" AND active=1 LIMIT 1').get(pageId);
  if (provider) {
    const pSettings = JSON.parse(provider.settings || '{}');
    jwtAppId = pSettings.jwt_app_id || '';
    jwtAppSecret = pSettings.jwt_app_secret || '';
  }
  const room = {
    id: uuidv4(), page_id: pageId, booking_id: bookingId || null, meeting_id: roomName, provider: 'jitsi',
    room_name: roomName, room_url: roomUrl, host_url: hostUrl, password: password,
    max_participants: maxParticipants || cfg.max_participants || 10, current_participants: 0,
    started_at: null, ended_at: null, recording_url: '', status: 'waiting',
    settings: JSON.stringify({ domain, subject, lobby_enabled: cfg.lobby_enabled, allow_chat: cfg.allow_chat, allow_screen_share: cfg.allow_screen_share, mute_on_join: cfg.mute_on_join, video_on_join: cfg.video_on_join, jwt_app_id: jwtAppId })
  };
  db.prepare('INSERT INTO video_rooms (id,page_id,booking_id,meeting_id,provider,room_name,room_url,host_url,password,max_participants,current_participants,started_at,ended_at,recording_url,status,settings) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)').run(
    room.id, room.page_id, room.booking_id, room.meeting_id, room.provider, room.room_name, room.room_url, room.host_url, room.password, room.max_participants, room.current_participants, room.started_at, room.ended_at, room.recording_url, room.status, room.settings
  );
  return room;
}

// ==================== SECTION D: WHEREBY INTEGRATION ====================

async function generateWherebyRoom(config) {
  const apiKey = config.api_key || '';
  const apiSecret = config.apiSecret || '';
  const roomName = 'bookme-' + config.pageId + '-' + crypto.randomBytes(8).toString('hex');
  const auth = Buffer.from(apiKey + ':' + apiSecret).toString('base64');
  try {
    const response = await axios.post(
      'https://api.whereby.com/v1/meetings',
      {
        endDate: new Date(Date.now() + 3600000 * 2).toISOString(),
        rooms: [{ participantName: 'Host', roomNamePrefix: roomName, isLocked: false, enableChat: config.allow_chat, enableScreenShare: config.allow_screen_share, enableWaitingRoom: config.lobby_enabled, maxParticipants: config.maxParticipants || 10 }]
      },
      { headers: { 'Authorization': 'Basic ' + auth, 'Content-Type': 'application/json' } }
    );
    const meetingUrl = (response.data && response.data.meetingUrl) ? response.data.meetingUrl : '';
    return { roomName: roomName, roomUrl: meetingUrl, hostUrl: meetingUrl, meetingId: (response.data && response.data.meetingId) ? response.data.meetingId : roomName, providerData: response.data };
  } catch (err) {
    console.error('Whereby API error:', err.response && err.response.data ? err.response.data : err.message);
    return { roomName: roomName, roomUrl: 'https://whereby.com/' + roomName, hostUrl: 'https://whereby.com/' + roomName, meetingId: roomName, providerData: {} };
  }
}

async function createWherebyRoom(pageId, bookingId, title, maxParticipants) {
  const cfg = getOrCreateWidgetConfig(pageId);
  const provider = db.prepare('SELECT * FROM meeting_providers WHERE page_id=? AND provider="whereby" AND active=1 LIMIT 1').get(pageId);
  const apiKeyPlain = provider && provider.api_key_encrypted ? decryptSecret(provider.api_key_encrypted) : (process.env.WHEREBY_API_KEY || '');
  const apiSecretPlain = provider && provider.api_secret_encrypted ? decryptSecret(provider.api_secret_encrypted) : (process.env.WHEREBY_API_SECRET || '');
  const whereConfig = { pageId: pageId, api_key: apiKeyPlain, apiSecret: apiSecretPlain, allow_chat: cfg.allow_chat, allow_screen_share: cfg.allow_screen_share, lobby_enabled: cfg.lobby_enabled, maxParticipants: maxParticipants || (cfg.max_participants || 10) };
  const result = await generateWherebyRoom(whereConfig);
  const room = {
    id: uuidv4(), page_id: pageId, booking_id: bookingId || null, meeting_id: result.meetingId, provider: 'whereby',
    room_name: result.roomName, room_url: result.roomUrl, host_url: result.hostUrl, password: '',
    max_participants: maxParticipants || cfg.max_participants || 10, current_participants: 0,
    started_at: null, ended_at: null, recording_url: '', status: 'waiting', settings: JSON.stringify(result.providerData || {})
  };
  db.prepare('INSERT INTO video_rooms (id,page_id,booking_id,meeting_id,provider,room_name,room_url,host_url,password,max_participants,current_participants,started_at,ended_at,recording_url,status,settings) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)').run(
    room.id, room.page_id, room.booking_id, room.meeting_id, room.provider, room.room_name, room.room_url, room.host_url, room.password, room.max_participants, room.current_participants, room.started_at, room.ended_at, room.recording_url, room.status, room.settings
  );
  return room;
}

// ==================== SECTION E: EMBED HTML GENERATOR ====================

function getRoomEmbedHTML(room, config) {
  const cfg = config || getVideoProviderConfig(room.page_id) || getOrCreateWidgetConfig(room.page_id);
  const settings = JSON.parse(room.settings || '{}');
  const provider = cfg.provider || room.provider;
  const primaryColor = cfg.primary_color || '#0ea5e9';
  const domain = settings.domain || cfg.domain || JITSI_DEFAULT_DOMAIN;
  let iframeSrc = room.room_url;
  if (provider === 'jitsi') {
    iframeSrc = 'https://' + domain + '/' + room.room_name;
  }
  return '<!DOCTYPE html>\n' +
'<html lang="en">\n' +
'<head>\n' +
'  <meta charset="UTF-8">\n' +
'  <meta name="viewport" content="width=device-width, initial-scale=1.0">\n' +
'  <title>' + room.room_name + ' - Video Call</title>\n' +
'  <style>\n' +
'    * { margin: 0; padding: 0; box-sizing: border-box; }\n' +
'    body { font-family: Inter, -apple-system, BlinkMacSystemFont, Segoe UI, Roboto, sans-serif; background: #0f172a; overflow: hidden; }\n' +
'    #video-container { width: 100vw; height: 100vh; position: relative; }\n' +
'    iframe { width: 100%; height: 100%; border: none; }\n' +
'    .bookme-overlay { position: fixed; top: 0; left: 0; right: 0; padding: 10px 16px; background: linear-gradient(180deg, rgba(0,0,0,0.7) 0%, transparent 100%); z-index: 1000; display: flex; align-items: center; justify-content: space-between; pointer-events: none; }\n' +
'    .bookme-overlay > * { pointer-events: auto; }\n' +
'    .bookme-logo { font-weight: 700; color: #fff; font-size: 14px; letter-spacing: -0.02em; }\n' +
'    .bookme-badge { background: ' + primaryColor + '; color: #fff; font-size: 11px; padding: 3px 10px; border-radius: 9999px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.05em; }\n' +
'    .bookme-status { display: flex; align-items: center; gap: 6px; color: #fff; font-size: 12px; }\n' +
'    .bookme-status-dot { width: 8px; height: 8px; border-radius: 50%; background: #22c55e; animation: pulse 2s infinite; }\n' +
'    @keyframes pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.5; } }\n' +
'    .bookme-controls { position: fixed; bottom: 0; left: 0; right: 0; padding: 12px 16px; background: linear-gradient(0deg, rgba(0,0,0,0.8) 0%, transparent 100%); z-index: 1000; display: flex; align-items: center; justify-content: center; gap: 10px; pointer-events: none; }\n' +
'    .bookme-controls > * { pointer-events: auto; }\n' +
'    .bookme-btn { width: 44px; height: 44px; border-radius: 50%; border: none; cursor: pointer; display: flex; align-items: center; justify-content: center; font-size: 18px; transition: all 0.15s; }\n' +
'    .bookme-btn:hover { transform: scale(1.08); }\n' +
'    .bookme-btn-default { background: rgba(255,255,255,0.15); color: #fff; }\n' +
'    .bookme-btn-default:hover { background: rgba(255,255,255,0.25); }\n' +
'    .bookme-btn-danger { background: #ef4444; color: #fff; }\n' +
'    .bookme-btn-danger:hover { background: #dc2626; }\n' +
'    .bookme-tooltip { position: absolute; bottom: 56px; background: rgba(0,0,0,0.85); color: #fff; font-size: 11px; padding: 4px 8px; border-radius: 4px; white-space: nowrap; opacity: 0; transition: opacity 0.2s; pointer-events: none; }\n' +
'    .bookme-btn-wrap:hover .bookme-tooltip { opacity: 1; }\n' +
'  </style>\n' +
'</head>\n' +
'<body>\n' +
'  <div id="video-container">\n' +
'    <div class="bookme-overlay">\n' +
'      <div style="display:flex;align-items:center;gap:10px">\n' +
'        <span class="bookme-logo">📹 BookMe</span>\n' +
'        <span class="bookme-status"><span class="bookme-status-dot"></span>Live</span>\n' +
'      </div>\n' +
'      <span class="bookme-badge">' + (provider === 'jitsi' ? 'Jitsi Meet' : 'Whereby') + '</span>\n' +
'    </div>\n' +
'    <div class="bookme-controls">\n' +
'      <div class="bookme-btn-wrap" style="position:relative">\n' +
'        <button class="bookme-btn bookme-btn-default" id="btn-mic" title="Toggle mic">🎙️</button>\n' +
'        <span class="bookme-tooltip">Toggle mic</span>\n' +
'      </div>\n' +
'      <div class="bookme-btn-wrap" style="position:relative">\n' +
'        <button class="bookme-btn bookme-btn-default" id="btn-cam" title="Toggle camera">📷</button>\n' +
'        <span class="bookme-tooltip">Toggle camera</span>\n' +
'      </div>\n' +
'      <div class="bookme-btn-wrap" style="position:relative">\n' +
'        <button class="bookme-btn bookme-btn-default" id="btn-share" title="Share screen">🖥️</button>\n' +
'        <span class="bookme-tooltip">Share screen</span>\n' +
'      </div>\n' +
'      <div class="bookme-btn-wrap" style="position:relative">\n' +
'        <button class="bookme-btn bookme-btn-danger" id="btn-leave" title="Leave call">📞</button>\n' +
'        <span class="bookme-tooltip">Leave</span>\n' +
'      </div>\n' +
'    </div>\n' +
'  </div>\n' +
'  <script>\n' +
'    var jitsiIframe = document.createElement("iframe");\n' +
'    jitsiIframe.allow = "camera; microphone; display-capture; autoplay; clipboard-write";\n' +
'    jitsiIframe.src = "' + iframeSrc + '";\n' +
'    jitsiIframe.style.cssText = "width:100%;height:100vh;border:none;";\n' +
'    document.getElementById("video-container").appendChild(jitsiIframe);\n' +
'    document.getElementById("btn-leave").addEventListener("click", function() {\n' +
'      if (window.parent !== window) {\n' +
'        window.parent.postMessage({ type: "bookme:leave-call", roomId: "' + room.id + '" }, "*");\n' +
'      } else {\n' +
'        window.location.href = "/";\n' +
'      }\n' +
'    });\n' +
'    document.getElementById("btn-mic").addEventListener("click", function() {\n' +
'      this.classList.toggle("bookme-btn-danger"); this.classList.toggle("bookme-btn-default");\n' +
'      if (window.parent) window.parent.postMessage({ type: "bookme:toggle-mic" }, "*");\n' +
'    });\n' +
'    document.getElementById("btn-cam").addEventListener("click", function() {\n' +
'      this.classList.toggle("bookme-btn-danger"); this.classList.toggle("bookme-btn-default");\n' +
'      if (window.parent) window.parent.postMessage({ type: "bookme:toggle-cam" }, "*");\n' +
'    });\n' +
'    document.getElementById("btn-share").addEventListener("click", function() {\n' +
'      if (window.parent) window.parent.postMessage({ type: "bookme:screen-share" }, "*");\n' +
'    });\n' +
'  <\/script>\n' +
'</body>\n' +
'</html>';
}

// ==================== SECTION F: WEBSOCKET BROADCAST ====================

const videoRoomSubs = new Map();

function broadcastRoomEvent(roomId, event) {
  const payload = JSON.stringify({ type: 'video-room-event', roomId: roomId, event: event, ts: new Date().toISOString() });
  wss.clients.forEach(function(client) {
    if (client.readyState === WebSocket.OPEN) {
      const subs = videoRoomSubs.get(client) || [];
      if (subs.indexOf(roomId) !== -1 || subs.indexOf('*') !== -1) {
        client.send(payload);
      }
    }
  });
}

function subscribeToRoom(ws, roomId) {
  const subs = videoRoomSubs.get(ws) || [];
  if (subs.indexOf(roomId) === -1) {
    subs.push(roomId);
    videoRoomSubs.set(ws, subs);
  }
}

function unsubscribeFromRoom(ws, roomId) {
  let subs = videoRoomSubs.get(ws) || [];
  const idx = subs.indexOf(roomId);
  if (idx !== -1) subs.splice(idx, 1);
  if (subs.length === 0) videoRoomSubs.delete(ws);
  else videoRoomSubs.set(ws, subs);
}

wss.on('connection', function(ws) {
  ws.on('message', function(raw) {
    let msg;
    try { msg = JSON.parse(raw); } catch { return; }
    if (msg.type === 'video:subscribe') {
      subscribeToRoom(ws, msg.roomId || '*');
    } else if (msg.type === 'video:unsubscribe') {
      unsubscribeFromRoom(ws, msg.roomId || '*');
    }
  });
  ws.on('close', function() { videoRoomSubs.delete(ws); });
});

// ==================== SECTION G: VIDEO ROOM API ROUTES ====================

app.post('/api/video/rooms/:pageId/create', auth, async (req, res) => {
  const { booking_id, provider, title, max_participants } = req.body;
  const pageId = req.params.pageId;
  let room;
  const selectedProvider = provider || 'jitsi';

  if (selectedProvider === 'whereby') {
    try {
      room = await createWherebyRoom(pageId, booking_id, title, max_participants);
      res.json({ success: true, room: room, joinUrl: room.room_url, hostUrl: room.host_url, token: null });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
    return;
  }

  room = createJitsiRoom(pageId, booking_id, title, max_participants);

  const jwtProvider = db.prepare('SELECT * FROM meeting_providers WHERE page_id=? AND provider="jitsi" AND active=1 LIMIT 1').get(pageId);
  let token = null;
  if (jwtProvider) {
    const pSettings = JSON.parse(jwtProvider.settings || '{}');
    token = generateJitsiToken(room.room_name, req.admin.name || 'Host', true, pSettings.jwt_app_id, pSettings.jwt_app_secret);
  }

  res.json({ success: true, room: room, joinUrl: room.room_url, hostUrl: room.host_url, token: token });
});

app.get('/api/video/rooms/:pageId', auth, (req, res) => {
  const { status, provider } = req.query;
  let sql = 'SELECT * FROM video_rooms WHERE page_id=?';
  const params = [req.params.pageId];
  if (status) { sql += ' AND status = ?'; params.push(status); }
  if (provider) { sql += ' AND provider = ?'; params.push(provider); }
  sql += ' ORDER BY created_at DESC';
  res.json(db.prepare(sql).all(...params));
});

app.get('/api/video/rooms/detail/:id', auth, (req, res) => {
  const room = db.prepare('SELECT * FROM video_rooms WHERE id=?').get(req.params.id);
  if (!room) return res.status(404).json({ error: 'Room not found' });
  const participants = db.prepare('SELECT * FROM video_participants WHERE room_id=? ORDER BY joined_at DESC').all(req.params.id);
  const recordings = db.prepare('SELECT * FROM video_recordings WHERE room_id=? ORDER BY created_at DESC').all(req.params.id);
  res.json({ ...room, participants: participants, recordings: recordings });
});

app.post('/api/video/rooms/:id/join', (req, res) => {
  const { name, email, is_host, customer_id } = req.body;
  const room = db.prepare('SELECT * FROM video_rooms WHERE id=?').get(req.params.id);
  if (!room) return res.status(404).json({ error: 'Room not found' });
  if (room.status === 'ended') return res.status(400).json({ error: 'Room has ended' });
  const currentCount = db.prepare('SELECT COUNT(*) as cnt FROM video_participants WHERE room_id=? AND left_at IS NULL').get(req.params.id).cnt;
  if (currentCount >= room.max_participants) return res.status(400).json({ error: 'Room is full' });

  const participantId = uuidv4();
  const participantName = name || 'Guest';
  const participantEmail = email || '';
  db.prepare('INSERT INTO video_participants (id, room_id, customer_id, name, email, is_host, joined_at) VALUES (?,?,?,?,?,?,?)').run(participantId, req.params.id, customer_id || null, participantName, participantEmail, is_host ? 1 : 0, new Date().toISOString());
  const newCount = currentCount + 1;
  db.prepare('UPDATE video_rooms SET current_participants=? WHERE id=?').run(newCount, req.params.id);
  if (newCount === 1 && room.status === 'waiting') {
    db.prepare('UPDATE video_rooms SET status="active", started_at=? WHERE id=?').run(new Date().toISOString(), req.params.id);
  }

  const cfg = getVideoProviderConfig(room.page_id);
  let embedUrl = room.room_url;
  let token = null;

  if (room.provider === 'jitsi') {
    const jwtProvider = db.prepare('SELECT * FROM meeting_providers WHERE page_id=? AND provider="jitsi" AND active=1 LIMIT 1').get(room.page_id);
    if (jwtProvider) {
      const pSettings = JSON.parse(jwtProvider.settings || '{}');
      token = generateJitsiToken(room.room_name, participantName, is_host, pSettings.jwt_app_id, pSettings.jwt_app_secret);
      const settings = JSON.parse(room.settings || '{}');
      const domain = settings.domain || (cfg ? cfg.domain : JITSI_DEFAULT_DOMAIN);
      embedUrl = 'https://' + domain + '/' + room.room_name + '?jwt=' + token;
    }
  }

  broadcastRoomEvent(req.params.id, { type: 'participant_joined', participantId: participantId, name: participantName });
  res.json({ success: true, participantId: participantId, room: room, embedUrl: embedUrl, token: token, name: participantName });
});

app.post('/api/video/rooms/:id/end', auth, (req, res) => {
  const room = db.prepare('SELECT * FROM video_rooms WHERE id=?').get(req.params.id);
  if (!room) return res.status(404).json({ error: 'Room not found' });
  const now = new Date().toISOString();
  db.prepare('UPDATE video_rooms SET status="ended", ended_at=? WHERE id=?').run(now, req.params.id);
  db.prepare('UPDATE video_participants SET left_at=? WHERE room_id=? AND left_at IS NULL').run(now, req.params.id);
  broadcastRoomEvent(req.params.id, { type: 'room_ended' });
  res.json({ success: true, message: 'Room ended' });
});

app.post('/api/video/rooms/:id/record', auth, (req, res) => {
  const { action } = req.body;
  const room = db.prepare('SELECT * FROM video_rooms WHERE id=?').get(req.params.id);
  if (!room) return res.status(404).json({ error: 'Room not found' });
  if (action === 'start') {
    db.prepare('UPDATE video_rooms SET recording_url="recording_in_progress" WHERE id=?').run(req.params.id);
    broadcastRoomEvent(req.params.id, { type: 'recording_started' });
    res.json({ success: true, status: 'recording' });
  } else {
    const recordingId = uuidv4();
    const recordingProvider = room.provider === 'jitsi' ? 'jitsi' : 'whereby';
    db.prepare('INSERT INTO video_recordings (id, room_id, page_id, recording_url, recording_provider) VALUES (?,?,?,?,?)').run(recordingId, req.params.id, room.page_id, room.room_url + '#recording', recordingProvider);
    db.prepare('UPDATE video_rooms SET recording_url=? WHERE id=?').run(room.room_url + '#recording', req.params.id);
    broadcastRoomEvent(req.params.id, { type: 'recording_stopped', recordingId: recordingId });
    res.json({ success: true, recordingId: recordingId });
  }
});

app.get('/api/video/rooms/:id/recordings', auth, (req, res) => {
  const rows = db.prepare('SELECT id, room_id, page_id, recording_url, duration_seconds, size_bytes, transcript, recording_provider, created_at FROM video_recordings WHERE room_id=? ORDER BY created_at DESC').all(req.params.id);
  res.json(rows);
});

app.post('/api/video/rooms/:id/participants', auth, (req, res) => {
  const { name, email, is_host, customer_id } = req.body;
  const room = db.prepare('SELECT * FROM video_rooms WHERE id=?').get(req.params.id);
  if (!room) return res.status(404).json({ error: 'Room not found' });
  const participantId = uuidv4();
  db.prepare('INSERT INTO video_participants (id, room_id, customer_id, name, email, is_host, joined_at) VALUES (?,?,?,?,?,?,?)').run(participantId, req.params.id, customer_id || null, name || 'Guest', email || '', is_host ? 1 : 0, new Date().toISOString());
  broadcastRoomEvent(req.params.id, { type: 'participant_added', participantId: participantId, name: name });
  res.json({ success: true, participantId: participantId });
});

app.delete('/api/video/rooms/:id/participants/:pid', auth, (req, res) => {
  const participant = db.prepare('SELECT * FROM video_participants WHERE id=? AND room_id=?').get(req.params.pid, req.params.id);
  if (!participant) return res.status(404).json({ error: 'Participant not found' });
  const now = new Date().toISOString();
  db.prepare('UPDATE video_participants SET left_at=? WHERE id=?').run(now, req.params.pid);
  const room = db.prepare('SELECT * FROM video_rooms WHERE id=?').get(req.params.id);
  const newCount = Math.max(0, (room.current_participants || 0) - 1);
  db.prepare('UPDATE video_rooms SET current_participants=? WHERE id=?').run(newCount, req.params.id);
  broadcastRoomEvent(req.params.id, { type: 'participant_left', participantId: req.params.pid, name: participant.name });
  res.json({ success: true });
});

app.post('/api/video/rooms/:id/mute/:pid', auth, (req, res) => {
  db.prepare('UPDATE video_participants SET is_muted=1 WHERE id=? AND room_id=?').run(req.params.pid, req.params.id);
  broadcastRoomEvent(req.params.id, { type: 'participant_muted', participantId: req.params.pid });
  res.json({ success: true });
});

app.post('/api/video/rooms/:id/kick/:pid', auth, (req, res) => {
  const participant = db.prepare('SELECT * FROM video_participants WHERE id=? AND room_id=?').get(req.params.pid, req.params.id);
  if (!participant) return res.status(404).json({ error: 'Participant not found' });
  const now = new Date().toISOString();
  db.prepare('UPDATE video_participants SET left_at=? WHERE id=?').run(now, req.params.pid);
  const room = db.prepare('SELECT * FROM video_rooms WHERE id=?').get(req.params.id);
  const newCount = Math.max(0, (room.current_participants || 0) - 1);
  db.prepare('UPDATE video_rooms SET current_participants=? WHERE id=?').run(newCount, req.params.id);
  broadcastRoomEvent(req.params.id, { type: 'participant_kicked', participantId: req.params.pid, name: participant.name });
  res.json({ success: true });
});

app.get('/api/video/widget/config/:pageId', (req, res) => {
  const cfg = getOrCreateWidgetConfig(req.params.pageId);
  res.json(cfg);
});

app.put('/api/video/widget/config/:pageId', auth, (req, res) => {
  const body = req.body;
  const cfg = getOrCreateWidgetConfig(req.params.pageId);
  const updates = {};
  if (body.provider !== undefined) updates.provider = body.provider;
  if (body.domain !== undefined) updates.domain = body.domain;
  if (body.theme !== undefined) updates.theme = body.theme;
  if (body.show_recording !== undefined) updates.show_recording = body.show_recording ? 1 : 0;
  if (body.allow_chat !== undefined) updates.allow_chat = body.allow_chat ? 1 : 0;
  if (body.allow_screen_share !== undefined) updates.allow_screen_share = body.allow_screen_share ? 1 : 0;
  if (body.lobby_enabled !== undefined) updates.lobby_enabled = body.lobby_enabled ? 1 : 0;
  if (body.mute_on_join !== undefined) updates.mute_on_join = body.mute_on_join ? 1 : 0;
  if (body.video_on_join !== undefined) updates.video_on_join = body.video_on_join ? 1 : 0;
  if (body.waiting_room !== undefined) updates.waiting_room = body.waiting_room ? 1 : 0;
  if (body.custom_logo_url !== undefined) updates.custom_logo_url = body.custom_logo_url;
  if (body.primary_color !== undefined) updates.primary_color = body.primary_color;
  if (Object.keys(updates).length > 0) {
    const setClause = Object.keys(updates).map(function(k) { return k + '=?'; }).join(',');
    const values = Object.values(updates).concat([cfg.id]);
    db.prepare('UPDATE video_widget_config SET ' + setClause + ' WHERE id=?').run(...values);
  }
  res.json({ success: true, config: getVideoProviderConfig(req.params.pageId) });
});

app.get('/api/video/rooms/:id/embed', (req, res) => {
  const room = db.prepare('SELECT * FROM video_rooms WHERE id=?').get(req.params.id);
  if (!room) return res.status(404).json({ error: 'Room not found' });
  const cfg = getVideoProviderConfig(room.page_id);
  const html = getRoomEmbedHTML(room, cfg);
  res.setHeader('Content-Type', 'text/html');
  res.send(html);
});

// ==================== SECTION H: WEBHOOK HANDLERS ====================

app.post('/api/webhooks/jitsi', express.json({ type: 'application/json' }), (req, res) => {
  const { room, event, id, name, email } = req.body;
  const meeting = db.prepare("SELECT m.* FROM video_rooms m WHERE m.provider = 'jitsi' AND m.room_name = ?").get(room);
  if (!meeting) return res.status(404).json({ error: 'Room not found' });
  const nowIso = new Date().toISOString();
  if (event === 'participantJoined') {
    db.prepare('INSERT OR IGNORE INTO video_participants (id, room_id, name, email, joined_at) VALUES (?,?,?,?,?)').run(uuidv4(), meeting.id, name || 'Guest', email || '', nowIso);
    broadcastRoomEvent(meeting.id, { type: 'participant_joined', name: name });
  } else if (event === 'participantLeft') {
    const att = db.prepare('SELECT * FROM video_participants WHERE room_id=? AND email=? AND left_at IS NULL ORDER BY joined_at DESC LIMIT 1').get(meeting.id, email || '');
    if (att) {
      const durationSec = Math.round((Date.now() - new Date(att.joined_at).getTime()) / 1000);
      db.prepare('UPDATE video_participants SET left_at=?, duration_seconds=? WHERE id=?').run(nowIso, durationSec, att.id);
    }
    broadcastRoomEvent(meeting.id, { type: 'participant_left', name: name });
  } else if (event === 'recordingStarted') {
    db.prepare('UPDATE video_rooms SET recording_url="recording_in_progress" WHERE id=?').run(meeting.id);
    broadcastRoomEvent(meeting.id, { type: 'recording_started' });
  } else if (event === 'recordingStopped') {
    const recId = uuidv4();
    db.prepare('INSERT INTO video_recordings (id, room_id, page_id, recording_url, recording_provider) VALUES (?,?,?,?,?)').run(recId, meeting.id, meeting.page_id, id || '', 'jitsi');
    broadcastRoomEvent(meeting.id, { type: 'recording_stopped', recordingId: recId });
  } else if (event === 'conferenceCreated') {
    db.prepare('UPDATE video_rooms SET status="active", started_at=? WHERE id=?').run(nowIso, meeting.id);
  } else if (event === 'conferenceTerminated') {
    db.prepare('UPDATE video_rooms SET status="ended", ended_at=? WHERE id=?').run(nowIso, meeting.id);
    db.prepare('UPDATE video_participants SET left_at=? WHERE room_id=? AND left_at IS NULL').run(nowIso, meeting.id);
  }
  res.json({ status: 'ok' });
});

app.post('/api/webhooks/whereby', express.raw({ type: 'application/json' }), (req, res) => {
  const signature = req.headers['whereby-signature'];
  const payload = req.body.toString();
  let body;
  try { body = JSON.parse(payload); } catch { return res.status(400).json({ error: 'Invalid JSON' }); }
  if (!verifyWherebySignature(payload, signature)) {
    return res.status(401).json({ error: 'Invalid signature' });
  }
  const { meetingRoomId, eventType, participants } = body;
  const room = db.prepare('SELECT * FROM video_rooms WHERE room_name=?').get(meetingRoomId);
  if (!room) return res.status(404).json({ error: 'Room not found' });
  const nowIso = new Date().toISOString();
  if (eventType === 'room_started') {
    db.prepare('UPDATE video_rooms SET status="active", started_at=? WHERE id=?').run(nowIso, room.id);
  } else if (eventType === 'room_ended') {
    db.prepare('UPDATE video_rooms SET status="ended", ended_at=? WHERE id=?').run(nowIso, room.id);
  } else if (eventType === 'participant_joined' && participants) {
    participants.forEach(function(p) {
      db.prepare('INSERT OR IGNORE INTO video_participants (id, room_id, name, email, joined_at) VALUES (?,?,?,?,?)').run(uuidv4(), room.id, p.displayName || 'Guest', p.email || '', nowIso);
    });
  } else if (eventType === 'participant_left' && participants) {
    participants.forEach(function(p) {
      const att = db.prepare('SELECT * FROM video_participants WHERE room_id=? AND email=? AND left_at IS NULL LIMIT 1').get(room.id, p.email || '');
      if (att) {
        const durationSec = Math.round((Date.now() - new Date(att.joined_at).getTime()) / 1000);
        db.prepare('UPDATE video_participants SET left_at=?, duration_seconds=? WHERE id=?').run(nowIso, durationSec, att.id);
      }
    });
  }
  res.json({ status: 'ok' });
});

function verifyWherebySignature(payload, signature) {
  if (!signature) return false;
  const provider = db.prepare('SELECT * FROM meeting_providers WHERE provider="whereby" AND active=1 LIMIT 1').get('');
  if (!provider) return false;
  const apiSecret = provider.api_secret_encrypted ? decryptSecret(provider.api_secret_encrypted) : '';
  const expected = crypto.createHmac('sha256', apiSecret).update(payload).digest('hex');
  return crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expected)) || signature === expected;
}

// ==================== SECTION I: BOOKING-LINKED ROOMS ====================

app.post('/api/video/rooms/booking/:bookingId', auth, (req, res) => {
  const booking = db.prepare('SELECT * FROM bookings WHERE id=?').get(req.params.bookingId);
  if (!booking) return res.status(404).json({ error: 'Booking not found' });
  const room = createJitsiRoom(booking.page_id, booking.id, booking.service_name || 'Booked call', 10);
  db.prepare('INSERT INTO video_room_bookings (id, room_id, booking_id) VALUES (?,?,?)').run(uuidv4(), room.id, booking.id);
  res.json({ success: true, room: room, joinUrl: room.room_url });
});

// ==================== SECTION J: PUBLIC JOIN ENDPOINT ====================

app.get('/api/video/join/:roomId', (req, res) => {
  const room = db.prepare('SELECT vr.*, vwc.domain as widget_domain FROM video_rooms vr LEFT JOIN video_widget_config vwc ON vr.page_id = vwc.page_id WHERE vr.id=?').get(req.params.roomId);
  if (!room) return res.status(404).json({ error: 'Room not found' });
  if (room.status === 'ended') return res.status(400).json({ error: 'This call has ended' });
  const cfg = getVideoProviderConfig(room.page_id);
  const html = getRoomEmbedHTML(room, cfg);
  res.setHeader('Content-Type', 'text/html');
  res.send(html);
});

// ==================== SECTION K: ROOM STATUS & HEALTH ====================

app.get('/api/video/rooms/:id/status', (req, res) => {
  const room = db.prepare('SELECT id, status, current_participants, started_at, ended_at, recording_url FROM video_rooms WHERE id=?').get(req.params.id);
  if (!room) return res.status(404).json({ error: 'Room not found' });
  const participants = db.prepare('SELECT id, name, is_muted, is_video_on, joined_at FROM video_participants WHERE room_id=? AND left_at IS NULL').all(req.params.id);
  res.json({ ...room, participants: participants });
});

// ==================== SECTION L: ACTIVE ROOMS SUMMARY ====================

app.get('/api/video/rooms/:pageId/active', auth, (req, res) => {
  const rooms = db.prepare('SELECT id, room_name, provider, status, current_participants, started_at FROM video_rooms WHERE page_id=? AND status="active" ORDER BY started_at DESC').all(req.params.pageId);
  const result = rooms.map(function(r) {
    const participants = db.prepare('SELECT id, name, email, is_host, is_muted, joined_at FROM video_participants WHERE room_id=? AND left_at IS NULL').all(r.id);
    return Object.assign({}, r, { participants: participants });
  });
  res.json(result);
});

// ==================== SECTION M: CLEANUP EXPIRED ROOMS ====================

setInterval(function() {
  const cutoff = new Date(Date.now() - 30 * 24 * 3600000).toISOString();
  const oldRooms = db.prepare('SELECT id FROM video_rooms WHERE status="ended" AND ended_at < ?').all(cutoff);
  oldRooms.forEach(function(r) {
    db.prepare('DELETE FROM video_recordings WHERE room_id=?').run(r.id);
    db.prepare('DELETE FROM video_participants WHERE room_id=?').run(r.id);
    db.prepare('DELETE FROM video_rooms WHERE id=?').run(r.id);
  });
  if (oldRooms.length > 0) console.log('[Video] Cleaned up ' + oldRooms.length + ' expired rooms');
}, 86400000);

// ==================== SECTION N: UPDATE PARTICIPANT STATE ====================

app.patch('/api/video/rooms/:id/participants/:pid', auth, (req, res) => {
  const { is_muted, is_video_on } = req.body;
  const updates = {};
  if (is_muted !== undefined) updates.is_muted = is_muted ? 1 : 0;
  if (is_video_on !== undefined) updates.is_video_on = is_video_on ? 1 : 0;
  if (Object.keys(updates).length === 0) return res.status(400).json({ error: 'No fields to update' });
  const setClause = Object.keys(updates).map(function(k) { return k + '=?'; }).join(',');
  const values = Object.values(updates).concat([req.params.pid]);
  db.prepare('UPDATE video_participants SET ' + setClause + ' WHERE id=?').run(...values);
  broadcastRoomEvent(req.params.id, { type: 'participant_updated', participantId: req.params.pid, updates: updates });
  res.json({ success: true });
});

// ==================== SECTION O: UPDATE RECORDING DETAILS ====================

app.put('/api/video/recordings/:id', auth, (req, res) => {
  const { recording_url, duration_seconds, size_bytes, transcript } = req.body;
  const updates = {};
  if (recording_url) updates.recording_url = recording_url;
  if (duration_seconds !== undefined) updates.duration_seconds = duration_seconds;
  if (size_bytes !== undefined) updates.size_bytes = size_bytes;
  if (transcript) updates.transcript = JSON.stringify(transcript);
  if (Object.keys(updates).length === 0) return res.status(400).json({ error: 'No fields to update' });
  const setClause = Object.keys(updates).map(function(k) { return k + '=?'; }).join(',');
  const values = Object.values(updates).concat([req.params.id]);
  db.prepare('UPDATE video_recordings SET ' + setClause + ' WHERE id=?').run(...values);
  res.json({ success: true });
});

// ==================== SECTION P: SCHEDULE ROOM ====================

app.post('/api/video/rooms/schedule', auth, (req, res) => {
  const { page_id, title, scheduled_at, duration_minutes, max_participants, attendee_emails } = req.body;
  if (!page_id || !title || !scheduled_at) return res.status(400).json({ error: 'page_id, title, scheduled_at required' });
  const room = createJitsiRoom(pageId, null, title, max_participants);
  db.prepare('UPDATE video_rooms SET settings=json_set(settings, "$.scheduled_at", ?) WHERE id=?').run(scheduled_at, room.id);
  res.json({ success: true, room: room, message: 'Room scheduled. It will be available at the scheduled time.' });
});

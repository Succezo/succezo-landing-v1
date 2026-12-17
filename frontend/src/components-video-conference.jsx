// Embedded video conferencing UI for the BookMe platform.
// Style conventions match the rest of the project:
//   - utility classes from Tailwind (cards, badges, btn variants, label/input)
//   - shared `card`, `btn`, `input`, `label`, `badge-*`, `tab`, `tab-active`
//   - brand-500/600/700 for primary, slate / emerald / rose / sky / amber helpers
//
// Every component below is self-contained and exported by name.

import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import {
  Video, VideoOff, Mic, MicOff, MonitorUp, MonitorX, MessageSquare,
  Users, PhoneOff, Maximize2, Minimize2, PictureInPicture2, Settings,
  Calendar, Clock, Mail, Plus, X, Play, Pause, Download, Share2, Trash2,
  Copy, Check, GripVertical, ChevronLeft, ChevronRight, RefreshCw,
  AlertCircle, Loader2, ArrowUpRight, RotateCcw, Filter
} from 'lucide-react';

// ── Public exports ────────────────────────────────────────────────────────────

export {
  VideoConferenceWidget,
  VideoLobby,
  VideoChatOverlay,
  RoomScheduler,
  RecordingList,
  VideoCallHistory
};

// ── Shared helpers ────────────────────────────────────────────────────────────

function classNames(...parts) {
  return parts.filter(Boolean).join(' ');
}

function formatDuration(seconds) {
  if (!seconds && seconds !== 0) return '—';
  const s = Math.max(0, Math.floor(seconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m ${sec.toString().padStart(2, '0')}s`;
  return `${sec}s`;
}

function formatDateTime(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '—';
  return d.toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
}

function formatTimeAgo(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  const diff = Math.floor((Date.now() - d.getTime()) / 1000);
  if (diff < 60) return 'just now';
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  if (diff < 604800) return `${Math.floor(diff / 86400)}d ago`;
  return d.toLocaleDateString();
}

function initials(name) {
  if (!name) return '?';
  return name.split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toUpperCase();
}

// Default widget configuration used as a fallback when API is unreachable
const DEFAULT_WIDGET_CONFIG = {
  provider: 'jitsi',
  domain: 'meet.jit.si',
  theme: 'light',
  show_recording: true,
  allow_chat: true,
  allow_screen_share: true,
  lobby_enabled: true,
  mute_on_join: false,
  video_on_join: true,
  waiting_room: true,
  custom_logo_url: '',
  primary_color: '#0ea5e9'
};

// Provider metadata for display labels / icon hints
const PROVIDER_META = {
  jitsi:   { label: 'Jitsi Meet', icon: '🎥', color: 'emerald' },
  whereby: { label: 'Whereby',    icon: '🌐', color: 'sky' },
  custom:  { label: 'Custom',     icon: '⚙️', color: 'slate' }
};

// ──────────────────────────────────────────────────────────────────────────────
//  1.  VideoConferenceWidget
// ──────────────────────────────────────────────────────────────────────────────

function VideoConferenceWidget({
  room,
  config,
  displayName = 'You',
  isHost = false,
  onLeave,
  onToggleRecording,
  onMuteParticipant,
  onKickParticipant,
  // For programmatic control
  autoJoin = true
}) {
  const [muted, setMuted] = useState(config?.mute_on_join ?? false);
  const [cameraOff, setCameraOff] = useState(!(config?.video_on_join ?? true));
  const [sharing, setSharing] = useState(false);
  const [recording, setRecording] = useState(false);
  const [sidebar, setSidebar] = useState('none'); // participants | chat | none
  const [participants, setParticipants] = useState([]);
  const [chat, setChat] = useState([]);
  const [chatInput, setChatInput] = useState('');
  const [connectionStatus, setConnectionStatus] = useState('connecting'); // connecting | connected | disconnected
  const [fullscreen, setFullscreen] = useState(false);
  const [pip, setPip] = useState(false);
  const [iframeReady, setIframeReady] = useState(false);
  const wrapRef = useRef(null);
  const iframeRef = useRef(null);
  const wsRef = useRef(null);

  // Initialize participants from room data
  useEffect(() => {
    if (room?.participants) setParticipants(room.participants);
    else if (room?.id) {
      fetch(`/api/video/rooms/${room.id}/status`)
        .then((r) => r.ok ? r.json() : null)
        .then((data) => data && setParticipants(data.participants || []))
        .catch(() => {});
    }
  }, [room?.id]);

  // WebSocket subscription for live room events
  useEffect(() => {
    if (!room?.id) return;
    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const ws = new WebSocket(`${proto}//${window.location.host}/ws`);
    wsRef.current = ws;
    ws.onopen = () => {
      ws.send(JSON.stringify({ type: 'video:subscribe', roomId: room.id }));
      setConnectionStatus('connected');
    };
    ws.onmessage = (e) => {
      try {
        const msg = JSON.parse(e.data);
        if (msg.type === 'video-room-event' && msg.roomId === room.id) {
          if (msg.event.type === 'participant_joined' || msg.event.type === 'participant_added') {
            setParticipants((prev) => {
              if (prev.some((p) => p.id === msg.event.participantId)) return prev;
              return [{
                id: msg.event.participantId,
                name: msg.event.name || 'Guest',
                is_host: false,
                joined_at: new Date().toISOString(),
                is_muted: 0,
                is_video_on: 1
              }, ...prev];
            });
          } else if (msg.event.type === 'participant_left' || msg.event.type === 'participant_kicked') {
            setParticipants((prev) => prev.filter((p) => p.id !== msg.event.participantId));
          } else if (msg.event.type === 'recording_started') {
            setRecording(true);
          } else if (msg.event.type === 'recording_stopped') {
            setRecording(false);
          } else if (msg.event.type === 'room_ended') {
            onLeave?.(room);
          }
        }
      } catch {}
    };
    ws.onclose = () => setConnectionStatus('disconnected');
    ws.onerror = () => setConnectionStatus('disconnected');
    return () => {
      ws.send(JSON.stringify({ type: 'video:unsubscribe', roomId: room.id }));
      ws.close();
    };
  }, [room?.id]);

  // Listen for postMessage events from the embed iframe
  useEffect(() => {
    function onMessage(event) {
      const data = event.data;
      if (!data || typeof data !== 'object') return;
      if (data.type === 'bookme:leave-call') onLeave?.(room);
      else if (data.type === 'bookme:toggle-mic') setMuted((m) => !m);
      else if (data.type === 'bookme:toggle-cam') setCameraOff((c) => !c);
      else if (data.type === 'bookme:screen-share') setSharing((s) => !s);
    }
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [room]);

  const toggleFullscreen = useCallback(async () => {
    if (!document.fullscreenElement) {
      try { await wrapRef.current?.requestFullscreen?.(); setFullscreen(true); }
      catch { /* noop */ }
    } else {
      try { await document.exitFullscreen?.(); setFullscreen(false); }
      catch { /* noop */ }
    }
  }, []);

  const togglePip = useCallback(async () => {
    try {
      if (document.pictureInPictureElement) {
        await document.exitPictureInPicture();
        setPip(false);
      } else if (iframeRef.current && document.pictureInPictureEnabled) {
        await iframeRef.current.requestPictureInPicture?.();
        setPip(true);
      }
    } catch { /* noop */ }
  }, []);

  const sendChat = () => {
    if (!chatInput.trim()) return;
    const msg = {
      id: `m_${Date.now()}`,
      name: displayName,
      message: chatInput.trim(),
      ts: new Date().toISOString()
    };
    setChat((c) => [...c, msg]);
    wsRef.current?.send?.(JSON.stringify({ type: 'video:chat', roomId: room.id, message: msg }));
    setChatInput('');
  };

  const handleLeave = () => {
    wsRef.current?.send?.(JSON.stringify({ type: 'video:unsubscribe', roomId: room.id }));
    onLeave?.(room);
  };

  const handleToggleRecording = () => {
    setRecording((r) => !r);
    onToggleRecording?.(room, !recording);
  };

  const cfg = config || DEFAULT_WIDGET_CONFIG;
  const meta = PROVIDER_META[room?.provider] || PROVIDER_META.jitsi;
  const iframeSrc = room?.embed_url || room?.room_url || '';

  return (
    <div
      ref={wrapRef}
      className={classNames(
        'card overflow-hidden flex flex-col bg-slate-900 text-white shadow-2xl',
        fullscreen ? 'fixed inset-0 z-50 rounded-none' : 'h-[640px]'
      )}
    >
      {/* Header bar */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-slate-800 bg-slate-900/95 backdrop-blur">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-full bg-slate-800 flex items-center justify-center text-lg">
            {meta.icon}
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold leading-tight truncate">
              {room?.room_name || room?.title || 'Video call'}
            </p>
            <div className="flex items-center gap-2 text-xs text-slate-300 mt-0.5">
              <ConnectionDot status={connectionStatus} />
              <span>{connectionStatus === 'connected' ? 'Connected' : connectionStatus === 'connecting' ? 'Connecting…' : 'Disconnected'}</span>
              <span className="text-slate-500">·</span>
              <span>{participants.length} participant{participants.length === 1 ? '' : 's'}</span>
              {recording && (
                <>
                  <span className="text-slate-500">·</span>
                  <span className="flex items-center gap-1 text-rose-400">
                    <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
                    Recording
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <HeaderButton
            active={sidebar === 'participants'}
            label="Participants"
            onClick={() => setSidebar(sidebar === 'participants' ? 'none' : 'participants')}
          >
            <Users className="w-4 h-4" />
            <span className="hidden sm:inline text-xs">{participants.length}</span>
          </HeaderButton>
          {cfg.allow_chat && (
            <HeaderButton
              active={sidebar === 'chat'}
              label="Chat"
              onClick={() => setSidebar(sidebar === 'chat' ? 'none' : 'chat')}
            >
              <MessageSquare className="w-4 h-4" />
            </HeaderButton>
          )}
          <HeaderButton label="Picture-in-picture" onClick={togglePip}>
            <PictureInPicture2 className="w-4 h-4" />
          </HeaderButton>
          <HeaderButton label={fullscreen ? 'Exit fullscreen' : 'Fullscreen'} onClick={toggleFullscreen}>
            {fullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </HeaderButton>
          <span className={classNames(
            'badge ml-1 hidden sm:inline-flex',
            meta.color === 'emerald' ? 'badge-emerald' : meta.color === 'sky' ? 'badge-sky' : 'badge-slate'
          )}>
            {meta.label}
          </span>
        </div>
      </div>

      {/* Video + sidebar */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-[1fr_320px] min-h-0 bg-slate-950">
        <div className="relative overflow-hidden">
          {!iframeReady && (
            <div className="absolute inset-0 flex items-center justify-center bg-slate-950 z-10">
              <div className="text-center">
                <Loader2 className="w-10 h-10 mx-auto mb-3 animate-spin text-sky-400" />
                <p className="text-sm text-slate-300">Connecting to {meta.label}…</p>
                <p className="text-xs text-slate-500 mt-1">Grant camera & mic permissions when prompted</p>
              </div>
            </div>
          )}
          {cameraOff && (
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-20">
              <div className="bg-black/70 rounded-2xl px-4 py-3 text-sm flex items-center gap-2">
                <VideoOff className="w-4 h-4 text-rose-400" />
                Your camera is off
              </div>
            </div>
          )}
          <iframe
            ref={iframeRef}
            title="Video call"
            src={iframeSrc}
            allow="camera; microphone; display-capture; autoplay; clipboard-write; fullscreen"
            className="w-full h-full border-0 bg-slate-950"
            onLoad={() => setIframeReady(true)}
          />
        </div>

        {sidebar !== 'none' && (
          <aside className="bg-slate-900 border-l border-slate-800 flex flex-col min-h-0">
            <div className="flex items-center border-b border-slate-800 text-sm">
              <button
                onClick={() => setSidebar('participants')}
                className={classNames(
                  'flex-1 px-4 py-3 font-medium transition border-b-2',
                  sidebar === 'participants'
                    ? 'border-sky-500 text-white'
                    : 'border-transparent text-slate-400 hover:text-white'
                )}
              >
                <Users className="w-4 h-4 inline mr-1.5" />
                People ({participants.length})
              </button>
              {cfg.allow_chat && (
                <button
                  onClick={() => setSidebar('chat')}
                  className={classNames(
                    'flex-1 px-4 py-3 font-medium transition border-b-2',
                    sidebar === 'chat'
                      ? 'border-sky-500 text-white'
                      : 'border-transparent text-slate-400 hover:text-white'
                  )}
                >
                  <MessageSquare className="w-4 h-4 inline mr-1.5" />
                  Chat ({chat.length})
                </button>
              )}
            </div>

            {sidebar === 'participants' && (
              <ParticipantList
                participants={participants}
                isHost={isHost}
                onMute={(p) => { onMuteParticipant?.(p); }}
                onKick={(p) => { onKickParticipant?.(p); }}
              />
            )}

            {sidebar === 'chat' && (
              <ChatPanel chat={chat} input={chatInput} setInput={setChatInput} onSend={sendChat} />
            )}
          </aside>
        )}
      </div>

      {/* Control bar */}
      <div className="bg-slate-900 border-t border-slate-800 px-4 py-3 flex items-center justify-center gap-2 flex-wrap">
        <ControlButton
          active={!muted}
          danger={muted}
          onClick={() => setMuted((m) => !m)}
          label={muted ? 'Unmute' : 'Mute'}
          icon={muted ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
        />
        <ControlButton
          active={!cameraOff}
          danger={cameraOff}
          onClick={() => setCameraOff((c) => !c)}
          label={cameraOff ? 'Camera on' : 'Camera off'}
          icon={cameraOff ? <VideoOff className="w-5 h-5" /> : <Video className="w-5 h-5" />}
        />
        {cfg.allow_screen_share && (
          <ControlButton
            active={sharing}
            danger={!sharing}
            onClick={() => setSharing((s) => !s)}
            label={sharing ? 'Stop sharing' : 'Share screen'}
            icon={<MonitorUp className="w-5 h-5" />}
          />
        )}
        {cfg.allow_chat && (
          <ControlButton
            active={sidebar === 'chat'}
            onClick={() => setSidebar(sidebar === 'chat' ? 'none' : 'chat')}
            label="Toggle chat"
            icon={<MessageSquare className="w-5 h-5" />}
          />
        )}
        {isHost && cfg.show_recording && (
          <ControlButton
            active={recording}
            danger={!recording}
            onClick={handleToggleRecording}
            label={recording ? 'Stop recording' : 'Record'}
            icon={recording ? <Pause className="w-5 h-5" /> : <div className="w-3 h-3 rounded-full bg-current" />}
          />
        )}
        <button
          onClick={handleLeave}
          className="px-5 py-2.5 ml-2 rounded-full bg-rose-500 hover:bg-rose-600 text-white text-sm font-medium flex items-center gap-2 shadow-lg shadow-rose-500/30 transition"
        >
          <PhoneOff className="w-4 h-4" />
          Leave
        </button>
      </div>
    </div>
  );
}

function ConnectionDot({ status }) {
  const color =
    status === 'connected' ? 'bg-emerald-400' :
    status === 'connecting' ? 'bg-amber-400 animate-pulse' :
    'bg-rose-500';
  return <span className={classNames('w-2 h-2 rounded-full', color)} />;
}

function HeaderButton({ children, onClick, label, active }) {
  return (
    <button
      onClick={onClick}
      title={label}
      className={classNames(
        'h-9 px-2.5 rounded-lg flex items-center gap-1.5 transition',
        active ? 'bg-sky-500/20 text-sky-300' : 'text-slate-300 hover:bg-slate-800 hover:text-white'
      )}
    >
      {children}
    </button>
  );
}

function ControlButton({ icon, label, onClick, active, danger }) {
  return (
    <button
      onClick={onClick}
      title={label}
      aria-label={label}
      className={classNames(
        'h-11 w-11 rounded-full flex items-center justify-center transition shadow-sm',
        danger ? 'bg-rose-500 hover:bg-rose-600 text-white' : 'bg-slate-700 hover:bg-slate-600 text-white',
        active && !danger ? 'ring-2 ring-sky-400 ring-offset-2 ring-offset-slate-900' : ''
      )}
    >
      {icon}
    </button>
  );
}

function ParticipantList({ participants, isHost, onMute, onKick }) {
  return (
    <ul className="flex-1 overflow-y-auto p-3 space-y-1.5 text-sm">
      {participants.length === 0 && (
        <li className="text-center py-12 text-slate-400">
          <Users className="w-10 h-10 mx-auto mb-2 opacity-30" />
          <p>You're the first one here.</p>
        </li>
      )}
      {participants.map((p) => (
        <li key={p.id} className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg hover:bg-slate-800/60 group">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-9 h-9 rounded-full bg-gradient-to-br from-sky-500 to-indigo-600 text-white text-xs font-medium flex items-center justify-center flex-shrink-0">
              {initials(p.name)}
            </div>
            <div className="min-w-0">
              <p className="font-medium text-white truncate flex items-center gap-1">
                {p.name}
                {p.is_host == 1 && <span className="badge badge-amber text-[10px]">Host</span>}
              </p>
              <p className="text-xs text-slate-400">{p.email || 'Connected'}</p>
            </div>
          </div>
          <div className="flex items-center gap-1 flex-shrink-0">
            {p.is_muted == 1 && <MicOff className="w-3.5 h-3.5 text-rose-400" />}
            {p.is_video_on == 0 && <VideoOff className="w-3.5 h-3.5 text-rose-400" />}
            {isHost && p.is_host != 1 && (
              <div className="hidden group-hover:flex items-center gap-1 ml-2">
                <button
                  onClick={() => onMute?.(p)}
                  title="Mute"
                  className="p-1 rounded hover:bg-slate-700 text-slate-300"
                >
                  <MicOff className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => onKick?.(p)}
                  title="Remove"
                  className="p-1 rounded hover:bg-rose-500/20 text-rose-400"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}

function ChatPanel({ chat, input, setInput, onSend }) {
  const endRef = useRef(null);
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [chat]);
  return (
    <div className="flex-1 flex flex-col min-h-0">
      <div className="flex-1 overflow-y-auto p-3 space-y-2">
        {chat.length === 0 && (
          <p className="text-center text-xs text-slate-500 py-12">
            No messages yet — say hi 👋
          </p>
        )}
        {chat.map((m) => (
          <div key={m.id} className="bg-slate-800 rounded-lg px-3 py-2">
            <p className="text-xs text-sky-300 font-medium">{m.name}</p>
            <p className="text-sm text-slate-100 mt-0.5 break-words">{m.message}</p>
          </div>
        ))}
        <div ref={endRef} />
      </div>
      <form
        onSubmit={(e) => { e.preventDefault(); onSend(); }}
        className="p-3 border-t border-slate-800 flex gap-2"
      >
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          className="input bg-slate-800 border-slate-700 text-white placeholder:text-slate-500 flex-1"
          placeholder="Type a message…"
        />
        <button type="submit" className="btn btn-primary btn-sm">Send</button>
      </form>
    </div>
  );
}

// ──────────────────────────────────────────────────────────────────────────────
//  2.  VideoLobby
// ──────────────────────────────────────────────────────────────────────────────

function VideoLobby({
  config,
  room,
  onJoin,
  onCancel,
  initialName = ''
}) {
  const [name, setName] = useState(initialName);
  const [email, setEmail] = useState('');
  const [videoDevices, setVideoDevices] = useState([]);
  const [audioDevices, setAudioDevices] = useState([]);
  const [speakerDevices, setSpeakerDevices] = useState([]);
  const [selectedVideo, setSelectedVideo] = useState('');
  const [selectedAudio, setSelectedAudio] = useState('');
  const [selectedSpeaker, setSelectedSpeaker] = useState('');
  const [micLevel, setMicLevel] = useState(0);
  const [cameraReady, setCameraReady] = useState(false);
  const [cameraError, setCameraError] = useState(null);
  const [permissionState, setPermissionState] = useState('idle'); // idle | requesting | granted | denied
  const videoPreviewRef = useRef(null);
  const audioTestRef = useRef(null);
  const streamRef = useRef(null);

  const cfg = { ...DEFAULT_WIDGET_CONFIG, ...(config || {}) };

  useEffect(() => {
    requestPermissions();
    return () => {
      streamRef.current?.getTracks?.().forEach((t) => t.stop());
    };
  }, []);

  useEffect(() => {
    if (!streamRef.current) return;
    const videoTracks = streamRef.current.getVideoTracks();
    if (videoTracks[0]) {
      const constraints = selectedVideo ? { deviceId: { exact: selectedVideo } } : {};
      videoTracks[0].applyConstraints(constraints).catch(() => {});
    }
  }, [selectedVideo]);

  useEffect(() => {
    if (!streamRef.current) return;
    const audioTracks = streamRef.current.getAudioTracks();
    if (audioTracks[0]) {
      const constraints = selectedAudio ? { deviceId: { exact: selectedAudio } } : {};
      audioTracks[0].applyConstraints(constraints).catch(() => {});
    }
  }, [selectedAudio]);

  async function requestPermissions() {
    setPermissionState('requesting');
    setCameraError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: true,
        audio: true
      });
      streamRef.current = stream;
      if (videoPreviewRef.current) {
        videoPreviewRef.current.srcObject = stream;
      }
      setCameraReady(true);
      setPermissionState('granted');
      const devices = await navigator.mediaDevices.enumerateDevices();
      setVideoDevices(devices.filter((d) => d.kind === 'videoinput'));
      setAudioDevices(devices.filter((d) => d.kind === 'audioinput'));
      setSpeakerDevices(devices.filter((d) => d.kind === 'audiooutput'));
      if (!selectedVideo && devices.length) {
        const cam = devices.find((d) => d.kind === 'videoinput');
        if (cam) setSelectedVideo(cam.deviceId);
      }
      if (!selectedAudio && devices.length) {
        const mic = devices.find((d) => d.kind === 'audioinput');
        if (mic) setSelectedAudio(mic.deviceId);
      }
    } catch (err) {
      setCameraError(err.message || 'Could not access camera/microphone');
      setPermissionState('denied');
    }
  }

  function toggleMicTest() {
    if (!streamRef.current) return;
    const audioTracks = streamRef.current.getAudioTracks();
    audioTracks.forEach((t) => (t.enabled = !t.enabled));
  }

  function monitorMic() {
    if (!streamRef.current || !audioTestRef.current) return;
    try {
      const ctx = audioTestRef.current.context || new (window.AudioContext || window.webkitAudioContext)();
      audioTestRef.current.context = ctx;
      const source = ctx.createMediaStreamSource(streamRef.current);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 512;
      source.connect(analyser);
      const data = new Uint8Array(analyser.frequencyBinCount);
      const id = setInterval(() => {
        analyser.getByteFrequencyData(data);
        const avg = data.reduce((a, b) => a + b, 0) / data.length;
        setMicLevel(Math.min(100, avg * 1.5));
      }, 100);
      return () => clearInterval(id);
    } catch {}
  }

  function handleJoin() {
    if (!name.trim()) return;
    streamRef.current?.getTracks?.().forEach((t) => t.stop());
    onJoin?.({ name: name.trim(), email: email.trim() });
  }

  return (
    <div className="card p-6 max-w-2xl mx-auto">
      <div className="text-center mb-6">
        <div className="w-14 h-14 mx-auto mb-3 rounded-full bg-sky-50 flex items-center justify-center">
          <Video className="w-7 h-7 text-sky-600" />
        </div>
        <h2 className="text-xl font-bold text-gray-900">Ready to join?</h2>
        <p className="text-sm text-gray-500 mt-1">
          {room?.room_name || 'Video meeting'} — {PROVIDER_META[room?.provider]?.label || 'Video call'}
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Video preview */}
        <div>
          <label className="label">Camera preview</label>
          <div className="aspect-video bg-slate-900 rounded-xl overflow-hidden relative">
            {permissionState === 'requesting' && (
              <div className="absolute inset-0 flex items-center justify-center">
                <Loader2 className="w-8 h-8 text-white animate-spin" />
              </div>
            )}
            {permissionState === 'denied' && (
              <div className="absolute inset-0 flex flex-col items-center justify-center text-white p-4 text-center">
                <AlertCircle className="w-10 h-10 mb-2 text-rose-400" />
                <p className="text-sm">{cameraError}</p>
                <button onClick={requestPermissions} className="btn btn-primary btn-sm mt-3">
                  Try again
                </button>
              </div>
            )}
            <video
              ref={videoPreviewRef}
              autoPlay
              muted
              playsInline
              className={classNames(
                'w-full h-full object-cover',
                cameraReady && permissionState === 'granted' ? 'opacity-100' : 'opacity-0'
              )}
            />
          </div>

          {cfg.allow_chat && cfg.show_recording && (
            <div className="mt-3 flex items-center gap-2">
              <span className="text-xs text-gray-600">Mic test</span>
              <div className="flex-1 h-2 bg-gray-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-emerald-500 transition-all"
                  style={{ width: micLevel + '%' }}
                />
              </div>
            </div>
          )}

          <audio ref={audioTestRef} />
        </div>

        {/* Settings */}
        <div className="space-y-3">
          <div>
            <label className="label">Display name</label>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="input"
              placeholder="Your name"
              autoFocus
            />
          </div>
          <div>
            <label className="label">Email (optional)</label>
            <input
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="input"
              type="email"
              placeholder="you@example.com"
            />
          </div>

          {videoDevices.length > 0 && (
            <div>
              <label className="label">Camera</label>
              <select value={selectedVideo} onChange={(e) => setSelectedVideo(e.target.value)} className="input">
                {videoDevices.map((d) => (
                  <option key={d.deviceId} value={d.deviceId}>{d.label || `Camera ${d.deviceId.slice(0, 6)}`}</option>
                ))}
              </select>
            </div>
          )}
          {audioDevices.length > 0 && (
            <div>
              <label className="label">Microphone</label>
              <select value={selectedAudio} onChange={(e) => setSelectedAudio(e.target.value)} className="input">
                {audioDevices.map((d) => (
                  <option key={d.deviceId} value={d.deviceId}>{d.label || `Microphone ${d.deviceId.slice(0, 6)}`}</option>
                ))}
              </select>
            </div>
          )}
          {speakerDevices.length > 0 && (
            <div>
              <label className="label">Speaker</label>
              <select value={selectedSpeaker} onChange={(e) => setSelectedSpeaker(e.target.value)} className="input">
                {speakerDevices.map((d) => (
                  <option key={d.deviceId} value={d.deviceId}>{d.label || `Speaker ${d.deviceId.slice(0, 6)}`}</option>
                ))}
              </select>
            </div>
          )}

          <div className="flex gap-2 pt-2">
            <button onClick={requestPermissions} className="btn btn-secondary btn-sm flex items-center gap-1">
              <Settings className="w-3.5 h-3.5" />
              Test devices
            </button>
            <button onClick={() => { monitorMic(); toggleMicTest(); }} className="btn btn-secondary btn-sm">
              Test mic
            </button>
          </div>
        </div>
      </div>

      {cfg.lobby_enabled && cfg.waiting_room && (
        <div className="mt-6 p-3 rounded-lg bg-amber-50 border border-amber-200 flex items-start gap-2 text-sm">
          <Clock className="w-4 h-4 text-amber-600 mt-0.5" />
          <div>
            <p className="font-medium text-amber-900">Waiting room enabled</p>
            <p className="text-amber-700 text-xs mt-0.5">The host will let you in shortly after you join.</p>
          </div>
        </div>
      )}

      <div className="flex gap-3 mt-6">
        {onCancel && (
          <button onClick={onCancel} className="btn btn-secondary flex-1">
            Cancel
          </button>
        )}
        <button
          onClick={handleJoin}
          disabled={!name.trim()}
          className="btn btn-primary flex-1 flex items-center justify-center gap-2"
        >
          <Video className="w-4 h-4" />
          Join call
        </button>
      </div>
    </div>
  );
}

// ──────────────────────────────────────────────────────────────────────────────
//  3.  VideoChatOverlay
// ──────────────────────────────────────────────────────────────────────────────

function VideoChatOverlay({
  room,
  config,
  onClose,
  onJoin,
  defaultPosition
}) {
  const [minimized, setMinimized] = useState(false);
  const [position, setPosition] = useState(defaultPosition || { x: 24, y: 24 });
  const [size, setSize] = useState({ w: 360, h: 280 });
  const [dragging, setDragging] = useState(false);
  const [resizing, setResizing] = useState(false);
  const dragOffset = useRef({ x: 0, y: 0 });
  const wrapRef = useRef(null);

  useEffect(() => {
    function onMove(e) {
      if (dragging) {
        setPosition({
          x: Math.max(0, e.clientX - dragOffset.current.x),
          y: Math.max(0, e.clientY - dragOffset.current.y)
        });
      } else if (resizing) {
        setSize((s) => ({
          w: Math.max(280, e.clientX - position.x),
          h: Math.max(180, e.clientY - position.y)
        }));
      }
    }
    function onUp() {
      setDragging(false);
      setResizing(false);
    }
    if (dragging || resizing) {
      window.addEventListener('mousemove', onMove);
      window.addEventListener('mouseup', onUp);
      return () => {
        window.removeEventListener('mousemove', onMove);
        window.removeEventListener('mouseup', onUp);
      };
    }
  }, [dragging, resizing, position]);

  const onDragStart = (e) => {
    setDragging(true);
    const rect = wrapRef.current.getBoundingClientRect();
    dragOffset.current = { x: e.clientX - rect.left, y: e.clientY - rect.top };
  };

  const onResizeStart = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setResizing(true);
  };

  const togglePip = async () => {
    if (!wrapRef.current) return;
    if (document.pictureInPictureElement) {
      await document.exitPictureInPicture();
    } else if (document.pictureInPictureEnabled) {
      // Picture-in-picture requires a video element; gracefully fall back to floating window
    }
  };

  const meta = PROVIDER_META[room?.provider] || PROVIDER_META.jitsi;
  const iframeSrc = room?.embed_url || room?.room_url || '';

  if (minimized) {
    return (
      <button
        onClick={() => setMinimized(false)}
        style={{ right: position.x, bottom: position.y }}
        className="fixed z-40 bg-sky-500 hover:bg-sky-600 text-white rounded-full p-4 shadow-2xl flex items-center gap-2 transition"
      >
        <Video className="w-5 h-5" />
        <span className="text-sm font-medium">{room?.room_name?.slice(0, 16) || 'Call'}</span>
        <span className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse" />
      </button>
    );
  }

  return (
    <div
      ref={wrapRef}
      style={{
        left: position.x,
        top: position.y,
        width: size.w,
        height: size.h
      }}
      className="fixed z-40 bg-slate-900 rounded-xl shadow-2xl border border-slate-700 overflow-hidden flex flex-col"
    >
      <div
        onMouseDown={onDragStart}
        className="flex items-center justify-between px-3 py-2 bg-slate-800 cursor-move select-none"
      >
        <div className="flex items-center gap-2 text-white min-w-0">
          <GripVertical className="w-3.5 h-3.5 text-slate-400" />
          <span className="text-xs">{meta.icon}</span>
          <span className="text-xs font-medium truncate">{room?.room_name || 'Video call'}</span>
          <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-pulse flex-shrink-0" />
        </div>
        <div className="flex items-center gap-0.5">
          <button onClick={togglePip} className="p-1 hover:bg-slate-700 rounded text-slate-300" title="Picture-in-picture">
            <PictureInPicture2 className="w-3.5 h-3.5" />
          </button>
          <button onClick={() => setMinimized(true)} className="p-1 hover:bg-slate-700 rounded text-slate-300" title="Minimize">
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
          <button onClick={onClose} className="p-1 hover:bg-rose-500/20 hover:text-rose-400 rounded text-slate-300" title="Close">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <div className="relative flex-1 bg-slate-950">
        <iframe
          src={iframeSrc}
          allow="camera; microphone; display-capture; autoplay"
          className="w-full h-full border-0"
          title="Video call"
        />
        {onJoin && (
          <div className="absolute inset-0 flex items-center justify-center bg-slate-950/80">
            <button onClick={onJoin} className="btn btn-primary flex items-center gap-2">
              <Video className="w-4 h-4" />
              Join call
            </button>
          </div>
        )}
      </div>

      <div
        onMouseDown={onResizeStart}
        className="absolute bottom-0 right-0 w-4 h-4 cursor-se-resize"
        title="Resize"
      >
        <div className="absolute bottom-1 right-1 w-2 h-2 border-r-2 border-b-2 border-slate-500" />
      </div>
    </div>
  );
}

// ──────────────────────────────────────────────────────────────────────────────
//  4.  RoomScheduler
// ──────────────────────────────────────────────────────────────────────────────

function RoomScheduler({
  pageId,
  config,
  onScheduled,
  onCancel
}) {
  const [title, setTitle] = useState('');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [time, setTime] = useState('10:00');
  const [duration, setDuration] = useState(60);
  const [attendees, setAttendees] = useState(['']);
  const [provider, setProvider] = useState('jitsi');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [result, setResult] = useState(null);

  const cfg = { ...DEFAULT_WIDGET_CONFIG, ...(config || {}) };

  const addAttendee = () => setAttendees((a) => [...a, '']);
  const updateAttendee = (i, val) => setAttendees((arr) => arr.map((x, idx) => (idx === i ? val : x)));
  const removeAttendee = (i) => setAttendees((arr) => arr.filter((_, idx) => idx !== i));

  const handleSchedule = async () => {
    setError(null);
    if (!title.trim()) {
      setError('Please enter a meeting title');
      return;
    }
    setLoading(true);
    const scheduledAt = new Date(`${date}T${time}:00`).toISOString();
    try {
      const res = await fetch('/api/video/rooms/schedule', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${localStorage.getItem('admin_token') || ''}` },
        body: JSON.stringify({
          page_id: pageId,
          title: title.trim(),
          scheduled_at: scheduledAt,
          duration_minutes: duration,
          max_participants: 10,
          provider: provider,
          attendee_emails: attendees.filter(Boolean)
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to schedule');
      setResult(data.room);
      onScheduled?.(data.room);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  if (result) {
    return (
      <div className="card p-6 max-w-2xl mx-auto text-center">
        <div className="w-14 h-14 mx-auto mb-3 rounded-full bg-emerald-100 flex items-center justify-center">
          <Check className="w-7 h-7 text-emerald-600" />
        </div>
        <h2 className="text-xl font-bold text-gray-900">Call scheduled!</h2>
        <p className="text-sm text-gray-500 mt-1">"{result.room_name}" is ready to be used.</p>
        <div className="mt-6 p-4 bg-gray-50 rounded-xl text-left space-y-2 text-sm">
          <Row label="Title" value={title} />
          <Row label="Date" value={new Date(date).toLocaleDateString()} />
          <Row label="Time" value={time} />
          <Row label="Duration" value={`${duration} minutes`} />
          <Row label="Provider" value={PROVIDER_META[provider]?.label || provider} />
          <Row label="Join URL" value={result.room_url} mono />
        </div>
        <div className="flex gap-2 mt-6">
          <button onClick={() => setResult(null)} className="btn btn-secondary flex-1">
            Schedule another
          </button>
          <a
            href={result.room_url}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-primary flex-1 flex items-center justify-center gap-2"
          >
            <ArrowUpRight className="w-4 h-4" />
            Open call
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="card p-6 max-w-2xl mx-auto">
      <div className="flex items-center gap-3 mb-6">
        <div className="w-12 h-12 rounded-full bg-sky-50 flex items-center justify-center">
          <Calendar className="w-6 h-6 text-sky-600" />
        </div>
        <div>
          <h2 className="text-lg font-bold text-gray-900">Schedule a video call</h2>
          <p className="text-sm text-gray-500">Create a link you can share with participants.</p>
        </div>
      </div>

      <div className="space-y-4">
        <div>
          <label className="label">Meeting title</label>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="input"
            placeholder="Discovery call with Acme Corp"
          />
        </div>

        <div className="grid grid-cols-3 gap-3">
          <div className="col-span-2">
            <label className="label">Date</label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="input"
              min={new Date().toISOString().slice(0, 10)}
            />
          </div>
          <div>
            <label className="label">Time</label>
            <input
              type="time"
              value={time}
              onChange={(e) => setTime(e.target.value)}
              className="input"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label">Duration (minutes)</label>
            <select value={duration} onChange={(e) => setDuration(Number(e.target.value))} className="input">
              <option value={15}>15 min</option>
              <option value={30}>30 min</option>
              <option value={45}>45 min</option>
              <option value={60}>1 hour</option>
              <option value={90}>1.5 hours</option>
              <option value={120}>2 hours</option>
            </select>
          </div>
          <div>
            <label className="label">Provider</label>
            <select value={provider} onChange={(e) => setProvider(e.target.value)} className="input">
              <option value="jitsi">Jitsi Meet</option>
              <option value="whereby">Whereby</option>
            </select>
          </div>
        </div>

        <div>
          <label className="label">Participant emails</label>
          <div className="space-y-2">
            {attendees.map((email, i) => (
              <div key={i} className="flex gap-2">
                <div className="flex-1 relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => updateAttendee(i, e.target.value)}
                    className="input pl-9"
                    placeholder="participant@example.com"
                  />
                </div>
                {attendees.length > 1 && (
                  <button onClick={() => removeAttendee(i)} className="btn btn-secondary px-3">
                    <X className="w-4 h-4 text-rose-500" />
                  </button>
                )}
              </div>
            ))}
            <button onClick={addAttendee} className="btn btn-ghost btn-sm flex items-center gap-1">
              <Plus className="w-3.5 h-3.5" />
              Add another
            </button>
          </div>
        </div>

        {error && (
          <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-sm text-rose-700 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
            {error}
          </div>
        )}

        <div className="flex gap-3 pt-2">
          {onCancel && (
            <button onClick={onCancel} className="btn btn-secondary flex-1">Cancel</button>
          )}
          <button
            onClick={handleSchedule}
            disabled={loading || !title.trim()}
            className="btn btn-primary flex-1 flex items-center justify-center gap-2"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
            Create room
          </button>
        </div>
      </div>
    </div>
  );
}

function Row({ label, value, mono }) {
  return (
    <div className="flex justify-between gap-3">
      <span className="text-gray-500">{label}</span>
      <span className={classNames('font-medium text-gray-900 text-right break-all', mono && 'font-mono text-xs')}>
        {value}
      </span>
    </div>
  );
}

// ──────────────────────────────────────────────────────────────────────────────
//  5.  RecordingList
// ──────────────────────────────────────────────────────────────────────────────

function RecordingList({
  recordings = [],
  onDownload,
  onShare,
  onDelete,
  onUpload,
  allowUpload = false
}) {
  const [active, setActive] = useState(recordings[0] || null);
  const [filter, setFilter] = useState('all');
  const [shareUrl, setShareUrl] = useState('');

  useEffect(() => {
    if (!active && recordings[0]) setActive(recordings[0]);
  }, [recordings, active]);

  const filtered = useMemo(() => {
    if (filter === 'all') return recordings;
    return recordings.filter((r) => r.recording_provider === filter);
  }, [recordings, filter]);

  const generateShare = () => {
    if (!active) return;
    const token = Math.random().toString(36).slice(2, 12);
    const url = `${window.location.origin}/recordings/${active.id}?token=${token}`;
    setShareUrl(url);
    onShare?.(active, url);
  };

  return (
    <div className="card p-5">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="font-semibold text-gray-900">Recordings</h3>
          <p className="text-sm text-gray-500">{recordings.length} recording{recordings.length === 1 ? '' : 's'}</p>
        </div>
        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4 text-gray-400" />
          <select value={filter} onChange={(e) => setFilter(e.target.value)} className="input input-sm py-1">
            <option value="all">All sources</option>
            <option value="jitsi">Jitsi</option>
            <option value="whereby">Whereby</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_280px] gap-5">
        <div>
          {active ? (
            <div className="rounded-xl overflow-hidden border border-gray-200 bg-black">
              <video
                src={active.recording_url}
                controls
                className="w-full aspect-video bg-black"
                poster={active.thumbnail_url}
              />
              <div className="bg-white p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-medium text-sm text-gray-900 truncate">
                    {active.title || `Recording ${active.id.slice(0, 8)}`}
                  </p>
                  <p className="text-xs text-gray-500 mt-0.5 flex items-center gap-2">
                    <span>{formatDateTime(active.created_at)}</span>
                    <span className="w-1 h-1 rounded-full bg-gray-300" />
                    <span>{formatDuration(active.duration_seconds)}</span>
                    {active.size_bytes > 0 && (
                      <>
                        <span className="w-1 h-1 rounded-full bg-gray-300" />
                        <span>{(active.size_bytes / (1024 * 1024)).toFixed(1)} MB</span>
                      </>
                    )}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button onClick={() => onDownload?.(active)} className="btn btn-secondary btn-sm flex items-center gap-1.5">
                    <Download className="w-3.5 h-3.5" />
                    Download
                  </button>
                  <button onClick={generateShare} className="btn btn-secondary btn-sm flex items-center gap-1.5">
                    <Share2 className="w-3.5 h-3.5" />
                    Share
                  </button>
                  {onDelete && (
                    <button onClick={() => onDelete?.(active)} className="btn btn-secondary btn-sm text-rose-600 hover:bg-rose-50 flex items-center gap-1.5">
                      <Trash2 className="w-3.5 h-3.5" />
                      Delete
                    </button>
                  )}
                </div>
              </div>
              {shareUrl && (
                <div className="bg-gray-50 border-t border-gray-100 px-3 py-2 flex items-center gap-2 text-xs">
                  <input readOnly className="input font-mono text-xs flex-1" value={shareUrl} />
                  <button
                    onClick={() => navigator.clipboard?.writeText(shareUrl)}
                    className="btn btn-secondary btn-sm flex items-center gap-1"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    Copy
                  </button>
                  <button onClick={() => setShareUrl('')} className="btn btn-secondary btn-sm">
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="border border-dashed border-gray-200 rounded-xl p-12 text-center">
              <Video className="w-12 h-12 mx-auto mb-3 text-gray-300" />
              <p className="text-sm text-gray-500">
                {recordings.length === 0 ? 'No recordings yet' : 'Select a recording to play'}
              </p>
              <p className="text-xs text-gray-400 mt-1">
                Recordings will appear here automatically once your meeting ends.
              </p>
            </div>
          )}
        </div>

        <div className="space-y-2 max-h-[460px] overflow-y-auto pr-1">
          {filtered.length === 0 && (
            <p className="text-sm text-gray-400 text-center py-8">
              {recordings.length === 0 ? 'No recordings yet' : 'No recordings match filter'}
            </p>
          )}
          {filtered.map((r) => (
            <button
              key={r.id}
              onClick={() => setActive(r)}
              className={classNames(
                'w-full text-left p-3 rounded-xl border transition group',
                active?.id === r.id
                  ? 'border-brand-500 bg-brand-50'
                  : 'border-gray-200 hover:border-brand-200 hover:bg-gray-50'
              )}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <p className="font-medium text-sm truncate text-gray-900">
                    {r.title || `Recording ${r.id.slice(0, 8)}`}
                  </p>
                  <p className="text-xs text-gray-500 mt-0.5">
                    {formatDateTime(r.created_at)} · {formatDuration(r.duration_seconds)}
                  </p>
                </div>
                <Play className={classNames(
                  'w-4 h-4 flex-shrink-0 transition',
                  active?.id === r.id ? 'text-brand-600' : 'text-gray-300 group-hover:text-brand-400'
                )} />
              </div>
            </button>
          ))}
        </div>
      </div>

      {allowUpload && onUpload && (
        <div className="mt-4 pt-4 border-t border-gray-100">
          <button onClick={onUpload} className="btn btn-secondary w-full flex items-center justify-center gap-1.5">
            <Plus className="w-4 h-4" />
            Upload recording
          </button>
        </div>
      )}
    </div>
  );
}

// ──────────────────────────────────────────────────────────────────────────────
//  6.  VideoCallHistory
// ──────────────────────────────────────────────────────────────────────────────

function VideoCallHistory({
  history = [],
  onJoinAgain,
  onViewRecordings,
  onExport,
  pageSize = 20
}) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sortBy, setSortBy] = useState('newest');

  const filtered = useMemo(() => {
    let rows = history;
    if (search.trim()) {
      const q = search.toLowerCase();
      rows = rows.filter((r) =>
        (r.room_name || '').toLowerCase().includes(q) ||
        (r.title || '').toLowerCase().includes(q) ||
        (r.participants || []).some((p) => (p.name || '').toLowerCase().includes(q))
      );
    }
    if (statusFilter !== 'all') {
      rows = rows.filter((r) => r.status === statusFilter);
    }
    rows = [...rows];
    if (sortBy === 'newest') rows.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    else if (sortBy === 'oldest') rows.sort((a, b) => new Date(a.created_at) - new Date(b.created_at));
    else if (sortBy === 'longest') rows.sort((a, b) => (b.duration_seconds || 0) - (a.duration_seconds || 0));
    return rows.slice(0, pageSize);
  }, [history, search, statusFilter, sortBy, pageSize]);

  const stats = useMemo(() => {
    const total = history.length;
    const totalDuration = history.reduce((s, r) => s + (r.duration_seconds || 0), 0);
    const recorded = history.filter((r) => r.recording_url).length;
    const active = history.filter((r) => r.status === 'active').length;
    return { total, totalDuration, recorded, active };
  }, [history]);

  return (
    <div className="space-y-4">
      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <StatCard icon="📊" label="Total calls" value={stats.total} color="brand" />
        <StatCard icon="⏱️" label="Total time" value={formatDuration(stats.totalDuration)} color="emerald" />
        <StatCard icon="🎬" label="Recorded" value={stats.recorded} color="sky" />
        <StatCard icon="🔴" label="Live now" value={stats.active} color="rose" />
      </div>

      {/* Filters */}
      <div className="card p-4">
        <div className="flex flex-wrap items-center gap-3">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by room, title, or participant…"
            className="input flex-1 min-w-[200px]"
          />
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="input">
            <option value="all">All statuses</option>
            <option value="active">Active</option>
            <option value="ended">Ended</option>
            <option value="waiting">Scheduled</option>
          </select>
          <select value={sortBy} onChange={(e) => setSortBy(e.target.value)} className="input">
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
            <option value="longest">Longest first</option>
          </select>
          {onExport && (
            <button onClick={onExport} className="btn btn-secondary flex items-center gap-1.5">
              <Download className="w-4 h-4" />
              Export
            </button>
          )}
        </div>
      </div>

      {/* List */}
      <div className="card overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-12 text-center">
            <Video className="w-12 h-12 mx-auto mb-3 text-gray-300" />
            <p className="text-sm text-gray-500">No calls match your filters.</p>
          </div>
        ) : (
          <div className="divide-y divide-gray-100">
            {filtered.map((r) => (
              <CallHistoryRow
                key={r.id}
                call={r}
                onJoinAgain={onJoinAgain}
                onViewRecordings={onViewRecordings}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function StatCard({ icon, label, value, color }) {
  return (
    <div className="card p-4">
      <div className="flex items-center gap-3">
        <div className={classNames(
          'w-10 h-10 rounded-lg flex items-center justify-center text-lg',
          color === 'brand' && 'bg-brand-50 text-brand-600',
          color === 'emerald' && 'bg-emerald-50 text-emerald-600',
          color === 'sky' && 'bg-sky-50 text-sky-600',
          color === 'rose' && 'bg-rose-50 text-rose-600'
        )}>
          {icon}
        </div>
        <div>
          <p className="text-xs text-gray-500">{label}</p>
          <p className="text-lg font-semibold text-gray-900">{value}</p>
        </div>
      </div>
    </div>
  );
}

function CallHistoryRow({ call, onJoinAgain, onViewRecordings }) {
  const meta = PROVIDER_META[call.provider] || PROVIDER_META.jitsi;
  const isActive = call.status === 'active';
  const isScheduled = call.status === 'waiting';

  return (
    <div className="flex items-center gap-4 px-4 py-3 hover:bg-gray-50 transition">
      <div className="w-10 h-10 rounded-lg bg-gray-100 flex items-center justify-center text-lg flex-shrink-0">
        {meta.icon}
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <p className="font-medium text-gray-900 truncate">{call.room_name || call.title || 'Untitled call'}</p>
          {call.recording_url && (
            <span className="badge badge-rose text-[10px]">REC</span>
          )}
          {isActive && (
            <span className="badge badge-emerald text-[10px] flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              Live
            </span>
          )}
          {isScheduled && (
            <span className="badge badge-sky text-[10px]">Scheduled</span>
          )}
        </div>
        <div className="flex items-center gap-3 text-xs text-gray-500 mt-0.5 flex-wrap">
          <span>{formatDateTime(call.started_at || call.created_at)}</span>
          {call.duration_seconds ? (
            <>
              <span className="w-1 h-1 rounded-full bg-gray-300" />
              <span>{formatDuration(call.duration_seconds)}</span>
            </>
          ) : null}
          <span className="w-1 h-1 rounded-full bg-gray-300" />
          <span className="flex items-center gap-1">
            <Users className="w-3 h-3" />
            {call.current_participants || (call.participants || []).length || 0}
          </span>
          <span className="w-1 h-1 rounded-full bg-gray-300" />
          <span>{meta.label}</span>
        </div>
      </div>

      <div className="flex items-center gap-2 flex-shrink-0">
        {call.recording_url && onViewRecordings && (
          <button onClick={() => onViewRecordings?.(call)} className="btn btn-secondary btn-sm flex items-center gap-1.5">
            <Play className="w-3.5 h-3.5" />
            Recordings
          </button>
        )}
        {isActive && onJoinAgain && (
          <button onClick={() => onJoinAgain?.(call)} className="btn btn-primary btn-sm flex items-center gap-1.5">
            <Video className="w-3.5 h-3.5" />
            Join
          </button>
        )}
        {!isActive && onJoinAgain && (
          <button onClick={() => onJoinAgain?.(call)} className="btn btn-secondary btn-sm flex items-center gap-1.5">
            <RotateCcw className="w-3.5 h-3.5" />
            Rejoin
          </button>
        )}
      </div>
    </div>
  );
}

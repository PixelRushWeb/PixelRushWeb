import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Hash,
  Lock,
  MessageSquarePlus,
  Plus,
  Send,
  Users,
  X,
} from 'lucide-react';
import type {
  ChatMessage,
  ChatRoomSummary,
  ChatTag,
  DmThreadSummary,
  PublicUser,
  UserRole,
} from '../types';
import { PFP_COLORS, PFP_ICONS, formatRemainingDuration, isMuteActive } from '../utils/pixelrushLogic';
import { AvatarBadge } from './AvatarBadge';
import { SocialBar } from './SocialBar';

interface OnlineUser {
  id: string;
  username: string;
  role: UserRole;
  vip: boolean;
  pfpIcon: string;
  pfpColor: string;
  activeTag: ChatTag | null;
}

interface ChatViewProps {
  user: PublicUser | null;
  token: string | null;
  tags: ChatTag[];
  onTagsUpdated: (tags: ChatTag[]) => void;
  onUserUpdated: (user: PublicUser) => void;
  onOpenAuth: () => void;
}

export function ChatView({
  user,
  token,
  tags,
  onTagsUpdated,
  onUserUpdated,
  onOpenAuth,
}: ChatViewProps) {
  const wsRef = useRef<WebSocket | null>(null);
  const feedRef = useRef<HTMLDivElement>(null);

  const [rooms, setRooms] = useState<ChatRoomSummary[]>([]);
  const [dmThreads, setDmThreads] = useState<DmThreadSummary[]>([]);
  const [onlineUsers, setOnlineUsers] = useState<OnlineUser[]>([]);
  const [connected, setConnected] = useState(false);

  const [activeTarget, setActiveTarget] = useState<
    | { kind: 'room'; id: string }
    | { kind: 'dm'; threadKey: string; peerUsername: string }
  >({ kind: 'room', id: 'general' });

  const [messagesByRoom, setMessagesByRoom] = useState<Record<string, ChatMessage[]>>({});
  const [messagesByDm, setMessagesByDm] = useState<Record<string, ChatMessage[]>>({});

  const [draft, setDraft] = useState('');
  const [chatError, setChatError] = useState('');

  // Locked room join prompt
  const [lockedRoom, setLockedRoom] = useState<ChatRoomSummary | null>(null);
  const [joinPassword, setJoinPassword] = useState('');
  const [joinError, setJoinError] = useState('');

  // Create room inline form
  const [showCreateRoom, setShowCreateRoom] = useState(false);
  const [newRoomName, setNewRoomName] = useState('');
  const [newRoomDesc, setNewRoomDesc] = useState('');
  const [newRoomPassword, setNewRoomPassword] = useState('');
  const [createError, setCreateError] = useState('');

  // New DM inline form
  const [showNewDm, setShowNewDm] = useState(false);
  const [dmUsernameInput, setDmUsernameInput] = useState('');
  const [dmError, setDmError] = useState('');

  // Profile / PFP & tag quick drawer
  const [showProfilePopover, setShowProfilePopover] = useState(false);

  // Connect WebSocket once authenticated
  useEffect(() => {
    if (!token || !user) return;
    let disposed = false;
    let reconnectTimer: number | null = null;

    const connect = () => {
      if (disposed) return;
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const ws = new WebSocket(`${protocol}//${window.location.host}/ws`);
      wsRef.current = ws;

      ws.addEventListener('open', () => {
        ws.send(JSON.stringify({ type: 'auth', token }));
      });

      ws.addEventListener('message', (event) => {
        try {
          const data = JSON.parse(String(event.data));
          if (data.type === 'auth:ok') {
            setConnected(true);
            if (Array.isArray(data.rooms)) setRooms(data.rooms);
            if (Array.isArray(data.tags)) onTagsUpdated(data.tags);
            if (Array.isArray(data.onlineUsers)) setOnlineUsers(data.onlineUsers);
            if (Array.isArray(data.dmThreads)) setDmThreads(data.dmThreads);
            if (data.user) onUserUpdated(data.user);
          } else if (data.type === 'presence:update') {
            if (Array.isArray(data.onlineUsers)) setOnlineUsers(data.onlineUsers);
          } else if (data.type === 'tags:update') {
            if (Array.isArray(data.tags)) onTagsUpdated(data.tags);
          } else if (data.type === 'user:update' && data.user) {
            onUserUpdated(data.user);
          } else if (data.type === 'room:created' && data.room) {
            setRooms((prev) =>
              prev.some((r) => r.id === data.room.id) ? prev : [...prev, data.room],
            );
          } else if (data.type === 'room:cleared' && data.roomId) {
            setMessagesByRoom((prev) => ({ ...prev, [data.roomId]: [] }));
          } else if (data.type === 'room:deleted' && data.roomId) {
            setRooms((prev) => prev.filter((r) => r.id !== data.roomId));
            setActiveTarget((prev) =>
              prev.kind === 'room' && prev.id === data.roomId
                ? { kind: 'room', id: 'general' }
                : prev,
            );
          } else if (data.type === 'chat:message' && data.roomId && data.message) {
            const incoming: ChatMessage = data.message;
            setMessagesByRoom((prev) => {
              const list = prev[data.roomId] ?? [];
              if (list.some((m) => m.id === incoming.id)) return prev;
              return { ...prev, [data.roomId]: [...list, incoming] };
            });
          } else if (data.type === 'dm:message' && data.threadKey && data.message) {
            const incoming: ChatMessage = data.message;
            setMessagesByDm((prev) => {
              const list = prev[data.threadKey] ?? [];
              if (list.some((m) => m.id === incoming.id)) return prev;
              return { ...prev, [data.threadKey]: [...list, incoming] };
            });
            setDmThreads((prev) => {
              const peerName = String(data.peerUsername || '');
              const exists = prev.find((t) => t.threadKey === data.threadKey);
              if (exists) {
                return [
                  { ...exists, lastMessage: incoming },
                  ...prev.filter((t) => t.threadKey !== data.threadKey),
                ];
              }
              return [
                {
                  threadKey: data.threadKey,
                  peerUsername: peerName,
                  peerUser: {
                    id: incoming.author.id,
                    username: peerName,
                    pfpIcon: incoming.author.pfpIcon,
                    pfpColor: incoming.author.pfpColor,
                    role: incoming.author.role,
                    vip: incoming.author.vip,
                    activeTag: incoming.author.activeTag,
                  },
                  lastMessage: incoming,
                },
                ...prev,
              ];
            });
          } else if (data.type === 'room:error' && data.error) {
            setChatError(String(data.error));
          }
        } catch {
          // ignore malformed messages
        }
      });

      ws.addEventListener('close', () => {
        setConnected(false);
        if (!disposed) {
          reconnectTimer = window.setTimeout(connect, 2200);
        }
      });
    };

    connect();
    return () => {
      disposed = true;
      if (reconnectTimer) clearTimeout(reconnectTimer);
      wsRef.current?.close();
    };
  }, [token, user?.id]);

  // Load messages when selecting #general initially
  useEffect(() => {
    if (!token || activeTarget.kind !== 'room') return;
    const roomId = activeTarget.id;
    let active = true;
    async function fetchRoom() {
      try {
        const res = await fetch(`/api/chat/rooms/${roomId}/join`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({}),
        });
        if (!res.ok) return;
        const data = await res.json();
        if (!active) return;
        if (Array.isArray(data.messages)) {
          setMessagesByRoom((prev) => ({ ...prev, [roomId]: data.messages }));
        }
        if (data.room) {
          setRooms((prev) => prev.map((r) => (r.id === data.room.id ? data.room : r)));
        }
      } catch {
        // ignore
      }
    }
    fetchRoom();
    return () => {
      active = false;
    };
  }, [token, activeTarget.kind === 'room' ? activeTarget.id : '']);

  const currentMessages = useMemo(() => {
    if (activeTarget.kind === 'room') return messagesByRoom[activeTarget.id] ?? [];
    return messagesByDm[activeTarget.threadKey] ?? [];
  }, [activeTarget, messagesByRoom, messagesByDm]);

  useEffect(() => {
    if (feedRef.current) {
      feedRef.current.scrollTop = feedRef.current.scrollHeight;
    }
  }, [currentMessages.length]);

  const activeRoom =
    activeTarget.kind === 'room' ? rooms.find((r) => r.id === activeTarget.id) ?? null : null;

  const handleSelectRoom = async (room: ChatRoomSummary) => {
    setChatError('');
    if (!token) return;
    if (room.hasPassword && !room.joined && user?.role !== 'owner') {
      setLockedRoom(room);
      setJoinPassword('');
      setJoinError('');
      return;
    }
    setActiveTarget({ kind: 'room', id: room.id });
  };

  const handleJoinLockedRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!lockedRoom || !token) return;
    setJoinError('');
    try {
      const res = await fetch(`/api/chat/rooms/${lockedRoom.id}/join`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ password: joinPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        setJoinError(data?.error || 'Could not join group chat.');
        return;
      }
      setRooms((prev) => prev.map((r) => (r.id === data.room.id ? data.room : r)));
      setMessagesByRoom((prev) => ({ ...prev, [data.room.id]: data.messages || [] }));
      setActiveTarget({ kind: 'room', id: data.room.id });
      setLockedRoom(null);
      setJoinPassword('');
    } catch {
      setJoinError('Server error while joining room.');
    }
  };

  const handleCreateRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setCreateError('');
    try {
      const res = await fetch('/api/chat/rooms', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: newRoomName,
          description: newRoomDesc,
          password: newRoomPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setCreateError(data?.error || 'Could not create group chat.');
        return;
      }
      setRooms((prev) =>
        prev.some((r) => r.id === data.room.id) ? prev : [...prev, data.room],
      );
      setMessagesByRoom((prev) => ({ ...prev, [data.room.id]: [] }));
      setActiveTarget({ kind: 'room', id: data.room.id });
      setNewRoomName('');
      setNewRoomDesc('');
      setNewRoomPassword('');
      setShowCreateRoom(false);
    } catch {
      setCreateError('Server error creating room.');
    }
  };

  const openDmWith = async (targetUsername: string) => {
    if (!token) return;
    setDmError('');
    setChatError('');
    try {
      const res = await fetch(`/api/chat/dm/${encodeURIComponent(targetUsername.trim())}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) {
        setDmError(data?.error || 'Could not open DM.');
        return;
      }
      setMessagesByDm((prev) => ({ ...prev, [data.threadKey]: data.messages || [] }));
      setDmThreads((prev) =>
        prev.some((t) => t.threadKey === data.threadKey)
          ? prev
          : [
              {
                threadKey: data.threadKey,
                peerUsername: data.peerUser.username,
                peerUser: data.peerUser,
              },
              ...prev,
            ],
      );
      setActiveTarget({
        kind: 'dm',
        threadKey: data.threadKey,
        peerUsername: data.peerUser.username,
      });
      setDmUsernameInput('');
      setShowNewDm(false);
    } catch {
      setDmError('Could not load direct messages.');
    }
  };

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    setChatError('');
    const content = draft.trim();
    if (!content || !wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) return;
    if (activeTarget.kind === 'room') {
      wsRef.current.send(
        JSON.stringify({ type: 'chat:send', roomId: activeTarget.id, content }),
      );
    } else {
      wsRef.current.send(
        JSON.stringify({ type: 'dm:send', toUsername: activeTarget.peerUsername, content }),
      );
    }
    setDraft('');
  };

  const updateProfile = async (patch: {
    pfpIcon?: string;
    pfpColor?: string;
    activeTagId?: string | null;
  }) => {
    if (!token) return;
    try {
      const res = await fetch('/api/profile', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(patch),
      });
      const data = await res.json();
      if (res.ok && data.user) onUserUpdated(data.user);
    } catch {
      // ignore
    }
  };

  if (!user) {
    return (
      <section className="mx-auto max-w-2xl px-4 py-16 text-center">
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-10">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--bg-elevated)] text-[var(--accent-primary)]">
            <MessageSquarePlus className="h-7 w-7" aria-hidden="true" />
          </div>
          <h1 className="mt-4 font-display text-3xl font-extrabold text-[var(--text-primary)]">
            PixelRush Chat
          </h1>
          <p className="mt-2 text-sm text-[var(--text-secondary)]">
            Sign up with a username to join public channels, create password-locked group chats, DM friends, and show off your custom PFP and tags.
          </p>
          <button
            type="button"
            onClick={onOpenAuth}
            className="pr-glow-btn mt-6 rounded-lg px-6 py-2.5 text-sm font-semibold cursor-pointer"
          >
            Sign in / Sign up
          </button>
        </div>
      </section>
    );
  }

  const assignedTags = tags.filter((t) => user.assignedTagIds.includes(t.id));

  return (
    <section className="mx-auto max-w-[1400px] px-3 sm:px-6 py-4 sm:py-6">
      {user && token && <SocialBar user={user} token={token} onStartDm={openDmWith} />}
      <div className="grid h-[calc(100vh-120px)] min-h-[560px] grid-cols-1 overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] md:grid-cols-12">
        {/* Left Sidebar: Rooms, DMs, User PFP bar */}
        <aside className="flex flex-col border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)]/70 md:col-span-3 md:border-b-0 md:border-r">
          <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-4 py-3">
            <h1 className="font-display text-base font-bold text-[var(--text-primary)]">
              Channels &amp; DMs
            </h1>
            <span className="text-xs font-mono text-[var(--text-muted)]">
              {connected ? 'Live' : 'Connecting'}
            </span>
          </div>

          <div className="flex-1 overflow-y-auto p-3 space-y-5">
            {/* Group Chats */}
            <div>
              <div className="flex items-center justify-between px-1 mb-2">
                <span className="text-xs font-semibold text-[var(--text-muted)]">
                  Group Chats
                </span>
                <button
                  type="button"
                  onClick={() => setShowCreateRoom((s) => !s)}
                  aria-label="Create group chat"
                  className="rounded p-1 text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>

              {showCreateRoom && (
                <form
                  onSubmit={handleCreateRoom}
                  className="mb-3 space-y-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3"
                >
                  <input
                    type="text"
                    value={newRoomName}
                    onChange={(e) => setNewRoomName(e.target.value)}
                    placeholder="Group name (e.g. squad-room)"
                    className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-xs text-[var(--text-primary)]"
                  />
                  <input
                    type="text"
                    value={newRoomDesc}
                    onChange={(e) => setNewRoomDesc(e.target.value)}
                    placeholder="Topic (optional)"
                    className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-xs text-[var(--text-primary)]"
                  />
                  <input
                    type="password"
                    value={newRoomPassword}
                    onChange={(e) => setNewRoomPassword(e.target.value)}
                    placeholder="Room password (optional)"
                    className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-xs text-[var(--text-primary)]"
                  />
                  {createError && (
                    <p className="text-xs text-rose-400" role="alert">
                      {createError}
                    </p>
                  )}
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setShowCreateRoom(false)}
                      className="text-xs text-[var(--text-muted)] cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="pr-glow-btn rounded-md px-3 py-1 text-xs font-semibold cursor-pointer"
                    >
                      Create
                    </button>
                  </div>
                </form>
              )}

              <div className="space-y-1">
                {rooms.map((room) => {
                  const selected = activeTarget.kind === 'room' && activeTarget.id === room.id;
                  return (
                    <button
                      key={room.id}
                      type="button"
                      onClick={() => handleSelectRoom(room)}
                      className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-sm transition-colors cursor-pointer ${
                        selected
                          ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] font-semibold'
                          : 'text-[var(--text-secondary)] hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <Hash className="h-4 w-4 shrink-0 text-[var(--accent-primary)]" aria-hidden="true" />
                        <span className="truncate">{room.name}</span>
                      </span>
                      {room.hasPassword && (
                        <Lock
                          className="h-3.5 w-3.5 shrink-0 text-[var(--accent-secondary)]"
                          aria-label="Password protected"
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Direct Messages */}
            <div>
              <div className="flex items-center justify-between px-1 mb-2">
                <span className="text-xs font-semibold text-[var(--text-muted)]">
                  Direct Messages
                </span>
                <button
                  type="button"
                  onClick={() => setShowNewDm((s) => !s)}
                  aria-label="Start new direct message"
                  className="rounded p-1 text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>

              {showNewDm && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    openDmWith(dmUsernameInput);
                  }}
                  className="mb-3 space-y-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3"
                >
                  <input
                    type="text"
                    value={dmUsernameInput}
                    onChange={(e) => setDmUsernameInput(e.target.value)}
                    placeholder="Exact username to DM"
                    className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-xs text-[var(--text-primary)]"
                  />
                  {dmError && (
                    <p className="text-xs text-rose-400" role="alert">
                      {dmError}
                    </p>
                  )}
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setShowNewDm(false)}
                      className="text-xs text-[var(--text-muted)] cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="pr-glow-btn rounded-md px-3 py-1 text-xs font-semibold cursor-pointer"
                    >
                      Open DM
                    </button>
                  </div>
                </form>
              )}

              <div className="space-y-1">
                {dmThreads.length === 0 ? (
                  <p className="px-2 text-xs text-[var(--text-muted)]">
                    Click + to DM a player by username.
                  </p>
                ) : (
                  dmThreads.map((t) => {
                    const selected =
                      activeTarget.kind === 'dm' && activeTarget.threadKey === t.threadKey;
                    return (
                      <button
                        key={t.threadKey}
                        type="button"
                        onClick={() => openDmWith(t.peerUsername)}
                        className={`flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-left text-sm cursor-pointer ${
                          selected
                            ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] font-semibold'
                            : 'text-[var(--text-secondary)] hover:bg-[var(--bg-surface)]'
                        }`}
                      >
                        <AvatarBadge
                          icon={t.peerUser.pfpIcon}
                          color={t.peerUser.pfpColor}
                          size="sm"
                        />
                        <span className="truncate">{t.peerUsername}</span>
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          </div>

          {/* Clickable User PFP & Tag Selector */}
          <div className="relative border-t border-[var(--border-subtle)] p-3">
            <button
              type="button"
              onClick={() => setShowProfilePopover((s) => !s)}
              aria-label="Edit chat PFP icon and active tag"
              className="flex w-full items-center gap-2.5 rounded-lg p-1.5 hover:bg-[var(--bg-elevated)] text-left cursor-pointer"
            >
              <AvatarBadge icon={user.pfpIcon} color={user.pfpColor} size="md" />
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-bold text-[var(--text-primary)]">
                  {user.username}
                </div>
                <div className="truncate text-xs text-[var(--text-muted)]">
                  {tags.find((t) => t.id === user.activeTagId)?.name || 'Click to pick PFP & tag'}
                </div>
              </div>
            </button>

            {showProfilePopover && (
              <div className="absolute bottom-full left-3 right-3 z-20 mb-2 space-y-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 shadow-2xl">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[var(--text-primary)]">
                    PFP &amp; Chat Tag
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowProfilePopover(false)}
                    aria-label="Close profile menu"
                    className="text-[var(--text-muted)] hover:text-white cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {PFP_ICONS.map((ic) => (
                    <button
                      key={ic.id}
                      type="button"
                      onClick={() => updateProfile({ pfpIcon: ic.id })}
                      aria-label={`Set ${ic.label} avatar`}
                      className={`rounded p-0.5 cursor-pointer border ${
                        user.pfpIcon === ic.id
                          ? 'border-[var(--accent-primary)]'
                          : 'border-transparent'
                      }`}
                    >
                      <AvatarBadge icon={ic.id} color={user.pfpColor} size="sm" />
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {PFP_COLORS.map((col) => (
                    <button
                      key={col}
                      type="button"
                      onClick={() => updateProfile({ pfpColor: col })}
                      aria-label={`Set avatar color ${col}`}
                      className={`h-5 w-5 rounded border cursor-pointer ${
                        user.pfpColor.toLowerCase() === col.toLowerCase()
                          ? 'border-white'
                          : 'border-transparent'
                      }`}
                      style={{ backgroundColor: col }}
                    />
                  ))}
                </div>

                <div className="flex flex-wrap gap-1.5 pt-1 border-t border-[var(--border-subtle)]">
                  <button
                    type="button"
                    onClick={() => updateProfile({ activeTagId: null })}
                    className={`rounded px-2 py-1 text-xs font-medium cursor-pointer ${
                      user.activeTagId === null
                        ? 'bg-[var(--bg-canvas)] text-white'
                        : 'text-[var(--text-muted)] hover:text-white'
                    }`}
                  >
                    No tag
                  </button>
                  {assignedTags.map((tag) => (
                    <button
                      key={tag.id}
                      type="button"
                      onClick={() => updateProfile({ activeTagId: tag.id })}
                      className="rounded px-2 py-1 text-xs font-semibold cursor-pointer"
                      style={{
                        backgroundColor:
                          user.activeTagId === tag.id ? tag.color : `${tag.color}25`,
                        color: user.activeTagId === tag.id ? '#fff' : tag.color,
                      }}
                    >
                      {tag.name}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </aside>

        {/* Main Message Feed */}
        <div className="flex flex-col md:col-span-7">
          <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-5 py-3.5">
            <div>
              <div className="flex items-center gap-2">
                {activeTarget.kind === 'room' ? (
                  <Hash className="h-4 w-4 text-[var(--accent-primary)]" aria-hidden="true" />
                ) : (
                  <MessageSquarePlus
                    className="h-4 w-4 text-[var(--accent-secondary)]"
                    aria-hidden="true"
                  />
                )}
                <h2 className="font-display text-base font-bold text-[var(--text-primary)]">
                  {activeTarget.kind === 'room'
                    ? activeRoom?.name || activeTarget.id
                    : `@${activeTarget.peerUsername}`}
                </h2>
              </div>
              <p className="text-xs text-[var(--text-muted)]">
                {activeTarget.kind === 'room'
                  ? activeRoom?.description || 'Real-time group chat'
                  : 'Private direct message'}
              </p>
            </div>
          </div>

          {/* Password Join Overlay inside Chat */}
          {lockedRoom ? (
            <div className="flex flex-1 flex-col items-center justify-center p-8 text-center">
              <div className="w-full max-w-sm rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-6">
                <Lock className="mx-auto h-7 w-7 text-[var(--accent-secondary)]" aria-hidden="true" />
                <h3 className="mt-3 font-display text-lg font-bold text-[var(--text-primary)]">
                  Join #{lockedRoom.name}
                </h3>
                <p className="mt-1 text-xs text-[var(--text-secondary)]">
                  This group chat is protected by a room password.
                </p>
                <form onSubmit={handleJoinLockedRoom} className="mt-4 space-y-3">
                  <input
                    type="password"
                    value={joinPassword}
                    onChange={(e) => setJoinPassword(e.target.value)}
                    placeholder="Enter group password"
                    aria-label="Group chat password"
                    className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--text-primary)]"
                  />
                  {joinError && (
                    <p className="text-xs text-rose-400" role="alert">
                      {joinError}
                    </p>
                  )}
                  <div className="flex gap-2 justify-end">
                    <button
                      type="button"
                      onClick={() => setLockedRoom(null)}
                      className="rounded-lg border border-[var(--border-subtle)] px-3 py-1.5 text-xs text-[var(--text-secondary)] cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="pr-glow-btn rounded-lg px-4 py-1.5 text-xs font-semibold cursor-pointer"
                    >
                      Join Room
                    </button>
                  </div>
                </form>
              </div>
            </div>
          ) : (
            <>
              <div ref={feedRef} className="flex-1 overflow-y-auto p-5 space-y-4">
                {currentMessages.length === 0 ? (
                  <p className="text-sm text-[var(--text-muted)]">
                    No messages yet. Say hello to kick things off.
                  </p>
                ) : (
                  currentMessages.map((msg) => (
                    <div key={msg.id} className="flex items-start gap-3">
                      <AvatarBadge
                        icon={msg.author.pfpIcon}
                        color={msg.author.pfpColor}
                        size="md"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-bold text-[var(--text-primary)]">
                            {msg.author.username}
                          </span>
                          {msg.author.activeTag && (
                            <span
                              className="rounded px-1.5 py-0.5 text-[11px] font-semibold"
                              style={{
                                backgroundColor: `${msg.author.activeTag.color}28`,
                                color: msg.author.activeTag.color,
                              }}
                            >
                              {msg.author.activeTag.name}
                            </span>
                          )}
                          <span className="text-[11px] font-mono text-[var(--text-muted)]">
                            {new Date(msg.createdAt).toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                        </div>
                        <p className="mt-0.5 text-sm text-[var(--text-secondary)] whitespace-pre-wrap break-words">
                          {msg.content}
                        </p>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {(() => {
                const muteState = isMuteActive(user.muted, user.mutedUntil);
                if (muteState.active) {
                  return (
                    <div className="border-t border-red-500/60 bg-red-950/80 px-5 py-3.5 text-sm text-red-100">
                      <span className="font-bold text-red-300">Muted:</span>{' '}
                      You cannot send chat messages or DMs right now.
                      {user.muteReason ? ` (${user.muteReason})` : ''}
                      {!muteState.permanent
                        ? ` · Time left: ${formatRemainingDuration(muteState.remainingMs)}`
                        : ''}
                    </div>
                  );
                }
                return (
                  <form
                    onSubmit={handleSend}
                    className="border-t border-[var(--border-subtle)] p-4"
                  >
                    {chatError && (
                      <p className="mb-2 text-xs text-rose-400" role="alert">
                        {chatError}
                      </p>
                    )}
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={draft}
                        onChange={(e) => setDraft(e.target.value)}
                        placeholder={
                          activeTarget.kind === 'room'
                            ? `Message #${activeRoom?.name || activeTarget.id}`
                            : `Message @${activeTarget.peerUsername}`
                        }
                        aria-label="Chat message"
                        className="flex-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]/20"
                      />
                      <button
                        type="submit"
                        aria-label="Send message"
                        className="pr-glow-btn flex h-10 w-10 shrink-0 items-center justify-center rounded-xl cursor-pointer"
                      >
                        <Send className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </form>
                );
              })()}
            </>
          )}
        </div>

        {/* Online Members Sidebar */}
        <aside className="hidden md:flex md:col-span-2 flex-col border-l border-[var(--border-subtle)] bg-[var(--bg-canvas)]/50">
          <div className="flex items-center gap-2 border-b border-[var(--border-subtle)] px-4 py-3.5 text-xs font-semibold text-[var(--text-muted)]">
            <Users className="h-3.5 w-3.5" aria-hidden="true" />
            Online ({onlineUsers.length})
          </div>
          <div className="flex-1 overflow-y-auto p-3 space-y-2">
            {onlineUsers.map((ou) => (
              <button
                key={ou.id}
                type="button"
                disabled={ou.id === user.id}
                onClick={() => openDmWith(ou.username)}
                title={ou.id === user.id ? 'You' : `DM ${ou.username}`}
                className="flex w-full items-center gap-2 rounded-lg p-1.5 text-left hover:bg-[var(--bg-elevated)] disabled:cursor-default cursor-pointer"
              >
                <AvatarBadge icon={ou.pfpIcon} color={ou.pfpColor} size="sm" />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-xs font-semibold text-[var(--text-primary)]">
                    {ou.username}
                  </div>
                  {ou.activeTag && (
                    <div
                      className="truncate text-[10px] font-semibold"
                      style={{ color: ou.activeTag.color }}
                    >
                      {ou.activeTag.name}
                    </div>
                  )}
                </div>
              </button>
            ))}
          </div>
        </aside>
      </div>
    </section>
  );
}

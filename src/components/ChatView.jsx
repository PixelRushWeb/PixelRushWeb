import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Hash,
  Lock,
  MessageSquarePlus,
  Plus,
  Send,
  Users,
  X,
  Sparkles,
} from 'lucide-react';
import {
  PFP_COLORS,
  PFP_ICONS,
  formatRemainingDuration,
  isMuteActive,
} from '../utils/pixelrushLogic';
import { isStaticPagesHost } from '../utils/assetUrl';
import { isStaticToken, staticUpdateProfile } from '../utils/staticAuth';
import { AvatarBadge } from './AvatarBadge';
import { SocialBar } from './SocialBar';

const STATIC_ROOMS_STORAGE_KEY = 'pixelrush_static_chat_rooms_v2';
const STATIC_ROOM_MSGS_KEY = 'pixelrush_static_chat_room_msgs_v2';
const STATIC_DM_MSGS_KEY = 'pixelrush_static_chat_dm_msgs_v2';
const STATIC_DM_THREADS_KEY = 'pixelrush_static_chat_dm_threads_v2';

const DEFAULT_STATIC_ROOMS = [
  {
    id: 'general',
    name: 'general',
    description: 'Main PixelRush holiday lounge for all players.',
    isDefault: true,
    createdBy: 'CJ',
  },
  {
    id: 'high-scores',
    name: 'high-scores',
    description: 'Share your Snake, 2048, and Pixel Flap arcade records!',
    isDefault: true,
    createdBy: 'CJ',
  },
  {
    id: 'holidays',
    name: 'holidays',
    description: 'Holiday cheer, Christmas music, and festive wishes! 🎄',
    isDefault: true,
    createdBy: 'CJ',
  },
  {
    id: 'cinema',
    name: 'cinema',
    description: 'PixelRush Cinema lounge — discuss films and watchlists! 🍿',
    isDefault: true,
    createdBy: 'CJ',
  },
];

const STATIC_ONLINE_USERS = [
  {
    id: 'owner-cj-1',
    username: 'CJ',
    role: 'owner',
    vip: true,
    pfpIcon: 'crown',
    pfpColor: '#f43f5e',
    activeTag: { id: 'owner', name: 'Owner', color: '#f43f5e' },
  },
  {
    id: 'bot-pixelbot',
    username: 'PixelBot',
    role: 'admin',
    vip: true,
    pfpIcon: 'bot',
    pfpColor: '#06b6d4',
    activeTag: { id: 'admin', name: 'Bot', color: '#06b6d4' },
  },
  {
    id: 'santa-claus',
    username: 'Santa Claus',
    role: 'vip',
    vip: true,
    pfpIcon: 'sparkles',
    pfpColor: '#ef4444',
    activeTag: { id: 'vip', name: 'Santa', color: '#ef4444' },
  },
  {
    id: 'gamer-frosty',
    username: 'Frosty',
    role: 'member',
    vip: false,
    pfpIcon: 'gamepad',
    pfpColor: '#3b82f6',
    activeTag: { id: 'og', name: 'OG', color: '#10b981' },
  },
];

function seedInitialRoomMessages() {
  const now = Date.now();
  return {
    general: [
      {
        id: 'seed-gen-1',
        roomId: 'general',
        content: 'Ho Ho Ho! 🎅 Welcome to the PixelRush Holiday Edition! Have fun in the arcade, soundboard, and cinema!',
        createdAt: new Date(now - 1000 * 60 * 35).toISOString(),
        author: {
          id: 'santa-claus',
          username: 'Santa Claus',
          role: 'vip',
          vip: true,
          pfpIcon: 'sparkles',
          pfpColor: '#ef4444',
          activeTag: { id: 'vip', name: 'Santa', color: '#ef4444' },
        },
      },
      {
        id: 'seed-gen-2',
        roomId: 'general',
        content: 'Welcome to PixelRush Chat! You can chat here in real-time. Try bot commands like /help, /roll, /snow, /coin, or /joke! 🎄',
        createdAt: new Date(now - 1000 * 60 * 20).toISOString(),
        author: {
          id: 'bot-pixelbot',
          username: 'PixelBot',
          role: 'admin',
          vip: true,
          pfpIcon: 'bot',
          pfpColor: '#06b6d4',
          activeTag: { id: 'admin', name: 'Bot', color: '#06b6d4' },
        },
      },
      {
        id: 'seed-gen-3',
        roomId: 'general',
        content: 'Who is ready to challenge my 2048 high score today? 🔥',
        createdAt: new Date(now - 1000 * 60 * 5).toISOString(),
        author: {
          id: 'gamer-frosty',
          username: 'Frosty',
          role: 'member',
          vip: false,
          pfpIcon: 'gamepad',
          pfpColor: '#3b82f6',
          activeTag: { id: 'og', name: 'OG', color: '#10b981' },
        },
      },
    ],
    'high-scores': [
      {
        id: 'seed-hs-1',
        roomId: 'high-scores',
        content: 'Welcome to the High Scores board! Share your best arcade streaks and earn RushCoins! 🏆',
        createdAt: new Date(now - 1000 * 60 * 45).toISOString(),
        author: {
          id: 'owner-cj-1',
          username: 'CJ',
          role: 'owner',
          vip: true,
          pfpIcon: 'crown',
          pfpColor: '#f43f5e',
          activeTag: { id: 'owner', name: 'Owner', color: '#f43f5e' },
        },
      },
      {
        id: 'seed-hs-2',
        roomId: 'high-scores',
        content: 'Just reached 12,500 XP playing Build Duel and Snake! Let me know if you can top that! 🎮',
        createdAt: new Date(now - 1000 * 60 * 12).toISOString(),
        author: {
          id: 'gamer-frosty',
          username: 'Frosty',
          role: 'member',
          vip: false,
          pfpIcon: 'gamepad',
          pfpColor: '#3b82f6',
          activeTag: { id: 'og', name: 'OG', color: '#10b981' },
        },
      },
    ],
    holidays: [
      {
        id: 'seed-hol-1',
        roomId: 'holidays',
        content: 'Merry Christmas and happy holidays to all PixelRush players! ❄️✨ Don\'t forget to redeem promo code XMAS2026 in the XP & Coins shop!',
        createdAt: new Date(now - 1000 * 60 * 60).toISOString(),
        author: {
          id: 'santa-claus',
          username: 'Santa Claus',
          role: 'vip',
          vip: true,
          pfpIcon: 'sparkles',
          pfpColor: '#ef4444',
          activeTag: { id: 'vip', name: 'Santa', color: '#ef4444' },
        },
      },
    ],
    cinema: [
      {
        id: 'seed-cin-1',
        roomId: 'cinema',
        content: 'Welcome to PixelRush Cinema! Check out our collection of holiday films, sci-fi classics, and cinema watchlists! 🍿',
        createdAt: new Date(now - 1000 * 60 * 50).toISOString(),
        author: {
          id: 'bot-pixelbot',
          username: 'PixelBot',
          role: 'admin',
          vip: true,
          pfpIcon: 'bot',
          pfpColor: '#06b6d4',
          activeTag: { id: 'admin', name: 'Bot', color: '#06b6d4' },
        },
      },
    ],
  };
}

function loadStoredJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function saveStoredJson(key, data) {
  try {
    localStorage.setItem(key, JSON.stringify(data));
  } catch {
    // ignore
  }
}

export function ChatView({
  user,
  token,
  tags,
  onTagsUpdated,
  onUserUpdated,
  onOpenAuth,
}) {
  const wsRef = useRef(null);
  const feedRef = useRef(null);
  const broadcastChannelRef = useRef(null);

  const isStatic = Boolean(isStaticToken(token) || isStaticPagesHost());

  const [rooms, setRooms] = useState(() => {
    if (isStatic) {
      const custom = loadStoredJson(STATIC_ROOMS_STORAGE_KEY, []);
      return [...DEFAULT_STATIC_ROOMS, ...custom];
    }
    return DEFAULT_STATIC_ROOMS;
  });

  const [dmThreads, setDmThreads] = useState(() => {
    if (isStatic) {
      return loadStoredJson(STATIC_DM_THREADS_KEY, [
        {
          threadKey: 'dm:pixelbot',
          peerUsername: 'PixelBot',
          peerUser: {
            id: 'bot-pixelbot',
            username: 'PixelBot',
            pfpIcon: 'bot',
            pfpColor: '#06b6d4',
            role: 'admin',
            vip: true,
            activeTag: { id: 'admin', name: 'Bot', color: '#06b6d4' },
          },
        },
      ]);
    }
    return [];
  });

  const [onlineUsers, setOnlineUsers] = useState(() => {
    if (isStatic) {
      const base = [...STATIC_ONLINE_USERS];
      if (user && !base.some((u) => u.username.toLowerCase() === user.username.toLowerCase())) {
        base.push({
          id: user.id,
          username: user.username,
          role: user.role,
          vip: user.vip,
          pfpIcon: user.pfpIcon,
          pfpColor: user.pfpColor,
          activeTag: tags?.find((t) => t.id === user.activeTagId) || null,
        });
      }
      return base;
    }
    return [];
  });

  const [connected, setConnected] = useState(false);
  const [activeTarget, setActiveTarget] = useState({ kind: 'room', id: 'general' });

  const [messagesByRoom, setMessagesByRoom] = useState(() => {
    if (isStatic) {
      const stored = loadStoredJson(STATIC_ROOM_MSGS_KEY, null);
      return stored && Object.keys(stored).length > 0 ? stored : seedInitialRoomMessages();
    }
    return {};
  });

  const [messagesByDm, setMessagesByDm] = useState(() => {
    if (isStatic) {
      return loadStoredJson(STATIC_DM_MSGS_KEY, {
        'dm:pixelbot': [
          {
            id: 'seed-dm-bot-1',
            content: 'Hello! I\'m PixelBot. 🎄 Welcome to PixelRush Chat! You can send direct messages or test commands like /roll, /snow, or /joke!',
            createdAt: new Date(Date.now() - 1000 * 60 * 15).toISOString(),
            author: {
              id: 'bot-pixelbot',
              username: 'PixelBot',
              role: 'admin',
              vip: true,
              pfpIcon: 'bot',
              pfpColor: '#06b6d4',
              activeTag: { id: 'admin', name: 'Bot', color: '#06b6d4' },
            },
          },
        ],
      });
    }
    return {};
  });

  const [draft, setDraft] = useState('');
  const [chatError, setChatError] = useState('');

  // Locked room join prompt
  const [lockedRoom, setLockedRoom] = useState(null);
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

  // Setup BroadcastChannel for real-time cross-tab chat sync in browser
  useEffect(() => {
    if (typeof BroadcastChannel === 'undefined') return;
    try {
      const bc = new BroadcastChannel('pixelrush_static_chat_bus_v1');
      broadcastChannelRef.current = bc;
      bc.onmessage = (event) => {
        const payload = event.data;
        if (!payload || typeof payload !== 'object') return;
        if (payload.type === 'room_msg' && payload.roomId && payload.message) {
          setMessagesByRoom((prev) => {
            const list = prev[payload.roomId] || [];
            if (list.some((m) => m.id === payload.message.id)) return prev;
            return { ...prev, [payload.roomId]: [...list, payload.message] };
          });
        } else if (payload.type === 'dm_msg' && payload.threadKey && payload.message) {
          setMessagesByDm((prev) => {
            const list = prev[payload.threadKey] || [];
            if (list.some((m) => m.id === payload.message.id)) return prev;
            return { ...prev, [payload.threadKey]: [...list, payload.message] };
          });
        } else if (payload.type === 'new_room' && payload.room) {
          setRooms((prev) => (prev.some((r) => r.id === payload.room.id) ? prev : [...prev, payload.room]));
        }
      };
      return () => {
        bc.close();
      };
    } catch {
      // ignore
    }
  }, []);

  // Save room messages to localStorage when updated in static mode
  useEffect(() => {
    if (isStatic && Object.keys(messagesByRoom).length > 0) {
      saveStoredJson(STATIC_ROOM_MSGS_KEY, messagesByRoom);
    }
  }, [isStatic, messagesByRoom]);

  // Save DM messages to localStorage when updated in static mode
  useEffect(() => {
    if (isStatic && Object.keys(messagesByDm).length > 0) {
      saveStoredJson(STATIC_DM_MSGS_KEY, messagesByDm);
    }
  }, [isStatic, messagesByDm]);

  // Connect WebSocket once authenticated in full-stack backend mode
  useEffect(() => {
    if (!token || !user || isStatic) return;

    let disposed = false;
    let reconnectTimer = null;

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
            setRooms((prev) => (prev.some((r) => r.id === data.room.id) ? prev : [...prev, data.room]));
          } else if (data.type === 'room:cleared' && data.roomId) {
            setMessagesByRoom((prev) => ({ ...prev, [data.roomId]: [] }));
          } else if (data.type === 'room:deleted' && data.roomId) {
            setRooms((prev) => prev.filter((r) => r.id !== data.roomId));
            setActiveTarget((prev) =>
              prev.kind === 'room' && prev.id === data.roomId ? { kind: 'room', id: 'general' } : prev,
            );
          } else if (data.type === 'chat:message' && data.roomId && data.message) {
            const incoming = data.message;
            setMessagesByRoom((prev) => {
              const list = prev[data.roomId] ?? [];
              if (list.some((m) => m.id === incoming.id)) return prev;
              return { ...prev, [data.roomId]: [...list, incoming] };
            });
          } else if (data.type === 'dm:message' && data.threadKey && data.message) {
            const incoming = data.message;
            setMessagesByDm((prev) => {
              const list = prev[data.threadKey] ?? [];
              if (list.some((m) => m.id === incoming.id)) return prev;
              return { ...prev, [data.threadKey]: [...list, incoming] };
            });
            setDmThreads((prev) => {
              const peerName = String(data.peerUsername || '');
              const exists = prev.find((t) => t.threadKey === data.threadKey);
              if (exists) {
                return [{ ...exists, lastMessage: incoming }, ...prev.filter((t) => t.threadKey !== data.threadKey)];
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
  }, [token, user?.id, isStatic]);

  // Load messages from backend API if in server mode
  useEffect(() => {
    if (!token || isStatic || activeTarget.kind !== 'room') return;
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
  }, [token, isStatic, activeTarget.kind === 'room' ? activeTarget.id : '']);

  const currentMessages = useMemo(() => {
    if (activeTarget.kind === 'room') return messagesByRoom[activeTarget.id] ?? [];
    return messagesByDm[activeTarget.threadKey] ?? [];
  }, [activeTarget, messagesByRoom, messagesByDm]);

  useEffect(() => {
    if (feedRef.current) {
      feedRef.current.scrollTop = feedRef.current.scrollHeight;
    }
  }, [currentMessages.length]);

  const activeRoom = activeTarget.kind === 'room' ? rooms.find((r) => r.id === activeTarget.id) ?? null : null;

  const handleSelectRoom = async (room) => {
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

  const handleJoinLockedRoom = async (e) => {
    e.preventDefault();
    if (!lockedRoom || !token) return;
    setJoinError('');

    if (isStatic) {
      if (lockedRoom.password && joinPassword !== lockedRoom.password) {
        setJoinError('Incorrect group password.');
        return;
      }
      setRooms((prev) => prev.map((r) => (r.id === lockedRoom.id ? { ...r, joined: true } : r)));
      setActiveTarget({ kind: 'room', id: lockedRoom.id });
      setLockedRoom(null);
      setJoinPassword('');
      return;
    }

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

  const handleCreateRoom = async (e) => {
    e.preventDefault();
    if (!token) return;
    setCreateError('');
    const trimmedName = newRoomName.trim().toLowerCase().replace(/[^a-z0-9_-]/g, '-');
    if (!trimmedName) {
      setCreateError('Please enter a valid room name.');
      return;
    }

    if (isStatic) {
      if (rooms.some((r) => r.id === trimmedName)) {
        setCreateError('A room with that name already exists.');
        return;
      }
      const newRoom = {
        id: trimmedName,
        name: trimmedName,
        description: newRoomDesc.trim() || 'Custom group chat',
        password: newRoomPassword ? newRoomPassword.trim() : null,
        hasPassword: Boolean(newRoomPassword.trim()),
        joined: true,
        createdBy: user?.username || 'player',
      };
      const updatedRooms = [...rooms, newRoom];
      setRooms(updatedRooms);
      saveStoredJson(STATIC_ROOMS_STORAGE_KEY, updatedRooms.filter((r) => !r.isDefault));
      setMessagesByRoom((prev) => ({ ...prev, [trimmedName]: [] }));
      setActiveTarget({ kind: 'room', id: trimmedName });
      setNewRoomName('');
      setNewRoomDesc('');
      setNewRoomPassword('');
      setShowCreateRoom(false);

      broadcastChannelRef.current?.postMessage({
        type: 'new_room',
        room: newRoom,
      });
      return;
    }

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
      setRooms((prev) => (prev.some((r) => r.id === data.room.id) ? prev : [...prev, data.room]));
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

  const openDmWith = async (targetUsername) => {
    if (!token || !targetUsername) return;
    setDmError('');
    setChatError('');
    const cleanUsername = targetUsername.trim();
    if (!cleanUsername) return;

    if (isStatic) {
      const lower = cleanUsername.toLowerCase();
      const threadKey = `dm:${lower}`;
      const existingUser = onlineUsers.find((u) => u.username.toLowerCase() === lower);
      const peerUser = existingUser || {
        id: `usr-${lower}`,
        username: cleanUsername,
        pfpIcon: lower.includes('bot') ? 'bot' : lower.includes('santa') ? 'sparkles' : 'gamepad',
        pfpColor: lower.includes('santa') ? '#ef4444' : '#a855f7',
        role: lower === 'cj' ? 'owner' : lower.includes('santa') ? 'vip' : 'member',
        vip: lower === 'cj' || lower.includes('santa'),
        activeTag: lower === 'cj' ? { id: 'owner', name: 'Owner', color: '#f43f5e' } : null,
      };

      setDmThreads((prev) => {
        if (prev.some((t) => t.threadKey === threadKey)) return prev;
        const next = [
          {
            threadKey,
            peerUsername: cleanUsername,
            peerUser,
          },
          ...prev,
        ];
        saveStoredJson(STATIC_DM_THREADS_KEY, next);
        return next;
      });

      setActiveTarget({
        kind: 'dm',
        threadKey,
        peerUsername: cleanUsername,
      });
      setDmUsernameInput('');
      setShowNewDm(false);
      return;
    }

    try {
      const res = await fetch(`/api/chat/dm/${encodeURIComponent(cleanUsername)}`, {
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

  const handleSend = (e) => {
    e.preventDefault();
    setChatError('');
    const content = draft.trim();
    if (!content) return;

    if (isStatic || !wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) {
      // Local / static execution
      const authorTag = tags?.find((t) => t.id === user.activeTagId) || null;
      const userMessage = {
        id: `msg_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        content,
        createdAt: new Date().toISOString(),
        author: {
          id: user.id,
          username: user.username,
          role: user.role,
          vip: user.vip,
          pfpIcon: user.pfpIcon,
          pfpColor: user.pfpColor,
          activeTag: authorTag,
        },
      };

      if (activeTarget.kind === 'room') {
        const roomId = activeTarget.id;
        setMessagesByRoom((prev) => ({
          ...prev,
          [roomId]: [...(prev[roomId] || []), userMessage],
        }));

        broadcastChannelRef.current?.postMessage({
          type: 'room_msg',
          roomId,
          message: userMessage,
        });

        // Interactive bot commands & responses
        const lower = content.toLowerCase();
        let botReply = null;
        if (lower === '/roll') {
          const roll = Math.floor(Math.random() * 100) + 1;
          botReply = `🎲 @${user.username} rolled a ${roll}!`;
        } else if (lower === '/coin' || lower === '/flip') {
          botReply = Math.random() > 0.5 ? '🪙 Result: Heads!' : '🪙 Result: Tails!';
        } else if (lower === '/snow') {
          botReply = '❄️ Let it snow! Beautiful snowflakes are swirling across PixelRush! ⛄';
        } else if (lower === '/joke') {
          const jokes = [
            'Why did the developer ask Santa for a new keyboard? Because all their keys were stuck in a loop! 🎄',
            'What do you call a snowman with a six-pack? An abdominal snowman! ⛄',
            'Why did Santa go to music school? To improve his wrapping skills! 🎁',
            'How do pixels celebrate Christmas? With a high-resolution feast! 🎮',
          ];
          botReply = jokes[Math.floor(Math.random() * jokes.length)];
        } else if (lower === '/help') {
          botReply = 'Available commands: /roll (1-100), /coin (flip), /snow (snowfall), /joke (holiday joke), /clear (clear chat history)';
        } else if (lower === '/clear') {
          setMessagesByRoom((prev) => ({ ...prev, [roomId]: [] }));
          setDraft('');
          return;
        } else if (lower.includes('@pixelbot') || lower.includes('hello pixelbot') || lower.includes('hi pixelbot')) {
          botReply = `Hey @${user.username}! 🎄 Glad you're here. Need tips on games or want to hear a joke? Type /joke or /help!`;
        } else if (lower.includes('@santa') || lower.includes('merry christmas')) {
          botReply = `Ho Ho Ho, @${user.username}! 🎅 Wishing you and all PixelRush gamers a wonderful holiday season!`;
        }

        if (botReply) {
          window.setTimeout(() => {
            const isSanta = lower.includes('@santa');
            const botMessage = {
              id: `msg_bot_${Date.now()}`,
              content: botReply,
              createdAt: new Date().toISOString(),
              author: isSanta
                ? {
                    id: 'santa-claus',
                    username: 'Santa Claus',
                    role: 'vip',
                    vip: true,
                    pfpIcon: 'sparkles',
                    pfpColor: '#ef4444',
                    activeTag: { id: 'vip', name: 'Santa', color: '#ef4444' },
                  }
                : {
                    id: 'bot-pixelbot',
                    username: 'PixelBot',
                    role: 'admin',
                    vip: true,
                    pfpIcon: 'bot',
                    pfpColor: '#06b6d4',
                    activeTag: { id: 'admin', name: 'Bot', color: '#06b6d4' },
                  },
            };
            setMessagesByRoom((prev) => ({
              ...prev,
              [roomId]: [...(prev[roomId] || []), botMessage],
            }));
            broadcastChannelRef.current?.postMessage({
              type: 'room_msg',
              roomId,
              message: botMessage,
            });
          }, 450);
        }
      } else {
        const threadKey = activeTarget.threadKey;
        setMessagesByDm((prev) => ({
          ...prev,
          [threadKey]: [...(prev[threadKey] || []), userMessage],
        }));

        broadcastChannelRef.current?.postMessage({
          type: 'dm_msg',
          threadKey,
          message: userMessage,
        });

        // Bot response in DMs
        if (activeTarget.peerUsername.toLowerCase() === 'pixelbot') {
          window.setTimeout(() => {
            let reply = `Thanks for messaging me, @${user.username}! Try typing /roll, /snow, or /joke for arcade tricks! 🎄`;
            const l = content.toLowerCase();
            if (l === '/roll') reply = `🎲 You rolled a ${Math.floor(Math.random() * 100) + 1}!`;
            else if (l === '/joke') reply = 'What do you call an elf who wins at 2048? A high-score helper! 🎁';
            else if (l === '/snow') reply = '❄️ Enjoy the gentle winter snow falling over the website! ✨';

            const botMsg = {
              id: `dm_bot_${Date.now()}`,
              content: reply,
              createdAt: new Date().toISOString(),
              author: {
                id: 'bot-pixelbot',
                username: 'PixelBot',
                role: 'admin',
                vip: true,
                pfpIcon: 'bot',
                pfpColor: '#06b6d4',
                activeTag: { id: 'admin', name: 'Bot', color: '#06b6d4' },
              },
            };
            setMessagesByDm((prev) => ({
              ...prev,
              [threadKey]: [...(prev[threadKey] || []), botMsg],
            }));
          }, 500);
        } else if (activeTarget.peerUsername.toLowerCase() === 'santa claus') {
          window.setTimeout(() => {
            const santaMsg = {
              id: `dm_santa_${Date.now()}`,
              content: `Ho Ho Ho, @${user.username}! 🎅 Merry Christmas! You've been a great gamer this year. Enjoy your RushCoins! 🎁`,
              createdAt: new Date().toISOString(),
              author: {
                id: 'santa-claus',
                username: 'Santa Claus',
                role: 'vip',
                vip: true,
                pfpIcon: 'sparkles',
                pfpColor: '#ef4444',
                activeTag: { id: 'vip', name: 'Santa', color: '#ef4444' },
              },
            };
            setMessagesByDm((prev) => ({
              ...prev,
              [threadKey]: [...(prev[threadKey] || []), santaMsg],
            }));
          }, 500);
        }
      }

      setDraft('');
      return;
    }

    if (activeTarget.kind === 'room') {
      wsRef.current.send(JSON.stringify({ type: 'chat:send', roomId: activeTarget.id, content }));
    } else {
      wsRef.current.send(JSON.stringify({ type: 'dm:send', toUsername: activeTarget.peerUsername, content }));
    }
    setDraft('');
  };

  const updateProfile = async (patch) => {
    if (!token) return;

    if (isStatic) {
      const res = staticUpdateProfile(user.id, patch);
      if (res.ok && res.user) {
        onUserUpdated(res.user);
      }
      return;
    }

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

  const assignedTags = (tags || []).filter((t) => user.assignedTagIds?.includes(t.id));

  return (
    <section className="mx-auto max-w-[1400px] px-3 sm:px-6 py-4 sm:py-6">
      {user && token && <SocialBar user={user} token={token} onStartDm={openDmWith} />}
      <div className="grid h-[calc(100vh-120px)] min-h-[560px] grid-cols-1 overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] md:grid-cols-12 shadow-xl">
        {/* Left Sidebar: Rooms, DMs, User PFP bar */}
        <aside className="flex flex-col border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)]/70 md:col-span-3 md:border-b-0 md:border-r">
          <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-4 py-3">
            <h1 className="font-display text-base font-bold text-[var(--text-primary)] flex items-center gap-2">
              <span>Channels &amp; DMs</span>
            </h1>
            <span className="flex items-center gap-1.5 text-xs font-mono text-emerald-400">
              <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
              {connected ? 'Live' : isStatic ? 'Live (Browser Sync)' : 'Connecting'}
            </span>
          </div>

          <div className="flex-1 overflow-y-auto p-3 space-y-5">
            {/* Group Chats */}
            <div>
              <div className="flex items-center justify-between px-1 mb-2">
                <span className="text-xs font-semibold text-[var(--text-muted)]">
                  Channels
                </span>
                <button
                  type="button"
                  onClick={() => setShowCreateRoom((s) => !s)}
                  aria-label="Create channel"
                  className="rounded p-1 text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>

              {showCreateRoom && (
                <form onSubmit={handleCreateRoom} className="mb-3 space-y-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3">
                  <input
                    type="text"
                    value={newRoomName}
                    onChange={(e) => setNewRoomName(e.target.value)}
                    placeholder="Channel name (e.g. squad-room)"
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
                    placeholder="Password (optional)"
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
                        <Lock className="h-3.5 w-3.5 shrink-0 text-[var(--accent-secondary)]" aria-label="Password protected" />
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
                    placeholder="Enter player username"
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
                    const selected = activeTarget.kind === 'dm' && activeTarget.threadKey === t.threadKey;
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
                        <AvatarBadge icon={t.peerUser?.pfpIcon || 'gamepad'} color={t.peerUser?.pfpColor || '#a855f7'} size="sm" />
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
                  {tags?.find((t) => t.id === user.activeTagId)?.name || 'Click to pick PFP & tag'}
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
                        user.pfpIcon === ic.id ? 'border-[var(--accent-primary)]' : 'border-transparent'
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
                        user.pfpColor.toLowerCase() === col.toLowerCase() ? 'border-white' : 'border-transparent'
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
                      user.activeTagId === null ? 'bg-[var(--bg-canvas)] text-white' : 'text-[var(--text-muted)] hover:text-white'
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
                        backgroundColor: user.activeTagId === tag.id ? tag.color : `${tag.color}25`,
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
                  <MessageSquarePlus className="h-4 w-4 text-[var(--accent-secondary)]" aria-hidden="true" />
                )}
                <h2 className="font-display text-base font-bold text-[var(--text-primary)]">
                  {activeTarget.kind === 'room'
                    ? activeRoom?.name || activeTarget.id
                    : `@${activeTarget.peerUsername}`}
                </h2>
              </div>
              <p className="text-xs text-[var(--text-muted)]">
                {activeTarget.kind === 'room'
                  ? activeRoom?.description || 'Holiday community chat channel'
                  : 'Private direct message'}
              </p>
            </div>
            {isStatic && (
              <span className="hidden sm:inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-300">
                <Sparkles className="h-3 w-3 text-emerald-400" />
                Browser Sync Active
              </span>
            )}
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
                    No messages yet. Say hello or type /help to kick things off.
                  </p>
                ) : (
                  currentMessages.map((msg) => (
                    <div key={msg.id} className="flex items-start gap-3">
                      <AvatarBadge icon={msg.author?.pfpIcon || 'gamepad'} color={msg.author?.pfpColor || '#a855f7'} size="md" />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-bold text-[var(--text-primary)]">
                            {msg.author?.username || 'Player'}
                          </span>
                          {msg.author?.activeTag && (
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
                      <span className="font-bold text-red-300">Muted:</span> You cannot send chat messages or DMs right now.
                      {user.muteReason ? ` (${user.muteReason})` : ''}
                      {!muteState.permanent ? ` · Time left: ${formatRemainingDuration(muteState.remainingMs)}` : ''}
                    </div>
                  );
                }
                if (activeTarget.kind === 'dm' && activeTarget.peerUsername?.toLowerCase() === 'pixelrush') {
                  return (
                    <div className="border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] px-5 py-3.5 text-center text-xs text-[var(--text-muted)]">
                      Official messages from <span className="font-bold text-amber-400">PixelRush</span> — replies are disabled.
                    </div>
                  );
                }
                return (
                  <form onSubmit={handleSend} className="border-t border-[var(--border-subtle)] p-4">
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
                            ? `Message #${activeRoom?.name || activeTarget.id} (try /help, /roll, /snow, /joke)`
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
                    <div className="truncate text-[10px] font-semibold" style={{ color: ou.activeTag.color }}>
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

export type GameCategory = 'Arcade' | 'Puzzle' | 'Classic' | 'Skill';

export type NavSection =
  | 'all'
  | 'favorites'
  | 'recent'
  | 'xp'
  | 'community'
  | 'chat'
  | 'soundboard'
  | 'music'
  | 'ai'
  | 'websites'
  | 'movies'
  | 'admin'
  | 'settings'
  | 'account';

export type UserRole = 'owner' | 'admin' | 'mod' | 'member';

export type BroadcastSeverity = 'info' | 'warning' | 'urgent';

export interface SiteBroadcast {
  id: string;
  message: string;
  severity: BroadcastSeverity;
  sentBy: string;
  createdAt: string;
  scheduledFor?: string | null;
}

export interface MaintenanceState {
  active: boolean;
  until: string;
  message: string | null;
  triggeredBy: string;
  triggeredAt: string;
}

export interface ModLogEntry {
  id: string;
  caseNumber?: string;
  actor: string;
  action: string;
  target?: string;
  detail?: string;
  createdAt: string;
}

export interface GameEntry {
  id: string;
  title: string;
  category: GameCategory;
  description: string;
  controls: string;
  iframe: string;
  src: string;
  thumbnail: string;
  accent: string;
  author: string;
  featured?: boolean;
  isCustom?: boolean;
}

export interface NewGameInput {
  title: string;
  category: GameCategory;
  description: string;
  controls: string;
  iframeInput: string;
  author?: string;
}

export interface ChatTag {
  id: string;
  name: string;
  color: string;
}

export interface PublicUser {
  id: string;
  username: string;
  role: UserRole;
  vip: boolean;
  banned: boolean;
  bannedUntil: string | null;
  banReason: string | null;
  muted: boolean;
  mutedUntil: string | null;
  muteReason: string | null;
  pfpIcon: string;
  pfpColor: string;
  assignedTagIds: string[];
  activeTagId: string | null;
  createdAt: string;
  // Extended profile, XP, economy & security fields
  xp: number;
  level: number;
  rushCoins: number;
  loginStreak: number;
  lastDailyClaim: string | null;
  bio: string;
  avatarFrame: string | null;
  nameColor: string | null;
  profileBg: string | null;
  equippedBadgeId: string | null;
  ownedItemIds: string[];
  unlockedBadgeIds: string[];
  gamesPlayed: number;
  email: string | null;
  emailVerified: boolean;
  twoFactorEnabled: boolean;
  friendIds: string[];
  incomingFriendIds: string[];
  outgoingFriendIds: string[];
  blockedIds: string[];
  warningsCount: number;
  department: string | null;
  customRankId: string | null;
}

export interface PublicProfileCard {
  id: string;
  username: string;
  role: UserRole;
  vip: boolean;
  pfpIcon: string;
  pfpColor: string;
  activeTag: ChatTag | null;
  xp: number;
  level: number;
  bio: string;
  avatarFrame: string | null;
  nameColor: string | null;
  profileBg: string | null;
  equippedBadgeId: string | null;
  unlockedBadgeIds: string[];
  gamesPlayed: number;
  online: boolean;
  createdAt: string;
  department: string | null;
}

export interface BanNotice {
  permanent: boolean;
  until: string | null;
  reason: string | null;
}

export interface ChatRoomSummary {
  id: string;
  name: string;
  description: string;
  hasPassword: boolean;
  isDefault?: boolean;
  createdBy: string;
  memberCount: number;
  joined: boolean;
}

export interface ChatMessage {
  id: string;
  content: string;
  createdAt: string;
  author: {
    id: string;
    username: string;
    role: UserRole;
    vip: boolean;
    pfpIcon: string;
    pfpColor: string;
    activeTag: ChatTag | null;
    nameColor?: string | null;
    avatarFrame?: string | null;
    level?: number;
  };
}

export interface DmThreadSummary {
  peerUsername: string;
  threadKey: string;
  peerUser: {
    id: string;
    username: string;
    pfpIcon: string;
    pfpColor: string;
    role: UserRole;
    vip: boolean;
    activeTag: ChatTag | null;
    nameColor?: string | null;
  };
  lastMessage?: ChatMessage;
}

export interface SoundboardEmbed {
  id: string;
  title: string;
  url: string;
  iframe: string;
  addedBy: string;
  createdAt: string;
}

export interface ThemeSettings {
  presetId: string;
  primary: string;
  secondary: string;
  canvas: string;
  surface: string;
  elevated: string;
  border: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
}

export interface AuthStatus {
  ownerUsername: string;
  ownerSetupRequired: boolean;
  vipPinConfigured: boolean;
  maintenance?: MaintenanceState | null;
  updatePinConfigured?: boolean;
  updatePinFromEnv?: boolean;
  christmasTheme?: boolean;
  features?: FeatureFlags;
}

// Economy, Shop & Progression
export type ShopCategory = 'frame' | 'nameColor' | 'background' | 'badge' | 'decoration';

export interface ShopItem {
  id: string;
  name: string;
  category: ShopCategory;
  price: number;
  preview: string;
  rarity: 'Common' | 'Rare' | 'Epic' | 'Legendary';
  description: string;
}

export interface BadgeDef {
  id: string;
  name: string;
  color: string;
  description: string;
  rarity: 'Common' | 'Rare' | 'Epic' | 'Legendary';
}

export interface CoinTransaction {
  id: string;
  userId: string;
  username: string;
  delta: number;
  reason: string;
  actor: string;
  createdAt: string;
}

export interface PromoCode {
  code: string;
  coins: number;
  maxUses: number;
  usedBy: string[];
  active: boolean;
  createdBy: string;
  createdAt: string;
}

export interface NotificationItem {
  id: string;
  type: 'friend' | 'message' | 'announcement' | 'achievement' | 'system' | 'economy';
  title: string;
  body: string;
  read: boolean;
  createdAt: string;
}

// Forums & Polls
export interface ForumComment {
  id: string;
  author: string;
  authorRole: UserRole;
  content: string;
  createdAt: string;
}

export interface ForumPollOption {
  id: string;
  label: string;
  voterIds: string[];
}

export interface ForumPost {
  id: string;
  author: string;
  authorRole: UserRole;
  category: 'Discussion' | 'Game Recommendation' | 'Poll' | 'Showcase';
  title: string;
  content: string;
  gameId?: string | null;
  pollOptions?: ForumPollOption[];
  likes: string[];
  comments: ForumComment[];
  createdAt: string;
}

// Game Reviews
export interface GameReview {
  id: string;
  gameId: string;
  author: string;
  authorId: string;
  rating: number;
  content: string;
  likes: string[];
  reportedBy: string[];
  createdAt: string;
}

// Tournaments
export interface TournamentMatch {
  id: string;
  round: number;
  playerA: string | null;
  playerB: string | null;
  winner: string | null;
}

export interface Tournament {
  id: string;
  title: string;
  gameTitle: string;
  status: 'Registration' | 'Active' | 'Completed';
  startsAt: string;
  prizeCoins: number;
  participants: string[];
  matches: TournamentMatch[];
  champion: string | null;
  createdBy: string;
}

// Moderation, Reports, Warnings, Appeals
export interface WarningEntry {
  id: string;
  caseNumber: string;
  targetUserId: string;
  targetUsername: string;
  issuedBy: string;
  reason: string;
  createdAt: string;
}

export interface ReportEntry {
  id: string;
  caseNumber: string;
  reporter: string;
  targetType: 'user' | 'message' | 'review' | 'post';
  targetRef: string;
  reason: string;
  evidence: string;
  priority: 'Low' | 'Medium' | 'High' | 'Urgent';
  status: 'Open' | 'Investigating' | 'Resolved' | 'Dismissed';
  assignedTo: string | null;
  createdAt: string;
}

export interface BanAppeal {
  id: string;
  caseNumber: string;
  username: string;
  reason: string;
  status: 'Pending' | 'Approved' | 'Denied';
  staffNote: string;
  createdAt: string;
}

// Support Tickets & Staff Applications
export type TicketCategory =
  | 'General Support'
  | 'Account Problems'
  | 'Bug Reports'
  | 'Game Requests'
  | 'Staff Applications'
  | 'Ban Appeals'
  | 'Report a User'
  | 'Partnership Requests'
  | 'Creator Applications'
  | 'Technical Support';

export interface TicketMessage {
  id: string;
  author: string;
  authorRole: UserRole;
  content: string;
  internal: boolean;
  createdAt: string;
}

export interface SupportTicket {
  id: string;
  ticketCode: string;
  category: TicketCategory;
  subject: string;
  creator: string;
  creatorId: string;
  assignedTo: string | null;
  priority: 'Low' | 'Normal' | 'High' | 'Urgent';
  status: 'Open' | 'In Progress' | 'Waiting' | 'Closed';
  messages: TicketMessage[];
  createdAt: string;
  updatedAt: string;
}

// Staff Hub & Owner Controls
export interface CustomRank {
  id: string;
  name: string;
  color: string;
  permissions: string[];
}

export interface FeatureFlags {
  chat: boolean;
  music: boolean;
  soundboard: boolean;
  forums: boolean;
  tournaments: boolean;
  shop: boolean;
  reviews: boolean;
  tickets: boolean;
  ai: boolean;
  snowfall: boolean;
  registrations: boolean;
}

export interface StaffRecord {
  id: string;
  kind:
    | 'announcement'
    | 'calendar'
    | 'shift'
    | 'leave'
    | 'promotion'
    | 'training'
    | 'meeting'
    | 'task'
    | 'review'
    | 'award'
    | 'disciplinary'
    | 'forum';
  title: string;
  detail: string;
  author: string;
  assignee?: string;
  status?: string;
  date?: string;
  createdAt: string;
}

export interface BugEntry {
  id: string;
  title: string;
  severity: 'Low' | 'Medium' | 'High' | 'Critical';
  status: 'Open' | 'In Progress' | 'Fixed';
  reportedBy: string;
  createdAt: string;
}

export interface CustomSoundSubmission {
  id: string;
  label: string;
  category: string;
  freqStart: number;
  freqEnd: number;
  duration: number;
  wave: 'sine' | 'square' | 'sawtooth' | 'triangle';
  submittedBy: string;
  status: 'Pending' | 'Approved' | 'Rejected';
  createdAt: string;
}

export interface BackupRecord {
  id: string;
  filename: string;
  sizeBytes: number;
  createdBy: string;
  createdAt: string;
}

export interface SecurityAlert {
  id: string;
  severity: 'info' | 'warning' | 'critical';
  message: string;
  username?: string;
  createdAt: string;
}

export interface LoginHistoryEntry {
  id: string;
  ip: string;
  userAgent: string;
  success: boolean;
  createdAt: string;
}

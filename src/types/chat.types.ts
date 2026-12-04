/**
 * Chat System TypeScript Types
 * Chat types (SQL Server)
 */

// ─────────────────────────────────────────────────────────────────────────────
// Base Types
// ─────────────────────────────────────────────────────────────────────────────

export interface MongoBase {
  _id?: string;
  createdAt: Date;
  updatedAt: Date;
}

// ─────────────────────────────────────────────────────────────────────────────
// Conversation Types
// ─────────────────────────────────────────────────────────────────────────────

export type ConversationType = 'direct' | 'campaign' | 'admin_support';

export interface ConversationParticipant {
  userId: string; // SQL Server user.id
  name: string;
  email: string;
  avatarUrl?: string;
  role: string; // backer, creator, admin
  /** Account was deleted (the chat record is kept) */
  deleted?: boolean;
}

export interface ConversationCampaign {
  campaignId: string; // SQL Server campaign.id
  title: string;
  coverImage?: string;
  currentAmount: number;
  goalAmount: number;
  ownerId: string;
}

export interface ConversationLastMessage {
  text: string;
  senderId: string;
  createdAt: Date;
  type?: MessageType; // 'text' | 'image' | 'voice' | 'file' | 'call-signal' | ...
}

export interface MongoConversation extends MongoBase {
  conversationKey: string; // Unique key: "campaign_{campaignId}_{userId1}_{userId2}" or "direct_{userId1}_{userId2}"
  type: ConversationType;
  participants: ConversationParticipant[];
  participantIds: string[]; // Array of SQL Server user IDs for quick lookup
  campaign?: ConversationCampaign; // Optional campaign info
  lastMessage?: ConversationLastMessage;
  unreadCount: Record<string, number>; // { userId: count }
  isActive: boolean;
  isReported: boolean;
  blockedBy: string[]; // Array of user IDs who blocked this conversation
  hiddenBy: string[]; // Array of user IDs who hid this conversation (soft delete)
  typingBy: Record<string, number>; // { userId: timestamp } for typing indicator (expires after 5s)
}

// ─────────────────────────────────────────────────────────────────────────────
// Message Types
// ─────────────────────────────────────────────────────────────────────────────

export type MessageType = 'text' | 'image' | 'file' | 'voice' | 'call-signal';

export interface MessageAttachment {
  url: string;
  type: 'image' | 'file' | 'voice';
  filename?: string;
  size?: number;
  mimeType?: string;
  duration?: number; // For voice notes in seconds
  thumbnail?: string; // For video/images
}

export interface MongoMessage extends MongoBase {
  conversationId: string;
  senderId: string; // SQL Server user.id
  senderName: string;
  senderAvatar?: string;
  text: string;
  type: MessageType;
  attachments: MessageAttachment[];
  readBy: string[]; // Array of user IDs who read this message
  isDeleted: boolean;
  /** Sender's account was deleted (the message is kept) */
  senderDeleted?: boolean;
  sensitive?: boolean; // Sensitive content (spoiler)
  revealedBy: string[]; // Array of user IDs who revealed sensitive content
  /** Emoji reactions on a message: one entry per emoji */
  reactions?: MessageReaction[];
}

export interface MessageReaction {
  emoji: string;
  userIds: string[]; // Array of user IDs who reacted with this emoji
}

// ─────────────────────────────────────────────────────────────────────────────
// Chat Report Types
// ─────────────────────────────────────────────────────────────────────────────

export type ChatReportReason = 'spam' | 'scam' | 'abuse' | 'other';
export type ChatReportStatus = 'pending' | 'reviewed' | 'rejected' | 'resolved';

export interface MongoChatReport extends MongoBase {
  conversationId: string;
  messageId?: string | null;
  reporterId: string; // SQL Server user.id
  reason: ChatReportReason;
  description: string;
  imageUrls?: string[];
  occurredAt?: Date | null;
  status: ChatReportStatus;
  reviewedAt?: Date | null;
  reviewedBy?: string | null; // Admin user ID
}

// ─────────────────────────────────────────────────────────────────────────────
// User Note Types (24h notes)
// ─────────────────────────────────────────────────────────────────────────────

export interface MongoUserNote extends MongoBase {
  userId: string; // SQL Server user.id - the user who created the note
  targetUserId: string; // SQL Server user.id - the user the note is about
  note: string;
  expiresAt: Date; // Note expires after 24 hours
}

// ─────────────────────────────────────────────────────────────────────────────
// API Request/Response Types
// ─────────────────────────────────────────────────────────────────────────────

export interface StartConversationRequest {
  targetUserId: string;
  campaignId?: string;
}

export interface StartConversationResponse {
  conversation: MongoConversation;
  isNew: boolean;
}

export interface SendMessageRequest {
  text: string;
  attachments?: MessageAttachment[];
  sensitive?: boolean;
}

export interface SendMessageResponse {
  message: MongoMessage;
}

export interface GetMessagesQuery {
  limit?: number;
  before?: string; // ISO date string or message ID
}

export interface GetMessagesResponse {
  messages: MongoMessage[];
  hasMore: boolean;
}

export interface GetConversationsResponse {
  conversations: MongoConversation[];
}

export interface ReportConversationRequest {
  messageId?: string;
  reason: ChatReportReason;
  description: string;
  imageUrls?: string[];
  occurredAt?: string | null;
}

export interface MarkAsReadResponse {
  success: boolean;
}

export interface SearchUsersRequest {
  query: string;
}

export interface SearchUsersResponse {
  users: Array<{
    id: string;
    name: string;
    displayName?: string;
    email: string;
    avatar?: string;
    role: string;
  }>;
}

export interface TypingIndicatorRequest {
  isTyping: boolean;
}

export interface DeleteConversationResponse {
  success: boolean;
}

export interface CreateUserNoteRequest {
  targetUserId: string;
  note: string;
}

export interface CreateUserNoteResponse {
  note: MongoUserNote;
}

export interface GetUserNotesResponse {
  notes: MongoUserNote[];
}

export interface SearchMessagesRequest {
  query: string;
}

export interface SearchMessagesResponse {
  messages: MongoMessage[];
  count: number;
}

export interface RevealMessageResponse {
  success: boolean;
}

// ─────────────────────────────────────────────────────────────────────────────
// Socket.IO Event Types
// ─────────────────────────────────────────────────────────────────────────────

export interface SocketJoinConversationPayload {
  conversationId: string;
}

export interface SocketLeaveConversationPayload {
  conversationId: string;
}

export interface SocketSendMessagePayload {
  conversationId: string;
  text: string;
}

export interface SocketTypingPayload {
  conversationId: string;
  isTyping: boolean;
}

export interface SocketNewMessagePayload {
  conversationId: string;
  message: MongoMessage;
}

export interface SocketConversationUpdatedPayload {
  conversation: MongoConversation;
}

export interface SocketMessagesReadPayload {
  conversationId: string;
  userId: string;
}

export interface SocketTypingEventPayload {
  conversationId: string;
  userId: string;
  isTyping: boolean;
}

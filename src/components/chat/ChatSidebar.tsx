'use client';

import { useEffect, useState } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Search, Users, MessageSquarePlus, Trash2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { formatDistanceToNow } from 'date-fns';
import { vi } from 'date-fns/locale';
import { UserAvatar } from './UserAvatar';
import { NewMessageDialog } from './NewMessageDialog';
import { EditNoteDialog } from './EditNoteDialog';
import { ChatNotesTray, type InboxNote } from './ChatNotesTray';
import { useBrandName } from '@/i18n';

interface Message {
    id: string;
    content: string;
    createdAt: Date;
    isRead: boolean;
}

interface Conversation {
    id: string;
    userId: string;
    userName: string;
    userAvatar?: string;
    lastMessage: Message;
    unreadCount: number;
    isOnline?: boolean;
    userDeleted?: boolean;
    isRequest?: boolean;
}

interface UserNote {
    _id?: string;
    id?: string;
    targetUserId?: string;
    userId?: string;
    note: string;
    expiresAt?: Date;
    isOwn?: boolean;
    name?: string;
    avatar?: string;
}

interface ChatSidebarProps {
    conversations: Conversation[];
    activeConversationId?: string;
    onSelectConversation: (conversationId: string) => void;
    onNewChat?: () => void;
    onDeleteConversation?: (conversationId: string) => void;
}

export function ChatSidebar({
    conversations,
    activeConversationId,
    onSelectConversation,
    onNewChat,
    onDeleteConversation,
}: ChatSidebarProps) {
    const { data: session } = useSession();
    const brandName = useBrandName();
    const router = useRouter();
    const [searchQuery, setSearchQuery] = useState('');
    const [activeTab, setActiveTab] = useState<'messages' | 'requests'>('messages');
    const [notes, setNotes] = useState<InboxNote[]>([]);
    const [showNewMessageDialog, setShowNewMessageDialog] = useState(false);
    const [showEditNoteDialog, setShowEditNoteDialog] = useState(false);
    const [ownNoteDraft, setOwnNoteDraft] = useState<string | undefined>(undefined);

    // Filter conversations based on search
    const filteredConversations = conversations.filter((conv) =>
        conv.userName.toLowerCase().includes(searchQuery.toLowerCase())
    );
    const messageItems = filteredConversations.filter((conv) => !conv.isRequest);
    const requestItems = filteredConversations.filter((conv) => conv.isRequest);
    const visibleConversations = activeTab === 'requests' ? requestItems : messageItems;

    const acceptRequest = async (conversationId: string) => {
        const response = await fetch(`/api/chat/conversations/${conversationId}/accept`, { method: 'POST' });
        if (!response.ok) {
            const data = await response.json().catch(() => ({}));
            alert(data.error || 'Could not accept the request');
            return;
        }
        onSelectConversation(conversationId);
        router.refresh();
    };

    // Get initials for avatar fallback
    const getInitials = (name: string) => {
        return name
            .split(' ')
            .map((n) => n[0])
            .join('')
            .toUpperCase()
            .slice(0, 2);
    };

    // Format time
    const formatTime = (date: Date) => {
        const parsed = new Date(date);
        if (Number.isNaN(parsed.getTime())) return "";
        return formatDistanceToNow(parsed, {
            addSuffix: true,
            locale: vi,
        });
    };

    // Truncate message
    const truncateMessage = (text: string, maxLength: number = 50) => {
        if (!text) return "";
        if (text.length <= maxLength) return text;
        return text.slice(0, maxLength) + '...';
    };

    // Load inbox notes (Instagram-style tray)
    const loadNotes = async () => {
        try {
            const response = await fetch('/api/chat/notes');
            if (response.ok) {
                const data = await response.json();
                const list = (data.notes || []).map((note: UserNote) => ({
                    id: String(note.id || note._id || note.userId),
                    userId: String(note.userId || note.targetUserId || ''),
                    note: note.note,
                    isOwn: Boolean(note.isOwn),
                    name: note.name || 'User',
                    avatar: note.avatar,
                }));
                setNotes(list);
            }
        } catch (error) {
            console.error('Failed to load notes:', error);
        }
    };

    useEffect(() => {
        loadNotes();
    }, []);

    // Delete conversation
    const handleDeleteConversation = async (conversationId: string) => {
        if (!confirm('Delete this conversation?')) {
            return;
        }

        try {
            const response = await fetch(`/api/chat/conversations/${conversationId}/delete`, {
                method: 'DELETE',
            });

            if (response.ok) {
                if (onDeleteConversation) {
                    onDeleteConversation(conversationId);
                }
            } else {
                const errorData = await response.json();
                alert(errorData.error || 'Could not delete the conversation');
            }
        } catch (error) {
            alert('Something went wrong while deleting the conversation');
        }
    };

    return (
        <div className="flex h-full w-full flex-col bg-white">
            {/* Header with user account */}
            <div className="border-b px-3 py-2">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <UserAvatar
                            src={session?.user?.image || undefined}
                            name={session?.user?.name || 'You'}
                            size="sm"
                            userId={session?.user?.id}
                            clickable={true}
                        />
                        <div>
                            <h2 className="font-semibold text-gray-900">{session?.user?.name || 'You'}</h2>
                            <p className="text-xs text-gray-500">{brandName}</p>
                        </div>
                    </div>
                    <button
                        onClick={() => setShowNewMessageDialog(true)}
                        className="rounded-full p-2 hover:bg-gray-100 transition-colors"
                        title="Create chat group"
                    >
                        <Users className="h-5 w-5 text-gray-600" />
                    </button>
                </div>
            </div>

            <ChatNotesTray
                notes={notes}
                currentUser={{
                    id: session?.user?.id,
                    name: session?.user?.name,
                    image: session?.user?.image,
                }}
                onEditOwn={(existing) => {
                    setOwnNoteDraft(existing);
                    setShowEditNoteDialog(true);
                }}
                onOpenUser={(userId) => {
                    const match = conversations.find((c) => c.userId === userId);
                    if (match) onSelectConversation(match.id);
                    else router.push(`/profile/${userId}`);
                }}
            />

            <div className="border-b px-3 py-2">
                <div className="relative">
                    <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                    <Input
                        type="text"
                        placeholder="Search..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="pl-10"
                    />
                </div>
            </div>

            {/* Tabs */}
            <div className="flex border-b">
                <button
                    onClick={() => setActiveTab('messages')}
                    className={cn(
                        'flex-1 py-3 text-sm font-medium transition-colors',
                        activeTab === 'messages'
                            ? 'text-gray-900 border-b-2 border-gray-900'
                            : 'text-gray-500 hover:text-gray-700'
                    )}
                >
                    Messages
                </button>
                <button
                    onClick={() => setActiveTab('requests')}
                    className={cn(
                        'flex-1 py-3 text-sm font-medium transition-colors',
                        activeTab === 'requests'
                            ? 'text-gray-900 border-b-2 border-gray-900'
                            : 'text-gray-500 hover:text-gray-700'
                    )}
                >
                    Requests{requestItems.length > 0 ? ` (${requestItems.length})` : ''}
                </button>
            </div>

            {/* Conversations List */}
            <ScrollArea className="flex-1">
                <div className="divide-y">
                    {visibleConversations.length === 0 ? (
                        <div className="p-8 text-center text-gray-500">
                            {searchQuery ? (
                                <>
                                    <p className="text-sm">Conversation not found</p>
                                    <p className="text-xs mt-1">Try searching with different keywords</p>
                                </>
                            ) : activeTab === 'requests' ? (
                                <>
                                    <p className="text-sm">No message requests yet</p>
                                    <p className="text-xs mt-1">Messages from people you do not know stay here until you accept them</p>
                                </>
                            ) : (
                                <>
                                    <MessageSquarePlus className="h-12 w-12 mx-auto mb-3 text-gray-300" />
                                    <p className="text-sm">No conversations yet</p>
                                    <p className="text-xs mt-1">Start a new chat</p>
                                </>
                            )}
                        </div>
                    ) : (
                        visibleConversations.map((conversation) => (
                            <div
                                key={conversation.id}
                                className="group relative"
                            >
                                <button
                                    onClick={() => {
                                        if (!conversation.isRequest) onSelectConversation(conversation.id);
                                    }}
                                    className={cn(
                                        'w-full p-4 text-left transition-colors hover:bg-gray-50',
                                        activeConversationId === conversation.id && 'bg-blue-50 hover:bg-blue-50'
                                    )}
                                >
                                    <div className="flex items-start gap-3">
                                        {/* Avatar with online status */}
                                        <div className="relative flex-shrink-0">
                                            {conversation.userDeleted ? (
                                                <Avatar className="h-12 w-12 grayscale opacity-60">
                                                    <AvatarFallback className="bg-gray-200 text-gray-400">
                                                        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
                                                    </AvatarFallback>
                                                </Avatar>
                                            ) : (
                                                <Avatar className="h-12 w-12">
                                                    <AvatarImage src={conversation.userAvatar} alt={conversation.userName} />
                                                    <AvatarFallback className="bg-gradient-to-br from-green-500 to-emerald-600 text-white">
                                                        {getInitials(conversation.userName)}
                                                    </AvatarFallback>
                                                </Avatar>
                                            )}
                                            {conversation.isOnline && !conversation.userDeleted && (
                                                <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full bg-green-500 border-2 border-white" />
                                            )}
                                        </div>

                                        {/* Content */}
                                        <div className="flex-1 min-w-0">
                                            <div className="flex items-center justify-between mb-1">
                                                <h3
                                                    className={cn(
                                                        'font-medium text-sm truncate',
                                                        conversation.userDeleted
                                                            ? 'text-gray-400 italic'
                                                            : conversation.unreadCount > 0
                                                                ? 'text-gray-900'
                                                                : 'text-gray-700'
                                                    )}
                                                >
                                                    {conversation.userName}
                                                </h3>
                                                <span className="text-xs text-gray-500 flex-shrink-0 ml-2">
                                                    {formatTime(conversation.lastMessage?.createdAt)}
                                                </span>
                                            </div>

                                            <div className="flex items-center justify-between gap-2">
                                                <p
                                                    className={cn(
                                                        'text-sm truncate',
                                                        conversation.unreadCount > 0
                                                            ? 'text-gray-900 font-medium'
                                                            : 'text-gray-500'
                                                    )}
                                                >
                                                    {truncateMessage(conversation.lastMessage?.content || "")}
                                                </p>

                                                {/* Unread badge */}
                                                {conversation.unreadCount > 0 && (
                                                    <Badge
                                                        variant="default"
                                                        className="bg-blue-600 hover:bg-blue-700 text-white rounded-full h-5 min-w-[20px] px-1.5 flex items-center justify-center text-xs font-semibold flex-shrink-0"
                                                    >
                                                        {conversation.unreadCount > 99 ? '99+' : conversation.unreadCount}
                                                    </Badge>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                </button>
                                {conversation.isRequest ? (
                                    <div className="flex gap-2 px-4 pb-3">
                                        <button type="button" onClick={() => acceptRequest(conversation.id)} className="flex-1 rounded-full bg-gray-900 py-2 text-xs font-bold text-white">Accept</button>
                                        <button type="button" onClick={() => handleDeleteConversation(conversation.id)} className="flex-1 rounded-full border border-gray-200 py-2 text-xs font-bold text-gray-600">Decline</button>
                                    </div>
                                ) : null}

                                {/* More options menu */}
                                <button
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        handleDeleteConversation(conversation.id);
                                    }}
                                    className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded hover:bg-gray-200 opacity-0 group-hover:opacity-100 transition-opacity"
                                    title="Delete conversation"
                                >
                                    <Trash2 className="h-4 w-4 text-gray-500" />
                                </button>
                            </div>
                        ))
                    )}
                </div>
            </ScrollArea>

            {/* New Message Dialog */}
            <NewMessageDialog
                open={showNewMessageDialog}
                onOpenChange={setShowNewMessageDialog}
            />

            {/* Edit Note Dialog */}
            <EditNoteDialog
                open={showEditNoteDialog}
                onOpenChange={setShowEditNoteDialog}
                targetUserId={session?.user?.id || ''}
                targetUserName={session?.user?.name || 'You'}
                existingNote={ownNoteDraft}
                onSaved={loadNotes}
            />
        </div>
    );
}

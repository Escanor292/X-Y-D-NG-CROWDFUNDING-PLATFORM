'use client';

import { useEffect, useState } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { ChatSidebar } from './ChatSidebar';
import { MongoConversation } from '@/types/chat.types';
import { previewConversationLastMessage } from '@/lib/chat-call-preview';
import { chatRecordId } from '@/lib/chat-id';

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
    /** The other account has been removed from the system */
    userDeleted?: boolean;
    isRequest?: boolean;
}

export function ChatPageClient() {
    const router = useRouter();
    const { data: session } = useSession();
    const currentUserId = session?.user?.id as string || '';
    const [conversations, setConversations] = useState<Conversation[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        loadConversations();
        const interval = setInterval(() => {
            if (!document.hidden) loadConversations(true);
        }, 4000);
        return () => clearInterval(interval);
    }, []);

    const loadConversations = async (silent = false) => {
        try {
            if (!silent) setLoading(true);
            const response = await fetch('/api/chat/conversations');
            if (!response.ok) {
                throw new Error('Could not load the conversation list');
            }
            const data = await response.json();

            const mappedConversations: Conversation[] = data.conversations.map((conv: MongoConversation) => {
                const otherParticipant = conv.participants.find((p: any) => p.userId !== currentUserId);

                return {
                    id: chatRecordId(conv),
                    userId: otherParticipant?.userId || '',
                    userName:
                        otherParticipant?.deleted || otherParticipant?.name === 'Deleted user'
                            ? 'Deleted user'
                            : otherParticipant?.name || 'User',
                    userAvatar: otherParticipant?.avatarUrl,
                    lastMessage: {
                        id: conv.lastMessage?.senderId || '',
                        content: previewConversationLastMessage(
                            conv.lastMessage?.text || '',
                            conv.lastMessage?.type
                        ),
                        createdAt: conv.lastMessage?.createdAt || new Date(),
                        isRead: false,
                    },
                    unreadCount: conv.unreadCount[currentUserId] || 0,
                    isOnline: false,
                    userDeleted: !!otherParticipant?.deleted || otherParticipant?.name === 'Deleted user',
                    isRequest: Boolean((conv as { isRequest?: boolean }).isRequest),
                };
            });

            setConversations(mappedConversations);
        } catch (err: any) {
            setError(err.message);
        } finally {
            if (!silent) setLoading(false);
        }
    };

    const handleSelectConversation = (conversationId: string) => {
        router.push(`/chat/${conversationId}`);
    };

    const handleNewChat = () => {
        console.log('New chat');
    };

    const handleDeleteConversation = (conversationId: string) => {
        setConversations((prev) => prev.filter((c) => c.id !== conversationId));
    };

    if (loading) {
        return (
            <div className="container mx-auto px-3 pt-4 pb-3 max-w-7xl h-[calc(100dvh-9rem)] md:px-4 md:pt-16 md:h-[calc(100dvh-10.5rem)] flex items-center justify-center">
                <div className="text-gray-500">Loading...</div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="container mx-auto px-3 pt-4 pb-3 max-w-7xl h-[calc(100dvh-9rem)] md:px-4 md:pt-16 md:h-[calc(100dvh-10.5rem)] flex items-center justify-center">
                <div className="text-red-500">{error}</div>
            </div>
        );
    }

    return (
        <div className="container mx-auto px-3 pt-4 pb-3 max-w-7xl h-[calc(100dvh-9rem)] md:px-4 md:pt-16 md:h-[calc(100dvh-10.5rem)]">
            <div className="flex h-full w-full overflow-hidden rounded-lg border border-gray-200 bg-white">
                <div className="flex h-full min-w-0 w-full overflow-hidden lg:w-[300px] lg:shrink-0 lg:border-r lg:border-gray-200">
                    <ChatSidebar
                        conversations={conversations}
                        onSelectConversation={handleSelectConversation}
                        onNewChat={handleNewChat}
                        onDeleteConversation={handleDeleteConversation}
                    />
                </div>
                <div className="hidden lg:flex flex-1 items-center justify-center p-8 text-center text-gray-500">
                    <div className="max-w-md">
                        <h3 className="text-lg font-semibold text-gray-900 mb-1">Select a conversation</h3>
                        <p className="text-sm text-gray-500">
                            Pick a conversation from the list on the left to start chatting.
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
}

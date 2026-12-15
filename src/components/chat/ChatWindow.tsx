'use client';
import { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import {
    Send,
    Paperclip,
    Image as ImageIcon,
    Smile,
    MoreVertical,
    Phone,
    Video,
    Info,
    Mic,
    Search,
    Loader2,
    Trash2,
    Flag,
    Ban,
    X,
    Lock,
    ChevronDown,
} from 'lucide-react';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
    DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';
import { ProductMessageCard, parseProductSegments } from './ProductMessageCard';
import { EmojiPicker } from './EmojiPicker';
import ReportEvidenceFields from '@/components/report/ReportEvidenceFields';
import { ReactionRow } from './MessageReaction';
import { format } from 'date-fns';
import { vi } from 'date-fns/locale';
import { MongoMessage, MessageAttachment } from '@/types/chat.types';

interface ChatWindowProps {
    conversationId: string;
    recipientName: string;
    recipientAvatar?: string;
    recipientUserId?: string;
    /** The other person's account has been deleted from the system */
    recipientDeleted?: boolean;
    messages: MongoMessage[];
    currentUserId: string;
    currentUserName?: string;
    currentAvatar?: string;
    onSendMessage: (content: string, attachments?: File[], sensitive?: boolean) => void;
    onStartCall?: (callType: 'voice' | 'video') => void;
    isOnline?: boolean;
    onToggleInfoPanel?: () => void;
    showInfoPanel?: boolean;
    typingUsers?: string[];
    onLoadMore?: () => void;
    hasMore?: boolean;
    onMessagesUpdate?: (updated: MongoMessage[]) => void;
    loading?: boolean;
}

/** Turn bare URLs in text into clickable links */
function linkifyText(text: string) {
    const urlRegex = /\b(https?:\/\/[^\s<>"']+)/g;
    const parts = text.split(urlRegex);
    return parts.map((part, i) =>
        urlRegex.test(part) ? (
            <a
                key={i}
                href={part}
                target="_blank"
                rel="noopener noreferrer"
                className="underline break-all"
            >
                {part}
            </a>
        ) : (
            <span key={i}>{part}</span>
        )
    );
}

/** Render message text: split product cards into ProductMessageCard */
function renderMessageText(text: string) {
    return parseProductSegments(text).map((seg, i) =>
        seg.type === 'product' ? (
            <ProductMessageCard key={`product-${i}`} data={seg.data} className="my-1" />
        ) : (
            <p key={`text-${i}`} className="text-sm whitespace-pre-wrap break-words">
                {linkifyText(seg.content)}
            </p>
        )
    );
}

interface ReportReason {
    value: string;
    label: string;
}

const REPORT_REASONS: ReportReason[] = [
    { value: 'spam', label: 'Spam / Advertising' },
    { value: 'harassment', label: 'Harassment / Bullying' },
    { value: 'inappropriate', label: 'Inappropriate content' },
    { value: 'scam', label: 'Scam' },
    { value: 'other', label: 'Other reason' },
];

// Emoji picker is portaled into document.body so the chat frame overflow does not clip it
function EmojiPickerPortal({
    inputRef,
    onClose,
    onSelect,
}: {
    inputRef: React.RefObject<HTMLDivElement | null>;
    onClose: () => void;
    onSelect: (emoji: string) => void;
}) {
    const [pos, setPos] = useState<{ bottom: number; right: number } | null>(null);

    const update = useCallback(() => {
        if (inputRef.current) {
            const r = inputRef.current.getBoundingClientRect();
            const GAP = 8;
            // Stick the emoji panel just above the input, with no gap
            const bottom = Math.max(window.innerHeight - r.top + GAP, 40);
            setPos({ bottom, right: window.innerWidth - r.right + 16 });
        }
    }, [inputRef]);

    // Update position after the first frame of layout, and on scroll or resize
    useEffect(() => {
        const raf = requestAnimationFrame(update);
        window.addEventListener('resize', update);
        window.addEventListener('scroll', update, true);
        const interval = setInterval(update, 300);
        return () => {
            cancelAnimationFrame(raf);
            window.removeEventListener('resize', update);
            window.removeEventListener('scroll', update, true);
            clearInterval(interval);
        };
    }, [update]);

    if (!pos) return null;
    return createPortal(
        <div
            className="fixed z-[100] animate-in fade-in zoom-in-95 duration-150"
            style={{ bottom: pos.bottom, right: pos.right }}
            onPointerDown={(e) => {
                // Multi-select: the panel does NOT close when an emoji button is pressed.
                // Close only when the empty panel background (not a button) is clicked.
                const target = e.target as HTMLElement;
                const isEmojiButton = !!target.closest('button');
                if (isEmojiButton) {
                    e.stopPropagation();
                    // Do not close — the user can keep picking emojis
                } else {
                    e.stopPropagation();
                    onClose();
                }
            }}
        >
            <EmojiPicker position="top" onSelect={onSelect} onClose={onClose} />
        </div>,
        document.body
    );
}

export function ChatWindow({
    conversationId,
    recipientName,
    recipientAvatar,
    recipientUserId,
    recipientDeleted = false,
    messages,
    currentUserId,
    currentUserName,
    currentAvatar,
    onSendMessage,
    onStartCall,
    isOnline,
    onToggleInfoPanel,
    showInfoPanel,
    typingUsers = [],
    onLoadMore,
    hasMore = false,
    onMessagesUpdate,
    loading = false,
}: ChatWindowProps) {
    const router = useRouter();

    const [messageText, setMessageText] = useState('');
    const [isTyping, setIsTyping] = useState(false);
    const [showSearchDialog, setShowSearchDialog] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [searchResults, setSearchResults] = useState<MongoMessage[]>([]);
    const [searching, setSearching] = useState(false);
    const [isSensitive, setIsSensitive] = useState(false);

    // Attachment states
    const [pendingAttachments, setPendingAttachments] = useState<File[]>([]);
    const [uploading, setUploading] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const imageInputRef = useRef<HTMLInputElement>(null);

    // Emoji picker state
    const [showEmojiPicker, setShowEmojiPicker] = useState(false);

    const handleToggleReaction = async (messageId: string, emoji: string) => {
        try {
            const response = await fetch(
                `/api/chat/conversations/${conversationId}/messages/${messageId}/reaction`,
                {
                    method: 'PATCH',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ emoji }),
                }
            );
            if (!response.ok) return;
            const data = await response.json();
            // Update locally so the reaction shows immediately
            const updatedMessages = messages.map((m) =>
                m._id?.toString() === messageId ? { ...m, reactions: data.reactions } : m
            );
            if (onMessagesUpdate) {
                onMessagesUpdate(updatedMessages);
            }
        } catch {
            // Ignore reaction errors
        }
    };

    // Voice recording state
    const [isRecording, setIsRecording] = useState(false);
    const [recordingTime, setRecordingTime] = useState(0);
    const mediaRecorderRef = useRef<MediaRecorder | null>(null);
    const chunksRef = useRef<Blob[]>([]);
    const recordingTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

    // Report dialog state
    const [showReportDialog, setShowReportDialog] = useState(false);
    const [reportReason, setReportReason] = useState('spam');
    const [reportDescription, setReportDescription] = useState('');
    const [reportOccurredAt, setReportOccurredAt] = useState('');
    const [reportImages, setReportImages] = useState<string[]>([]);
    const [reporting, setReporting] = useState(false);

    // Block confirmation state
    const [showBlockDialog, setShowBlockDialog] = useState(false);
    const [blocking, setBlocking] = useState(false);

    // Delete confirmation state
    const [showDeleteDialog, setShowDeleteDialog] = useState(false);
    const [deleting, setDeleting] = useState(false);

    const scrollAreaRef = useRef<HTMLDivElement>(null);
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const textareaRef = useRef<HTMLTextAreaElement>(null);
    const inputContainerRef = useRef<HTMLDivElement>(null);

    // Track conversationId so we know when a new conversation opens
    const prevConversationIdRef = useRef<string | null>(null);
    const [showNewMessageNotice, setShowNewMessageNotice] = useState(false);
    const prevMessagesCountRef = useRef(messages.length);

    // When a new conversation opens, scroll only after data has loaded.
    // New messages in the open conversation keep the user's current scroll position.
    useEffect(() => {
        const scrollArea = scrollAreaRef.current;
        if (!scrollArea || loading) return;

        const isNewConversation = prevConversationIdRef.current !== conversationId;
        if (isNewConversation) {
            prevConversationIdRef.current = conversationId;
            prevMessagesCountRef.current = messages.length;
            setShowNewMessageNotice(false);

            // Wait for layout (including product cards and images) before scrolling to the bottom.
            requestAnimationFrame(() => {
                const currentScrollArea = scrollAreaRef.current;
                if (!currentScrollArea) return;
                currentScrollArea.scrollTop = currentScrollArea.scrollHeight;
                requestAnimationFrame(() => {
                    if (scrollAreaRef.current) {
                        scrollAreaRef.current.scrollTop = scrollAreaRef.current.scrollHeight;
                    }
                });
            });
            return;
        }

        // New messages in the open conversation: notify only if the user is reading older messages.
        if (messages.length > prevMessagesCountRef.current) {
            prevMessagesCountRef.current = messages.length;
            const isNearBottom = scrollArea.scrollHeight - scrollArea.scrollTop - scrollArea.clientHeight < 150;
            if (isNearBottom) {
                scrollArea.scrollTop = scrollArea.scrollHeight;
                setShowNewMessageNotice(false);
            } else {
                setShowNewMessageNotice(true);
            }
            return;
        }
        prevMessagesCountRef.current = messages.length;
    }, [messages, conversationId, loading]);

    // Scroll to the bottom when "New messages" is clicked
    const scrollToNewMessages = () => {
        const scrollArea = scrollAreaRef.current;
        if (scrollArea) {
            scrollArea.scrollTop = scrollArea.scrollHeight;
        }
        setShowNewMessageNotice(false);
    };

    // Cleanup recording timer on unmount
    useEffect(() => {
        return () => {
            if (recordingTimerRef.current) clearInterval(recordingTimerRef.current);
        };
    }, []);

    // Get initials for avatar
    const getInitials = (name: string) => {
        return name
            .split(' ')
            .map((n) => n[0])
            .join('')
            .toUpperCase()
            .slice(0, 2);
    };

    // Format message time
    const formatMessageTime = (date: Date) => {
        const parsed = new Date(date);
        if (Number.isNaN(parsed.getTime())) return "";
        return format(parsed, 'HH:mm', { locale: vi });
    };

    // Handle send message
    const handleSend = () => {
        if (messageText.trim() || pendingAttachments.length > 0) {
            onSendMessage(messageText.trim(), pendingAttachments.length > 0 ? pendingAttachments : undefined, isSensitive);
            setMessageText('');
            setIsSensitive(false);
            setPendingAttachments([]);
            textareaRef.current?.focus();
        }
    };

    // Handle key press
    const handleKeyPress = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
        if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
            e.preventDefault();
            handleSend();
        }
    };

    // ─── Emoji picker ─────────────────────────────────────────────
    const insertEmoji = (emoji: string) => {
        const textarea = textareaRef.current;
        if (!textarea) {
            setMessageText((prev) => prev + emoji);
            return;
        }
        const start = textarea.selectionStart ?? messageText.length;
        const end = textarea.selectionEnd ?? messageText.length;
        const newText = messageText.slice(0, start) + emoji + messageText.slice(end);
        setMessageText(newText);
        // Restore cursor position after state update
        requestAnimationFrame(() => {
            textarea.focus();
            const pos = start + emoji.length;
            textarea.setSelectionRange(pos, pos);
        });
    };

    // ─── File / image attachment ──────────────────────────────────
    const validateFile = (file: File): string | null => {
        if (file.size > 5 * 1024 * 1024) {
            return `File "${file.name}" is too large (max 5MB)`;
        }
        return null;
    };

    const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
        const files = e.target.files;
        if (!files || files.length === 0) return;

        const newFiles: File[] = [];
        for (let i = 0; i < files.length; i++) {
            const file = files[i];
            const error = validateFile(file);
            if (error) {
                alert(error);
                continue;
            }
            newFiles.push(file);
        }

        if (newFiles.length > 0) {
            setPendingAttachments((prev) => [...prev, ...newFiles]);
        }
        // Reset the input so the same file can be selected again
        e.target.value = '';
    };

    const removePendingAttachment = (index: number) => {
        setPendingAttachments((prev) => prev.filter((_, i) => i !== index));
    };

    // ─── Voice recording ──────────────────────────────────────────
    const startRecording = async () => {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            const recorder = new MediaRecorder(stream, { mimeType: 'audio/webm' });
            mediaRecorderRef.current = recorder;
            chunksRef.current = [];

            recorder.ondataavailable = (e) => {
                if (e.data.size > 0) chunksRef.current.push(e.data);
            };

            recorder.onstop = () => {
                stream.getTracks().forEach((track) => track.stop());
                const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
                const file = new File([blob], `voice-${Date.now()}.webm`, { type: 'audio/webm' });
                if (blob.size > 0) {
                    setPendingAttachments((prev) => [...prev, file]);
                }
            };

            recorder.start();
            setIsRecording(true);
            setRecordingTime(0);
            recordingTimerRef.current = setInterval(() => {
                setRecordingTime((t) => t + 1);
            }, 1000);
        } catch (err) {
            console.error('Microphone access denied:', err);
            alert('Cannot access the microphone. Allow microphone access in your browser.');
        }
    };

    const stopRecording = () => {
        if (mediaRecorderRef.current && isRecording) {
            mediaRecorderRef.current.stop();
            setIsRecording(false);
            if (recordingTimerRef.current) {
                clearInterval(recordingTimerRef.current);
                recordingTimerRef.current = null;
            }
        }
    };

    const cancelRecording = () => {
        if (mediaRecorderRef.current && isRecording) {
            mediaRecorderRef.current.stop();
            mediaRecorderRef.current.stream.getTracks().forEach((t) => t.stop());
            chunksRef.current = [];
            setIsRecording(false);
            if (recordingTimerRef.current) {
                clearInterval(recordingTimerRef.current);
                recordingTimerRef.current = null;
            }
        }
    };

    const formatRecordingTime = (seconds: number) => {
        const m = Math.floor(seconds / 60);
        const s = seconds % 60;
        return `${m}:${s.toString().padStart(2, '0')}`;
    };

    // ─── Search messages ──────────────────────────────────────────
    const handleSearchMessages = async (query: string) => {
        if (query.trim().length < 2) {
            setSearchResults([]);
            return;
        }

        setSearching(true);
        try {
            const response = await fetch(`/api/chat/conversations/${conversationId}/messages/search?query=${encodeURIComponent(query)}`);
            if (response.ok) {
                const data = await response.json();
                setSearchResults(data.messages || []);
            }
        } catch (error) {
            console.error('Failed to search messages:', error);
        } finally {
            setSearching(false);
        }
    };

    // ─── Block user ───────────────────────────────────────────────
    const handleBlockUser = async () => {
        try {
            setBlocking(true);
            const response = await fetch(`/api/chat/conversations/${conversationId}/block`, {
                method: 'POST',
            });
            if (response.ok) {
                setShowBlockDialog(false);
                alert('This user is blocked. This conversation will be hidden.');
                router.push('/chat');
            } else {
                const data = await response.json();
                alert(data.error || 'Could not block this user');
            }
        } catch (err: any) {
            console.error('Block error:', err);
            alert(err.message || 'Could not block this user');
        } finally {
            setBlocking(false);
        }
    };

    // ─── Report conversation ──────────────────────────────────────
    const handleReport = async () => {
        if (!reportDescription.trim()) {
            alert('Please describe the reason for this report');
            return;
        }
        if (!reportOccurredAt) {
            alert('Please choose when the incident happened');
            return;
        }
        if (reportImages.length < 1) {
            alert('Please attach at least 1 image as evidence');
            return;
        }
        try {
            setReporting(true);
            const response = await fetch(`/api/chat/conversations/${conversationId}/report`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    reason: reportReason,
                    description: reportDescription.trim(),
                    imageUrls: reportImages,
                    occurredAt: reportOccurredAt || null,
                }),
            });
            if (response.ok) {
                setShowReportDialog(false);
                setReportDescription('');
                setReportOccurredAt('');
                setReportImages([]);
                alert('Thanks for the report. The moderation team will review it as soon as possible.');
            } else {
                const data = await response.json();
                alert(data.error || 'Could not submit the report');
            }
        } catch (err: any) {
            console.error('Report error:', err);
            alert(err.message || 'Could not submit the report');
        } finally {
            setReporting(false);
        }
    };

    // ─── Delete conversation ──────────────────────────────────────
    const handleDeleteConversation = async () => {
        try {
            setDeleting(true);
            const response = await fetch(`/api/chat/conversations/${conversationId}/delete`, {
                method: 'DELETE',
            });
            if (response.ok) {
                setShowDeleteDialog(false);
                router.push('/chat');
            } else {
                const data = await response.json();
                alert(data.error || 'Could not delete the conversation');
            }
        } catch (err: any) {
            console.error('Delete error:', err);
            alert(err.message || 'Could not delete the conversation');
        } finally {
            setDeleting(false);
        }
    };

    // ─── Sensitive message reveal ────────────────────────────────
    const handleRevealMessage = async (messageId: string) => {
        try {
            const response = await fetch(`/api/chat/conversations/${conversationId}/messages/${messageId}/reveal`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
            });
            if (!response.ok) {
                const data = await response.json();
                alert(data.error || 'Could not reveal the sensitive message');
                return;
            }
            // Update the message in state instead of reloading the page
            const updatedMessages = messages.map((m) => {
                if (m._id?.toString() === messageId) {
                    return { ...m, revealedBy: [...(m.revealedBy || []), currentUserId] };
                }
                return m;
            });
            onMessagesUpdate?.(updatedMessages);
            // Reveal the message in place without scrolling
        } catch (err: any) {
            console.error('Reveal error:', err);
            alert('Could not reveal the sensitive message');
        }
    };

    // ─── Call buttons ───────────────────────
    const handleCall = (callType: 'voice' | 'video') => {
        onStartCall?.(callType);
    };

    // Group messages by date
    // Hide call-signal messages from the chat UI — they are only a signaling channel
    const visibleMessages = useMemo(
        () => messages.filter((m) => m.type !== 'call-signal'),
        [messages]
    );
    const groupMessagesByDate = (messages: MongoMessage[]) => {
        const groups: { [key: string]: MongoMessage[] } = {};
        messages.forEach((message) => {
            const parsed = new Date(message.createdAt);
            const date = Number.isNaN(parsed.getTime()) ? "Unknown date" : format(parsed, 'dd/MM/yyyy', { locale: vi });
            if (!groups[date]) {
                groups[date] = [];
            }
            groups[date].push(message);
        });
        return groups;
    };

    const messageGroups = groupMessagesByDate(visibleMessages);

    return (
        <>
            <div className="flex h-full w-full flex-col min-h-0 min-w-0 bg-white">
                {/* Header */}
                <div className="flex items-center justify-between border-b p-4 flex-shrink-0">
                        <div className="flex items-center gap-3">
                            <div className="relative">
                                {recipientUserId && !recipientDeleted ? (
                                    <Link href={`/profile/${recipientUserId}`} title={`View ${recipientName}'s profile`}>
                                        <Avatar className={`h-10 w-10 transition-transform hover:scale-105 ${recipientDeleted ? "grayscale opacity-60" : ""}`}>
                                            {recipientDeleted ? (
                                                <AvatarFallback className="bg-gray-200 text-gray-400">
                                                    <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
                                                </AvatarFallback>
                                            ) : (
                                                <>
                                                    <AvatarImage src={recipientAvatar} alt={recipientName} />
                                                    <AvatarFallback className="bg-gradient-to-br from-blue-500 to-purple-500 text-white">
                                                        {getInitials(recipientName)}
                                                    </AvatarFallback>
                                                </>
                                            )}
                                        </Avatar>
                                        {isOnline && !recipientDeleted && (
                                            <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full bg-green-500 border-2 border-white" />
                                        )}
                                    </Link>
                                ) : (
                                    <>
                                        <Avatar className={`h-10 w-10 ${recipientDeleted ? "grayscale opacity-60" : ""}`}>
                                            {recipientDeleted ? (
                                                <AvatarFallback className="bg-gray-200 text-gray-400">
                                                    <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
                                                </AvatarFallback>
                                            ) : (
                                                <>
                                                    <AvatarImage src={recipientAvatar} alt={recipientName} />
                                                    <AvatarFallback className="bg-gradient-to-br from-blue-500 to-purple-500 text-white">
                                                        {getInitials(recipientName)}
                                                    </AvatarFallback>
                                                </>
                                            )}
                                        </Avatar>
                                        {isOnline && !recipientDeleted && (
                                            <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full bg-green-500 border-2 border-white" />
                                        )}
                                    </>
                                )}
                            </div>
                            <div>
                                {recipientUserId && !recipientDeleted ? (
                                    <Link href={`/profile/${recipientUserId}`} className="hover:text-primary transition-colors">
                                        <h3 className={`font-semibold ${recipientDeleted ? "text-gray-400 italic" : "text-gray-900"}`}>{recipientName}</h3>
                                    </Link>
                                ) : (
                                    <h3 className={`font-semibold ${recipientDeleted ? "text-gray-400 italic" : "text-gray-900"}`}>{recipientName}</h3>
                                )}
                                <p className="text-xs text-gray-500">
                                    {recipientDeleted ? 'Account deleted' : isOnline ? 'Active' : 'Inactive'}
                                </p>
                            </div>
                        </div>

                    <div className="flex items-center gap-2">
                        <Button
                            variant="ghost"
                            size="icon"
                            className="rounded-full"
                            onClick={() => setShowSearchDialog(true)}
                            title="Search messages"
                        >
                            <Search className="h-5 w-5 text-gray-600" />
                        </Button>
                        <Button
                            variant="ghost"
                            size="icon"
                            className="rounded-full"
                            onClick={() => handleCall('voice')}
                            title="Voice call"
                        >
                            <Phone className="h-5 w-5 text-gray-600" />
                        </Button>
                        <Button
                            variant="ghost"
                            size="icon"
                            className="rounded-full"
                            onClick={() => handleCall('video')}
                            title="Video call"
                        >
                            <Video className="h-5 w-5 text-gray-600" />
                        </Button>
                        {/* Combined menu: info plus conversation actions */}
                        <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    className={cn(
                                        "rounded-full transition-colors",
                                        showInfoPanel ? "bg-blue-50 text-blue-600 hover:bg-blue-100" : "text-gray-600 hover:bg-gray-100"
                                    )}
                                    title={showInfoPanel ? "Close details" : "Info and options"}
                                >
                                    <Info className="h-5 w-5" />
                                </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-56">
                                <DropdownMenuItem onClick={onToggleInfoPanel}>
                                    <Info className="h-4 w-4 mr-2" />
                                    {showInfoPanel ? 'Close details' : 'View info'}
                                </DropdownMenuItem>
                                <DropdownMenuItem onClick={() => setShowSearchDialog(true)}>
                                    <Search className="h-4 w-4 mr-2" />
                                    Search this conversation
                                </DropdownMenuItem>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem
                                    onClick={() => setShowReportDialog(true)}
                                    className="text-red-600 focus:text-red-600"
                                >
                                    <Flag className="h-4 w-4 mr-2" />
                                    Report conversation
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                    onClick={() => setShowBlockDialog(true)}
                                    className="text-red-600 focus:text-red-600"
                                >
                                    <Ban className="h-4 w-4 mr-2" />
                                    Block user
                                </DropdownMenuItem>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem
                                    onClick={() => setShowDeleteDialog(true)}
                                    className="text-red-600 focus:text-red-600"
                                >
                                    <Trash2 className="h-4 w-4 mr-2" />
                                    Delete conversation
                                </DropdownMenuItem>
                            </DropdownMenuContent>
                        </DropdownMenu>
                    </div>
                </div>

                {/* Messages */}
                <div className="flex-1 overflow-y-auto p-4 min-h-0 space-y-4 relative" ref={scrollAreaRef}>
                    <div className="space-y-4">
                        {/* Load more button */}
                        {hasMore && onLoadMore && (
                            <div className="flex justify-center py-2">
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={onLoadMore}
                                    className="text-xs"
                                >
                                    Load more messages
                                </Button>
                            </div>
                        )}
                        {Object.entries(messageGroups).map(([date, msgs]) => (
                            <div key={date}>
                                {/* Date separator */}
                                <div className="flex items-center justify-center my-4">
                                    <span className="bg-gray-100 text-gray-600 text-xs px-3 py-1 rounded-full">
                                        {date}
                                    </span>
                                </div>

                                {/* Messages for this date */}
                                {msgs.map((message, index) => {
                                    const isCurrentUser = message.senderId === currentUserId;
                                    const showAvatar =
                                        index === msgs.length - 1 ||
                                        msgs[index + 1]?.senderId !== message.senderId;
                                    const isRevealed = !message.sensitive || message.revealedBy?.includes(currentUserId);

                                    return (
                                        <div
                                            id={`message-bubble-${message._id?.toString()}`}
                                            key={message._id?.toString()}
                                            className={cn(
                                                'flex gap-2 mb-2',
                                                isCurrentUser ? 'justify-end' : 'justify-start'
                                            )}
                                        >
                                            <div className={cn('flex w-fit max-w-[70%] min-w-0 flex-col', isCurrentUser ? 'items-end' : 'items-start')}>
                                            {!isCurrentUser && (
                                                <Avatar className="h-8 w-8 flex-shrink-0">
                                                    {showAvatar ? (
                                                        <>
                                                            <AvatarImage src={recipientAvatar} alt={recipientName} />
                                                            <AvatarFallback className="bg-gradient-to-br from-green-500 to-emerald-600 text-white text-xs">
                                                                {getInitials(recipientName)}
                                                            </AvatarFallback>
                                                        </>
                                                    ) : (
                                                        <div className="w-full h-full" />
                                                    )}
                                                </Avatar>
                                            )}

                                            <div
                                                className={cn(
                                                    'w-fit max-w-full break-words rounded-2xl px-4 py-2',
                                                    isCurrentUser
                                                        ? 'bg-primary text-white'
                                                        : 'bg-gray-100 text-gray-900'
                                                )}
                                            >
                                                {/* Attachments */}
                                                {message.attachments && message.attachments.length > 0 && (
                                                    <div className="mb-2 space-y-2">
                                                        {message.attachments.map((attachment, idx) => (
                                                            <div key={idx}>
                                                                {attachment.type === 'image' && (
                                                                    <img
                                                                        src={attachment.url}
                                                                        alt={attachment.filename || 'Image'}
                                                                        className="rounded-lg max-w-full h-auto max-h-48 object-cover"
                                                                    />
                                                                )}
                                                                {attachment.type === 'file' && (
                                                                    <div className="flex items-center gap-2 bg-black/10 rounded-lg p-2">
                                                                        <Paperclip className="h-4 w-4" />
                                                                        <span className="text-sm">{attachment.filename}</span>
                                                                    </div>
                                                                )}
                                                                {attachment.type === 'voice' && (
                                                                    <div className="flex items-center gap-2 bg-black/10 rounded-lg p-2">
                                                                        <Mic className="h-4 w-4" />
                                                                        <span className="text-sm">
                                                                            {attachment.duration ? `${Math.floor(attachment.duration / 60)}:${(attachment.duration % 60).toString().padStart(2, '0')}` : 'Voice'}
                                                                        </span>
                                                                    </div>
                                                                )}
                                                            </div>
                                                        ))}
                                                    </div>
                                                )}

                                                {/* Text content */}
                                                {message.text && (isRevealed ? (
                                                    <div className={cn('space-y-1', isCurrentUser ? 'text-center' : 'text-left')}>
                                                        {renderMessageText(message.text)}
                                                        
                                                        {message.sensitive && isCurrentUser && (
                                                            <span className="inline-flex ml-2 text-[0.625rem] text-amber-600 bg-amber-50 border border-amber-200 rounded-full px-2 py-0.5 align-middle">🔒 Sensitive</span>
                                                        )}
                                                    </div>
                                                ) : (
                                                    <div className="flex flex-col items-center gap-2 bg-black/10 rounded-lg p-4 my-1">
                                                        <span className="text-lg">🔒</span>
                                                        <p className="text-xs text-gray-600">Sensitive message</p>
                                                        <Button
                                                            variant="outline"
                                                            size="sm"
                                                            className="text-xs"
                                                            onClick={() => handleRevealMessage(message._id?.toString() || '')}
                                                        >
                                                            Tap to view
                                                        </Button>
                                                    </div>
                                                ))}

                                            </div>

                                            {/* Timestamp and seen status — outside the chat bubble */}
                                            <div className={cn("flex items-center gap-1 mt-1", isCurrentUser ? "justify-end" : "justify-start")}>
                                                <p className="text-[0.625rem] text-gray-400">
                                                    {formatMessageTime(message.createdAt)}
                                                </p>
                                                {isCurrentUser && message.readBy?.some(id => id !== currentUserId) && (
                                                    <span className="text-[0.625rem] text-blue-500 font-medium">Viewed</span>
                                                )}
                                            </div>

                                            {/* Reactions — directly under the message bubble */}
                                            <ReactionRow
                                                reactions={message.reactions}
                                                currentUserId={currentUserId}
                                                messageId={message._id?.toString() || ''}
                                                onToggleReaction={handleToggleReaction}
                                                alignment={isCurrentUser ? 'right' : 'left'}
                                            />
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        ))}

                        {/* Typing indicator */}
                        {typingUsers.length > 0 && (
                            <div className="flex items-center gap-2">
                                <Avatar className="h-8 w-8">
                                    <AvatarImage src={recipientAvatar} alt={recipientName} />
                                    <AvatarFallback className="bg-gradient-to-br from-green-500 to-emerald-600 text-white text-xs">
                                        {getInitials(recipientName)}
                                    </AvatarFallback>
                                </Avatar>
                                <div className="bg-gray-100 rounded-2xl px-4 py-3">
                                    <div className="flex gap-1">
                                        <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" />
                                        <span
                                            className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"
                                            style={{ animationDelay: '0.1s' }}
                                        />
                                        <span
                                            className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"
                                            style={{ animationDelay: '0.2s' }}
                                        />
                                    </div>
                                </div>
                            </div>
                        )}
                        <div ref={messagesEndRef} />
                        {/* "New messages" notice when a message arrives while the user is scrolled up */}
                        {showNewMessageNotice && (
                            <div className="flex justify-center py-2">
                                <button
                                    type="button"
                                    onClick={scrollToNewMessages}
                                    className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-xs font-medium text-primary shadow-md ring-1 ring-gray-200 hover:bg-gray-50 transition-colors"
                                >
                                    <ChevronDown className="h-3.5 w-3.5" />
                                    New messages
                                </button>
                            </div>
                        )}
                    </div>
                </div>

                {/* Pending attachments preview */}
                {pendingAttachments.length > 0 && (
                    <div className="border-t px-4 py-2 flex-shrink-0">
                        <div className="flex flex-wrap gap-2 items-center">
                            {pendingAttachments.map((file, index) => (
                                <div
                                    key={index}
                                    className="relative flex items-center gap-2 bg-gray-100 rounded-lg px-3 py-1.5"
                                >
                                    <span className="text-sm text-gray-700 max-w-[160px] truncate">
                                        {file.name}
                                    </span>
                                    <span className="text-xs text-gray-500">
                                        {(file.size / 1024).toFixed(0)}KB
                                    </span>
                                    <button
                                        onClick={() => removePendingAttachment(index)}
                                        className="text-gray-400 hover:text-red-500 transition-colors"
                                        title="Remove attachment"
                                    >
                                        <X className="h-3.5 w-3.5" />
                                    </button>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {/* Input */}
                <div ref={inputContainerRef} className="border-t p-4 flex-shrink-0 relative">
                    {/* Hidden file inputs */}
                    <input
                        ref={fileInputRef}
                        type="file"
                        multiple
                        className="hidden"
                        accept="*/*"
                        onChange={handleFileSelect}
                    />
                    <input
                        ref={imageInputRef}
                        type="file"
                        multiple
                        accept="image/*"
                        className="hidden"
                        onChange={handleFileSelect}
                    />

                    {/* Voice recording indicator */}
                    {isRecording && (
                        <div className="flex items-center gap-3 mb-2 bg-red-50 border border-red-200 rounded-lg px-4 py-2">
                            <span className="relative flex h-3 w-3">
                                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                                <span className="relative inline-flex rounded-full h-3 w-3 bg-red-500"></span>
                            </span>
                            <span className="text-sm font-medium text-red-600">
                                Recording {formatRecordingTime(recordingTime)}
                            </span>
                            <div className="ml-auto flex gap-2">
                                <Button variant="outline" size="sm" onClick={cancelRecording}>
                                    Cancel
                                </Button>
                                <Button size="sm" className="bg-red-500 hover:bg-red-600 text-white" onClick={stopRecording}>
                                    Send recording
                                </Button>
                            </div>
                        </div>
                    )}

                    <div className="flex items-end gap-2">
                        <div className="flex gap-1">
                            <Button
                                variant="ghost"
                                size="icon"
                                className="rounded-full flex-shrink-0"
                                title="Attach file"
                                onClick={() => fileInputRef.current?.click()}
                                disabled={uploading}
                            >
                                <Paperclip className="h-5 w-5 text-gray-600" />
                            </Button>
                            <Button
                                variant="ghost"
                                size="icon"
                                className="rounded-full flex-shrink-0"
                                title="Attach image"
                                onClick={() => imageInputRef.current?.click()}
                                disabled={uploading}
                            >
                                <ImageIcon className="h-5 w-5 text-gray-600" />
                            </Button>
                            <Button
                                variant="ghost"
                                size="icon"
                                className={cn(
                                    "rounded-full flex-shrink-0",
                                    isRecording && "text-red-500"
                                )}
                                title={isRecording ? "Stop recording" : "Voice note"}
                                onClick={isRecording ? stopRecording : startRecording}
                            >
                                <Mic className="h-5 w-5" />
                            </Button>
                        </div>

                        <div className="flex-1 relative">
                            <Textarea
                                ref={textareaRef}
                                value={messageText}
                                onChange={(e) => setMessageText(e.target.value)}
                                onKeyDown={handleKeyPress}
                                placeholder="Type a message..."
                                className="min-h-[44px] max-h-32 resize-none pr-10"
                                rows={1}
                            />
                            <Button
                                variant="ghost"
                                size="icon"
                                className={cn(
                                    "absolute right-2 bottom-1/2 translate-y-1/2 rounded-full",
                                    showEmojiPicker && "bg-gray-100"
                                )}
                                title="Emoji"
                                onClick={() => setShowEmojiPicker(!showEmojiPicker)}
                            >
                                <Smile className="h-5 w-5 text-gray-600" />
                            </Button>
                        </div>

                        <Button
                            variant={isSensitive ? "default" : "outline"}
                            size="icon"
                            className={cn(
                                "rounded-full flex-shrink-0 border-2 transition-all",
                                isSensitive
                                    ? "bg-red-600 border-red-600 text-white hover:bg-red-700 hover:border-red-700 shadow-md ring-2 ring-red-200"
                                    : "bg-white border-gray-300 text-gray-400 hover:border-gray-400 hover:text-gray-500"
                            )}
                            onClick={() => setIsSensitive(!isSensitive)}
                            title={isSensitive ? "Unmark as sensitive — outgoing messages stay hidden until the recipient taps to view" : "Mark as sensitive - outgoing messages are hidden until the recipient taps to view"}
                        >
                            <Lock className="h-4 w-4" />
                        </Button>

                        <Button
                            onClick={handleSend}
                            disabled={(!messageText.trim() && pendingAttachments.length === 0) || uploading}
                            className="rounded-full h-11 w-11 p-0 flex-shrink-0 bg-primary hover:bg-primary/90"
                        >
                            {uploading ? (
                                <Loader2 className="h-5 w-5 animate-spin" />
                            ) : (
                                <Send className="h-5 w-5" />
                            )}
                        </Button>
                    </div>

                    {/* Emoji picker — portaled into document.body so chat overflow does not clip it */}
                    {showEmojiPicker && (
                        <EmojiPickerPortal
                            inputRef={inputContainerRef}
                            onClose={() => setShowEmojiPicker(false)}
                            onSelect={(emoji) => {
                                // Insert the emoji without closing the panel — keep picking.
                                // Press the emoji button again to close it.
                                insertEmoji(emoji);
                            }}
                        />
                    )}
                </div>

                {/* Search Messages Dialog */}
                <Dialog open={showSearchDialog} onOpenChange={setShowSearchDialog}>
                    <DialogContent className="sm:max-w-md">
                        <DialogHeader>
                            <DialogTitle>Search messages</DialogTitle>
                        </DialogHeader>
                        <div className="space-y-4">
                            <Input
                                placeholder="Enter a search keyword..."
                                value={searchQuery}
                                onChange={(e) => {
                                    setSearchQuery(e.target.value);
                                    handleSearchMessages(e.target.value);
                                }}
                            />
                            <ScrollArea className="h-[300px]">
                                {searching ? (
                                    <div className="flex items-center justify-center py-8">
                                        <span className="text-gray-400 text-sm">Searching...</span>
                                    </div>
                                ) : searchQuery.length < 2 ? (
                                    <p className="text-center text-gray-500 text-sm py-8">
                                        Enter at least 2 characters to search
                                    </p>
                                ) : searchResults.length === 0 ? (
                                    <p className="text-center text-gray-500 text-sm py-8">
                                        No messages found
                                    </p>
                                ) : (
                                    <div className="space-y-2">
                                        {searchResults.map((msg) => (
                                            <div
                                                key={msg._id?.toString()}
                                                className="p-3 bg-gray-50 rounded-lg cursor-pointer hover:bg-gray-100"
                                                onClick={() => {
                                                    setShowSearchDialog(false);
                                                    // Scroll to message (implementation depends on parent)
                                                }}
                                            >
                                                <p className="text-sm text-gray-900 line-clamp-2">
                                                    {msg.text}
                                                </p>
                                                <p className="text-xs text-gray-500 mt-1">
                                                    {formatMessageTime(msg.createdAt)}
                                                </p>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </ScrollArea>
                        </div>
                    </DialogContent>
                </Dialog>

                {/* Report Dialog */}
                <Dialog open={showReportDialog} onOpenChange={setShowReportDialog}>
                    <DialogContent className="sm:max-w-md">
                        <DialogHeader>
                            <DialogTitle className="flex items-center gap-2">
                                <Flag className="h-5 w-5 text-red-500" />
                                Report conversation
                            </DialogTitle>
                        </DialogHeader>
                        <div className="space-y-4">
                            <div className="space-y-2">
                                <label className="text-sm font-medium text-gray-700">Report reason</label>
                                <div className="space-y-1">
                                    {REPORT_REASONS.map((reason) => (
                                        <label
                                            key={reason.value}
                                            className="flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-gray-50 cursor-pointer"
                                        >
                                            <input
                                                type="radio"
                                                name="report-reason"
                                                value={reason.value}
                                                checked={reportReason === reason.value}
                                                onChange={() => setReportReason(reason.value)}
                                                className="accent-red-500"
                                            />
                                            <span className="text-sm text-gray-700">{reason.label}</span>
                                        </label>
                                    ))}
                                </div>
                            </div>
                            <div className="space-y-2">
                                <label className="text-sm font-medium text-gray-700">
                                    Detailed description <span className="text-red-500">*</span>
                                </label>
                                <Textarea
                                    placeholder="Please describe the issue you're facing in detail..."
                                    value={reportDescription}
                                    onChange={(e) => setReportDescription(e.target.value)}
                                    className="min-h-24"
                                />
                            </div>
                            <ReportEvidenceFields
                                occurredAt={reportOccurredAt}
                                onOccurredAtChange={setReportOccurredAt}
                                imageUrls={reportImages}
                                onImageUrlsChange={setReportImages}
                                disabled={reporting}
                            />
                        </div>
                        <DialogFooter>
                            <Button variant="outline" onClick={() => setShowReportDialog(false)}>
                                Cancel
                            </Button>
                            <Button
                                onClick={handleReport}
                                disabled={reporting || !reportDescription.trim() || !reportOccurredAt || reportImages.length < 1}
                                className="bg-red-500 hover:bg-red-600 text-white"
                            >
                                {reporting ? (
                                    <>
                                        <Loader2 className="h-4 w-4 mr-1 animate-spin" />
                                        Sending...
                                    </>
                                ) : (
                                    'Submit report'
                                )}
                            </Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>

                {/* Block Confirmation Dialog */}
                <Dialog open={showBlockDialog} onOpenChange={setShowBlockDialog}>
                    <DialogContent className="sm:max-w-md">
                        <DialogHeader>
                            <DialogTitle className="flex items-center gap-2">
                                <Ban className="h-5 w-5 text-red-500" />
                                Block user
                            </DialogTitle>
                        </DialogHeader>
                        <div className="space-y-2">
                            <p className="text-sm text-gray-700">
                                Are you sure you want to block <strong>{recipientName}</strong>?
                            </p>
                            <p className="text-sm text-gray-500">
                                This conversation will be hidden and they will no longer be able to message you.
                            </p>
                        </div>
                        <DialogFooter>
                            <Button variant="outline" onClick={() => setShowBlockDialog(false)}>
                                Cancel
                            </Button>
                            <Button
                                onClick={handleBlockUser}
                                disabled={blocking}
                                className="bg-red-500 hover:bg-red-600 text-white"
                            >
                                {blocking ? (
                                    <>
                                        <Loader2 className="h-4 w-4 mr-1 animate-spin" />
                                        Processing...
                                    </>
                                ) : (
                                    'Confirm block'
                                )}
                            </Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>

                {/* Delete Confirmation Dialog */}
                <Dialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
                    <DialogContent className="sm:max-w-md">
                        <DialogHeader>
                            <DialogTitle className="flex items-center gap-2">
                                <Trash2 className="h-5 w-5 text-red-500" />
                                Delete conversation
                            </DialogTitle>
                        </DialogHeader>
                        <div className="space-y-2">
                            <p className="text-sm text-gray-700">
                                Are you sure you want to delete the conversation with <strong>{recipientName}</strong>?
                            </p>
                            <p className="text-sm text-gray-500">
                                This only deletes the conversation on your side. The messages will no longer be shown.
                            </p>
                        </div>
                        <DialogFooter>
                            <Button variant="outline" onClick={() => setShowDeleteDialog(false)}>
                                Cancel
                            </Button>
                            <Button
                                onClick={handleDeleteConversation}
                                disabled={deleting}
                                className="bg-red-500 hover:bg-red-600 text-white"
                            >
                                {deleting ? (
                                    <>
                                        <Loader2 className="h-4 w-4 mr-1 animate-spin" />
                                        Deleting...
                                    </>
                                ) : (
                                    'Confirm delete'
                                )}
                            </Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>
            </div>
        </>
    );
}

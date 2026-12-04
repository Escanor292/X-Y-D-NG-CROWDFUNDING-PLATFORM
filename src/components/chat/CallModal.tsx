/**
 * CallModal — peer-to-peer WebRTC voice/video call UI (free)
 *
 * Three phases:
 * - incoming: incoming call (ring + accept/decline)
 * - ringing: calling, waiting for an answer (cancel)
 * - active/connecting: two-way video plus mic/camera/end controls
 */
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
    PhoneOff,
    PhoneIncoming,
    Video,
    VideoOff,
    Mic,
    MicOff,
    Loader2,
    FlipHorizontal,
} from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { cn } from '@/lib/utils';
import type { CallMode, CallPhase } from '@/hooks/useCall';

function formatDuration(sec: number) {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function getInitials(name: string) {
    return name
        .split(' ')
        .map((w) => w.charAt(0))
        .filter(Boolean)
        .slice(0, 2)
        .join('')
        .toUpperCase();
}

interface CallModalProps {
    phase: CallPhase;
    mode: CallMode;
    isRemoteVideo: boolean;
    muted: boolean;
    cameraOff: boolean;
    callDuration: number;
    recipientName: string;
    recipientAvatar?: string;
    currentUserName: string;
    currentAvatar?: string;
    error: string | null;
    localVideoRef: React.RefObject<HTMLVideoElement | null>;
    remoteVideoRef: React.RefObject<HTMLVideoElement | null>;
    onAccept: () => void;
    onReject: () => void;
    onEnd: () => void;
    onToggleMute: () => void;
    onToggleCamera: () => void;
    onDismissError: () => void;
    visible: boolean;
    onClose: () => void;
}

export function CallModal({
    phase,
    mode,
    isRemoteVideo,
    muted,
    cameraOff,
    callDuration,
    recipientName,
    recipientAvatar,
    currentUserName,
    currentAvatar,
    error,
    localVideoRef,
    remoteVideoRef,
    onAccept,
    onReject,
    onEnd,
    onToggleMute,
    onToggleCamera,
    onDismissError,
    visible,
}: CallModalProps) {
    const [mirrored, setMirrored] = useState(false);
    const [mounted, setMounted] = useState(false);

    useEffect(() => {
        setMounted(true);
    }, []);

    // Auto-close the error/ended notice after a short delay
    useEffect(() => {
        if (!visible || phase !== 'idle') return;
        const t = setTimeout(() => onDismissError(), 4000);
        return () => clearTimeout(t);
    }, [visible, phase, onDismissError]);

    if (!mounted) return null;
    if (!visible && phase === 'idle' && !error) return null;

    const isConnectingOrActive = phase === 'connecting' || phase === 'active';
    const activeVideo = isConnectingOrActive && mode === 'video';
    const statusText =
        phase === 'incoming'
            ? `Incoming ${mode === 'video' ? 'video' : 'voice'} call`
            : phase === 'ringing'
                ? `Calling ${mode === 'video' ? 'video' : 'voice'}...`
                : phase === 'connecting'
                    ? 'Connecting...'
                    : phase === 'active'
                        ? formatDuration(callDuration)
                        : '';

    const controls = (
        <div className="flex items-center justify-center gap-4">
            {(phase === 'active' || phase === 'connecting') && (
                <button
                    onClick={onToggleMute}
                    className={cn(
                        "flex h-14 w-14 items-center justify-center rounded-full transition shadow-lg",
                        muted ? "bg-white text-red-600" : "bg-white/15 text-white hover:bg-white/25"
                    )}
                    title={muted ? 'Turn microphone on' : 'Mute mic'}
                >
                    {muted ? <MicOff className="h-6 w-6" /> : <Mic className="h-6 w-6" />}
                </button>
            )}
            {phase === 'incoming' && (
                <button
                    onClick={onReject}
                    className="flex h-16 w-16 items-center justify-center rounded-full bg-red-600 text-white shadow-lg hover:bg-red-700"
                    title="Reject"
                >
                    <PhoneOff className="h-7 w-7" />
                </button>
            )}
            {(phase === 'ringing' || phase === 'active' || phase === 'connecting') && (
                <button
                    onClick={onEnd}
                    className="flex h-16 w-16 items-center justify-center rounded-full bg-red-600 text-white shadow-lg hover:bg-red-700"
                    title={phase === 'ringing' ? 'Cancel call' : 'End call'}
                >
                    <PhoneOff className="h-7 w-7" />
                </button>
            )}
            {phase === 'incoming' && (
                <button
                    onClick={onAccept}
                    className="flex h-16 w-16 items-center justify-center rounded-full bg-green-500 text-white shadow-lg hover:bg-green-600 animate-pulse"
                    title="Accept"
                >
                    {mode === 'video' ? <Video className="h-7 w-7" /> : <PhoneIncoming className="h-7 w-7" />}
                </button>
            )}
            {(phase === 'active' || phase === 'connecting') && (
                <button
                    onClick={onToggleCamera}
                    className={cn(
                        "flex h-14 w-14 items-center justify-center rounded-full transition shadow-lg",
                        cameraOff ? "bg-white text-red-600" : "bg-white/15 text-white hover:bg-white/25"
                    )}
                    title={cameraOff ? 'Turn camera on' : 'Turn off camera'}
                >
                    {cameraOff ? <VideoOff className="h-6 w-6" /> : <Video className="h-6 w-6" />}
                </button>
            )}
        </div>
    );

    const node = phase === 'idle' ? (
        <div
            className="fixed inset-0 z-[200] flex items-center justify-center"
            onClick={onDismissError}
            role="button"
            tabIndex={0}
            onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ' || event.key === 'Escape') onDismissError();
            }}
        >
            <div className="absolute inset-0 bg-black/50" />
            <div className="relative mx-4 max-w-sm rounded-2xl bg-white px-6 py-5 text-center shadow-2xl">
                <p className="text-sm text-red-600">{error}</p>
                <p className="mt-2 text-xs text-gray-400">Click anywhere to close</p>
            </div>
        </div>
    ) : (
        <div className="fixed inset-0 z-[200] flex flex-col bg-zinc-950 text-white">
            {activeVideo ? (
                <div className="relative min-h-0 flex-1 bg-black">
                    <video
                        ref={remoteVideoRef}
                        autoPlay
                        playsInline
                        className={cn("h-full w-full object-cover", !isRemoteVideo && "hidden")}
                    />
                    {!isRemoteVideo && (
                        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3">
                            <Avatar className="h-28 w-28 ring-4 ring-white/20">
                                <AvatarImage src={recipientAvatar} />
                                <AvatarFallback className="bg-gradient-to-br from-blue-500 to-purple-500 text-3xl text-white">
                                    {getInitials(recipientName)}
                                </AvatarFallback>
                            </Avatar>
                            <p className="text-xl font-semibold">{recipientName}</p>
                            <p className="text-white/70">{statusText}</p>
                        </div>
                    )}
                    <div className={cn(
                        "absolute bottom-28 right-4 h-36 w-28 overflow-hidden rounded-2xl border-2 border-white/70 bg-zinc-800 shadow-2xl sm:bottom-32 sm:right-8 sm:h-48 sm:w-36"
                    )}>
                        <video
                            ref={localVideoRef}
                            autoPlay
                            playsInline
                            muted
                            className={cn("h-full w-full object-cover", mirrored && "scale-x-[-1]", cameraOff && "hidden")}
                        />
                        {cameraOff && (
                            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2">
                                <Avatar className="h-12 w-12">
                                    <AvatarImage src={currentAvatar} />
                                    <AvatarFallback className="bg-gradient-to-br from-blue-500 to-purple-500 text-white">
                                        {getInitials(currentUserName)}
                                    </AvatarFallback>
                                </Avatar>
                                <VideoOff className="h-4 w-4 text-white/70" />
                            </div>
                        )}
                        <button
                            onClick={() => setMirrored(!mirrored)}
                            className="absolute left-2 top-2 rounded-full bg-black/40 p-1.5 text-white hover:bg-black/60"
                            title="Xoay camera"
                        >
                            <FlipHorizontal className="h-3.5 w-3.5" />
                        </button>
                    </div>
                    <div className="absolute inset-x-0 top-0 flex items-center justify-between bg-gradient-to-b from-black/70 to-transparent px-6 py-5">
                        <div>
                            <p className="text-lg font-semibold">{recipientName}</p>
                            <p className="text-sm text-white/80">{mode === 'video' ? 'Video call' : 'Voice call'}</p>
                        </div>
                        <p className="font-mono text-lg">{phase === 'connecting' ? 'Connecting...' : formatDuration(callDuration)}</p>
                    </div>
                </div>
            ) : (
                <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
                    <div className="relative mb-6">
                        <Avatar className="h-36 w-36 ring-4 ring-white/15 sm:h-44 sm:w-44">
                            <AvatarImage src={recipientAvatar} />
                            <AvatarFallback className="bg-gradient-to-br from-blue-500 to-purple-500 text-4xl text-white">
                                {getInitials(recipientName)}
                            </AvatarFallback>
                        </Avatar>
                        {(phase === 'incoming' || phase === 'ringing') && (
                            <span className="absolute bottom-2 right-2 h-7 w-7 rounded-full border-4 border-zinc-950 bg-green-500 animate-pulse" />
                        )}
                    </div>
                    <h3 className="text-3xl font-semibold">{recipientName}</h3>
                    <p className="mt-2 text-lg text-white/70">{statusText}</p>
                    {phase === 'connecting' && <Loader2 className="mt-4 h-6 w-6 animate-spin text-white/80" />}
                    {mode === 'video' && phase !== 'active' && (
                        <p className="mt-3 text-sm text-white/50">The camera turns on once the call is connected</p>
                    )}
                </div>
            )}

            <div className="flex flex-col items-center gap-3 bg-gradient-to-t from-black via-black/80 to-transparent px-6 pb-10 pt-6">
                {error ? <p className="text-sm text-red-300">{error}</p> : null}
                {controls}
                <p className="text-xs text-white/50">
                    {phase === 'incoming' ? 'Accept or decline' : phase === 'ringing' ? 'Waiting for them to pick up' : 'Full-screen call'}
                </p>
            </div>
        </div>
    );

    return createPortal(node, document.body);
}

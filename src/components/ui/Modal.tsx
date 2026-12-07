'use client';

import { useEffect, useId } from 'react';
import { createPortal } from 'react-dom';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { X } from 'lucide-react';

interface ModalProps {
    isOpen: boolean;
    onClose: () => void;
    title?: string;
    description?: string;
    children: React.ReactNode;
    maxWidth?: 'sm' | 'md' | 'lg' | 'xl' | '2xl';
    showCloseButton?: boolean;
    closeOnBackdropClick?: boolean;
    closeOnEscape?: boolean;
}

const maxWidthClasses = {
    sm: 'max-w-sm',
    md: 'max-w-md',
    lg: 'max-w-lg',
    xl: 'max-w-xl',
    '2xl': 'max-w-2xl'
};

/**
 * Modal dùng Radix Dialog cho focus trap, Escape, khoá scroll và trả focus.
 * Vẫn giữ các class hook (.modal-overlay / .modal-content / [data-modal-portal] /
 * body.modal-open) vì globals.css can thiệp z-index dựa trên chúng.
 */
export default function Modal({
    isOpen,
    onClose,
    title,
    description,
    children,
    maxWidth = '2xl',
    showCloseButton = true,
    closeOnBackdropClick = true,
    closeOnEscape = true
}: ModalProps) {
    // Id riêng cho từng modal: id tĩnh trước đây đụng nhau nếu hai modal cùng mở.
    const titleId = useId();
    const descriptionId = useId();

    useEffect(() => {
        if (!isOpen) return;
        document.body.classList.add('modal-open');
        return () => document.body.classList.remove('modal-open');
    }, [isOpen]);

    if (!isOpen) return null;
    if (typeof window === 'undefined') return null;

    return (
        <DialogPrimitive.Root open onOpenChange={(open) => { if (!open) onClose(); }}>
            {createPortal(
                <div data-modal-portal="true">
                    {/* Backdrop do Radix quản lý: bấm ra ngoài = outside content */}
                    <DialogPrimitive.Overlay className="modal-backdrop bg-black/60 backdrop-blur-sm data-[state=open]:animate-in data-[state=open]:fade-in-0" />

                    <DialogPrimitive.Content
                        className="modal-overlay outline-none"
                        onEscapeKeyDown={(e) => {
                            if (!closeOnEscape) e.preventDefault();
                        }}
                        onPointerDownOutside={(e) => {
                            if (!closeOnBackdropClick) {
                                e.preventDefault();
                                return;
                            }
                            // Sonner portal toast ra <body>: bấm vào toast không được đóng modal.
                            if (e.target instanceof Element && e.target.closest('[data-sonner-toaster]')) {
                                e.preventDefault();
                            }
                        }}
                        aria-labelledby={title ? titleId : undefined}
                        aria-describedby={description ? descriptionId : undefined}
                    >
                        {!title && <DialogPrimitive.Title className="sr-only">Dialog</DialogPrimitive.Title>}
                        {!description && <DialogPrimitive.Description className="sr-only" />}

                        <div
                            className={`modal-content bg-white rounded-2xl shadow-2xl w-full ${maxWidthClasses[maxWidth]} max-h-[90vh] overflow-hidden animate-in fade-in zoom-in-95 duration-300 mx-4`}
                        >
                            {/* Header */}
                            {(title || description || showCloseButton) && (
                                <div className="flex items-start justify-between p-6 border-b border-gray-100">
                                    <div className="flex-1">
                                        {title && (
                                            <DialogPrimitive.Title asChild>
                                                <h2 id={titleId} className="text-xl font-bold text-gray-900">
                                                    {title}
                                                </h2>
                                            </DialogPrimitive.Title>
                                        )}
                                        {description && (
                                            <DialogPrimitive.Description asChild>
                                                <p id={descriptionId} className="text-sm text-gray-600 mt-1">
                                                    {description}
                                                </p>
                                            </DialogPrimitive.Description>
                                        )}
                                    </div>
                                    {showCloseButton && (
                                        <button
                                            onClick={onClose}
                                            className="p-2 hover:bg-gray-100 rounded-full transition-colors ml-4 flex-shrink-0"
                                            aria-label="Close modal"
                                        >
                                            <X size={20} className="text-gray-500" />
                                        </button>
                                    )}
                                </div>
                            )}

                            {/* Content */}
                            <div className="max-h-[calc(90vh-120px)] overflow-y-auto">
                                {children}
                            </div>
                        </div>
                    </DialogPrimitive.Content>
                </div>,
                document.body
            )}
        </DialogPrimitive.Root>
    );
}

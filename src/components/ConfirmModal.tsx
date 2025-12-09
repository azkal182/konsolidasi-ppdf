"use client";

import { useEffect, useRef } from "react";

interface ConfirmModalProps {
    isOpen: boolean;
    title: string;
    message: string;
    confirmText?: string;
    cancelText?: string;
    variant?: "default" | "danger" | "success";
    onConfirm: () => void;
    onCancel: () => void;
}

export function ConfirmModal({ isOpen, title, message, confirmText = "Ya", cancelText = "Batal", variant = "default", onConfirm, onCancel }: ConfirmModalProps) {
    const modalRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const handleEscape = (e: KeyboardEvent) => { if (e.key === "Escape" && isOpen) onCancel(); };
        document.addEventListener("keydown", handleEscape);
        return () => document.removeEventListener("keydown", handleEscape);
    }, [isOpen, onCancel]);

    useEffect(() => { if (isOpen && modalRef.current) modalRef.current.focus(); }, [isOpen]);

    if (!isOpen) return null;

    const getBtnStyle = () => {
        switch (variant) {
            case "danger": return "bg-red-500 hover:bg-red-600";
            case "success": return "bg-emerald-500 hover:bg-emerald-600";
            default: return "bg-violet-500 hover:bg-violet-600";
        }
    };

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center">
            <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onCancel} />
            <div ref={modalRef} tabIndex={-1} className="relative bg-white rounded-xl shadow-xl max-w-xs w-full mx-4 overflow-hidden">
                <div className="px-4 py-3 border-b border-gray-200">
                    <h3 className="text-sm font-bold text-gray-900">{title}</h3>
                </div>
                <div className="px-4 py-3">
                    <p className="text-xs text-gray-600">{message}</p>
                </div>
                <div className="flex gap-2 px-4 py-3 bg-gray-50 border-t border-gray-200">
                    <button onClick={onCancel} className="flex-1 py-1.5 px-3 rounded-lg text-xs font-medium text-gray-700 bg-white border border-gray-300 hover:bg-gray-100">{cancelText}</button>
                    <button onClick={onConfirm} className={`flex-1 py-1.5 px-3 rounded-lg text-xs font-medium text-white ${getBtnStyle()}`}>{confirmText}</button>
                </div>
            </div>
        </div>
    );
}

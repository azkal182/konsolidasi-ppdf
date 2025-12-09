"use client";

import type { DepartmentProposals, Department } from "@/types/types";
import { useState } from "react";

interface NewCommitteeViewProps {
    data: DepartmentProposals[];
    departments: Department[];
    onApprove?: (proposalId: string) => void;
    onMove?: (proposalId: string, newDepartmentId: string) => void;
}

export function NewCommitteeView({ data, departments, onApprove, onMove }: NewCommitteeViewProps) {
    const [movingProposal, setMovingProposal] = useState<string | null>(null);

    const getStatusBadge = (status: string, isContested: boolean, isKetua: boolean) => {
        const baseClasses = "inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium";

        // Ketua selalu disepakati
        if (isKetua) {
            return (
                <span className={`${baseClasses} bg-emerald-100 text-emerald-700 border border-emerald-300`}>
                    ✅ Ketua Tetap
                </span>
            );
        }

        if (isContested) {
            return (
                <span className={`${baseClasses} bg-amber-100 text-amber-700 border border-amber-300`}>
                    ⚠️ Diperebutkan
                </span>
            );
        }

        switch (status) {
            case "pending":
                return (
                    <span className={`${baseClasses} bg-yellow-100 text-yellow-700 border border-yellow-300`}>
                        ⏳ Menunggu
                    </span>
                );
            case "disepakati":
                return (
                    <span className={`${baseClasses} bg-emerald-100 text-emerald-700 border border-emerald-300`}>
                        ✅ Disepakati
                    </span>
                );
            case "ditolak":
                return (
                    <span className={`${baseClasses} bg-red-100 text-red-700 border border-red-300`}>
                        ❌ Ditolak
                    </span>
                );
            default:
                return null;
        }
    };

    return (
        <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-xl border border-white/20 overflow-hidden">
            <div className="bg-gradient-to-r from-emerald-600 to-teal-600 px-6 py-4">
                <h2 className="text-xl font-bold text-white flex items-center gap-2">
                    <span>📝</span>
                    Usulan Pengurus Baru
                </h2>
                <p className="text-emerald-100 text-sm mt-1">
                    Daftar usulan kepengurusan periode berikutnya
                </p>
            </div>

            <div className="p-4 space-y-4">
                {data.map((dept) => (
                    <div
                        key={dept.department.id}
                        className="bg-gradient-to-br from-gray-50 to-gray-100 rounded-xl border border-gray-200 overflow-hidden"
                    >
                        {/* Department Header */}
                        <div className="bg-gradient-to-r from-gray-700 to-gray-800 px-4 py-3">
                            <h3 className="font-semibold text-white flex items-center gap-2">
                                <span>🏢</span>
                                {dept.department.name}
                            </h3>
                        </div>

                        <div className="p-4 space-y-3">
                            {/* Ketua Section */}
                            <div>
                                <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">
                                    👑 Ketua
                                </h4>
                                {dept.ketua ? (
                                    <div className="flex items-center justify-between bg-white rounded-lg px-4 py-3 border border-gray-200 shadow-sm">
                                        <div className="flex items-center gap-3">
                                            <div className="h-9 w-9 rounded-full bg-gradient-to-br from-purple-400 to-pink-500 flex items-center justify-center text-white font-semibold text-sm shadow">
                                                {dept.ketua.person.name.charAt(0)}
                                            </div>
                                            <span className="font-medium text-gray-900">
                                                {dept.ketua.person.name}
                                            </span>
                                        </div>
                                        {getStatusBadge(dept.ketua.status, false, true)}
                                    </div>
                                ) : (
                                    <div className="text-gray-400 text-sm italic px-4 py-3 bg-white rounded-lg border border-dashed border-gray-300">
                                        Belum ada usulan ketua
                                    </div>
                                )}
                            </div>

                            {/* Anggota Section */}
                            <div>
                                <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">
                                    👤 Anggota
                                </h4>
                                {dept.anggota.length > 0 ? (
                                    <div className="space-y-2">
                                        {dept.anggota.map((member) => (
                                            <div
                                                key={member.id}
                                                className="bg-white rounded-lg px-4 py-3 border border-gray-200 shadow-sm"
                                            >
                                                <div className="flex items-center justify-between">
                                                    <div className="flex items-center gap-3">
                                                        <div className="h-9 w-9 rounded-full bg-gradient-to-br from-blue-400 to-cyan-500 flex items-center justify-center text-white font-semibold text-sm shadow">
                                                            {member.person.name.charAt(0)}
                                                        </div>
                                                        <span className="font-medium text-gray-900">
                                                            {member.person.name}
                                                        </span>
                                                    </div>
                                                    <div className="flex items-center gap-2">
                                                        {getStatusBadge(member.status, member.isContested, false)}
                                                        {/* Tombol Setujui hanya untuk pending yang tidak contested */}
                                                        {member.status === "pending" && !member.isContested && onApprove && (
                                                            <button
                                                                onClick={() => onApprove(member.id)}
                                                                className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium bg-emerald-500 text-white hover:bg-emerald-600 transition-colors shadow-sm"
                                                            >
                                                                ✓ Setujui
                                                            </button>
                                                        )}
                                                        {/* Tombol Pindah hanya untuk pending */}
                                                        {member.status === "pending" && onMove && (
                                                            <button
                                                                onClick={() => setMovingProposal(movingProposal === member.id ? null : member.id)}
                                                                className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium bg-blue-500 text-white hover:bg-blue-600 transition-colors shadow-sm"
                                                            >
                                                                ↔ Pindah
                                                            </button>
                                                        )}
                                                    </div>
                                                </div>

                                                {/* Move dropdown */}
                                                {movingProposal === member.id && onMove && (
                                                    <div className="mt-3 pt-3 border-t border-gray-100 flex items-center gap-2">
                                                        <span className="text-sm text-gray-600">Pindahkan ke:</span>
                                                        <div className="flex flex-wrap gap-2">
                                                            {departments
                                                                .filter((d) => d.id !== dept.department.id)
                                                                .map((targetDept) => (
                                                                    <button
                                                                        key={targetDept.id}
                                                                        onClick={() => {
                                                                            onMove(member.id, targetDept.id);
                                                                            setMovingProposal(null);
                                                                        }}
                                                                        className="px-3 py-1 text-xs font-medium bg-blue-100 text-blue-700 rounded-full hover:bg-blue-200 transition-colors"
                                                                    >
                                                                        {targetDept.name}
                                                                    </button>
                                                                ))}
                                                        </div>
                                                        <button
                                                            onClick={() => setMovingProposal(null)}
                                                            className="px-2 py-1 text-xs text-gray-500 hover:text-gray-700"
                                                        >
                                                            ✕
                                                        </button>
                                                    </div>
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                ) : (
                                    <div className="text-gray-400 text-sm italic px-4 py-3 bg-white rounded-lg border border-dashed border-gray-300">
                                        Belum ada usulan anggota
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}

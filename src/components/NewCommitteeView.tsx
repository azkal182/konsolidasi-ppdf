"use client";

import type { DepartmentProposals, Department } from "@/types/types";
import { useState } from "react";

interface NewCommitteeViewProps {
    data: DepartmentProposals[];
    departments: Department[];
    onApprove?: (proposalId: string) => void;
    onReject?: (proposalId: string) => void;
    onMove?: (proposalId: string, newDepartmentId: string) => void;
}

export function NewCommitteeView({ data, departments, onApprove, onReject, onMove }: NewCommitteeViewProps) {
    const [movingProposal, setMovingProposal] = useState<string | null>(null);

    const getStatusBadge = (status: string, isContested: boolean, isKetua: boolean) => {
        if (isKetua) return <span className="px-1.5 py-0.5 rounded text-xs bg-emerald-100 text-emerald-700">Ketua</span>;
        if (isContested) return <span className="px-1.5 py-0.5 rounded text-xs bg-amber-100 text-amber-700">Rebut</span>;
        switch (status) {
            case "pending": return <span className="px-1.5 py-0.5 rounded text-xs bg-yellow-100 text-yellow-700">Pending</span>;
            case "disepakati": return <span className="px-1.5 py-0.5 rounded text-xs bg-emerald-100 text-emerald-700">OK</span>;
            case "ditolak": return <span className="px-1.5 py-0.5 rounded text-xs bg-red-100 text-red-700">Tolak</span>;
            default: return null;
        }
    };

    return (
        <div className="bg-white/80 backdrop-blur-sm rounded-xl shadow border border-white/20 overflow-hidden">
            <div className="bg-gradient-to-r from-emerald-600 to-teal-600 px-3 py-2">
                <h2 className="text-sm font-bold text-white">📝 Usulan Pengurus Baru</h2>
            </div>
            <div className="p-2 space-y-2 max-h-[800px] overflow-y-auto">
                {data.filter((dept) => dept.ketua).map((dept) => (
                    <div key={dept.department.id} className="bg-gray-50 rounded-lg border border-gray-200 overflow-hidden">
                        <div className="bg-gray-700 px-2 py-1"><h3 className="font-medium text-white text-xs">🏢 {dept.department.name}</h3></div>
                        <div className="p-2 space-y-1">
                            <div className="text-xs text-gray-500 font-medium">👑 Ketua</div>
                            {dept.ketua ? (
                                <div className="flex items-center justify-between bg-white rounded px-2 py-1.5 border border-gray-200 text-xs">
                                    <div className="flex items-center gap-2">
                                        <div className="h-6 w-6 rounded-full bg-gradient-to-br from-purple-400 to-pink-500 flex items-center justify-center text-white font-semibold text-xs">{dept.ketua.person.name.charAt(0)}</div>
                                        <span className="font-medium text-gray-800 max-w-[300px]">{dept.ketua.person.name}</span>
                                    </div>
                                    {getStatusBadge(dept.ketua.status, false, true)}
                                </div>
                            ) : <div className="text-gray-400 text-xs italic">-</div>}

                            <div className="text-xs text-gray-500 font-medium mt-1">👤 Anggota ({dept.anggota.length})</div>
                            {dept.anggota.length > 0 ? (
                                <div className="space-y-1">
                                    {dept.anggota.map((m, i) => (
                                        <div key={m.id} className="bg-white rounded px-2 py-1.5 border border-gray-200 text-xs">
                                            <div className="flex items-center justify-between">
                                                <div className="flex items-center gap-2">
                                                    <div className="h-6 w-6 rounded-full bg-gradient-to-br from-blue-400 to-cyan-500 flex items-center justify-center text-white font-semibold text-xs">{i + 1}</div>
                                                    <span className="font-medium text-gray-800 max-w-[150px]">{m.person.name}</span>
                                                </div>
                                                <div className="flex items-center gap-1">
                                                    {getStatusBadge(m.status, m.isContested, false)}
                                                    {m.status === "pending" && !m.isContested && onApprove && (
                                                        <button onClick={() => onApprove(m.id)} className="px-1.5 py-0.5 rounded text-xs bg-emerald-500 text-white hover:bg-emerald-600">✓</button>
                                                    )}
                                                    {m.status === "pending" && !m.isContested && onReject && (
                                                        <button onClick={() => onReject(m.id)} className="px-1.5 py-0.5 rounded text-xs bg-red-500 text-white hover:bg-red-600">✕</button>
                                                    )}
                                                    {m.status === "pending" && onMove && (
                                                        <button onClick={() => setMovingProposal(movingProposal === m.id ? null : m.id)} className="px-1.5 py-0.5 rounded text-xs bg-blue-500 text-white hover:bg-blue-600">↔</button>
                                                    )}
                                                </div>
                                            </div>
                                            {movingProposal === m.id && onMove && (
                                                <div className="mt-1 pt-1 border-t border-gray-100 flex flex-wrap gap-1">
                                                    {departments.filter((d) => d.id !== dept.department.id).map((d) => (
                                                        <button key={d.id} onClick={() => { onMove(m.id, d.id); setMovingProposal(null); }} className="px-1.5 py-0.5 text-xs bg-blue-100 text-blue-700 rounded hover:bg-blue-200">{d.name.replace("Departemen ", "")}</button>
                                                    ))}
                                                    <button onClick={() => setMovingProposal(null)} className="px-1 text-xs text-gray-400">✕</button>
                                                </div>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            ) : <div className="text-gray-400 text-xs italic">-</div>}
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}

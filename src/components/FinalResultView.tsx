"use client";

import type { FinalCommitteeByDepartment, ValidationResult } from "@/types/types";

interface FinalResultViewProps {
    validationResult: ValidationResult | null;
    finalCommittee: FinalCommitteeByDepartment[];
    onApproveAll: () => void;
    onFinalize: () => void;
    isFinalized: boolean;
    pendingCount: number;
    contestedCount: number;
}

export function FinalResultView({ validationResult, finalCommittee, onApproveAll, onFinalize, isFinalized, pendingCount, contestedCount }: FinalResultViewProps) {
    const canFinalize = pendingCount === 0 && contestedCount === 0;

    return (
        <div className="bg-white/80 backdrop-blur-sm rounded-xl shadow border border-white/20 overflow-hidden">
            <div className="bg-gradient-to-r from-violet-600 to-purple-600 px-3 py-2">
                <h2 className="text-sm font-bold text-white">🏁 Finalisasi</h2>
            </div>
            <div className="p-3">
                {!isFinalized && (
                    <>
                        <div className="grid grid-cols-2 gap-2 mb-3">
                            <div className={`rounded-lg p-2 border text-center ${contestedCount > 0 ? "bg-amber-50 border-amber-200" : "bg-emerald-50 border-emerald-200"}`}>
                                <div className="text-lg font-bold text-black">{contestedCount}</div>
                                <div className="text-xs text-gray-600">Diperebutkan</div>
                            </div>
                            <div className={`rounded-lg p-2 border text-center ${pendingCount > 0 ? "bg-yellow-50 border-yellow-200" : "bg-emerald-50 border-emerald-200"}`}>
                                <div className="text-lg font-bold text-black">{pendingCount}</div>
                                <div className="text-xs text-gray-600">Menunggu</div>
                            </div>
                        </div>

                        <div className="space-y-2">
                            {pendingCount > 0 && contestedCount === 0 && (
                                <button onClick={onApproveAll} className="w-full py-2 rounded-lg text-xs font-medium text-white bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 shadow">✓ Setujui Semua ({pendingCount})</button>
                            )}
                            {contestedCount > 0 && (
                                <div className="bg-amber-50 border border-amber-200 rounded-lg p-2 text-xs text-amber-700">⚠️ Selesaikan dulu yang diperebutkan</div>
                            )}
                            <button onClick={onFinalize} disabled={!canFinalize} className={`w-full py-2 rounded-lg text-xs font-bold transition-colors ${canFinalize ? "text-white bg-gradient-to-r from-violet-600 to-purple-600 hover:from-violet-700 hover:to-purple-700 shadow" : "bg-gray-200 text-gray-400 cursor-not-allowed"}`}>⚡ Finalize</button>
                        </div>
                    </>
                )}

                {validationResult && !validationResult.isValid && (
                    <div className="mt-3 bg-red-50 border border-red-200 rounded-lg p-2">
                        <div className="text-xs font-medium text-red-700 mb-1">❌ Error:</div>
                        {validationResult.errors.map((e, i) => <div key={i} className="text-xs text-red-600">• {e}</div>)}
                    </div>
                )}

                {isFinalized && validationResult?.isValid && (
                    <>
                        <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-2 mb-3 text-xs text-emerald-700">🎉 Rapat berhasil difinalisasi!</div>
                        <div className="space-y-2">
                            {finalCommittee.map((dept) => (
                                <div key={dept.department.id} className="bg-violet-50 rounded-lg border border-violet-200 overflow-hidden">
                                    <div className="bg-violet-600 px-2 py-1"><span className="font-medium text-white text-xs">🏢 {dept.department.name}</span></div>
                                    <div className="p-2 text-xs">
                                        <div className="text-violet-600 font-medium">👑 Ketua</div>
                                        {dept.ketua ? <div className="bg-white rounded px-2 py-1 mt-1 border border-violet-200 text-black">{dept.ketua.person.name}</div> : <div className="text-gray-400 italic">-</div>}
                                        <div className="text-violet-600 font-medium mt-2">👤 Anggota ({dept.anggota.length})</div>
                                        {dept.anggota.length > 0 ? dept.anggota.map((m, i) => <div key={m.person.id} className="bg-white rounded px-2 py-1 mt-1 border border-violet-200 text-black">{i + 1}. {m.person.name}</div>) : <div className="text-gray-400 italic">-</div>}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </>
                )}
            </div>
        </div>
    );
}

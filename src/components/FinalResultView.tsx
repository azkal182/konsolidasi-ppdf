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

export function FinalResultView({
    validationResult,
    finalCommittee,
    onApproveAll,
    onFinalize,
    isFinalized,
    pendingCount,
    contestedCount,
}: FinalResultViewProps) {
    const canFinalize = pendingCount === 0 && contestedCount === 0;
    const nonContestedPendingCount = pendingCount > 0 ? pendingCount : 0;

    return (
        <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-xl border border-white/20 overflow-hidden">
            <div className="bg-gradient-to-r from-violet-600 to-purple-600 px-6 py-4">
                <h2 className="text-xl font-bold text-white flex items-center gap-2">
                    <span>🏁</span>
                    Finalisasi Rapat
                </h2>
                <p className="text-violet-100 text-sm mt-1">
                    Validasi dan finalisasi daftar pengurus baru
                </p>
            </div>

            <div className="p-6">
                {/* Status Summary */}
                {!isFinalized && (
                    <div className="mb-6 grid grid-cols-2 gap-4">
                        <div className={`rounded-xl p-4 border ${contestedCount > 0 ? 'bg-amber-50 border-amber-200' : 'bg-emerald-50 border-emerald-200'}`}>
                            <div className="flex items-center gap-2">
                                <span className="text-2xl">{contestedCount > 0 ? '⚠️' : '✅'}</span>
                                <div>
                                    <div className="font-bold text-lg">{contestedCount}</div>
                                    <div className="text-sm text-gray-600">Diperebutkan</div>
                                </div>
                            </div>
                        </div>
                        <div className={`rounded-xl p-4 border ${pendingCount > 0 ? 'bg-yellow-50 border-yellow-200' : 'bg-emerald-50 border-emerald-200'}`}>
                            <div className="flex items-center gap-2">
                                <span className="text-2xl">{pendingCount > 0 ? '⏳' : '✅'}</span>
                                <div>
                                    <div className="font-bold text-lg">{pendingCount}</div>
                                    <div className="text-sm text-gray-600">Menunggu Persetujuan</div>
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                {/* Action Buttons */}
                {!isFinalized && (
                    <div className="space-y-3 mb-6">
                        {/* Setujui Semua Button - hanya tampil jika ada pending yang bukan contested */}
                        {nonContestedPendingCount > 0 && contestedCount === 0 && (
                            <button
                                onClick={onApproveAll}
                                className="w-full py-3 px-6 rounded-xl font-semibold text-white bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-600 hover:to-teal-600 shadow-lg hover:shadow-xl transition-all flex items-center justify-center gap-3"
                            >
                                <span className="text-xl">✓</span>
                                <span>Setujui Semua Usulan ({nonContestedPendingCount})</span>
                            </button>
                        )}

                        {/* Info jika masih ada contested */}
                        {contestedCount > 0 && (
                            <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-amber-800 text-sm">
                                <div className="flex items-start gap-2">
                                    <span className="text-xl">⚠️</span>
                                    <div>
                                        <p className="font-semibold">Selesaikan dulu anggota yang diperebutkan</p>
                                        <p className="text-amber-600 mt-1">
                                            Masih ada {contestedCount} anggota yang diperebutkan oleh lebih dari satu departemen.
                                            Gunakan panel di atas untuk memutuskan.
                                        </p>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* Finalize Button */}
                        <button
                            onClick={onFinalize}
                            disabled={!canFinalize}
                            className={`w-full py-4 px-6 rounded-xl font-bold text-white transition-all flex items-center justify-center gap-3 ${canFinalize
                                    ? "bg-gradient-to-r from-violet-600 to-purple-600 hover:from-violet-700 hover:to-purple-700 shadow-lg hover:shadow-xl cursor-pointer"
                                    : "bg-gray-300 cursor-not-allowed"
                                }`}
                        >
                            <span className="text-2xl">⚡</span>
                            <span>Finalize Rapat</span>
                        </button>

                        {!canFinalize && (
                            <p className="text-center text-sm text-gray-500">
                                Selesaikan semua usulan sebelum finalisasi
                            </p>
                        )}
                    </div>
                )}

                {/* Validation Errors */}
                {validationResult && !validationResult.isValid && (
                    <div className="mb-6 bg-red-50 border border-red-200 rounded-xl p-4">
                        <div className="flex items-start gap-3">
                            <span className="text-2xl">❌</span>
                            <div>
                                <h3 className="font-semibold text-red-800 mb-2">
                                    Validasi Gagal
                                </h3>
                                <ul className="space-y-1">
                                    {validationResult.errors.map((error, index) => (
                                        <li key={index} className="text-sm text-red-600">
                                            • {error}
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        </div>
                    </div>
                )}

                {/* Success & Final Committee */}
                {isFinalized && validationResult?.isValid && (
                    <>
                        <div className="mb-6 bg-emerald-50 border border-emerald-200 rounded-xl p-4">
                            <div className="flex items-center gap-3">
                                <span className="text-2xl">🎉</span>
                                <div>
                                    <h3 className="font-semibold text-emerald-800">
                                        Rapat Berhasil Difinalisasi!
                                    </h3>
                                    <p className="text-sm text-emerald-600">
                                        Berikut adalah daftar pengurus baru yang telah disepakati
                                    </p>
                                </div>
                            </div>
                        </div>

                        {/* Final Committee List */}
                        <div className="space-y-4">
                            <h3 className="font-bold text-gray-800 flex items-center gap-2">
                                <span>📜</span>
                                Daftar Pengurus Baru (Final)
                            </h3>

                            {finalCommittee.map((dept) => (
                                <div
                                    key={dept.department.id}
                                    className="bg-gradient-to-br from-violet-50 to-purple-50 rounded-xl border border-violet-200 overflow-hidden"
                                >
                                    <div className="bg-gradient-to-r from-violet-600 to-purple-600 px-4 py-2">
                                        <h4 className="font-semibold text-white">
                                            🏢 {dept.department.name}
                                        </h4>
                                    </div>

                                    <div className="p-4">
                                        {/* Ketua */}
                                        <div className="mb-3">
                                            <span className="text-xs font-semibold text-violet-600 uppercase tracking-wide">
                                                👑 Ketua
                                            </span>
                                            {dept.ketua ? (
                                                <div className="mt-1 flex items-center gap-2 bg-white rounded-lg px-3 py-2 border border-violet-200">
                                                    <div className="h-8 w-8 rounded-full bg-gradient-to-br from-violet-400 to-purple-500 flex items-center justify-center text-white font-semibold text-sm">
                                                        {dept.ketua.person.name.charAt(0)}
                                                    </div>
                                                    <span className="font-medium text-gray-900">
                                                        {dept.ketua.person.name}
                                                    </span>
                                                </div>
                                            ) : (
                                                <p className="mt-1 text-sm text-gray-400 italic">
                                                    Belum ada ketua
                                                </p>
                                            )}
                                        </div>

                                        {/* Anggota */}
                                        <div>
                                            <span className="text-xs font-semibold text-violet-600 uppercase tracking-wide">
                                                👤 Anggota
                                            </span>
                                            {dept.anggota.length > 0 ? (
                                                <div className="mt-1 space-y-2">
                                                    {dept.anggota.map((member) => (
                                                        <div
                                                            key={member.person.id}
                                                            className="flex items-center gap-2 bg-white rounded-lg px-3 py-2 border border-violet-200"
                                                        >
                                                            <div className="h-8 w-8 rounded-full bg-gradient-to-br from-blue-400 to-cyan-500 flex items-center justify-center text-white font-semibold text-sm">
                                                                {member.person.name.charAt(0)}
                                                            </div>
                                                            <span className="font-medium text-gray-900">
                                                                {member.person.name}
                                                            </span>
                                                        </div>
                                                    ))}
                                                </div>
                                            ) : (
                                                <p className="mt-1 text-sm text-gray-400 italic">
                                                    Belum ada anggota
                                                </p>
                                            )}
                                        </div>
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

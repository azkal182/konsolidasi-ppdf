"use client";

import type { OldCommitteeWithStatus, Department } from "@/types/types";

interface OldCommitteeTableProps {
    data: OldCommitteeWithStatus[];
    departments: Department[];
}

export function OldCommitteeTable({ data, departments }: OldCommitteeTableProps) {
    const getStatusStyle = (type: string) => {
        switch (type) {
            case "keluar":
                return "bg-red-100 text-red-800 border-red-200";
            case "belum_diajukan":
                return "bg-gray-100 text-gray-600 border-gray-200";
            case "diajukan_tetap":
            case "diajukan_pindah":
                return "bg-emerald-100 text-emerald-800 border-emerald-200";
            case "diperebutkan":
                return "bg-amber-100 text-amber-800 border-amber-200";
            default:
                return "bg-gray-100 text-gray-600 border-gray-200";
        }
    };

    const getStatusIcon = (type: string) => {
        switch (type) {
            case "keluar":
                return "🚪";
            case "belum_diajukan":
                return "⏳";
            case "diajukan_tetap":
                return "✅";
            case "diajukan_pindah":
                return "➡️";
            case "diperebutkan":
                return "⚠️";
            default:
                return "❓";
        }
    };

    // Group data by department
    const groupedByDept = departments.map((dept) => {
        const deptMembers = data.filter((d) => d.departmentId === dept.id);
        const ketua = deptMembers.find((m) => m.roleOld === "ketua");
        const anggota = deptMembers.filter((m) => m.roleOld === "anggota");
        return { department: dept, ketua, anggota };
    });

    const renderMember = (member: OldCommitteeWithStatus) => (
        <div
            key={`${member.personId}-${member.departmentId}`}
            className="flex items-center justify-between bg-white rounded-lg px-4 py-3 border border-gray-200 shadow-sm"
        >
            <div className="flex items-center gap-3">
                <div className="h-9 w-9 rounded-full bg-gradient-to-br from-indigo-400 to-purple-500 flex items-center justify-center text-white font-semibold text-sm shadow">
                    {member.person.name.charAt(0)}
                </div>
                <span className="font-medium text-gray-900">{member.person.name}</span>
            </div>
            <div
                className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg border text-xs ${getStatusStyle(
                    member.migrationStatus.type
                )}`}
            >
                <span>{getStatusIcon(member.migrationStatus.type)}</span>
                <span className="font-medium max-w-[180px] truncate" title={member.migrationStatus.label}>
                    {member.migrationStatus.type === "keluar"
                        ? "Keluar"
                        : member.migrationStatus.type === "belum_diajukan"
                            ? "Belum Diajukan"
                            : member.migrationStatus.type === "diajukan_tetap"
                                ? "Tetap"
                                : member.migrationStatus.type === "diajukan_pindah"
                                    ? "Pindah"
                                    : "Diperebutkan"}
                </span>
            </div>
        </div>
    );

    return (
        <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-xl border border-white/20 overflow-hidden">
            <div className="bg-gradient-to-r from-indigo-600 to-purple-600 px-6 py-4">
                <h2 className="text-xl font-bold text-white flex items-center gap-2">
                    <span>📋</span>
                    Pengurus Lama
                </h2>
                <p className="text-indigo-100 text-sm mt-1">
                    Daftar anggota kepengurusan periode sebelumnya
                </p>
            </div>

            <div className="p-4 space-y-4">
                {groupedByDept.map((group) => (
                    <div
                        key={group.department.id}
                        className="bg-gradient-to-br from-gray-50 to-gray-100 rounded-xl border border-gray-200 overflow-hidden"
                    >
                        {/* Department Header */}
                        <div className="bg-gradient-to-r from-gray-700 to-gray-800 px-4 py-3">
                            <h3 className="font-semibold text-white flex items-center gap-2">
                                <span>🏢</span>
                                {group.department.name}
                            </h3>
                        </div>

                        <div className="p-4 space-y-3">
                            {/* Ketua Section */}
                            <div>
                                <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">
                                    👑 Ketua
                                </h4>
                                {group.ketua ? (
                                    renderMember(group.ketua)
                                ) : (
                                    <div className="text-gray-400 text-sm italic px-4 py-3 bg-white rounded-lg border border-dashed border-gray-300">
                                        Tidak ada ketua
                                    </div>
                                )}
                            </div>

                            {/* Anggota Section */}
                            <div>
                                <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">
                                    👤 Anggota ({group.anggota.length})
                                </h4>
                                {group.anggota.length > 0 ? (
                                    <div className="space-y-2">
                                        {group.anggota.map((member) => renderMember(member))}
                                    </div>
                                ) : (
                                    <div className="text-gray-400 text-sm italic px-4 py-3 bg-white rounded-lg border border-dashed border-gray-300">
                                        Tidak ada anggota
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

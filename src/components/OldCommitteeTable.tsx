"use client";

import type { OldCommitteeWithStatus, Department } from "@/types/types";

interface OldCommitteeTableProps {
    data: OldCommitteeWithStatus[];
    departments: Department[];
}

export function OldCommitteeTable({ data, departments }: OldCommitteeTableProps) {
    const getStatusStyle = (type: string) => {
        switch (type) {
            case "keluar": return "bg-red-100 text-red-700";
            case "belum_diajukan": return "bg-gray-100 text-gray-500";
            case "diajukan_tetap":
            case "diajukan_pindah": return "bg-emerald-100 text-emerald-700";
            case "diperebutkan": return "bg-amber-100 text-amber-700";
            default: return "bg-gray-100 text-gray-500";
        }
    };

    const getStatusLabel = (type: string) => {
        switch (type) {
            case "keluar": return "Keluar";
            case "belum_diajukan": return "Belum";
            case "diajukan_tetap": return "Tetap";
            case "diajukan_pindah": return "Pindah";
            case "diperebutkan": return "Rebut";
            default: return "?";
        }
    };

    const groupedByDept = departments.map((dept) => {
        const members = data.filter((d) => d.departmentId === dept.id);
        return { department: dept, ketua: members.find((m) => m.roleOld === "ketua"), anggota: members.filter((m) => m.roleOld === "anggota") };
    });

    const renderMember = (member: OldCommitteeWithStatus) => (
        <div key={`${member.personId}-${member.departmentId}`} className="flex items-center justify-between bg-white rounded px-2 py-1.5 border border-gray-200 text-xs">
            <div className="flex items-center gap-2">
                <div className="h-6 w-6 rounded-full bg-gradient-to-br from-indigo-400 to-purple-500 flex items-center justify-center text-white font-semibold text-xs">{member.person.name.charAt(0)}</div>
                <span className="font-medium text-gray-800  max-w-[300px]">{member.person.name}</span>
            </div>
            <span className={`px-1.5 py-0.5 rounded text-xs font-medium ${getStatusStyle(member.migrationStatus.type)}`}>{getStatusLabel(member.migrationStatus.type)}</span>
        </div>
    );

    return (
        <div className="bg-white/80 backdrop-blur-sm rounded-xl shadow border border-white/20 overflow-hidden">
            <div className="bg-gradient-to-r from-indigo-600 to-purple-600 px-3 py-2">
                <h2 className="text-sm font-bold text-white">📋 Pengurus Lama</h2>
            </div>
            <div className="p-2 space-y-2 max-h-[800px] overflow-y-auto">
                {groupedByDept.filter((dept) => dept.ketua).map((group) => (
                    <div key={group.department.id} className="bg-gray-50 rounded-lg border border-gray-200 overflow-hidden">
                        <div className="bg-gray-700 px-2 py-1"><h3 className="font-medium text-white text-xs">🏢 {group.department.name}</h3></div>
                        <div className="p-2 space-y-1">
                            <div className="text-xs text-gray-500 font-medium">👑 Ketua</div>
                            {group.ketua ? renderMember(group.ketua) : <div className="text-gray-400 text-xs italic">-</div>}
                            <div className="text-xs text-gray-500 font-medium mt-1">👤 Anggota ({group.anggota.length})</div>
                            {group.anggota.length > 0 ? <div className="space-y-1">{group.anggota.map(renderMember)}</div> : <div className="text-gray-400 text-xs italic">-</div>}
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}

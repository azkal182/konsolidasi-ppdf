"use client";

import { useState } from "react";
import type { OldCommitteeWithStatus, Department } from "@/types/types";

interface BelumDiajukanListProps {
    data: OldCommitteeWithStatus[];
    departments: Department[];
    onAddProposal: (personId: string, departmentId: string) => void;
}

export function BelumDiajukanList({
    data,
    departments,
    onAddProposal,
}: BelumDiajukanListProps) {
    const [selectedDept, setSelectedDept] = useState<Record<string, string>>({});

    if (data.length === 0) {
        return null; // Don't show if no one is belum diajukan
    }

    return (
        <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-xl border border-white/20 overflow-hidden">
            <div className="bg-gradient-to-r from-gray-600 to-gray-700 px-6 py-4">
                <h2 className="text-xl font-bold text-white flex items-center gap-2">
                    <span>📋</span>
                    Belum Diajukan
                </h2>
                <p className="text-gray-300 text-sm mt-1">
                    Anggota pengurus lama yang belum diusulkan ke pengurus baru
                </p>
            </div>

            <div className="p-4">
                <div className="space-y-3">
                    {data.map((member) => (
                        <div
                            key={`${member.personId}-${member.departmentId}`}
                            className="flex items-center justify-between bg-gray-50 rounded-xl px-4 py-3 border border-gray-200"
                        >
                            <div className="flex items-center gap-3">
                                <div className="h-10 w-10 rounded-full bg-gradient-to-br from-gray-400 to-gray-500 flex items-center justify-center text-white font-semibold text-sm shadow">
                                    {member.person.name.charAt(0)}
                                </div>
                                <div>
                                    <span className="font-medium text-gray-900 block">
                                        {member.person.name}
                                    </span>
                                    <span className="text-sm text-gray-500">
                                        {member.department.name} ({member.roleOld === "ketua" ? "Ketua" : "Anggota"})
                                    </span>
                                </div>
                            </div>

                            <div className="flex items-center gap-2">
                                <select
                                    value={selectedDept[member.personId] || ""}
                                    onChange={(e) =>
                                        setSelectedDept({
                                            ...selectedDept,
                                            [member.personId]: e.target.value,
                                        })
                                    }
                                    className="text-sm border border-gray-300 rounded-lg px-3 py-2 bg-white focus:ring-2 focus:ring-violet-500 focus:border-violet-500"
                                >
                                    <option value="">Pilih Departemen</option>
                                    {departments.map((dept) => (
                                        <option key={dept.id} value={dept.id}>
                                            {dept.name}
                                        </option>
                                    ))}
                                </select>
                                <button
                                    onClick={() => {
                                        const deptId = selectedDept[member.personId];
                                        if (deptId) {
                                            onAddProposal(member.personId, deptId);
                                            setSelectedDept({ ...selectedDept, [member.personId]: "" });
                                        }
                                    }}
                                    disabled={!selectedDept[member.personId]}
                                    className={`px-4 py-2 rounded-lg font-medium text-sm transition-colors ${selectedDept[member.personId]
                                            ? "bg-violet-500 text-white hover:bg-violet-600 shadow"
                                            : "bg-gray-200 text-gray-400 cursor-not-allowed"
                                        }`}
                                >
                                    + Ajukan
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}

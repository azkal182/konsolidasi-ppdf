"use client";

import { useState } from "react";
import type { OldCommitteeWithStatus, Department } from "@/types/types";

interface BelumDiajukanListProps {
    data: OldCommitteeWithStatus[];
    departments: Department[];
    onAddProposal: (personId: string, departmentId: string) => void;
}

export function BelumDiajukanList({ data, departments, onAddProposal }: BelumDiajukanListProps) {
    const [selectedDept, setSelectedDept] = useState<Record<string, string>>({});

    if (data.length === 0) return null;

    return (
        <div className="bg-white/80 backdrop-blur-sm rounded-xl shadow border border-white/20 overflow-hidden">
            <div className="bg-gradient-to-r from-gray-600 to-gray-700 px-3 py-2">
                <h2 className="text-sm font-bold text-white">📋 Belum Diajukan ({data.length})</h2>
            </div>
            <div className="p-2 space-y-1 max-h-[300px] overflow-y-auto">
                {data.map((m) => (
                    <div key={`${m.personId}-${m.departmentId}`} className="flex items-center justify-between bg-gray-50 rounded px-2 py-1.5 border border-gray-200 text-xs">
                        <div className="flex items-center gap-2">
                            <div className="h-6 w-6 rounded-full bg-gradient-to-br from-gray-400 to-gray-500 flex items-center justify-center text-white font-semibold text-xs">{m.person.name.charAt(0)}</div>
                            <div>
                                <span className="font-medium text-gray-800">{m.person.name}</span>
                                <span className="text-gray-500 ml-6">({m.department.name.replace("Departemen ", "")})</span>
                            </div>
                        </div>
                        <div className="flex items-center gap-1">
                            <select value={selectedDept[m.personId] || ""} onChange={(e) => setSelectedDept({ ...selectedDept, [m.personId]: e.target.value })} className="text-xs border border-gray-300 rounded px-1 py-0.5 bg-blue-50 text-blue-700"
                            >
                                <option value="">Pilih</option>
                                {departments.map((d) => <option key={d.id} value={d.id}>{d.name.replace("Departemen ", "")}</option>)}
                            </select>
                            <button onClick={() => { if (selectedDept[m.personId]) { onAddProposal(m.personId, selectedDept[m.personId]); setSelectedDept({ ...selectedDept, [m.personId]: "" }); } }} disabled={!selectedDept[m.personId]} className={`px-2 py-0.5 rounded text-xs font-medium ${selectedDept[m.personId] ? "bg-violet-500 text-white hover:bg-violet-600" : "bg-gray-200 text-gray-400 cursor-not-allowed"}`}>+ Ajukan</button>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}

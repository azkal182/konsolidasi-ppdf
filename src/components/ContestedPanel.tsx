"use client";

import type { ContestedPerson } from "@/types/types";
import { useState } from "react";

interface ContestedPanelProps {
    contestedPersons: ContestedPerson[];
    onDecide: (personId: string, winningDepartmentId: string) => void;
}

export function ContestedPanel({ contestedPersons, onDecide }: ContestedPanelProps) {
    const [selections, setSelections] = useState<Record<string, string>>({});

    if (contestedPersons.length === 0) return null;

    return (
        <div className="bg-white/80 backdrop-blur-sm rounded-xl shadow border border-white/20 overflow-hidden">
            <div className="bg-gradient-to-r from-amber-500 to-orange-500 px-3 py-2">
                <h2 className="text-sm font-bold text-white">⚖️ Diperebutkan ({contestedPersons.length})</h2>
            </div>
            <div className="p-2 grid gap-2 md:grid-cols-2">
                {contestedPersons.map((cp) => (
                    <div key={cp.person.id} className="bg-amber-50 rounded-lg border border-amber-200 p-2">
                        <div className="flex items-center gap-2 mb-2">
                            <div className="h-6 w-6 rounded-full bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center text-white font-semibold text-xs">{cp.person.name.charAt(0)}</div>
                            <span className="font-medium text-gray-800 text-xs">{cp.person.name}</span>
                            <span className="text-xs text-amber-600">({cp.proposals.length} dept)</span>
                        </div>
                        <div className="space-y-1 mb-2">
                            {cp.proposals.map((p) => (
                                <label key={p.proposal.id} className="flex items-center gap-2 cursor-pointer text-xs bg-white rounded px-2 py-1 border border-amber-200">
                                    <input type="radio" name={`decision-${cp.person.id}`} value={p.proposal.departmentId} checked={selections[cp.person.id] === p.proposal.departmentId} onChange={() => setSelections({ ...selections, [cp.person.id]: p.proposal.departmentId })} className="h-3 w-3" />
                                    <span className="text-black">{p.department.name.replace("Departemen ", "")}</span>
                                </label>
                            ))}
                        </div>
                        <button onClick={() => { if (selections[cp.person.id]) onDecide(cp.person.id, selections[cp.person.id]); }} disabled={!selections[cp.person.id]} className={`w-full py-1 rounded text-xs font-medium transition-colors ${selections[cp.person.id] ? "bg-amber-500 text-white hover:bg-amber-600" : "bg-gray-200 text-gray-400 cursor-not-allowed"}`}>Putuskan</button>
                    </div>
                ))}
            </div>
        </div>
    );
}

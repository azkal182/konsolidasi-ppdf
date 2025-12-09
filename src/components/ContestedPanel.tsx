"use client";

import { useState } from "react";
import type { ContestedPerson } from "@/types/types";

interface ContestedPanelProps {
    contestedPersons: ContestedPerson[];
    onDecide: (personId: string, winningDepartmentId: string) => void;
}

export function ContestedPanel({
    contestedPersons,
    onDecide,
}: ContestedPanelProps) {
    const [selectedDept, setSelectedDept] = useState<Record<string, string>>({});

    const handleDecide = (personId: string) => {
        const deptId = selectedDept[personId];
        if (deptId) {
            onDecide(personId, deptId);
        }
    };

    if (contestedPersons.length === 0) {
        return (
            <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-xl border border-white/20 overflow-hidden">
                <div className="bg-gradient-to-r from-amber-500 to-orange-500 px-6 py-4">
                    <h2 className="text-xl font-bold text-white flex items-center gap-2">
                        <span>⚖️</span>
                        Anggota yang Sedang Diperebutkan
                    </h2>
                </div>
                <div className="p-6">
                    <div className="flex items-center justify-center gap-3 text-emerald-600 bg-emerald-50 rounded-xl py-8 border border-emerald-200">
                        <span className="text-3xl">✅</span>
                        <div>
                            <p className="font-semibold">Tidak ada anggota yang diperebutkan</p>
                            <p className="text-sm text-emerald-500">
                                Semua usulan sudah jelas dan tidak ada konflik
                            </p>
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-xl border border-white/20 overflow-hidden">
            <div className="bg-gradient-to-r from-amber-500 to-orange-500 px-6 py-4">
                <h2 className="text-xl font-bold text-white flex items-center gap-2">
                    <span>⚖️</span>
                    Anggota yang Sedang Diperebutkan
                </h2>
                <p className="text-amber-100 text-sm mt-1">
                    Pilih departemen pemenang untuk setiap anggota yang diperebutkan
                </p>
            </div>

            <div className="p-4 space-y-4">
                {contestedPersons.map((contested) => (
                    <div
                        key={contested.person.id}
                        className="bg-gradient-to-br from-amber-50 to-orange-50 rounded-xl border border-amber-200 p-4"
                    >
                        {/* Person Info */}
                        <div className="flex items-center gap-3 mb-4">
                            <div className="h-12 w-12 rounded-full bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center text-white font-bold text-lg shadow-lg">
                                {contested.person.name.charAt(0)}
                            </div>
                            <div>
                                <h3 className="font-semibold text-gray-900">
                                    {contested.person.name}
                                </h3>
                                <p className="text-sm text-amber-600">
                                    Diajukan oleh {contested.proposals.length} departemen
                                </p>
                            </div>
                        </div>

                        {/* Department Options */}
                        <div className="space-y-2 mb-4">
                            {contested.proposals.map((prop) => (
                                <label
                                    key={prop.proposal.id}
                                    className={`flex items-center gap-3 p-3 rounded-lg border cursor-pointer transition-all ${selectedDept[contested.person.id] === prop.department.id
                                            ? "bg-amber-100 border-amber-400 shadow-md"
                                            : "bg-white border-gray-200 hover:bg-gray-50"
                                        }`}
                                >
                                    <input
                                        type="radio"
                                        name={`dept-${contested.person.id}`}
                                        value={prop.department.id}
                                        checked={
                                            selectedDept[contested.person.id] === prop.department.id
                                        }
                                        onChange={(e) =>
                                            setSelectedDept({
                                                ...selectedDept,
                                                [contested.person.id]: e.target.value,
                                            })
                                        }
                                        className="h-4 w-4 text-amber-600 focus:ring-amber-500"
                                    />
                                    <div className="flex-1">
                                        <span className="font-medium text-gray-900">
                                            {prop.department.name}
                                        </span>
                                        <span className="ml-2 text-sm text-gray-500">
                                            ({prop.proposal.roleNew === "ketua" ? "Ketua" : "Anggota"})
                                        </span>
                                    </div>
                                    <span
                                        className={`text-xs px-2 py-1 rounded-full ${prop.proposal.status === "pending"
                                                ? "bg-yellow-100 text-yellow-700"
                                                : prop.proposal.status === "disepakati"
                                                    ? "bg-emerald-100 text-emerald-700"
                                                    : "bg-red-100 text-red-700"
                                            }`}
                                    >
                                        {prop.proposal.status}
                                    </span>
                                </label>
                            ))}
                        </div>

                        {/* Decide Button */}
                        <button
                            onClick={() => handleDecide(contested.person.id)}
                            disabled={!selectedDept[contested.person.id]}
                            className={`w-full py-3 px-4 rounded-xl font-semibold text-white transition-all flex items-center justify-center gap-2 ${selectedDept[contested.person.id]
                                    ? "bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 shadow-lg hover:shadow-xl cursor-pointer"
                                    : "bg-gray-300 cursor-not-allowed"
                                }`}
                        >
                            <span>🔨</span>
                            Putuskan
                        </button>
                    </div>
                ))}
            </div>
        </div>
    );
}

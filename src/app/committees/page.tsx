"use client";

import { useState, useCallback, useMemo } from "react";
import { OldCommitteeTable } from "@/components/OldCommitteeTable";
import { NewCommitteeView } from "@/components/NewCommitteeView";
import { ContestedPanel } from "@/components/ContestedPanel";
import { FinalResultView } from "@/components/FinalResultView";

import {
    mockPersons,
    mockDepartments,
    mockOldCommittee,
    mockNewCommitteeProposals,
} from "@/lib/data";

import {
    getOldCommitteeWithStatus,
    getContestedPersons,
    getProposalsByDepartment,
    decideForPerson,
    approveProposal,
    approveAllNonContested,
    validateFinalization,
    getFinalNewCommittee,
} from "@/lib/committeeLogic";

import type { NewCommitteeProposal, ValidationResult } from "@/types/types";

export default function CommitteesPage() {
    // State for proposals (mutable during the meeting)
    const [proposals, setProposals] = useState<NewCommitteeProposal[]>(
        mockNewCommitteeProposals
    );

    // State for finalization
    const [validationResult, setValidationResult] =
        useState<ValidationResult | null>(null);
    const [isFinalized, setIsFinalized] = useState(false);

    // Computed values
    const oldCommitteeWithStatus = useMemo(
        () =>
            getOldCommitteeWithStatus(
                mockOldCommittee,
                proposals,
                mockPersons,
                mockDepartments
            ),
        [proposals]
    );

    const contestedPersons = useMemo(
        () => getContestedPersons(proposals, mockPersons, mockDepartments),
        [proposals]
    );

    const proposalsByDepartment = useMemo(
        () => getProposalsByDepartment(proposals, mockPersons, mockDepartments),
        [proposals]
    );

    const finalCommittee = useMemo(
        () => getFinalNewCommittee(proposals, mockPersons, mockDepartments),
        [proposals]
    );

    // Count pending and contested
    const pendingCount = useMemo(
        () => proposals.filter((p) => p.status === "pending").length,
        [proposals]
    );

    const contestedCount = contestedPersons.length;

    // Count disepakati
    const disepakatiCount = useMemo(
        () => proposals.filter((p) => p.status === "disepakati").length,
        [proposals]
    );

    // Handle decision for contested person
    const handleDecide = useCallback(
        (personId: string, winningDepartmentId: string) => {
            const updatedProposals = decideForPerson(
                proposals,
                personId,
                winningDepartmentId
            );
            setProposals(updatedProposals);
            // Reset finalization state when making changes
            setIsFinalized(false);
            setValidationResult(null);
        },
        [proposals]
    );

    // Handle approve single proposal
    const handleApprove = useCallback(
        (proposalId: string) => {
            const updatedProposals = approveProposal(proposals, proposalId);
            setProposals(updatedProposals);
            setIsFinalized(false);
            setValidationResult(null);
        },
        [proposals]
    );

    // Handle approve all non-contested
    const handleApproveAll = useCallback(() => {
        const updatedProposals = approveAllNonContested(proposals);
        setProposals(updatedProposals);
        setIsFinalized(false);
        setValidationResult(null);
    }, [proposals]);

    // Handle finalization
    const handleFinalize = useCallback(() => {
        const result = validateFinalization(proposals, mockPersons);
        setValidationResult(result);
        if (result.isValid) {
            setIsFinalized(true);
        }
    }, [proposals]);

    return (
        <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
            {/* Header */}
            <header className="bg-black/30 backdrop-blur-md border-b border-white/10 sticky top-0 z-50">
                <div className="max-w-7xl mx-auto px-4 py-4">
                    <div className="flex items-center gap-4">
                        <div className="h-12 w-12 rounded-xl bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center shadow-lg">
                            <span className="text-2xl">🏛️</span>
                        </div>
                        <div>
                            <h1 className="text-2xl font-bold text-white">
                                Konsolidasi Kepengurusan
                            </h1>
                            <p className="text-gray-400 text-sm">
                                Sistem Transisi Pengurus Lama ke Pengurus Baru
                            </p>
                        </div>
                    </div>
                </div>
            </header>

            {/* Main Content */}
            <main className="max-w-7xl mx-auto px-4 py-8">
                {/* Stats Bar */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
                    <div className="bg-white/10 backdrop-blur-sm rounded-xl p-4 border border-white/10">
                        <div className="text-3xl font-bold text-white">
                            {mockOldCommittee.length}
                        </div>
                        <div className="text-gray-400 text-sm">Pengurus Lama</div>
                    </div>
                    <div className="bg-white/10 backdrop-blur-sm rounded-xl p-4 border border-white/10">
                        <div className="text-3xl font-bold text-white">
                            {proposals.length}
                        </div>
                        <div className="text-gray-400 text-sm">Total Usulan</div>
                    </div>
                    <div className="bg-white/10 backdrop-blur-sm rounded-xl p-4 border border-white/10">
                        <div className="text-3xl font-bold text-amber-400">
                            {contestedCount}
                        </div>
                        <div className="text-gray-400 text-sm">Diperebutkan</div>
                    </div>
                    <div className="bg-white/10 backdrop-blur-sm rounded-xl p-4 border border-white/10">
                        <div className="text-3xl font-bold text-emerald-400">
                            {disepakatiCount}
                        </div>
                        <div className="text-gray-400 text-sm">Disepakati</div>
                    </div>
                </div>

                {/* Contested Panel (Full Width) - only show if there are contested */}
                {contestedCount > 0 && (
                    <div className="mb-8">
                        <ContestedPanel
                            contestedPersons={contestedPersons}
                            onDecide={handleDecide}
                        />
                    </div>
                )}

                {/* Two Column Layout */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
                    {/* LEFT: Old Committee */}
                    <div>
                        <OldCommitteeTable
                            data={oldCommitteeWithStatus}
                            departments={mockDepartments}
                        />
                    </div>

                    {/* RIGHT: New Committee Proposals */}
                    <div>
                        <NewCommitteeView
                            data={proposalsByDepartment}
                            onApprove={handleApprove}
                        />
                    </div>
                </div>

                {/* Finalization Section */}
                <div className="mb-8">
                    <FinalResultView
                        validationResult={validationResult}
                        finalCommittee={finalCommittee}
                        onApproveAll={handleApproveAll}
                        onFinalize={handleFinalize}
                        isFinalized={isFinalized}
                        pendingCount={pendingCount}
                        contestedCount={contestedCount}
                    />
                </div>

                {/* No Contested Message when empty */}
                {contestedCount === 0 && !isFinalized && (
                    <div className="mb-8">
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
                    </div>
                )}
            </main>

            {/* Footer */}
            <footer className="bg-black/30 backdrop-blur-md border-t border-white/10 py-6">
                <div className="max-w-7xl mx-auto px-4 text-center">
                    <p className="text-gray-500 text-sm">
                        Sistem Konsolidasi Kepengurusan © 2024
                    </p>
                </div>
            </footer>
        </div>
    );
}

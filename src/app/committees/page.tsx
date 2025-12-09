"use client";

import { useState, useCallback, useMemo } from "react";
import { OldCommitteeTable } from "@/components/OldCommitteeTable";
import { NewCommitteeView } from "@/components/NewCommitteeView";
import { ContestedPanel } from "@/components/ContestedPanel";
import { FinalResultView } from "@/components/FinalResultView";
import { BelumDiajukanList } from "@/components/BelumDiajukanList";
import { ConfirmModal } from "@/components/ConfirmModal";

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
    getBelumDiajukanMembers,
    addProposal,
    moveProposalToDepartment,
} from "@/lib/committeeLogic";

import type { NewCommitteeProposal, ValidationResult } from "@/types/types";

// Modal state types
type ModalAction =
    | { type: "approve"; proposalId: string; personName: string }
    | { type: "approveAll"; count: number }
    | { type: "decide"; personId: string; personName: string; deptName: string; deptId: string }
    | { type: "finalize" }
    | { type: "addProposal"; personId: string; personName: string; deptId: string; deptName: string }
    | { type: "move"; proposalId: string; personName: string; fromDept: string; toDept: string; toDeptId: string }
    | null;

export default function CommitteesPage() {
    // State for proposals (mutable during the meeting)
    const [proposals, setProposals] = useState<NewCommitteeProposal[]>(
        mockNewCommitteeProposals
    );

    // State for finalization
    const [validationResult, setValidationResult] =
        useState<ValidationResult | null>(null);
    const [isFinalized, setIsFinalized] = useState(false);

    // Modal state
    const [modalAction, setModalAction] = useState<ModalAction>(null);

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

    const belumDiajukan = useMemo(
        () => getBelumDiajukanMembers(mockOldCommittee, proposals, mockPersons, mockDepartments),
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

    // Helper to get person name
    const getPersonName = (personId: string) => {
        return mockPersons.find((p) => p.id === personId)?.name || "Unknown";
    };

    // Helper to get department name
    const getDeptName = (deptId: string) => {
        return mockDepartments.find((d) => d.id === deptId)?.name || "Unknown";
    };

    // Helper to get proposal details
    const getProposalDetails = (proposalId: string) => {
        const proposal = proposals.find((p) => p.id === proposalId);
        if (!proposal) return null;
        return {
            personName: getPersonName(proposal.personId),
            deptName: getDeptName(proposal.departmentId),
        };
    };

    // Handle decision for contested person - show modal first
    const handleDecideRequest = useCallback(
        (personId: string, winningDepartmentId: string) => {
            setModalAction({
                type: "decide",
                personId,
                personName: getPersonName(personId),
                deptId: winningDepartmentId,
                deptName: getDeptName(winningDepartmentId),
            });
        },
        []
    );

    const handleDecideConfirm = useCallback(() => {
        if (modalAction?.type === "decide") {
            const updatedProposals = decideForPerson(
                proposals,
                modalAction.personId,
                modalAction.deptId
            );
            setProposals(updatedProposals);
            setIsFinalized(false);
            setValidationResult(null);
        }
        setModalAction(null);
    }, [proposals, modalAction]);

    // Handle approve single proposal - show modal first
    const handleApproveRequest = useCallback(
        (proposalId: string) => {
            const details = getProposalDetails(proposalId);
            if (details) {
                setModalAction({
                    type: "approve",
                    proposalId,
                    personName: details.personName,
                });
            }
        },
        [proposals]
    );

    const handleApproveConfirm = useCallback(() => {
        if (modalAction?.type === "approve") {
            const updatedProposals = approveProposal(proposals, modalAction.proposalId);
            setProposals(updatedProposals);
            setIsFinalized(false);
            setValidationResult(null);
        }
        setModalAction(null);
    }, [proposals, modalAction]);

    // Handle approve all non-contested - show modal first
    const handleApproveAllRequest = useCallback(() => {
        const nonContestedPending = proposals.filter(
            (p) => p.status === "pending" && contestedPersons.every((c) => c.person.id !== p.personId)
        );
        setModalAction({ type: "approveAll", count: nonContestedPending.length });
    }, [proposals, contestedPersons]);

    const handleApproveAllConfirm = useCallback(() => {
        if (modalAction?.type === "approveAll") {
            const updatedProposals = approveAllNonContested(proposals);
            setProposals(updatedProposals);
            setIsFinalized(false);
            setValidationResult(null);
        }
        setModalAction(null);
    }, [proposals, modalAction]);

    // Handle finalization - show modal first
    const handleFinalizeRequest = useCallback(() => {
        setModalAction({ type: "finalize" });
    }, []);

    const handleFinalizeConfirm = useCallback(() => {
        const result = validateFinalization(proposals, mockPersons);
        setValidationResult(result);
        if (result.isValid) {
            setIsFinalized(true);
        }
        setModalAction(null);
    }, [proposals]);

    // Handle add proposal - show modal first
    const handleAddProposalRequest = useCallback(
        (personId: string, departmentId: string) => {
            setModalAction({
                type: "addProposal",
                personId,
                personName: getPersonName(personId),
                deptId: departmentId,
                deptName: getDeptName(departmentId),
            });
        },
        []
    );

    const handleAddProposalConfirm = useCallback(() => {
        if (modalAction?.type === "addProposal") {
            const updatedProposals = addProposal(
                proposals,
                modalAction.personId,
                modalAction.deptId,
                "anggota" // Always add as anggota
            );
            setProposals(updatedProposals);
            setIsFinalized(false);
            setValidationResult(null);
        }
        setModalAction(null);
    }, [proposals, modalAction]);

    // Handle move proposal - show modal first
    const handleMoveRequest = useCallback(
        (proposalId: string, newDepartmentId: string) => {
            const proposal = proposals.find((p) => p.id === proposalId);
            if (proposal) {
                setModalAction({
                    type: "move",
                    proposalId,
                    personName: getPersonName(proposal.personId),
                    fromDept: getDeptName(proposal.departmentId),
                    toDept: getDeptName(newDepartmentId),
                    toDeptId: newDepartmentId,
                });
            }
        },
        [proposals]
    );

    const handleMoveConfirm = useCallback(() => {
        if (modalAction?.type === "move") {
            const updatedProposals = moveProposalToDepartment(
                proposals,
                modalAction.proposalId,
                modalAction.toDeptId
            );
            setProposals(updatedProposals);
            setIsFinalized(false);
            setValidationResult(null);
        }
        setModalAction(null);
    }, [proposals, modalAction]);

    // Get modal content based on action
    const getModalContent = () => {
        if (!modalAction) return null;

        switch (modalAction.type) {
            case "approve":
                return {
                    title: "Konfirmasi Persetujuan",
                    message: `Apakah Anda yakin ingin menyetujui usulan untuk ${modalAction.personName}?`,
                    variant: "success" as const,
                    confirmText: "Ya, Setujui",
                    onConfirm: handleApproveConfirm,
                };
            case "approveAll":
                return {
                    title: "Konfirmasi Setujui Semua",
                    message: `Apakah Anda yakin ingin menyetujui ${modalAction.count} usulan yang belum diputuskan?`,
                    variant: "success" as const,
                    confirmText: "Ya, Setujui Semua",
                    onConfirm: handleApproveAllConfirm,
                };
            case "decide":
                return {
                    title: "Konfirmasi Keputusan",
                    message: `Apakah Anda yakin ingin memutuskan ${modalAction.personName} untuk ${modalAction.deptName}? Usulan dari departemen lain akan ditolak.`,
                    variant: "default" as const,
                    confirmText: "Ya, Putuskan",
                    onConfirm: handleDecideConfirm,
                };
            case "finalize":
                return {
                    title: "Konfirmasi Finalisasi",
                    message: "Apakah Anda yakin ingin melakukan finalisasi rapat? Setelah finalisasi, daftar pengurus baru akan ditetapkan.",
                    variant: "success" as const,
                    confirmText: "Ya, Finalisasi",
                    onConfirm: handleFinalizeConfirm,
                };
            case "addProposal":
                return {
                    title: "Konfirmasi Pengajuan",
                    message: `Apakah Anda yakin ingin mengajukan ${modalAction.personName} ke ${modalAction.deptName} sebagai anggota?`,
                    variant: "default" as const,
                    confirmText: "Ya, Ajukan",
                    onConfirm: handleAddProposalConfirm,
                };
            case "move":
                return {
                    title: "Konfirmasi Pemindahan",
                    message: `Apakah Anda yakin ingin memindahkan ${modalAction.personName} dari ${modalAction.fromDept} ke ${modalAction.toDept}?`,
                    variant: "default" as const,
                    confirmText: "Ya, Pindahkan",
                    onConfirm: handleMoveConfirm,
                };
            default:
                return null;
        }
    };

    const modalContent = getModalContent();

    return (
        <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
            {/* Confirmation Modal */}
            {modalContent && (
                <ConfirmModal
                    isOpen={true}
                    title={modalContent.title}
                    message={modalContent.message}
                    variant={modalContent.variant}
                    confirmText={modalContent.confirmText}
                    onConfirm={modalContent.onConfirm}
                    onCancel={() => setModalAction(null)}
                />
            )}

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
                <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-8">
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
                    <div className="bg-white/10 backdrop-blur-sm rounded-xl p-4 border border-white/10">
                        <div className="text-3xl font-bold text-gray-400">
                            {belumDiajukan.length}
                        </div>
                        <div className="text-gray-400 text-sm">Belum Diajukan</div>
                    </div>
                </div>

                {/* Contested Panel (Full Width) - only show if there are contested */}
                {contestedCount > 0 && (
                    <div className="mb-8">
                        <ContestedPanel
                            contestedPersons={contestedPersons}
                            onDecide={handleDecideRequest}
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
                            departments={mockDepartments}
                            onApprove={handleApproveRequest}
                            onMove={handleMoveRequest}
                        />
                    </div>
                </div>

                {/* Belum Diajukan List */}
                {belumDiajukan.length > 0 && (
                    <div className="mb-8">
                        <BelumDiajukanList
                            data={belumDiajukan}
                            departments={mockDepartments}
                            onAddProposal={handleAddProposalRequest}
                        />
                    </div>
                )}

                {/* Finalization Section */}
                <div className="mb-8">
                    <FinalResultView
                        validationResult={validationResult}
                        finalCommittee={finalCommittee}
                        onApproveAll={handleApproveAllRequest}
                        onFinalize={handleFinalizeRequest}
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

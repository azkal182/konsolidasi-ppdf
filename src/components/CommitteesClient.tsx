"use client";

import { useState, useCallback, useMemo, useTransition } from "react";
import { OldCommitteeTable } from "@/components/OldCommitteeTable";
import { NewCommitteeView } from "@/components/NewCommitteeView";
import { ContestedPanel } from "@/components/ContestedPanel";
import { FinalResultView } from "@/components/FinalResultView";
import { BelumDiajukanList } from "@/components/BelumDiajukanList";
import { ConfirmModal } from "@/components/ConfirmModal";

import {
    getOldCommitteeWithStatus,
    getContestedPersons,
    getProposalsByDepartment,
    getFinalNewCommittee,
    getBelumDiajukanMembers,
    validateFinalization,
} from "@/lib/committeeLogic";

import {
    approveProposalAction,
    decideForPersonAction,
    moveProposalAction,
    addProposalAction,
    approveAllNonContestedAction,
    resetDataAction,
} from "@/lib/actions";

import type {
    Person,
    Department,
    OldCommittee,
    NewCommitteeProposal,
    ValidationResult,
} from "@/types/types";

// Modal state types
type ModalAction =
    | { type: "approve"; proposalId: string; personName: string }
    | { type: "approveAll"; count: number }
    | { type: "decide"; personId: string; personName: string; deptName: string; deptId: string }
    | { type: "finalize" }
    | { type: "addProposal"; personId: string; personName: string; deptId: string; deptName: string }
    | { type: "move"; proposalId: string; personName: string; fromDept: string; toDept: string; toDeptId: string }
    | { type: "reset" }
    | null;

interface CommitteesClientProps {
    initialPersons: Person[];
    initialDepartments: Department[];
    initialOldCommittee: OldCommittee[];
    initialProposals: NewCommitteeProposal[];
}

export function CommitteesClient({
    initialPersons,
    initialDepartments,
    initialOldCommittee,
    initialProposals,
}: CommitteesClientProps) {
    // Use initial data from server
    const persons = initialPersons;
    const departments = initialDepartments;
    const oldCommittee = initialOldCommittee;

    // Local state for proposals (updated via server actions + optimistic updates)
    const [proposals, setProposals] = useState<NewCommitteeProposal[]>(initialProposals);
    const [isPending, startTransition] = useTransition();

    // State for finalization
    const [validationResult, setValidationResult] = useState<ValidationResult | null>(null);
    const [isFinalized, setIsFinalized] = useState(false);

    // Modal state
    const [modalAction, setModalAction] = useState<ModalAction>(null);

    // Computed values
    const oldCommitteeWithStatus = useMemo(
        () => getOldCommitteeWithStatus(oldCommittee, proposals, persons, departments),
        [oldCommittee, proposals, persons, departments]
    );

    const contestedPersons = useMemo(
        () => getContestedPersons(proposals, persons, departments),
        [proposals, persons, departments]
    );

    const proposalsByDepartment = useMemo(
        () => getProposalsByDepartment(proposals, persons, departments),
        [proposals, persons, departments]
    );

    const finalCommittee = useMemo(
        () => getFinalNewCommittee(proposals, persons, departments),
        [proposals, persons, departments]
    );

    const belumDiajukan = useMemo(
        () => getBelumDiajukanMembers(oldCommittee, proposals, persons, departments),
        [oldCommittee, proposals, persons, departments]
    );

    // Counts
    const pendingCount = useMemo(
        () => proposals.filter((p) => p.status === "pending").length,
        [proposals]
    );
    const contestedCount = contestedPersons.length;
    const disepakatiCount = useMemo(
        () => proposals.filter((p) => p.status === "disepakati").length,
        [proposals]
    );

    // Helpers
    const getPersonName = (personId: string) =>
        persons.find((p) => p.id === personId)?.name || "Unknown";
    const getDeptName = (deptId: string) =>
        departments.find((d) => d.id === deptId)?.name || "Unknown";
    const getProposalDetails = (proposalId: string) => {
        const proposal = proposals.find((p) => p.id === proposalId);
        if (!proposal) return null;
        return {
            personName: getPersonName(proposal.personId),
            deptName: getDeptName(proposal.departmentId),
        };
    };

    // ============ ACTION HANDLERS ============

    const handleApproveRequest = useCallback(
        (proposalId: string) => {
            const details = getProposalDetails(proposalId);
            if (details) {
                setModalAction({ type: "approve", proposalId, personName: details.personName });
            }
        },
        [proposals, persons]
    );

    const handleApproveConfirm = useCallback(() => {
        if (modalAction?.type === "approve") {
            const { proposalId } = modalAction;
            // Optimistic update
            setProposals((prev) =>
                prev.map((p) => (p.id === proposalId ? { ...p, status: "disepakati" as const } : p))
            );
            setIsFinalized(false);
            setValidationResult(null);
            // Server action
            startTransition(async () => {
                await approveProposalAction(proposalId);
            });
        }
        setModalAction(null);
    }, [modalAction]);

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
        [persons, departments]
    );

    const handleDecideConfirm = useCallback(() => {
        if (modalAction?.type === "decide") {
            const { personId, deptId } = modalAction;
            // Optimistic update
            setProposals((prev) =>
                prev.map((p) => {
                    if (p.personId !== personId) return p;
                    if (p.departmentId === deptId) return { ...p, status: "disepakati" as const };
                    return { ...p, status: "ditolak" as const };
                })
            );
            setIsFinalized(false);
            setValidationResult(null);
            // Server action
            startTransition(async () => {
                await decideForPersonAction(personId, deptId);
            });
        }
        setModalAction(null);
    }, [modalAction]);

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
        [proposals, persons, departments]
    );

    const handleMoveConfirm = useCallback(() => {
        if (modalAction?.type === "move") {
            const { proposalId, toDeptId } = modalAction;
            // Optimistic update
            setProposals((prev) =>
                prev.map((p) => (p.id === proposalId ? { ...p, departmentId: toDeptId } : p))
            );
            setIsFinalized(false);
            setValidationResult(null);
            // Server action
            startTransition(async () => {
                await moveProposalAction(proposalId, toDeptId);
            });
        }
        setModalAction(null);
    }, [modalAction]);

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
        [persons, departments]
    );

    const handleAddProposalConfirm = useCallback(() => {
        if (modalAction?.type === "addProposal") {
            const { personId, deptId } = modalAction;
            // Optimistic update
            const newProposal: NewCommitteeProposal = {
                id: `temp-${Date.now()}`,
                personId,
                departmentId: deptId,
                roleNew: "anggota",
                status: "pending",
            };
            setProposals((prev) => [...prev, newProposal]);
            setIsFinalized(false);
            setValidationResult(null);
            // Server action
            startTransition(async () => {
                await addProposalAction(personId, deptId, "anggota");
            });
        }
        setModalAction(null);
    }, [modalAction]);

    const handleApproveAllRequest = useCallback(() => {
        const nonContestedPending = proposals.filter(
            (p) => p.status === "pending" && contestedPersons.every((c) => c.person.id !== p.personId)
        );
        setModalAction({ type: "approveAll", count: nonContestedPending.length });
    }, [proposals, contestedPersons]);

    const handleApproveAllConfirm = useCallback(() => {
        if (modalAction?.type === "approveAll") {
            // Optimistic update
            const contestedIds = new Set(contestedPersons.map((c) => c.person.id));
            setProposals((prev) =>
                prev.map((p) =>
                    p.status === "pending" && !contestedIds.has(p.personId)
                        ? { ...p, status: "disepakati" as const }
                        : p
                )
            );
            setIsFinalized(false);
            setValidationResult(null);
            // Server action
            startTransition(async () => {
                await approveAllNonContestedAction();
            });
        }
        setModalAction(null);
    }, [modalAction, contestedPersons]);

    const handleFinalizeRequest = useCallback(() => {
        setModalAction({ type: "finalize" });
    }, []);

    const handleFinalizeConfirm = useCallback(() => {
        const result = validateFinalization(proposals, persons);
        setValidationResult(result);
        if (result.isValid) {
            setIsFinalized(true);
        }
        setModalAction(null);
    }, [proposals, persons]);

    const handleResetRequest = useCallback(() => {
        setModalAction({ type: "reset" });
    }, []);

    const handleResetConfirm = useCallback(() => {
        setIsFinalized(false);
        setValidationResult(null);
        // Reset to initial state immediately for UI
        setProposals(initialProposals);
        // Server action
        startTransition(async () => {
            await resetDataAction();
            // Refresh the page to get fresh data
            window.location.reload();
        });
        setModalAction(null);
    }, [initialProposals]);

    // Modal content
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
                    message:
                        "Apakah Anda yakin ingin melakukan finalisasi rapat? Setelah finalisasi, daftar pengurus baru akan ditetapkan.",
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
            case "reset":
                return {
                    title: "Reset Data",
                    message: "Apakah Anda yakin ingin mereset semua data ke kondisi awal? Semua perubahan akan hilang.",
                    variant: "danger" as const,
                    confirmText: "Ya, Reset",
                    onConfirm: handleResetConfirm,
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

            {/* Loading indicator */}
            {isPending && (
                <div className="fixed top-4 right-4 z-50 bg-violet-600 text-white px-4 py-2 rounded-lg shadow-lg flex items-center gap-2">
                    <div className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full" />
                    Menyimpan...
                </div>
            )}

            {/* Header */}
            <header className="bg-black/30 backdrop-blur-md border-b border-white/10 sticky top-0 z-40">
                <div className="max-w-7xl mx-auto px-4 py-4">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-4">
                            <div className="h-12 w-12 rounded-xl bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center shadow-lg">
                                <span className="text-2xl">🏛️</span>
                            </div>
                            <div>
                                <h1 className="text-2xl font-bold text-white">Konsolidasi Kepengurusan</h1>
                                <p className="text-gray-400 text-sm">Sistem Transisi Pengurus Lama ke Pengurus Baru</p>
                            </div>
                        </div>
                        <button
                            onClick={handleResetRequest}
                            className="px-4 py-2 text-sm font-medium text-gray-300 hover:text-white bg-white/10 hover:bg-white/20 rounded-lg transition-colors"
                        >
                            🔄 Reset Data
                        </button>
                    </div>
                </div>
            </header>

            {/* Main Content */}
            <main className="max-w-7xl mx-auto px-4 py-8">
                {/* Stats Bar */}
                <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-8">
                    <div className="bg-white/10 backdrop-blur-sm rounded-xl p-4 border border-white/10">
                        <div className="text-3xl font-bold text-white">{oldCommittee.length}</div>
                        <div className="text-gray-400 text-sm">Pengurus Lama</div>
                    </div>
                    <div className="bg-white/10 backdrop-blur-sm rounded-xl p-4 border border-white/10">
                        <div className="text-3xl font-bold text-white">{proposals.length}</div>
                        <div className="text-gray-400 text-sm">Total Usulan</div>
                    </div>
                    <div className="bg-white/10 backdrop-blur-sm rounded-xl p-4 border border-white/10">
                        <div className="text-3xl font-bold text-amber-400">{contestedCount}</div>
                        <div className="text-gray-400 text-sm">Diperebutkan</div>
                    </div>
                    <div className="bg-white/10 backdrop-blur-sm rounded-xl p-4 border border-white/10">
                        <div className="text-3xl font-bold text-emerald-400">{disepakatiCount}</div>
                        <div className="text-gray-400 text-sm">Disepakati</div>
                    </div>
                    <div className="bg-white/10 backdrop-blur-sm rounded-xl p-4 border border-white/10">
                        <div className="text-3xl font-bold text-gray-400">{belumDiajukan.length}</div>
                        <div className="text-gray-400 text-sm">Belum Diajukan</div>
                    </div>
                </div>

                {/* Contested Panel */}
                {contestedCount > 0 && (
                    <div className="mb-8">
                        <ContestedPanel contestedPersons={contestedPersons} onDecide={handleDecideRequest} />
                    </div>
                )}

                {/* Two Column Layout */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
                    <OldCommitteeTable data={oldCommitteeWithStatus} departments={departments} />
                    <NewCommitteeView
                        data={proposalsByDepartment}
                        departments={departments}
                        onApprove={handleApproveRequest}
                        onMove={handleMoveRequest}
                    />
                </div>

                {/* Belum Diajukan */}
                {belumDiajukan.length > 0 && (
                    <div className="mb-8">
                        <BelumDiajukanList
                            data={belumDiajukan}
                            departments={departments}
                            onAddProposal={handleAddProposalRequest}
                        />
                    </div>
                )}

                {/* Finalization */}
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

                {/* No Contested Message */}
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
                    <p className="text-gray-500 text-sm">Sistem Konsolidasi Kepengurusan © 2024</p>
                </div>
            </footer>
        </div>
    );
}

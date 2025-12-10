"use client";

import { useState, useCallback, useMemo, useTransition } from "react";
import Link from "next/link";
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
    rejectProposalAction,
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

type ModalAction =
    | { type: "approve"; proposalId: string; personName: string }
    | { type: "reject"; proposalId: string; personName: string }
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
    const persons = initialPersons;
    const departments = initialDepartments;
    const oldCommittee = initialOldCommittee;

    const [proposals, setProposals] = useState<NewCommitteeProposal[]>(initialProposals);
    const [isPending, startTransition] = useTransition();
    const [validationResult, setValidationResult] = useState<ValidationResult | null>(null);
    const [isFinalized, setIsFinalized] = useState(false);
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

    const pendingCount = proposals.filter((p) => p.status === "pending").length;
    const contestedCount = contestedPersons.length;
    const disepakatiCount = proposals.filter((p) => p.status === "disepakati").length;

    const getPersonName = useCallback((personId: string) => persons.find((p) => p.id === personId)?.name || "Unknown", [persons]);
    const getDeptName = useCallback((deptId: string) => departments.find((d) => d.id === deptId)?.name || "Unknown", [departments]);
    const getProposalDetails = useCallback((proposalId: string) => {
        const proposal = proposals.find((p) => p.id === proposalId);
        if (!proposal) return null;
        return { personName: getPersonName(proposal.personId), deptName: getDeptName(proposal.departmentId) };
    }, [proposals, getPersonName, getDeptName]);

    // Handlers
    const handleApproveRequest = useCallback((proposalId: string) => {
        const details = getProposalDetails(proposalId);
        if (details) setModalAction({ type: "approve", proposalId, personName: details.personName });
    }, [getProposalDetails]);

    const handleApproveConfirm = useCallback(() => {
        if (modalAction?.type === "approve") {
            const { proposalId } = modalAction;
            setProposals((prev) => prev.map((p) => (p.id === proposalId ? { ...p, status: "disepakati" as const } : p)));
            setIsFinalized(false); setValidationResult(null);
            startTransition(async () => { await approveProposalAction(proposalId); });
        }
        setModalAction(null);
    }, [modalAction]);

    const handleRejectRequest = useCallback((proposalId: string) => {
        const details = getProposalDetails(proposalId);
        if (details) setModalAction({ type: "reject", proposalId, personName: details.personName });
    }, [getProposalDetails]);

    const handleRejectConfirm = useCallback(() => {
        if (modalAction?.type === "reject") {
            const { proposalId } = modalAction;
            setProposals((prev) => prev.map((p) => (p.id === proposalId ? { ...p, status: "ditolak" as const } : p)));
            setIsFinalized(false); setValidationResult(null);
            startTransition(async () => { await rejectProposalAction(proposalId); });
        }
        setModalAction(null);
    }, [modalAction]);

    const handleDecideRequest = useCallback((personId: string, winningDepartmentId: string) => {
        setModalAction({ type: "decide", personId, personName: getPersonName(personId), deptId: winningDepartmentId, deptName: getDeptName(winningDepartmentId) });
    }, [getPersonName, getDeptName]);

    const handleDecideConfirm = useCallback(() => {
        if (modalAction?.type === "decide") {
            const { personId, deptId } = modalAction;
            setProposals((prev) => prev.map((p) => {
                if (p.personId !== personId) return p;
                return p.departmentId === deptId ? { ...p, status: "disepakati" as const } : { ...p, status: "ditolak" as const };
            }));
            setIsFinalized(false); setValidationResult(null);
            startTransition(async () => { await decideForPersonAction(personId, deptId); });
        }
        setModalAction(null);
    }, [modalAction]);

    const handleMoveRequest = useCallback((proposalId: string, newDepartmentId: string) => {
        const proposal = proposals.find((p) => p.id === proposalId);
        if (proposal) {
            setModalAction({ type: "move", proposalId, personName: getPersonName(proposal.personId), fromDept: getDeptName(proposal.departmentId), toDept: getDeptName(newDepartmentId), toDeptId: newDepartmentId });
        }
    }, [proposals, getPersonName, getDeptName]);

    const handleMoveConfirm = useCallback(() => {
        if (modalAction?.type === "move") {
            const { proposalId, toDeptId } = modalAction;
            setProposals((prev) => prev.map((p) => (p.id === proposalId ? { ...p, departmentId: toDeptId } : p)));
            setIsFinalized(false); setValidationResult(null);
            startTransition(async () => { await moveProposalAction(proposalId, toDeptId); });
        }
        setModalAction(null);
    }, [modalAction]);

    const handleAddProposalRequest = useCallback((personId: string, departmentId: string) => {
        setModalAction({ type: "addProposal", personId, personName: getPersonName(personId), deptId: departmentId, deptName: getDeptName(departmentId) });
    }, [getPersonName, getDeptName]);

    const handleAddProposalConfirm = useCallback(() => {
        if (modalAction?.type === "addProposal") {
            const { personId, deptId } = modalAction;
            const newProposal: NewCommitteeProposal = { id: `temp-${Date.now()}`, personId, departmentId: deptId, roleNew: "anggota", status: "pending" };
            setProposals((prev) => [...prev, newProposal]);
            setIsFinalized(false); setValidationResult(null);
            startTransition(async () => { await addProposalAction(personId, deptId, "anggota"); });
        }
        setModalAction(null);
    }, [modalAction]);

    const handleApproveAllRequest = useCallback(() => {
        const count = proposals.filter((p) => p.status === "pending" && contestedPersons.every((c) => c.person.id !== p.personId)).length;
        setModalAction({ type: "approveAll", count });
    }, [proposals, contestedPersons]);

    const handleApproveAllConfirm = useCallback(() => {
        if (modalAction?.type === "approveAll") {
            const contestedIds = new Set(contestedPersons.map((c) => c.person.id));
            setProposals((prev) => prev.map((p) => (p.status === "pending" && !contestedIds.has(p.personId) ? { ...p, status: "disepakati" as const } : p)));
            setIsFinalized(false); setValidationResult(null);
            startTransition(async () => { await approveAllNonContestedAction(); });
        }
        setModalAction(null);
    }, [modalAction, contestedPersons]);

    const handleFinalizeRequest = useCallback(() => { setModalAction({ type: "finalize" }); }, []);
    const handleFinalizeConfirm = useCallback(() => {
        const result = validateFinalization(proposals, persons);
        setValidationResult(result);
        if (result.isValid) setIsFinalized(true);
        setModalAction(null);
    }, [proposals, persons]);

    const handleResetRequest = useCallback(() => { setModalAction({ type: "reset" }); }, []);
    const handleResetConfirm = useCallback(() => {
        setIsFinalized(false); setValidationResult(null); setProposals(initialProposals);
        startTransition(async () => { await resetDataAction(); window.location.reload(); });
        setModalAction(null);
    }, [initialProposals]);

    const getModalContent = () => {
        if (!modalAction) return null;
        switch (modalAction.type) {
            case "approve": return { title: "Konfirmasi", message: `Setujui ${modalAction.personName}?`, variant: "success" as const, confirmText: "Setujui", onConfirm: handleApproveConfirm };
            case "reject": return { title: "Tolak", message: `Tolak ${modalAction.personName}?`, variant: "danger" as const, confirmText: "Tolak", onConfirm: handleRejectConfirm };
            case "approveAll": return { title: "Setujui Semua", message: `Setujui ${modalAction.count} usulan?`, variant: "success" as const, confirmText: "Setujui Semua", onConfirm: handleApproveAllConfirm };
            case "decide": return { title: "Keputusan", message: `${modalAction.personName} → ${modalAction.deptName}?`, variant: "default" as const, confirmText: "Putuskan", onConfirm: handleDecideConfirm };
            case "finalize": return { title: "Finalisasi", message: "Finalisasi rapat?", variant: "success" as const, confirmText: "Finalisasi", onConfirm: handleFinalizeConfirm };
            case "addProposal": return { title: "Ajukan", message: `${modalAction.personName} → ${modalAction.deptName}?`, variant: "default" as const, confirmText: "Ajukan", onConfirm: handleAddProposalConfirm };
            case "move": return { title: "Pindah", message: `${modalAction.personName}: ${modalAction.fromDept} → ${modalAction.toDept}?`, variant: "default" as const, confirmText: "Pindah", onConfirm: handleMoveConfirm };
            case "reset": return { title: "Reset", message: "Reset semua data?", variant: "danger" as const, confirmText: "Reset", onConfirm: handleResetConfirm };
            default: return null;
        }
    };

    const modalContent = getModalContent();

    return (
        <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 text-sm">
            {modalContent && (
                <ConfirmModal isOpen={true} title={modalContent.title} message={modalContent.message} variant={modalContent.variant} confirmText={modalContent.confirmText} onConfirm={modalContent.onConfirm} onCancel={() => setModalAction(null)} />
            )}

            {isPending && (
                <div className="fixed top-2 right-2 z-50 bg-violet-600 text-white px-2 py-1 rounded text-xs flex items-center gap-1">
                    <div className="animate-spin h-3 w-3 border-2 border-white border-t-transparent rounded-full" />
                    Menyimpan...
                </div>
            )}

            <header className="bg-black/30 backdrop-blur-md border-b border-white/10 sticky top-0 z-40">
                <div className="max-w-6xl mx-auto px-3 py-2 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center shadow text-lg">🏛️</div>
                        <div>
                            <h1 className="text-base font-bold text-white">Konsolidasi Kepengurusan</h1>
                            <p className="text-gray-400 text-xs">Transisi Pengurus Lama → Baru</p>
                        </div>
                    </div>
                    <div className="flex items-center gap-2">
                        <Link href="/setup" className="px-2 py-1 text-xs text-gray-300 hover:text-white bg-white/10 hover:bg-white/20 rounded transition-colors">⚙️ Setup</Link>
                        <button onClick={handleResetRequest} className="px-2 py-1 text-xs text-gray-300 hover:text-white bg-white/10 hover:bg-white/20 rounded transition-colors">🔄 Reset</button>
                    </div>
                </div>
            </header>

            <main className="max-w-6xl mx-auto px-3 py-4">
                {/* Stats */}
                <div className="grid grid-cols-5 gap-2 mb-4">
                    {[
                        { v: oldCommittee.length, l: "Pengurus Lama", c: "text-white" },
                        { v: proposals.length, l: "Total Usulan", c: "text-white" },
                        { v: contestedCount, l: "Diperebutkan", c: "text-amber-400" },
                        { v: disepakatiCount, l: "Disepakati", c: "text-emerald-400" },
                        { v: belumDiajukan.length, l: "Belum Diajukan", c: "text-gray-400" },
                    ].map((s, i) => (
                        <div key={i} className="bg-white/10 backdrop-blur-sm rounded-lg p-2 border border-white/10 text-center">
                            <div className={`text-xl font-bold ${s.c}`}>{s.v}</div>
                            <div className="text-gray-400 text-xs">{s.l}</div>
                        </div>
                    ))}
                </div>

                {contestedCount > 0 && <div className="mb-4"><ContestedPanel contestedPersons={contestedPersons} onDecide={handleDecideRequest} /></div>}

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-4">
                    <OldCommitteeTable data={oldCommitteeWithStatus} departments={departments} />
                    <NewCommitteeView data={proposalsByDepartment} departments={departments} onApprove={handleApproveRequest} onReject={handleRejectRequest} onMove={handleMoveRequest} />
                </div>

                {belumDiajukan.length > 0 && <div className="mb-4"><BelumDiajukanList data={belumDiajukan} departments={departments} onAddProposal={handleAddProposalRequest} /></div>}

                <div className="mb-4"><FinalResultView validationResult={validationResult} finalCommittee={finalCommittee} onApproveAll={handleApproveAllRequest} onFinalize={handleFinalizeRequest} isFinalized={isFinalized} pendingCount={pendingCount} contestedCount={contestedCount} /></div>

                {contestedCount === 0 && !isFinalized && (
                    <div className="mb-4 bg-white/80 backdrop-blur-sm rounded-xl shadow border border-white/20 overflow-hidden">
                        <div className="bg-gradient-to-r from-amber-500 to-orange-500 px-3 py-2">
                            <h2 className="text-sm font-bold text-white">⚖️ Diperebutkan</h2>
                        </div>
                        <div className="p-3">
                            <div className="flex items-center justify-center gap-2 text-emerald-600 bg-emerald-50 rounded-lg py-4 border border-emerald-200 text-sm">
                                <span>✅</span><span>Tidak ada yang diperebutkan</span>
                            </div>
                        </div>
                    </div>
                )}
            </main>

            <footer className="bg-black/30 backdrop-blur-md border-t border-white/10 py-3">
                <div className="max-w-6xl mx-auto px-3 text-center">
                    <p className="text-gray-500 text-xs">Sistem Konsolidasi Kepengurusan © 2025</p>
                </div>
            </footer>
        </div>
    );
}

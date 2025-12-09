"use client";

import { useState, useTransition, useMemo, useRef } from "react";
import Link from "next/link";
import { ConfirmModal } from "@/components/ConfirmModal";
import {
    createPersonAction,
    deletePersonAction,
    createDepartmentAction,
    deleteDepartmentAction,
    addOldCommitteeMemberAction,
    updateOldCommitteeKeluarAction,
    deleteOldCommitteeMemberAction,
    addNewProposalAction,
    deleteNewProposalAction,
    resetAllDataAction,
} from "@/lib/setupActions";
import {
    parseExcelFile,
    importOldCommitteeFromExcel,
    importNewProposalsFromExcel,
} from "@/lib/importActions";

interface Person { id: string; name: string }
interface Department { id: string; name: string }
interface OldCommittee { personId: string; departmentId: string; roleOld: string; isKeluar: boolean; person: Person; department: Department }
interface Proposal { id: string; personId: string; departmentId: string; roleNew: string; status: string; person: Person; department: Department }

interface SetupClientProps {
    initialPersons: Person[];
    initialDepartments: Department[];
    initialOldCommittee: OldCommittee[];
    initialProposals: Proposal[];
}

type ActiveTab = "persons" | "departments" | "oldCommittee" | "proposals";
type ImportRow = { name: string; col6: string; role: "ketua" | "anggota"; departmentName: string };

export function SetupClient({ initialPersons, initialDepartments, initialOldCommittee, initialProposals }: SetupClientProps) {
    const [persons, setPersons] = useState(initialPersons);
    const [departments, setDepartments] = useState(initialDepartments);
    const [oldCommittee, setOldCommittee] = useState(initialOldCommittee);
    const [proposals, setProposals] = useState(initialProposals);

    const [isPending, startTransition] = useTransition();
    const [showResetModal, setShowResetModal] = useState(false);
    const [activeTab, setActiveTab] = useState<ActiveTab>("persons");

    // Import states
    const [showImportModal, setShowImportModal] = useState<"oldCommittee" | "proposals" | null>(null);
    const [importPreview, setImportPreview] = useState<ImportRow[]>([]);
    const [importError, setImportError] = useState("");
    const [importResult, setImportResult] = useState<{ imported: number; errors: string[] } | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    // Search & Filter states
    const [personSearch, setPersonSearch] = useState("");
    const [deptSearch, setDeptSearch] = useState("");
    const [ocSearch, setOcSearch] = useState("");
    const [ocDeptFilter, setOcDeptFilter] = useState("");
    const [ocRoleFilter, setOcRoleFilter] = useState("");
    const [propSearch, setPropSearch] = useState("");
    const [propDeptFilter, setPropDeptFilter] = useState("");
    const [propRoleFilter, setPropRoleFilter] = useState("");

    // Form states
    const [newPersonName, setNewPersonName] = useState("");
    const [newDeptName, setNewDeptName] = useState("");
    const [ocPersonId, setOcPersonId] = useState("");
    const [ocDeptId, setOcDeptId] = useState("");
    const [ocRole, setOcRole] = useState<"ketua" | "anggota">("anggota");
    const [propPersonId, setPropPersonId] = useState("");
    const [propDeptId, setPropDeptId] = useState("");
    const [propRole, setPropRole] = useState<"ketua" | "anggota">("anggota");

    // Filtered data
    const filteredPersons = useMemo(() => persons.filter(p => p.name.toLowerCase().includes(personSearch.toLowerCase())), [persons, personSearch]);
    const filteredDepts = useMemo(() => departments.filter(d => d.name.toLowerCase().includes(deptSearch.toLowerCase())), [departments, deptSearch]);
    const filteredOldCommittee = useMemo(() => oldCommittee.filter(oc => {
        const matchesSearch = oc.person.name.toLowerCase().includes(ocSearch.toLowerCase());
        const matchesDept = !ocDeptFilter || oc.departmentId === ocDeptFilter;
        const matchesRole = !ocRoleFilter || oc.roleOld === ocRoleFilter;
        return matchesSearch && matchesDept && matchesRole;
    }), [oldCommittee, ocSearch, ocDeptFilter, ocRoleFilter]);
    const filteredProposals = useMemo(() => proposals.filter(p => {
        const matchesSearch = p.person.name.toLowerCase().includes(propSearch.toLowerCase());
        const matchesDept = !propDeptFilter || p.departmentId === propDeptFilter;
        const matchesRole = !propRoleFilter || p.roleNew === propRoleFilter;
        return matchesSearch && matchesDept && matchesRole;
    }), [proposals, propSearch, propDeptFilter, propRoleFilter]);

    // CRUD Handlers
    const handleAddPerson = () => {
        if (!newPersonName.trim()) return;
        startTransition(async () => {
            const p = await createPersonAction(newPersonName.trim());
            setPersons([...persons, p].sort((a, b) => a.name.localeCompare(b.name)));
            setNewPersonName("");
        });
    };

    const handleDeletePerson = (id: string) => {
        startTransition(async () => { await deletePersonAction(id); setPersons(persons.filter(p => p.id !== id)); });
    };

    const handleAddDept = () => {
        if (!newDeptName.trim()) return;
        startTransition(async () => {
            const d = await createDepartmentAction(newDeptName.trim());
            setDepartments([...departments, d].sort((a, b) => a.name.localeCompare(b.name)));
            setNewDeptName("");
        });
    };

    const handleDeleteDept = (id: string) => {
        startTransition(async () => { await deleteDepartmentAction(id); setDepartments(departments.filter(d => d.id !== id)); });
    };

    const handleAddOc = () => {
        if (!ocPersonId || !ocDeptId) return;
        startTransition(async () => {
            await addOldCommitteeMemberAction(ocPersonId, ocDeptId, ocRole, false);
            const person = persons.find(p => p.id === ocPersonId)!;
            const dept = departments.find(d => d.id === ocDeptId)!;
            setOldCommittee([...oldCommittee, { personId: ocPersonId, departmentId: ocDeptId, roleOld: ocRole, isKeluar: false, person, department: dept }]);
            setOcPersonId(""); setOcDeptId("");
        });
    };

    const handleToggleKeluar = (personId: string, deptId: string, current: boolean) => {
        startTransition(async () => {
            await updateOldCommitteeKeluarAction(personId, deptId, !current);
            setOldCommittee(oldCommittee.map(oc => oc.personId === personId && oc.departmentId === deptId ? { ...oc, isKeluar: !current } : oc));
        });
    };

    const handleDeleteOc = (personId: string, deptId: string) => {
        startTransition(async () => {
            await deleteOldCommitteeMemberAction(personId, deptId);
            setOldCommittee(oldCommittee.filter(oc => !(oc.personId === personId && oc.departmentId === deptId)));
        });
    };

    const handleAddProposal = () => {
        if (!propPersonId || !propDeptId) return;
        startTransition(async () => {
            await addNewProposalAction(propPersonId, propDeptId, propRole);
            const person = persons.find(p => p.id === propPersonId)!;
            const dept = departments.find(d => d.id === propDeptId)!;
            setProposals([...proposals, { id: `temp-${Date.now()}`, personId: propPersonId, departmentId: propDeptId, roleNew: propRole, status: propRole === "ketua" ? "disepakati" : "pending", person, department: dept }]);
            setPropPersonId(""); setPropDeptId("");
        });
    };

    const handleDeleteProposal = (id: string) => {
        startTransition(async () => { await deleteNewProposalAction(id); setProposals(proposals.filter(p => p.id !== id)); });
    };

    const handleReset = () => {
        startTransition(async () => {
            await resetAllDataAction();
            setPersons([]); setDepartments([]); setOldCommittee([]); setProposals([]);
            setShowResetModal(false);
        });
    };

    // Excel Import Handlers
    const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = async (event) => {
            const base64 = (event.target?.result as string).split(",")[1];
            const result = await parseExcelFile(base64);
            if (result.error) {
                setImportError(result.error);
                setImportPreview([]);
            } else {
                setImportError("");
                setImportPreview(result.rows);
            }
        };
        reader.readAsDataURL(file);
        e.target.value = ""; // Reset input
    };

    const handleImportConfirm = () => {
        if (importPreview.length === 0) return;
        startTransition(async () => {
            const rows = importPreview.map(r => ({ name: r.name, role: r.role, departmentName: r.departmentName }));
            let result;
            if (showImportModal === "oldCommittee") {
                result = await importOldCommitteeFromExcel(rows);
            } else {
                result = await importNewProposalsFromExcel(rows);
            }
            setImportResult(result);
            // Reload page to get fresh data
            setTimeout(() => window.location.reload(), 1500);
        });
    };

    const handleImportCancel = () => {
        setShowImportModal(null);
        setImportPreview([]);
        setImportError("");
        setImportResult(null);
    };

    const tabs = [
        { id: "persons" as const, label: "👤 Orang", count: persons.length, color: "blue" },
        { id: "departments" as const, label: "🏢 Departemen", count: departments.length, color: "emerald" },
        { id: "oldCommittee" as const, label: "📋 Pengurus Lama", count: oldCommittee.length, color: "purple" },
        { id: "proposals" as const, label: "📝 Usulan", count: proposals.length, color: "amber" },
    ];

    return (
        <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 text-sm">
            {showResetModal && (
                <ConfirmModal isOpen={true} title="Reset Semua Data" message="Hapus semua data? Tindakan ini tidak bisa dibatalkan." variant="danger" confirmText="Reset" onConfirm={handleReset} onCancel={() => setShowResetModal(false)} />
            )}

            {/* Import Modal */}
            {showImportModal && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center">
                    <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={handleImportCancel} />
                    <div className="relative bg-white rounded-xl shadow-xl max-w-2xl w-full mx-4 max-h-[80vh] overflow-hidden flex flex-col">
                        <div className={`px-4 py-3 border-b ${showImportModal === "oldCommittee" ? "bg-purple-600" : "bg-amber-500"}`}>
                            <h3 className="text-sm font-bold text-white">📥 Import {showImportModal === "oldCommittee" ? "Pengurus Lama" : "Usulan Pengurus Baru"}</h3>
                            <p className="text-xs text-white/80">Kolom 2: Nama | Kolom 6: Departemen/Role</p>
                        </div>
                        <div className="p-4 flex-1 overflow-y-auto">
                            {/* File Input */}
                            <div className="mb-4">
                                <input type="file" ref={fileInputRef} onChange={handleFileSelect} accept=".xlsx,.xls" className="hidden" />
                                <button onClick={() => fileInputRef.current?.click()} className="w-full py-3 px-4 border-2 border-dashed border-gray-300 rounded-lg text-gray-600 hover:border-gray-400 hover:bg-gray-50 transition-colors">
                                    📂 Pilih File Excel (.xlsx, .xls)
                                </button>
                            </div>

                            {importError && <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-xs">{importError}</div>}

                            {importResult && (
                                <div className="mb-4 p-3 bg-emerald-50 border border-emerald-200 rounded-lg">
                                    <div className="font-medium text-emerald-700">✅ Import selesai: {importResult.imported} data diimport</div>
                                    {importResult.errors.length > 0 && (
                                        <div className="mt-2 text-xs text-red-600">
                                            {importResult.errors.map((e, i) => <div key={i}>• {e}</div>)}
                                        </div>
                                    )}
                                </div>
                            )}

                            {importPreview.length > 0 && !importResult && (
                                <>
                                    <div className="text-xs font-medium text-gray-700 mb-2">Preview ({importPreview.length} baris)</div>
                                    <div className="border border-gray-200 rounded-lg overflow-hidden">
                                        <table className="w-full text-xs">
                                            <thead className="bg-gray-100">
                                                <tr>
                                                    <th className="px-2 py-1 text-left text-gray-600">#</th>
                                                    <th className="px-2 py-1 text-left text-gray-600">Nama</th>
                                                    <th className="px-2 py-1 text-left text-gray-600">Kolom 6 (Asli)</th>
                                                    <th className="px-2 py-1 text-left text-gray-600">Departemen</th>
                                                    <th className="px-2 py-1 text-left text-gray-600">Role</th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-gray-100">
                                                {importPreview.slice(0, 20).map((r, i) => (
                                                    <tr key={i} className="hover:bg-gray-50">
                                                        <td className="px-2 py-1 text-gray-400">{i + 1}</td>
                                                        <td className="px-2 py-1 text-black font-medium">{r.name}</td>
                                                        <td className="px-2 py-1 text-gray-500">{r.col6}</td>
                                                        <td className="px-2 py-1 text-gray-700">{r.departmentName}</td>
                                                        <td className="px-2 py-1">
                                                            <span className={`px-1.5 py-0.5 rounded ${r.role === "ketua" ? "bg-yellow-100 text-yellow-700" : "bg-blue-100 text-blue-700"}`}>
                                                                {r.role === "ketua" ? "👑 Ketua" : "👤 Anggota"}
                                                            </span>
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                        {importPreview.length > 20 && (
                                            <div className="px-2 py-1 bg-gray-50 text-gray-500 text-xs text-center">...dan {importPreview.length - 20} baris lainnya</div>
                                        )}
                                    </div>
                                </>
                            )}
                        </div>
                        <div className="flex gap-2 px-4 py-3 bg-gray-50 border-t border-gray-200">
                            <button onClick={handleImportCancel} className="flex-1 py-2 px-3 rounded-lg text-sm font-medium text-gray-700 bg-white border border-gray-300 hover:bg-gray-100">Batal</button>
                            <button onClick={handleImportConfirm} disabled={importPreview.length === 0 || !!importResult} className={`flex-1 py-2 px-3 rounded-lg text-sm font-medium text-white transition-colors ${showImportModal === "oldCommittee" ? "bg-purple-500 hover:bg-purple-600" : "bg-amber-500 hover:bg-amber-600"} disabled:bg-gray-300 disabled:cursor-not-allowed`}>
                                Import {importPreview.length} Data
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {isPending && (
                <div className="fixed top-2 right-2 z-50 bg-violet-600 text-white px-2 py-1 rounded text-xs flex items-center gap-1">
                    <div className="animate-spin h-3 w-3 border-2 border-white border-t-transparent rounded-full" />
                    Menyimpan...
                </div>
            )}

            <header className="bg-black/30 backdrop-blur-md border-b border-white/10 sticky top-0 z-40">
                <div className="max-w-5xl mx-auto px-3 py-2 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center shadow text-lg">⚙️</div>
                        <div>
                            <h1 className="text-base font-bold text-white">Setup Data</h1>
                            <p className="text-gray-400 text-xs">Kelola data master</p>
                        </div>
                    </div>
                    <div className="flex items-center gap-2">
                        <Link href="/committees" className="px-2 py-1 text-xs text-gray-300 hover:text-white bg-white/10 hover:bg-white/20 rounded transition-colors">📊 Rapat</Link>
                        <button onClick={() => setShowResetModal(true)} className="px-2 py-1 text-xs text-red-300 hover:text-white bg-red-500/20 hover:bg-red-500/40 rounded transition-colors">🗑️ Reset</button>
                    </div>
                </div>
            </header>

            <main className="max-w-5xl mx-auto px-3 py-4">
                {/* Summary Stats */}
                <div className="grid grid-cols-4 gap-2 mb-4">
                    {tabs.map((t) => (
                        <button key={t.id} onClick={() => setActiveTab(t.id)} className={`rounded-lg p-2 text-center border transition-all ${activeTab === t.id ? `bg-${t.color}-500/20 border-${t.color}-400 ring-1 ring-${t.color}-400` : "bg-white/5 border-white/10 hover:bg-white/10"}`}>
                            <div className={`text-lg font-bold ${activeTab === t.id ? `text-${t.color}-400` : "text-white"}`}>{t.count}</div>
                            <div className="text-gray-400 text-xs">{t.label}</div>
                        </button>
                    ))}
                </div>

                {/* Tab Content */}
                <div className="bg-white/80 backdrop-blur-sm rounded-xl shadow border border-white/20 overflow-hidden">
                    {/* Persons Tab */}
                    {activeTab === "persons" && (
                        <>
                            <div className="bg-gradient-to-r from-blue-600 to-indigo-600 px-4 py-3">
                                <h2 className="text-sm font-bold text-white">👤 Daftar Orang</h2>
                                <p className="text-blue-100 text-xs">Tambah orang yang akan dimasukkan ke struktur kepengurusan</p>
                            </div>
                            <div className="p-4">
                                <div className="flex gap-2 mb-4">
                                    <input type="text" placeholder="Nama orang baru..." value={newPersonName} onChange={(e) => setNewPersonName(e.target.value)} onKeyDown={(e) => e.key === "Enter" && handleAddPerson()} className="flex-1 px-3 py-2 text-sm border border-gray-300 rounded-lg bg-white text-black focus:ring-2 focus:ring-blue-500 focus:border-blue-500" />
                                    <button onClick={handleAddPerson} disabled={!newPersonName.trim()} className="px-4 py-2 text-sm font-medium bg-blue-500 text-white rounded-lg hover:bg-blue-600 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors">+ Tambah</button>
                                </div>
                                <div className="mb-3">
                                    <input type="text" placeholder="🔍 Cari nama..." value={personSearch} onChange={(e) => setPersonSearch(e.target.value)} className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg bg-gray-50 text-black focus:ring-2 focus:ring-blue-500 focus:border-blue-500" />
                                </div>
                                <div className="space-y-1 max-h-[350px] overflow-y-auto">
                                    {filteredPersons.length > 0 ? filteredPersons.map((p, i) => (
                                        <div key={p.id} className="flex items-center justify-between bg-white rounded-lg px-3 py-2 border border-gray-200 hover:bg-gray-50 transition-colors">
                                            <div className="flex items-center gap-2">
                                                <span className="text-gray-400 text-xs w-5">{i + 1}.</span>
                                                <span className="text-black font-medium">{p.name}</span>
                                            </div>
                                            <button onClick={() => handleDeletePerson(p.id)} className="text-red-400 hover:text-red-600 hover:bg-red-50 px-2 py-1 rounded transition-colors">✕</button>
                                        </div>
                                    )) : <div className="text-center py-8 text-gray-400">{personSearch ? "Tidak ditemukan" : "Belum ada data"}</div>}
                                </div>
                                <div className="mt-3 text-xs text-gray-500 text-right">Menampilkan {filteredPersons.length} dari {persons.length} orang</div>
                            </div>
                        </>
                    )}

                    {/* Departments Tab */}
                    {activeTab === "departments" && (
                        <>
                            <div className="bg-gradient-to-r from-emerald-600 to-teal-600 px-4 py-3">
                                <h2 className="text-sm font-bold text-white">🏢 Departemen</h2>
                                <p className="text-emerald-100 text-xs">Tambah departemen/divisi dalam struktur organisasi</p>
                            </div>
                            <div className="p-4">
                                <div className="flex gap-2 mb-4">
                                    <input type="text" placeholder="Nama departemen baru..." value={newDeptName} onChange={(e) => setNewDeptName(e.target.value)} onKeyDown={(e) => e.key === "Enter" && handleAddDept()} className="flex-1 px-3 py-2 text-sm border border-gray-300 rounded-lg bg-white text-black focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500" />
                                    <button onClick={handleAddDept} disabled={!newDeptName.trim()} className="px-4 py-2 text-sm font-medium bg-emerald-500 text-white rounded-lg hover:bg-emerald-600 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors">+ Tambah</button>
                                </div>
                                <div className="mb-3">
                                    <input type="text" placeholder="🔍 Cari departemen..." value={deptSearch} onChange={(e) => setDeptSearch(e.target.value)} className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg bg-gray-50 text-black focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500" />
                                </div>
                                <div className="space-y-1 max-h-[350px] overflow-y-auto">
                                    {filteredDepts.length > 0 ? filteredDepts.map((d, i) => (
                                        <div key={d.id} className="flex items-center justify-between bg-white rounded-lg px-3 py-2 border border-gray-200 hover:bg-gray-50 transition-colors">
                                            <div className="flex items-center gap-2">
                                                <span className="text-gray-400 text-xs w-5">{i + 1}.</span>
                                                <span className="text-black font-medium">{d.name}</span>
                                            </div>
                                            <button onClick={() => handleDeleteDept(d.id)} className="text-red-400 hover:text-red-600 hover:bg-red-50 px-2 py-1 rounded transition-colors">✕</button>
                                        </div>
                                    )) : <div className="text-center py-8 text-gray-400">{deptSearch ? "Tidak ditemukan" : "Belum ada data"}</div>}
                                </div>
                                <div className="mt-3 text-xs text-gray-500 text-right">Menampilkan {filteredDepts.length} dari {departments.length} departemen</div>
                            </div>
                        </>
                    )}

                    {/* Old Committee Tab */}
                    {activeTab === "oldCommittee" && (
                        <>
                            <div className="bg-gradient-to-r from-purple-600 to-pink-600 px-4 py-3 flex items-center justify-between">
                                <div>
                                    <h2 className="text-sm font-bold text-white">📋 Pengurus Lama</h2>
                                    <p className="text-purple-100 text-xs">Daftar anggota kepengurusan periode sebelumnya</p>
                                </div>
                                <button onClick={() => setShowImportModal("oldCommittee")} className="px-3 py-1.5 text-xs font-medium bg-white/20 text-white rounded-lg hover:bg-white/30 transition-colors">📥 Import Excel</button>
                            </div>
                            <div className="p-4">
                                <div className="bg-purple-50 rounded-lg p-3 mb-4 border border-purple-200">
                                    <div className="text-xs font-medium text-purple-700 mb-2">Tambah Pengurus Lama</div>
                                    <div className="flex gap-2 flex-wrap">
                                        <select value={ocPersonId} onChange={(e) => setOcPersonId(e.target.value)} className="flex-1 min-w-[150px] px-3 py-2 text-sm border border-gray-300 rounded-lg bg-white text-black">
                                            <option value="">-- Pilih Orang --</option>
                                            {persons.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                                        </select>
                                        <select value={ocDeptId} onChange={(e) => setOcDeptId(e.target.value)} className="flex-1 min-w-[150px] px-3 py-2 text-sm border border-gray-300 rounded-lg bg-white text-black">
                                            <option value="">-- Pilih Departemen --</option>
                                            {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                                        </select>
                                        <select value={ocRole} onChange={(e) => setOcRole(e.target.value as "ketua" | "anggota")} className="px-3 py-2 text-sm border border-gray-300 rounded-lg bg-white text-black">
                                            <option value="ketua">👑 Ketua</option>
                                            <option value="anggota">👤 Anggota</option>
                                        </select>
                                        <button onClick={handleAddOc} disabled={!ocPersonId || !ocDeptId} className="px-4 py-2 text-sm font-medium bg-purple-500 text-white rounded-lg hover:bg-purple-600 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors">+ Tambah</button>
                                    </div>
                                </div>
                                <div className="flex gap-2 mb-3 flex-wrap">
                                    <input type="text" placeholder="🔍 Cari nama..." value={ocSearch} onChange={(e) => setOcSearch(e.target.value)} className="flex-1 min-w-[150px] px-3 py-2 text-sm border border-gray-200 rounded-lg bg-gray-50 text-black" />
                                    <select value={ocDeptFilter} onChange={(e) => setOcDeptFilter(e.target.value)} className="px-3 py-2 text-sm border border-gray-200 rounded-lg bg-gray-50 text-black">
                                        <option value="">Semua Departemen</option>
                                        {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                                    </select>
                                    <select value={ocRoleFilter} onChange={(e) => setOcRoleFilter(e.target.value)} className="px-3 py-2 text-sm border border-gray-200 rounded-lg bg-gray-50 text-black">
                                        <option value="">Semua Role</option>
                                        <option value="ketua">👑 Ketua</option>
                                        <option value="anggota">👤 Anggota</option>
                                    </select>
                                </div>
                                <div className="space-y-1 max-h-[300px] overflow-y-auto">
                                    {filteredOldCommittee.length > 0 ? filteredOldCommittee.map((oc, i) => (
                                        <div key={`${oc.personId}-${oc.departmentId}`} className={`flex items-center justify-between rounded-lg px-3 py-2 border transition-colors ${oc.isKeluar ? "bg-red-50 border-red-200" : "bg-white border-gray-200 hover:bg-gray-50"}`}>
                                            <div className="flex items-center gap-2 flex-wrap">
                                                <span className="text-gray-400 text-xs w-5">{i + 1}.</span>
                                                <span className={`px-1.5 py-0.5 rounded text-xs ${oc.roleOld === "ketua" ? "bg-yellow-100 text-yellow-700" : "bg-blue-100 text-blue-700"}`}>{oc.roleOld === "ketua" ? "👑" : "👤"}</span>
                                                <span className={`font-medium ${oc.isKeluar ? "text-red-400 line-through" : "text-black"}`}>{oc.person.name}</span>
                                                <span className="text-gray-400">→</span>
                                                <span className="text-gray-600 text-xs bg-gray-100 px-2 py-0.5 rounded">{oc.department.name}</span>
                                                {oc.isKeluar && <span className="px-1.5 py-0.5 rounded bg-red-100 text-red-600 text-xs font-medium">KELUAR</span>}
                                            </div>
                                            <div className="flex items-center gap-1">
                                                <button onClick={() => handleToggleKeluar(oc.personId, oc.departmentId, oc.isKeluar)} className={`px-2 py-1 rounded text-xs font-medium transition-colors ${oc.isKeluar ? "bg-emerald-100 text-emerald-600 hover:bg-emerald-200" : "bg-orange-100 text-orange-600 hover:bg-orange-200"}`}>{oc.isKeluar ? "↩ Aktifkan" : "↪ Keluar"}</button>
                                                <button onClick={() => handleDeleteOc(oc.personId, oc.departmentId)} className="text-red-400 hover:text-red-600 hover:bg-red-50 px-2 py-1 rounded transition-colors">✕</button>
                                            </div>
                                        </div>
                                    )) : <div className="text-center py-8 text-gray-400">{ocSearch || ocDeptFilter || ocRoleFilter ? "Tidak ditemukan" : "Belum ada data"}</div>}
                                </div>
                                <div className="mt-3 text-xs text-gray-500 text-right">Menampilkan {filteredOldCommittee.length} dari {oldCommittee.length} pengurus</div>
                            </div>
                        </>
                    )}

                    {/* Proposals Tab */}
                    {activeTab === "proposals" && (
                        <>
                            <div className="bg-gradient-to-r from-amber-500 to-orange-500 px-4 py-3 flex items-center justify-between">
                                <div>
                                    <h2 className="text-sm font-bold text-white">📝 Usulan Pengurus Baru</h2>
                                    <p className="text-amber-100 text-xs">Daftar usulan kepengurusan periode berikutnya</p>
                                </div>
                                <button onClick={() => setShowImportModal("proposals")} className="px-3 py-1.5 text-xs font-medium bg-white/20 text-white rounded-lg hover:bg-white/30 transition-colors">📥 Import Excel</button>
                            </div>
                            <div className="p-4">
                                <div className="bg-amber-50 rounded-lg p-3 mb-4 border border-amber-200">
                                    <div className="text-xs font-medium text-amber-700 mb-2">Tambah Usulan Baru <span className="font-normal text-amber-600">(Ketua otomatis disepakati)</span></div>
                                    <div className="flex gap-2 flex-wrap">
                                        <select value={propPersonId} onChange={(e) => setPropPersonId(e.target.value)} className="flex-1 min-w-[150px] px-3 py-2 text-sm border border-gray-300 rounded-lg bg-white text-black">
                                            <option value="">-- Pilih Orang --</option>
                                            {persons.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                                        </select>
                                        <select value={propDeptId} onChange={(e) => setPropDeptId(e.target.value)} className="flex-1 min-w-[150px] px-3 py-2 text-sm border border-gray-300 rounded-lg bg-white text-black">
                                            <option value="">-- Pilih Departemen --</option>
                                            {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                                        </select>
                                        <select value={propRole} onChange={(e) => setPropRole(e.target.value as "ketua" | "anggota")} className="px-3 py-2 text-sm border border-gray-300 rounded-lg bg-white text-black">
                                            <option value="ketua">👑 Ketua</option>
                                            <option value="anggota">👤 Anggota</option>
                                        </select>
                                        <button onClick={handleAddProposal} disabled={!propPersonId || !propDeptId} className="px-4 py-2 text-sm font-medium bg-amber-500 text-white rounded-lg hover:bg-amber-600 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors">+ Tambah</button>
                                    </div>
                                </div>
                                <div className="flex gap-2 mb-3 flex-wrap">
                                    <input type="text" placeholder="🔍 Cari nama..." value={propSearch} onChange={(e) => setPropSearch(e.target.value)} className="flex-1 min-w-[150px] px-3 py-2 text-sm border border-gray-200 rounded-lg bg-gray-50 text-black" />
                                    <select value={propDeptFilter} onChange={(e) => setPropDeptFilter(e.target.value)} className="px-3 py-2 text-sm border border-gray-200 rounded-lg bg-gray-50 text-black">
                                        <option value="">Semua Departemen</option>
                                        {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                                    </select>
                                    <select value={propRoleFilter} onChange={(e) => setPropRoleFilter(e.target.value)} className="px-3 py-2 text-sm border border-gray-200 rounded-lg bg-gray-50 text-black">
                                        <option value="">Semua Role</option>
                                        <option value="ketua">👑 Ketua</option>
                                        <option value="anggota">👤 Anggota</option>
                                    </select>
                                </div>
                                <div className="space-y-1 max-h-[300px] overflow-y-auto">
                                    {filteredProposals.length > 0 ? filteredProposals.map((p, i) => (
                                        <div key={p.id} className="flex items-center justify-between bg-white rounded-lg px-3 py-2 border border-gray-200 hover:bg-gray-50 transition-colors">
                                            <div className="flex items-center gap-2 flex-wrap">
                                                <span className="text-gray-400 text-xs w-5">{i + 1}.</span>
                                                <span className={`px-1.5 py-0.5 rounded text-xs ${p.roleNew === "ketua" ? "bg-yellow-100 text-yellow-700" : "bg-blue-100 text-blue-700"}`}>{p.roleNew === "ketua" ? "👑" : "👤"}</span>
                                                <span className="font-medium text-black">{p.person.name}</span>
                                                <span className="text-gray-400">→</span>
                                                <span className="text-gray-600 text-xs bg-gray-100 px-2 py-0.5 rounded">{p.department.name}</span>
                                                <span className={`px-1.5 py-0.5 rounded text-xs font-medium ${p.status === "disepakati" ? "bg-emerald-100 text-emerald-600" : p.status === "pending" ? "bg-yellow-100 text-yellow-600" : "bg-red-100 text-red-600"}`}>{p.status}</span>
                                            </div>
                                            <button onClick={() => handleDeleteProposal(p.id)} className="text-red-400 hover:text-red-600 hover:bg-red-50 px-2 py-1 rounded transition-colors">✕</button>
                                        </div>
                                    )) : <div className="text-center py-8 text-gray-400">{propSearch || propDeptFilter || propRoleFilter ? "Tidak ditemukan" : "Belum ada data"}</div>}
                                </div>
                                <div className="mt-3 text-xs text-gray-500 text-right">Menampilkan {filteredProposals.length} dari {proposals.length} usulan</div>
                            </div>
                        </>
                    )}
                </div>
            </main>

            <footer className="bg-black/30 backdrop-blur-md border-t border-white/10 py-3">
                <div className="max-w-5xl mx-auto px-3 text-center">
                    <p className="text-gray-500 text-xs">Setup Data - Sistem Konsolidasi Kepengurusan © 2025</p>
                </div>
            </footer>
        </div>
    );
}

// Mock data for development - easily replaceable with database calls later
import type {
    Person,
    Department,
    OldCommittee,
    NewCommitteeProposal,
} from "@/types/types";

// Sample persons
export const mockPersons: Person[] = [
    { id: "person-1", name: "Ahmad Rifai" },
    { id: "person-2", name: "Budi Santoso" },
    { id: "person-3", name: "Citra Dewi" },
    { id: "person-4", name: "Dian Pratama" },
    { id: "person-5", name: "Eka Wijaya" },
    { id: "person-6", name: "Fajar Nugroho" },
    { id: "person-7", name: "Gita Maharani" },
    { id: "person-8", name: "Hendra Kusuma" },
    { id: "person-9", name: "Indah Permata" },
    { id: "person-10", name: "Joko Widodo" },
];

// Sample departments
export const mockDepartments: Department[] = [
    { id: "dept-1", name: "Departemen Pendidikan" },
    { id: "dept-2", name: "Departemen Dakwah" },
    { id: "dept-3", name: "Departemen Sosial" },
    { id: "dept-4", name: "Departemen Humas" },
];

// Old committee assignments (pengurus lama)
export const mockOldCommittee: OldCommittee[] = [
    // Dept Pendidikan
    { personId: "person-1", departmentId: "dept-1", roleOld: "ketua", isKeluar: false },
    { personId: "person-2", departmentId: "dept-1", roleOld: "anggota", isKeluar: false },
    { personId: "person-3", departmentId: "dept-1", roleOld: "anggota", isKeluar: true }, // KELUAR

    // Dept Dakwah
    { personId: "person-4", departmentId: "dept-2", roleOld: "ketua", isKeluar: false },
    { personId: "person-5", departmentId: "dept-2", roleOld: "anggota", isKeluar: false }, // BELUM DIAJUKAN (no proposal)

    // Dept Sosial
    { personId: "person-6", departmentId: "dept-3", roleOld: "ketua", isKeluar: false },
    { personId: "person-7", departmentId: "dept-3", roleOld: "anggota", isKeluar: false },

    // Dept Humas
    { personId: "person-8", departmentId: "dept-4", roleOld: "ketua", isKeluar: false },
    { personId: "person-9", departmentId: "dept-4", roleOld: "anggota", isKeluar: false },
    { personId: "person-10", departmentId: "dept-4", roleOld: "anggota", isKeluar: false },
];

// New committee proposals (usulan pengurus baru)
// ATURAN BARU:
// - KETUA: Sudah ditetapkan sejak awal (status = "disepakati"), tidak ada rebutan
// - ANGGOTA: Bisa diperebutkan antar departemen
//
// Scenarios:
// - person-1 (Ketua Pendidikan): Tetap ketua - disepakati
// - person-2: Pindah ke Dept Sosial sebagai anggota (pending)
// - person-3: Keluar (no proposals)
// - person-4 (Ketua Dakwah): Tetap ketua - disepakati
// - person-5: Belum diajukan (no proposals)
// - person-6 (Ketua Sosial): Tetap ketua - disepakati
// - person-7: CONTESTED - diajukan oleh Dept Sosial dan Dept Humas sebagai anggota
// - person-8 (Ketua Humas): Tetap ketua - disepakati
// - person-9: Pindah ke Dept Dakwah sebagai anggota (pending)
// - person-10: Tetap di Dept Humas sebagai anggota (pending)
export const mockNewCommitteeProposals: NewCommitteeProposal[] = [
    // === KETUA (semua langsung disepakati) ===
    { id: "prop-1", personId: "person-1", departmentId: "dept-1", roleNew: "ketua", status: "disepakati" },
    { id: "prop-3", personId: "person-4", departmentId: "dept-2", roleNew: "ketua", status: "disepakati" },
    { id: "prop-5", personId: "person-6", departmentId: "dept-3", roleNew: "ketua", status: "disepakati" },
    { id: "prop-8", personId: "person-8", departmentId: "dept-4", roleNew: "ketua", status: "disepakati" },

    // === ANGGOTA ===
    // Person-2: Pindah dari Dept Pendidikan ke Dept Sosial sebagai anggota
    { id: "prop-2", personId: "person-2", departmentId: "dept-3", roleNew: "anggota", status: "pending" },

    // Person-7: CONTESTED - diajukan oleh Dept Sosial dan Dept Humas
    { id: "prop-6", personId: "person-7", departmentId: "dept-3", roleNew: "anggota", status: "pending" },
    { id: "prop-7", personId: "person-7", departmentId: "dept-4", roleNew: "anggota", status: "pending" },

    // Person-9: Pindah dari Dept Humas ke Dept Dakwah sebagai anggota
    { id: "prop-9", personId: "person-9", departmentId: "dept-2", roleNew: "anggota", status: "pending" },

    // Person-10: Tetap di Dept Humas sebagai anggota
    { id: "prop-10", personId: "person-10", departmentId: "dept-4", roleNew: "anggota", status: "pending" },
];

// Helper function to get person by ID
export function getPersonById(id: string): Person | undefined {
    return mockPersons.find((p) => p.id === id);
}

// Helper function to get department by ID
export function getDepartmentById(id: string): Department | undefined {
    return mockDepartments.find((d) => d.id === id);
}

// Domain types for Committee Consolidation

export interface Person {
    id: string;
    name: string;
}

export interface Department {
    id: string;
    name: string;
}

export type RoleType = "ketua" | "anggota";

export interface OldCommittee {
    personId: string;
    departmentId: string;
    roleOld: RoleType;
    isKeluar: boolean;
}

export type ProposalStatus = "pending" | "disepakati" | "ditolak";

export interface NewCommitteeProposal {
    id: string;
    personId: string;
    departmentId: string;
    roleNew: RoleType;
    status: ProposalStatus;
}

// Computed status types for UI display
export type MigrationStatusType =
    | "keluar"
    | "belum_diajukan"
    | "diajukan_tetap"
    | "diajukan_pindah"
    | "diperebutkan";

export interface MigrationStatus {
    type: MigrationStatusType;
    label: string;
    targetDepartments?: Department[];
    proposalStatus?: ProposalStatus;
}

export interface OldCommitteeWithStatus extends OldCommittee {
    person: Person;
    department: Department;
    migrationStatus: MigrationStatus;
}

export interface ContestedPerson {
    person: Person;
    proposals: Array<{
        proposal: NewCommitteeProposal;
        department: Department;
    }>;
}

export interface ProposalWithDetails extends NewCommitteeProposal {
    person: Person;
    department: Department;
    isContested: boolean;
}

export interface DepartmentProposals {
    department: Department;
    ketua: ProposalWithDetails | null;
    anggota: ProposalWithDetails[];
}

export interface FinalCommitteeMember {
    person: Person;
    department: Department;
    role: RoleType;
}

export interface FinalCommitteeByDepartment {
    department: Department;
    ketua: FinalCommitteeMember | null;
    anggota: FinalCommitteeMember[];
}

export interface ValidationResult {
    isValid: boolean;
    errors: string[];
}

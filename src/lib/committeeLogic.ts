// Domain logic for committee consolidation
// Pure TypeScript functions for status calculations, contested detection, and validation
import type {
    Person,
    Department,
    OldCommittee,
    NewCommitteeProposal,
    MigrationStatus,
    OldCommitteeWithStatus,
    ContestedPerson,
    ProposalWithDetails,
    DepartmentProposals,
    FinalCommitteeMember,
    FinalCommitteeByDepartment,
    ValidationResult,
} from "@/types/types";

/**
 * Get migration status for an old committee member
 * Business rules:
 * 1. If isKeluar === true → "Keluar"
 * 2. If no active proposals → "Belum diajukan"
 * 3. If 1 active proposal:
 *    - Same dept → "Diajukan (tetap)"
 *    - Different dept → "Diajukan ke X"
 * 4. If >1 active proposals → "Diperebutkan"
 */
export function getMigrationStatus(
    oldCommittee: OldCommittee,
    proposals: NewCommitteeProposal[],
    departments: Department[]
): MigrationStatus {
    // Rule 1: Keluar
    if (oldCommittee.isKeluar) {
        return {
            type: "keluar",
            label: "Keluar (tidak masuk pengurus baru)",
        };
    }

    // Get active proposals (pending or disepakati)
    const activeProposals = proposals.filter(
        (p) =>
            p.personId === oldCommittee.personId &&
            (p.status === "pending" || p.status === "disepakati")
    );

    // Rule 2: No active proposals
    if (activeProposals.length === 0) {
        return {
            type: "belum_diajukan",
            label: "Belum diajukan ke pengurus baru",
        };
    }

    // Rule 3: Single proposal
    if (activeProposals.length === 1) {
        const proposal = activeProposals[0];
        const targetDept = departments.find((d) => d.id === proposal.departmentId);

        if (proposal.departmentId === oldCommittee.departmentId) {
            return {
                type: "diajukan_tetap",
                label: `Diajukan (tetap di departemen lama), status: ${proposal.status}`,
                targetDepartments: targetDept ? [targetDept] : [],
                proposalStatus: proposal.status,
            };
        } else {
            return {
                type: "diajukan_pindah",
                label: `Diajukan ke ${targetDept?.name || "?"}, status: ${proposal.status}`,
                targetDepartments: targetDept ? [targetDept] : [],
                proposalStatus: proposal.status,
            };
        }
    }

    // Rule 4: Multiple proposals (contested)
    const targetDepts = activeProposals
        .map((p) => departments.find((d) => d.id === p.departmentId))
        .filter((d): d is Department => d !== undefined);

    const deptNames = targetDepts.map((d) => d.name).join(", ");

    return {
        type: "diperebutkan",
        label: `Diajukan ke beberapa departemen: ${deptNames} (sedang diperebutkan)`,
        targetDepartments: targetDepts,
    };
}

/**
 * Get old committee members with computed migration status
 */
export function getOldCommitteeWithStatus(
    oldCommittee: OldCommittee[],
    proposals: NewCommitteeProposal[],
    persons: Person[],
    departments: Department[]
): OldCommitteeWithStatus[] {
    return oldCommittee.map((oc) => {
        const person = persons.find((p) => p.id === oc.personId);
        const department = departments.find((d) => d.id === oc.departmentId);

        return {
            ...oc,
            person: person || { id: oc.personId, name: "Unknown" },
            department: department || { id: oc.departmentId, name: "Unknown" },
            migrationStatus: getMigrationStatus(oc, proposals, departments),
        };
    });
}

/**
 * Check if a person is contested (proposed by multiple departments with pending status)
 * NOTE: Only ANGGOTA can be contested, KETUA is fixed from the start
 */
export function isPersonContested(
    personId: string,
    proposals: NewCommitteeProposal[]
): boolean {
    // Only anggota can be contested
    const activeAnggotaProposals = proposals.filter(
        (p) =>
            p.personId === personId &&
            p.roleNew === "anggota" && // Only anggota can be contested
            (p.status === "pending" || p.status === "disepakati")
    );

    // Get distinct departments
    const distinctDepts = new Set(activeAnggotaProposals.map((p) => p.departmentId));

    // Must have >1 distinct departments AND at least 2 pending proposals
    if (distinctDepts.size <= 1) return false;

    const pendingCount = activeAnggotaProposals.filter(
        (p) => p.status === "pending"
    ).length;

    return pendingCount >= 2;
}

/**
 * Approve a single proposal (change status from pending to disepakati)
 */
export function approveProposal(
    proposals: NewCommitteeProposal[],
    proposalId: string
): NewCommitteeProposal[] {
    return proposals.map((p) => {
        if (p.id === proposalId && p.status === "pending") {
            return { ...p, status: "disepakati" as const };
        }
        return p;
    });
}

/**
 * Approve all non-contested pending proposals
 * This is used before finalization to auto-approve pending anggota that are not contested
 */
export function approveAllNonContested(
    proposals: NewCommitteeProposal[]
): NewCommitteeProposal[] {
    return proposals.map((p) => {
        if (p.status === "pending" && !isPersonContested(p.personId, proposals)) {
            return { ...p, status: "disepakati" as const };
        }
        return p;
    });
}

/**
 * Get all contested persons
 */
export function getContestedPersons(
    proposals: NewCommitteeProposal[],
    persons: Person[],
    departments: Department[]
): ContestedPerson[] {
    // Get unique person IDs with proposals
    const personIds = [...new Set(proposals.map((p) => p.personId))];

    const contested: ContestedPerson[] = [];

    for (const personId of personIds) {
        if (isPersonContested(personId, proposals)) {
            const person = persons.find((p) => p.id === personId);
            const personProposals = proposals.filter(
                (p) =>
                    p.personId === personId &&
                    (p.status === "pending" || p.status === "disepakati")
            );

            contested.push({
                person: person || { id: personId, name: "Unknown" },
                proposals: personProposals.map((prop) => ({
                    proposal: prop,
                    department: departments.find((d) => d.id === prop.departmentId) || {
                        id: prop.departmentId,
                        name: "Unknown",
                    },
                })),
            });
        }
    }

    return contested;
}

/**
 * Decide winner for a contested person
 * Sets winning department's proposal to "disepakati"
 * Sets all other proposals to "ditolak"
 */
export function decideForPerson(
    proposals: NewCommitteeProposal[],
    personId: string,
    winningDepartmentId: string
): NewCommitteeProposal[] {
    return proposals.map((p) => {
        if (p.personId !== personId) return p;

        if (p.departmentId === winningDepartmentId) {
            return { ...p, status: "disepakati" as const };
        } else {
            return { ...p, status: "ditolak" as const };
        }
    });
}

/**
 * Get proposals grouped by department
 */
export function getProposalsByDepartment(
    proposals: NewCommitteeProposal[],
    persons: Person[],
    departments: Department[]
): DepartmentProposals[] {
    const result: DepartmentProposals[] = [];

    for (const dept of departments) {
        const deptProposals = proposals.filter((p) => p.departmentId === dept.id);

        const ketuaProposal = deptProposals.find((p) => p.roleNew === "ketua");
        const anggotaProposals = deptProposals.filter(
            (p) => p.roleNew === "anggota"
        );

        const mapProposal = (p: NewCommitteeProposal): ProposalWithDetails => {
            const person = persons.find((per) => per.id === p.personId);
            return {
                ...p,
                person: person || { id: p.personId, name: "Unknown" },
                department: dept,
                isContested: isPersonContested(p.personId, proposals),
            };
        };

        result.push({
            department: dept,
            ketua: ketuaProposal ? mapProposal(ketuaProposal) : null,
            anggota: anggotaProposals.map(mapProposal),
        });
    }

    return result;
}

/**
 * Validate before finalization
 * Rules:
 * 1. No person should have more than one "disepakati" proposal
 * 2. No remaining contested pending proposals
 * 3. No remaining pending proposals (all must be approved or rejected)
 */
export function validateFinalization(
    proposals: NewCommitteeProposal[],
    persons: Person[]
): ValidationResult {
    const errors: string[] = [];

    // Check for duplicate "disepakati"
    const disepakatiByPerson = new Map<string, number>();
    for (const p of proposals) {
        if (p.status === "disepakati") {
            const count = disepakatiByPerson.get(p.personId) || 0;
            disepakatiByPerson.set(p.personId, count + 1);
        }
    }

    for (const [personId, count] of disepakatiByPerson) {
        if (count > 1) {
            const person = persons.find(p => p.id === personId);
            errors.push(
                `${person?.name || personId} memiliki ${count} usulan yang disetujui (seharusnya maksimal 1)`
            );
        }
    }

    // Check for remaining contested members
    const personIds = [...new Set(proposals.map((p) => p.personId))];
    for (const personId of personIds) {
        if (isPersonContested(personId, proposals)) {
            const person = persons.find(p => p.id === personId);
            errors.push(
                `${person?.name || personId} masih diperebutkan oleh beberapa departemen`
            );
        }
    }

    // Check for remaining pending proposals
    const pendingProposals = proposals.filter(p => p.status === "pending");
    if (pendingProposals.length > 0) {
        errors.push(
            `Masih ada ${pendingProposals.length} usulan yang belum disetujui/ditolak`
        );
    }

    return {
        isValid: errors.length === 0,
        errors,
    };
}

/**
 * Get final new committee list (only "disepakati" proposals)
 */
export function getFinalNewCommittee(
    proposals: NewCommitteeProposal[],
    persons: Person[],
    departments: Department[]
): FinalCommitteeByDepartment[] {
    const acceptedProposals = proposals.filter((p) => p.status === "disepakati");

    const result: FinalCommitteeByDepartment[] = [];

    for (const dept of departments) {
        const deptProposals = acceptedProposals.filter(
            (p) => p.departmentId === dept.id
        );

        const ketuaProposal = deptProposals.find((p) => p.roleNew === "ketua");
        const anggotaProposals = deptProposals.filter(
            (p) => p.roleNew === "anggota"
        );

        const mapToMember = (p: NewCommitteeProposal): FinalCommitteeMember => {
            const person = persons.find((per) => per.id === p.personId);
            return {
                person: person || { id: p.personId, name: "Unknown" },
                department: dept,
                role: p.roleNew,
            };
        };

        result.push({
            department: dept,
            ketua: ketuaProposal ? mapToMember(ketuaProposal) : null,
            anggota: anggotaProposals.map(mapToMember),
        });
    }

    return result;
}

/**
 * Update old committee member's isKeluar based on final proposals
 * Members without any "disepakati" proposal should be marked as keluar
 */
export function updateKeluarStatus(
    oldCommittee: OldCommittee[],
    proposals: NewCommitteeProposal[]
): OldCommittee[] {
    const acceptedPersonIds = new Set(
        proposals.filter((p) => p.status === "disepakati").map((p) => p.personId)
    );

    return oldCommittee.map((oc) => {
        if (oc.isKeluar) return oc; // Already marked as keluar

        // If person has no accepted proposal, mark as keluar
        if (!acceptedPersonIds.has(oc.personId)) {
            return { ...oc, isKeluar: true };
        }

        return oc;
    });
}

/**
 * Get old committee members who haven't been proposed yet (belum diajukan)
 */
export function getBelumDiajukanMembers(
    oldCommittee: OldCommittee[],
    proposals: NewCommitteeProposal[],
    persons: Person[],
    departments: Department[]
): OldCommitteeWithStatus[] {
    const oldWithStatus = getOldCommitteeWithStatus(oldCommittee, proposals, persons, departments);
    return oldWithStatus.filter(
        (oc) => oc.migrationStatus.type === "belum_diajukan" && !oc.isKeluar
    );
}

/**
 * Add a new proposal for a person to a department
 */
export function addProposal(
    proposals: NewCommitteeProposal[],
    personId: string,
    departmentId: string,
    role: "ketua" | "anggota"
): NewCommitteeProposal[] {
    const newProposal: NewCommitteeProposal = {
        id: `prop-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        personId,
        departmentId,
        roleNew: role,
        status: "pending",
    };
    return [...proposals, newProposal];
}

/**
 * Move a proposal to a different department
 */
export function moveProposalToDepartment(
    proposals: NewCommitteeProposal[],
    proposalId: string,
    newDepartmentId: string
): NewCommitteeProposal[] {
    return proposals.map((p) => {
        if (p.id === proposalId && p.status === "pending") {
            return { ...p, departmentId: newDepartmentId };
        }
        return p;
    });
}

/**
 * Remove a proposal (reject it)
 */
export function rejectProposal(
    proposals: NewCommitteeProposal[],
    proposalId: string
): NewCommitteeProposal[] {
    return proposals.map((p) => {
        if (p.id === proposalId) {
            return { ...p, status: "ditolak" as const };
        }
        return p;
    });
}


// Database service layer - replaces mock data with actual database operations
import prisma from "./prisma";
import type {
    Person,
    Department,
    OldCommittee,
    NewCommitteeProposal,
    RoleType,
    ProposalStatus,
} from "@/types/types";

// ============ PERSON ============
export async function getAllPersons(): Promise<Person[]> {
    const persons = await prisma.person.findMany({
        orderBy: { name: "asc" },
    });
    return persons;
}

export async function getPersonById(id: string): Promise<Person | null> {
    return prisma.person.findUnique({ where: { id } });
}

export async function createPerson(name: string): Promise<Person> {
    return prisma.person.create({ data: { name } });
}

// ============ DEPARTMENT ============
export async function getAllDepartments(): Promise<Department[]> {
    const departments = await prisma.department.findMany({
        orderBy: { name: "asc" },
    });
    return departments;
}

export async function getDepartmentById(id: string): Promise<Department | null> {
    return prisma.department.findUnique({ where: { id } });
}

export async function createDepartment(name: string): Promise<Department> {
    return prisma.department.create({ data: { name } });
}

// ============ OLD COMMITTEE ============
export async function getAllOldCommittee(): Promise<OldCommittee[]> {
    const oldCommittee = await prisma.oldCommittee.findMany({
        include: { person: true, department: true },
    });
    return oldCommittee.map((oc) => ({
        personId: oc.personId,
        departmentId: oc.departmentId,
        roleOld: oc.roleOld as RoleType,
        isKeluar: oc.isKeluar,
    }));
}

export async function createOldCommittee(
    personId: string,
    departmentId: string,
    roleOld: RoleType,
    isKeluar: boolean = false
): Promise<OldCommittee> {
    const oc = await prisma.oldCommittee.create({
        data: { personId, departmentId, roleOld, isKeluar },
    });
    return {
        personId: oc.personId,
        departmentId: oc.departmentId,
        roleOld: oc.roleOld as RoleType,
        isKeluar: oc.isKeluar,
    };
}

export async function updateOldCommitteeKeluar(
    personId: string,
    departmentId: string,
    isKeluar: boolean
): Promise<void> {
    await prisma.oldCommittee.update({
        where: { personId_departmentId: { personId, departmentId } },
        data: { isKeluar },
    });
}

// ============ NEW COMMITTEE PROPOSAL ============
export async function getAllProposals(): Promise<NewCommitteeProposal[]> {
    const proposals = await prisma.newCommitteeProposal.findMany({
        include: { person: true, department: true },
    });
    return proposals.map((p) => ({
        id: p.id,
        personId: p.personId,
        departmentId: p.departmentId,
        roleNew: p.roleNew as RoleType,
        status: p.status as ProposalStatus,
    }));
}

export async function createProposal(
    personId: string,
    departmentId: string,
    roleNew: RoleType,
    status: ProposalStatus = "pending"
): Promise<NewCommitteeProposal> {
    const p = await prisma.newCommitteeProposal.create({
        data: { personId, departmentId, roleNew, status },
    });
    return {
        id: p.id,
        personId: p.personId,
        departmentId: p.departmentId,
        roleNew: p.roleNew as RoleType,
        status: p.status as ProposalStatus,
    };
}

export async function updateProposalStatus(
    id: string,
    status: ProposalStatus
): Promise<void> {
    await prisma.newCommitteeProposal.update({
        where: { id },
        data: { status },
    });
}

export async function updateProposalDepartment(
    id: string,
    departmentId: string
): Promise<void> {
    await prisma.newCommitteeProposal.update({
        where: { id },
        data: { departmentId },
    });
}

export async function deleteProposal(id: string): Promise<void> {
    await prisma.newCommitteeProposal.delete({ where: { id } });
}

// ============ BULK OPERATIONS ============
export async function approveProposalById(id: string): Promise<void> {
    await updateProposalStatus(id, "disepakati");
}

export async function rejectProposalById(id: string): Promise<void> {
    await updateProposalStatus(id, "ditolak");
}

export async function decideForPersonInDb(
    personId: string,
    winningDepartmentId: string
): Promise<void> {
    // Set winning proposal to disepakati, others to ditolak
    await prisma.$transaction([
        prisma.newCommitteeProposal.updateMany({
            where: { personId, departmentId: winningDepartmentId },
            data: { status: "disepakati" },
        }),
        prisma.newCommitteeProposal.updateMany({
            where: { personId, departmentId: { not: winningDepartmentId } },
            data: { status: "ditolak" },
        }),
    ]);
}

export async function approveAllNonContestedInDb(): Promise<void> {
    // First, get all proposals
    const proposals = await getAllProposals();

    // Find contested person IDs (persons with multiple active proposals)
    const personProposalCounts = new Map<string, number>();
    for (const p of proposals) {
        if (p.status === "pending" || p.status === "disepakati") {
            if (p.roleNew === "anggota") {
                const count = personProposalCounts.get(p.personId) || 0;
                personProposalCounts.set(p.personId, count + 1);
            }
        }
    }

    const contestedPersonIds = new Set<string>();
    for (const [personId, count] of personProposalCounts) {
        if (count > 1) {
            contestedPersonIds.add(personId);
        }
    }

    // Approve all pending proposals that are not contested
    for (const p of proposals) {
        if (p.status === "pending" && !contestedPersonIds.has(p.personId)) {
            await updateProposalStatus(p.id, "disepakati");
        }
    }
}

// ============ SEED HELPERS ============
export async function clearAllData(): Promise<void> {
    await prisma.$transaction([
        prisma.newCommitteeProposal.deleteMany(),
        prisma.oldCommittee.deleteMany(),
        prisma.department.deleteMany(),
        prisma.person.deleteMany(),
    ]);
}

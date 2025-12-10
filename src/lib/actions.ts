"use server";

// Server Actions for committee consolidation
import prisma from "./prisma";
import { revalidatePath } from "next/cache";
import type {
    Person,
    Department,
    OldCommittee,
    NewCommitteeProposal,
    RoleType,
    ProposalStatus,
} from "@/types/types";

// ============ DATA FETCHING ============
export async function getPersons(): Promise<Person[]> {
    const persons = await prisma.person.findMany({
        orderBy: { name: "asc" },
    });
    return persons;
}

export async function getDepartments(): Promise<Department[]> {
    const departments = await prisma.department.findMany({
        orderBy: { name: "asc" },
    });
    return departments;
}

export async function getOldCommittee(): Promise<OldCommittee[]> {
    const oldCommittee = await prisma.oldCommittee.findMany({
        orderBy: [{ departmentId: "asc" }, { roleOld: "asc" }],
    });
    return oldCommittee.map((oc) => ({
        personId: oc.personId,
        departmentId: oc.departmentId,
        roleOld: oc.roleOld as RoleType,
        isKeluar: oc.isKeluar,
    }));
}

export async function getProposals(): Promise<NewCommitteeProposal[]> {
    const proposals = await prisma.newCommitteeProposal.findMany({
        orderBy: [{ departmentId: "asc" }, { roleNew: "asc" }],
    });
    return proposals.map((p) => ({
        id: p.id,
        personId: p.personId,
        departmentId: p.departmentId,
        roleNew: p.roleNew as RoleType,
        status: p.status as ProposalStatus,
    }));
}

// ============ MUTATIONS ============

// Approve a single proposal
export async function approveProposalAction(proposalId: string): Promise<void> {
    await prisma.newCommitteeProposal.update({
        where: { id: proposalId },
        data: { status: "disepakati" },
    });
    revalidatePath("/committees");
}

// Reject a single proposal
export async function rejectProposalAction(proposalId: string): Promise<void> {
    await prisma.newCommitteeProposal.update({
        where: { id: proposalId },
        data: { status: "ditolak" },
    });
    revalidatePath("/committees");
}

// Decide winner for contested person
export async function decideForPersonAction(
    personId: string,
    winningDepartmentId: string
): Promise<void> {
    // Use transaction to update all proposals for this person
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
    revalidatePath("/committees");
}

// Move proposal to different department
export async function moveProposalAction(
    proposalId: string,
    newDepartmentId: string
): Promise<void> {
    await prisma.newCommitteeProposal.update({
        where: { id: proposalId },
        data: { departmentId: newDepartmentId },
    });
    revalidatePath("/committees");
}

// Add new proposal from belum diajukan
export async function addProposalAction(
    personId: string,
    departmentId: string,
    role: RoleType = "anggota"
): Promise<void> {
    await prisma.newCommitteeProposal.create({
        data: {
            personId,
            departmentId,
            roleNew: role,
            status: "pending",
        },
    });
    revalidatePath("/committees");
}

// Approve all non-contested pending proposals
export async function approveAllNonContestedAction(): Promise<void> {
    // Get all proposals
    const proposals = await prisma.newCommitteeProposal.findMany();

    // Find contested person IDs (persons with multiple active anggota proposals)
    const personProposalCounts = new Map<string, number>();
    for (const p of proposals) {
        if ((p.status === "pending" || p.status === "disepakati") && p.roleNew === "anggota") {
            const depts = personProposalCounts.get(p.personId) || 0;
            personProposalCounts.set(p.personId, depts + 1);
        }
    }

    // Get contested person IDs (more than 1 proposal)
    const contestedPersonIds: string[] = [];
    for (const [personId, count] of personProposalCounts) {
        if (count > 1) {
            contestedPersonIds.push(personId);
        }
    }

    // Update all pending proposals that are not contested
    await prisma.newCommitteeProposal.updateMany({
        where: {
            status: "pending",
            personId: { notIn: contestedPersonIds },
        },
        data: { status: "disepakati" },
    });

    revalidatePath("/committees");
}

// Reset all data back to seed state
export async function resetDataAction(): Promise<void> {
    // Clear and re-seed
    await prisma.$transaction([
        prisma.newCommitteeProposal.deleteMany(),
        prisma.oldCommittee.deleteMany(),
    ]);

    // Re-create old committee
    await Promise.all([
        prisma.oldCommittee.create({ data: { personId: "person-1", departmentId: "dept-1", roleOld: "ketua", isKeluar: false } }),
        prisma.oldCommittee.create({ data: { personId: "person-2", departmentId: "dept-1", roleOld: "anggota", isKeluar: false } }),
        prisma.oldCommittee.create({ data: { personId: "person-3", departmentId: "dept-1", roleOld: "anggota", isKeluar: true } }),
        prisma.oldCommittee.create({ data: { personId: "person-4", departmentId: "dept-2", roleOld: "ketua", isKeluar: false } }),
        prisma.oldCommittee.create({ data: { personId: "person-5", departmentId: "dept-2", roleOld: "anggota", isKeluar: false } }),
        prisma.oldCommittee.create({ data: { personId: "person-6", departmentId: "dept-3", roleOld: "ketua", isKeluar: false } }),
        prisma.oldCommittee.create({ data: { personId: "person-7", departmentId: "dept-3", roleOld: "anggota", isKeluar: false } }),
        prisma.oldCommittee.create({ data: { personId: "person-8", departmentId: "dept-4", roleOld: "ketua", isKeluar: false } }),
        prisma.oldCommittee.create({ data: { personId: "person-9", departmentId: "dept-4", roleOld: "anggota", isKeluar: false } }),
        prisma.oldCommittee.create({ data: { personId: "person-10", departmentId: "dept-4", roleOld: "anggota", isKeluar: false } }),
    ]);

    // Re-create proposals
    await Promise.all([
        prisma.newCommitteeProposal.create({ data: { id: "prop-1", personId: "person-1", departmentId: "dept-1", roleNew: "ketua", status: "disepakati" } }),
        prisma.newCommitteeProposal.create({ data: { id: "prop-3", personId: "person-4", departmentId: "dept-2", roleNew: "ketua", status: "disepakati" } }),
        prisma.newCommitteeProposal.create({ data: { id: "prop-5", personId: "person-6", departmentId: "dept-3", roleNew: "ketua", status: "disepakati" } }),
        prisma.newCommitteeProposal.create({ data: { id: "prop-8", personId: "person-8", departmentId: "dept-4", roleNew: "ketua", status: "disepakati" } }),
        prisma.newCommitteeProposal.create({ data: { id: "prop-2", personId: "person-2", departmentId: "dept-3", roleNew: "anggota", status: "pending" } }),
        prisma.newCommitteeProposal.create({ data: { id: "prop-6", personId: "person-7", departmentId: "dept-3", roleNew: "anggota", status: "pending" } }),
        prisma.newCommitteeProposal.create({ data: { id: "prop-7", personId: "person-7", departmentId: "dept-4", roleNew: "anggota", status: "pending" } }),
        prisma.newCommitteeProposal.create({ data: { id: "prop-9", personId: "person-9", departmentId: "dept-2", roleNew: "anggota", status: "pending" } }),
        prisma.newCommitteeProposal.create({ data: { id: "prop-10", personId: "person-10", departmentId: "dept-4", roleNew: "anggota", status: "pending" } }),
    ]);

    revalidatePath("/committees");
}

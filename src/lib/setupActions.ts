"use server";

// Server Actions for setup page
import prisma from "./prisma";
import { revalidatePath } from "next/cache";
import type { RoleType } from "@/types/types";

// ============ PERSON ============
export async function createPersonAction(name: string): Promise<{ id: string; name: string }> {
    const person = await prisma.person.create({ data: { name } });
    revalidatePath("/setup");
    return person;
}

export async function deletePersonAction(id: string): Promise<void> {
    await prisma.person.delete({ where: { id } });
    revalidatePath("/setup");
}

// ============ DEPARTMENT ============
export async function createDepartmentAction(name: string): Promise<{ id: string; name: string }> {
    const dept = await prisma.department.create({ data: { name } });
    revalidatePath("/setup");
    return dept;
}

export async function deleteDepartmentAction(id: string): Promise<void> {
    await prisma.department.delete({ where: { id } });
    revalidatePath("/setup");
}

// ============ OLD COMMITTEE ============
export async function addOldCommitteeMemberAction(
    personId: string,
    departmentId: string,
    roleOld: RoleType,
    isKeluar: boolean = false
): Promise<void> {
    await prisma.oldCommittee.create({
        data: { personId, departmentId, roleOld, isKeluar },
    });
    revalidatePath("/setup");
}

export async function updateOldCommitteeKeluarAction(
    personId: string,
    departmentId: string,
    isKeluar: boolean
): Promise<void> {
    await prisma.oldCommittee.update({
        where: { personId_departmentId: { personId, departmentId } },
        data: { isKeluar },
    });
    revalidatePath("/setup");
}

export async function deleteOldCommitteeMemberAction(
    personId: string,
    departmentId: string
): Promise<void> {
    await prisma.oldCommittee.delete({
        where: { personId_departmentId: { personId, departmentId } },
    });
    revalidatePath("/setup");
}

// ============ NEW PROPOSAL ============
export async function addNewProposalAction(
    personId: string,
    departmentId: string,
    roleNew: RoleType
): Promise<void> {
    await prisma.newCommitteeProposal.create({
        data: { personId, departmentId, roleNew, status: roleNew === "ketua" ? "disepakati" : "pending" },
    });
    revalidatePath("/setup");
}

export async function deleteNewProposalAction(id: string): Promise<void> {
    await prisma.newCommitteeProposal.delete({ where: { id } });
    revalidatePath("/setup");
}

// ============ RESET ALL ============
export async function resetAllDataAction(): Promise<void> {
    await prisma.$transaction([
        prisma.newCommitteeProposal.deleteMany(),
        prisma.oldCommittee.deleteMany(),
        prisma.department.deleteMany(),
        prisma.person.deleteMany(),
    ]);
    revalidatePath("/setup");
    revalidatePath("/committees");
}

// ============ DATA FETCHING ============
export async function getSetupData() {
    const [persons, departments, oldCommittee, proposals] = await Promise.all([
        prisma.person.findMany({ orderBy: { name: "asc" } }),
        prisma.department.findMany({ orderBy: { name: "asc" } }),
        prisma.oldCommittee.findMany({ include: { person: true, department: true }, orderBy: { departmentId: "asc" } }),
        prisma.newCommitteeProposal.findMany({ include: { person: true, department: true }, orderBy: { departmentId: "asc" } }),
    ]);
    return { persons, departments, oldCommittee, proposals };
}

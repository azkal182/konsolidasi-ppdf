"use server";

// Server Actions for Excel import
import prisma from "./prisma";
import { revalidatePath } from "next/cache";
import * as XLSX from "xlsx";

// Parse role and department name from column 6
// Logic:
// - "Kepala X" → Ketua of normalized "X"
// - "Dep. X" or "Departemen X" → Anggota of normalized "X"
// - "Kepala Dep. Akasia" → Ketua of "Akasia" (remove both Kepala and Dep.)
// - "Badan X" / "Asrama X" without Kepala → Anggota (keep Badan/Asrama in name)
// - Short names like "Tim Riset", "Digital" → Ketua

// Helper to normalize department name - removes common prefixes
function normalizeDepartmentName(name: string): string {
    let result = name.trim();

    // Remove "Daerah" prefix if present (e.g., "Daerah Asrama X" → "Asrama X")
    if (result.toLowerCase().startsWith("daerah ")) {
        result = result.substring(7).trim();
    }

    // Remove "Dep." or "Departemen" prefix if present
    if (result.toLowerCase().startsWith("dep. ")) {
        result = result.substring(5).trim();
    } else if (result.toLowerCase().startsWith("dep ")) {
        result = result.substring(4).trim();
    } else if (result.toLowerCase().startsWith("departemen ")) {
        result = result.substring(11).trim();
    }

    return result;
}

function parseRoleAndDepartment(col6Value: string): { role: "ketua" | "anggota"; departmentName: string } {
    const value = (col6Value || "").trim();

    if (!value) {
        return { role: "anggota", departmentName: "Belum Ditentukan" };
    }

    // Normalize - remove extra spaces
    const normalized = value.replace(/\s+/g, " ").trim();

    // Check for "Kepala" prefix → Ketua
    if (normalized.toLowerCase().startsWith("kepala ")) {
        let deptName = normalized.substring(7).trim(); // Remove "Kepala "
        // Also remove "Dep." or "Departemen" if present after "Kepala"
        deptName = normalizeDepartmentName(deptName);
        return { role: "ketua", departmentName: deptName };
    }

    // Check for "Dep." or "Departemen" prefix → Anggota
    if (normalized.toLowerCase().startsWith("dep. ") || normalized.toLowerCase().startsWith("dep ")) {
        const deptName = normalized.substring(4).trim();
        return { role: "anggota", departmentName: deptName };
    }
    if (normalized.toLowerCase().startsWith("departemen ")) {
        const deptName = normalized.substring(11).trim();
        return { role: "anggota", departmentName: deptName };
    }

    // Check for patterns that indicate Anggota (not starting with Kepala)
    // "Asrama X", "Badan X", "Sekretaris", etc. without Kepala = Anggota
    // Keep full name including Badan/Asrama as the department name
    const anggotaPatterns = ["asrama ", "badan ", "sekretaris ", "bidang ", "divisi ", "unit "];
    for (const pattern of anggotaPatterns) {
        if (normalized.toLowerCase().startsWith(pattern)) {
            return { role: "anggota", departmentName: normalized };
        }
    }

    // Short names like "Tim Riset", "Digital", etc. → Ketua (they are usually standalone units)
    // If it's a simple name without hierarchy indicator → treat as Ketua
    return { role: "ketua", departmentName: normalized };
}

// Parse Excel file and extract data
export async function parseExcelFile(base64Data: string): Promise<{
    rows: Array<{ name: string; col6: string; role: "ketua" | "anggota"; departmentName: string }>;
    error?: string;
}> {
    try {
        // Decode base64
        const buffer = Buffer.from(base64Data, "base64");

        // Read workbook
        const workbook = XLSX.read(buffer, { type: "buffer" });

        // Get first sheet
        const sheetName = workbook.SheetNames[0];
        const sheet = workbook.Sheets[sheetName];

        // Convert to JSON (array of arrays)
        const data: unknown[][] = XLSX.utils.sheet_to_json(sheet, { header: 1 });

        const rows: Array<{ name: string; col6: string; role: "ketua" | "anggota"; departmentName: string }> = [];

        // Process each row (skip header if exists)
        for (let i = 0; i < data.length; i++) {
            const row = data[i];
            if (!row || row.length < 6) continue;

            // Column 2 (index 1) = Name
            // Column 6 (index 5) = Department/Role
            const name = String(row[1] || "").trim();
            const col6 = String(row[5] || "").trim();

            if (!name) continue;

            const { role, departmentName } = parseRoleAndDepartment(col6);

            rows.push({ name, col6, role, departmentName });
        }

        return { rows };
    } catch (error) {
        return { rows: [], error: String(error) };
    }
}

// Import old committee from Excel
export async function importOldCommitteeFromExcel(
    rows: Array<{ name: string; role: "ketua" | "anggota"; departmentName: string }>
): Promise<{ imported: number; errors: string[] }> {
    const errors: string[] = [];
    let imported = 0;

    for (const row of rows) {
        try {
            // Find or create person
            let person = await prisma.person.findFirst({ where: { name: row.name } });
            if (!person) {
                person = await prisma.person.create({ data: { name: row.name } });
            }

            // Find or create department
            let dept = await prisma.department.findFirst({ where: { name: row.departmentName } });
            if (!dept) {
                dept = await prisma.department.create({ data: { name: row.departmentName } });
            }

            // Check if already exists
            const existing = await prisma.oldCommittee.findUnique({
                where: { personId_departmentId: { personId: person.id, departmentId: dept.id } },
            });

            if (!existing) {
                await prisma.oldCommittee.create({
                    data: { personId: person.id, departmentId: dept.id, roleOld: row.role, isKeluar: false },
                });
                imported++;
            }
        } catch (error) {
            errors.push(`Error importing ${row.name}: ${String(error)}`);
        }
    }

    revalidatePath("/setup");
    return { imported, errors };
}

// Import new proposals from Excel  
export async function importNewProposalsFromExcel(
    rows: Array<{ name: string; role: "ketua" | "anggota"; departmentName: string }>
): Promise<{ imported: number; errors: string[] }> {
    const errors: string[] = [];
    let imported = 0;

    for (const row of rows) {
        try {
            // Try to find person in old committee first, then by name
            let person = await prisma.person.findFirst({ where: { name: row.name } });
            if (!person) {
                // Create new person
                person = await prisma.person.create({ data: { name: row.name } });
            }

            // Find or create department
            let dept = await prisma.department.findFirst({ where: { name: row.departmentName } });
            if (!dept) {
                dept = await prisma.department.create({ data: { name: row.departmentName } });
            }

            // Check if proposal already exists
            const existing = await prisma.newCommitteeProposal.findUnique({
                where: { personId_departmentId: { personId: person.id, departmentId: dept.id } },
            });

            if (!existing) {
                await prisma.newCommitteeProposal.create({
                    data: {
                        personId: person.id,
                        departmentId: dept.id,
                        roleNew: row.role,
                        status: row.role === "ketua" ? "disepakati" : "pending",
                    },
                });
                imported++;
            }
        } catch (error) {
            errors.push(`Error importing ${row.name}: ${String(error)}`);
        }
    }

    revalidatePath("/setup");
    return { imported, errors };
}

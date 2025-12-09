// Seed script for database
// Run with: npm run db:seed
import { PrismaClient } from '@/generated/prisma/client'
import { PrismaPg } from '@prisma/adapter-pg'
import dotenv from 'dotenv'
dotenv.config()

const adapter = new PrismaPg({
    connectionString: process.env.DATABASE_URL,
})
const prisma = new PrismaClient({ adapter });

async function main() {
    console.log("🌱 Starting database seed...");

    // Clear existing data
    console.log("🗑️  Clearing existing data...");
    await prisma.$transaction([
        prisma.newCommitteeProposal.deleteMany(),
        prisma.oldCommittee.deleteMany(),
        prisma.department.deleteMany(),
        prisma.person.deleteMany(),
    ]);

    // Create departments
    console.log("🏢 Creating departments...");
    const departments = await Promise.all([
        prisma.department.create({ data: { id: "dept-1", name: "Departemen Pendidikan" } }),
        prisma.department.create({ data: { id: "dept-2", name: "Departemen Dakwah" } }),
        prisma.department.create({ data: { id: "dept-3", name: "Departemen Sosial" } }),
        prisma.department.create({ data: { id: "dept-4", name: "Departemen Humas" } }),
    ]);
    console.log("   Created " + departments.length + " departments");

    // Create persons
    console.log("👤 Creating persons...");
    const persons = await Promise.all([
        prisma.person.create({ data: { id: "person-1", name: "Ahmad Rifai" } }),
        prisma.person.create({ data: { id: "person-2", name: "Budi Santoso" } }),
        prisma.person.create({ data: { id: "person-3", name: "Citra Dewi" } }),
        prisma.person.create({ data: { id: "person-4", name: "Dian Pratama" } }),
        prisma.person.create({ data: { id: "person-5", name: "Eka Wijaya" } }),
        prisma.person.create({ data: { id: "person-6", name: "Fajar Nugroho" } }),
        prisma.person.create({ data: { id: "person-7", name: "Gita Maharani" } }),
        prisma.person.create({ data: { id: "person-8", name: "Hendra Kusuma" } }),
        prisma.person.create({ data: { id: "person-9", name: "Indah Permata" } }),
        prisma.person.create({ data: { id: "person-10", name: "Joko Widodo" } }),
    ]);
    console.log("   Created " + persons.length + " persons");

    // Create old committee (pengurus lama)
    console.log("📋 Creating old committee...");
    const oldCommittee = await Promise.all([
        // Dept Pendidikan
        prisma.oldCommittee.create({ data: { personId: "person-1", departmentId: "dept-1", roleOld: "ketua", isKeluar: false } }),
        prisma.oldCommittee.create({ data: { personId: "person-2", departmentId: "dept-1", roleOld: "anggota", isKeluar: false } }),
        prisma.oldCommittee.create({ data: { personId: "person-3", departmentId: "dept-1", roleOld: "anggota", isKeluar: true } }), // KELUAR

        // Dept Dakwah
        prisma.oldCommittee.create({ data: { personId: "person-4", departmentId: "dept-2", roleOld: "ketua", isKeluar: false } }),
        prisma.oldCommittee.create({ data: { personId: "person-5", departmentId: "dept-2", roleOld: "anggota", isKeluar: false } }), // BELUM DIAJUKAN

        // Dept Sosial
        prisma.oldCommittee.create({ data: { personId: "person-6", departmentId: "dept-3", roleOld: "ketua", isKeluar: false } }),
        prisma.oldCommittee.create({ data: { personId: "person-7", departmentId: "dept-3", roleOld: "anggota", isKeluar: false } }),

        // Dept Humas
        prisma.oldCommittee.create({ data: { personId: "person-8", departmentId: "dept-4", roleOld: "ketua", isKeluar: false } }),
        prisma.oldCommittee.create({ data: { personId: "person-9", departmentId: "dept-4", roleOld: "anggota", isKeluar: false } }),
        prisma.oldCommittee.create({ data: { personId: "person-10", departmentId: "dept-4", roleOld: "anggota", isKeluar: false } }),
    ]);
    console.log("   Created " + oldCommittee.length + " old committee members");

    // Create new committee proposals
    // RULES:
    // - KETUA: Already agreed (status = "disepakati")
    // - ANGGOTA: Can be contested
    console.log("📝 Creating new committee proposals...");
    const proposals = await Promise.all([
        // === KETUA (all already agreed) ===
        prisma.newCommitteeProposal.create({ data: { id: "prop-1", personId: "person-1", departmentId: "dept-1", roleNew: "ketua", status: "disepakati" } }),
        prisma.newCommitteeProposal.create({ data: { id: "prop-3", personId: "person-4", departmentId: "dept-2", roleNew: "ketua", status: "disepakati" } }),
        prisma.newCommitteeProposal.create({ data: { id: "prop-5", personId: "person-6", departmentId: "dept-3", roleNew: "ketua", status: "disepakati" } }),
        prisma.newCommitteeProposal.create({ data: { id: "prop-8", personId: "person-8", departmentId: "dept-4", roleNew: "ketua", status: "disepakati" } }),

        // === ANGGOTA ===
        // Person-2: Moving from Dept Pendidikan to Dept Sosial
        prisma.newCommitteeProposal.create({ data: { id: "prop-2", personId: "person-2", departmentId: "dept-3", roleNew: "anggota", status: "pending" } }),

        // Person-7: CONTESTED - proposed by Dept Sosial and Dept Humas
        prisma.newCommitteeProposal.create({ data: { id: "prop-6", personId: "person-7", departmentId: "dept-3", roleNew: "anggota", status: "pending" } }),
        prisma.newCommitteeProposal.create({ data: { id: "prop-7", personId: "person-7", departmentId: "dept-4", roleNew: "anggota", status: "pending" } }),

        // Person-9: Moving from Dept Humas to Dept Dakwah
        prisma.newCommitteeProposal.create({ data: { id: "prop-9", personId: "person-9", departmentId: "dept-2", roleNew: "anggota", status: "pending" } }),

        // Person-10: Staying in Dept Humas
        prisma.newCommitteeProposal.create({ data: { id: "prop-10", personId: "person-10", departmentId: "dept-4", roleNew: "anggota", status: "pending" } }),
    ]);
    console.log("   Created " + proposals.length + " proposals");

    console.log("\n✅ Database seed completed successfully!");
    console.log("\nSummary:");
    console.log("   📁 Departments: " + departments.length);
    console.log("   👤 Persons: " + persons.length);
    console.log("   📋 Old Committee: " + oldCommittee.length);
    console.log("   📝 Proposals: " + proposals.length);
    console.log("\nData scenarios:");
    console.log("   - 4 Ketua (all already disepakati)");
    console.log("   - 1 Contested anggota (Gita Maharani)");
    console.log("   - 1 Keluar (Citra Dewi)");
    console.log("   - 1 Belum diajukan (Eka Wijaya)");
}

main()
    .then(async () => {
        await prisma.$disconnect();
    })
    .catch(async (e) => {
        console.error("❌ Seed failed:", e);
        await prisma.$disconnect();
        process.exit(1);
    });

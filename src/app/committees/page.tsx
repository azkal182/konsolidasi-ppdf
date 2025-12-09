// Server Component - fetches data from database
import { CommitteesClient } from "@/components/CommitteesClient";
import {
    getPersons,
    getDepartments,
    getOldCommittee,
    getProposals,
} from "@/lib/actions";

export const dynamic = "force-dynamic"; // Always fetch fresh data

export default async function CommitteesPage() {
    // Fetch all data from database
    const [persons, departments, oldCommittee, proposals] = await Promise.all([
        getPersons(),
        getDepartments(),
        getOldCommittee(),
        getProposals(),
    ]);

    return (
        <CommitteesClient
            initialPersons={persons}
            initialDepartments={departments}
            initialOldCommittee={oldCommittee}
            initialProposals={proposals}
        />
    );
}

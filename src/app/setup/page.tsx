// Server Component - fetches data from database
import { SetupClient } from "@/components/SetupClient";
import { getSetupData } from "@/lib/setupActions";

export const dynamic = "force-dynamic";

export default async function SetupPage() {
    const { persons, departments, oldCommittee, proposals } = await getSetupData();

    return (
        <SetupClient
            initialPersons={persons}
            initialDepartments={departments}
            initialOldCommittee={oldCommittee}
            initialProposals={proposals}
        />
    );
}

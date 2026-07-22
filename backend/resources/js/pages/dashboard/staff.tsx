import { Head } from '@inertiajs/react';
import { ComingSoonCard } from '@/components/coming-soon-card';
import { StatCard } from '@/components/stat-card';
import { usePermissions } from '@/hooks/use-permissions';
import { dashboard } from '@/routes';

type Props = {
    stats: {
        branchName: string | null;
        staffLevel: string | null;
        colleagues: number;
    };
};

export default function StaffDashboard({ stats }: Props) {
    const { staffLevel, can } = usePermissions();

    return (
        <>
            <Head title="Dashboard" />
            <div className="flex h-full flex-1 flex-col gap-4 p-4">
                <div className="grid gap-4 sm:grid-cols-3">
                    <StatCard label="Branch" value={stats.branchName ?? 'Unassigned'} />
                    <StatCard label="Level" value={staffLevel ?? '—'} />
                    <StatCard label="Colleagues at Branch" value={stats.colleagues} />
                </div>

                <div className="grid gap-4 sm:grid-cols-3">
                    <ComingSoonCard title="Today's Tasks" phase="Phase 3" />
                    <ComingSoonCard title="My Leads" phase="Phase 3" />
                    <ComingSoonCard title="Missed Follow-ups" phase="Phase 3" />
                </div>

                {/* Manager-level-only widgets — mirrors the old branch_manager permission row */}
                {can('manageSalary') && (
                    <div className="grid gap-4 sm:grid-cols-2">
                        <ComingSoonCard title="Branch Payroll Approvals" phase="Phase 5" description="Manager-level widget." />
                        <ComingSoonCard title="Branch P&L" phase="Phase 6" description="Manager-level widget." />
                    </div>
                )}
            </div>
        </>
    );
}

StaffDashboard.layout = {
    breadcrumbs: [{ title: 'Dashboard', href: dashboard() }],
};

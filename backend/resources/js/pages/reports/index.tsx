import { Head } from '@inertiajs/react';
import { StatCard } from '@/components/stat-card';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { dashboard } from '@/routes';

type Props = {
    pipeline: Record<string, number>;
    revenueByBranch: { branch: string; total: string }[];
    commissionsByStatus: { status: string; total: number; amount: string }[];
};

export default function ReportsIndex({ pipeline, revenueByBranch, commissionsByStatus }: Props) {
    return (
        <>
            <Head title="Reports" />
            <div className="flex h-full flex-1 flex-col gap-4 p-4">
                <Card>
                    <CardHeader>
                        <CardTitle className="text-base">Lead Pipeline</CardTitle>
                    </CardHeader>
                    <CardContent className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                        {Object.entries(pipeline).map(([status, count]) => (
                            <StatCard key={status} label={status} value={count} />
                        ))}
                        {Object.keys(pipeline).length === 0 && <p className="text-sm text-muted-foreground">No leads yet.</p>}
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle className="text-base">Verified Revenue by Branch</CardTitle>
                    </CardHeader>
                    <CardContent className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                        {revenueByBranch.map((row) => (
                            <StatCard key={row.branch} label={row.branch} value={row.total} />
                        ))}
                        {revenueByBranch.length === 0 && <p className="text-sm text-muted-foreground">No verified payments yet.</p>}
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle className="text-base">Commission Reconciliation</CardTitle>
                    </CardHeader>
                    <CardContent className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                        {commissionsByStatus.map((row) => (
                            <StatCard key={row.status} label={row.status} value={`${row.total} (${row.amount})`} />
                        ))}
                        {commissionsByStatus.length === 0 && <p className="text-sm text-muted-foreground">No commissions yet.</p>}
                    </CardContent>
                </Card>
            </div>
        </>
    );
}

ReportsIndex.layout = {
    breadcrumbs: [
        { title: 'Dashboard', href: dashboard() },
        { title: 'Reports', href: '/reports' },
    ],
};

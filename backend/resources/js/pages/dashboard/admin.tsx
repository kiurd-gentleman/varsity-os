import { Head } from '@inertiajs/react';
import { ComingSoonCard } from '@/components/coming-soon-card';
import { StatCard } from '@/components/stat-card';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { dashboard } from '@/routes';

type UserByRole = {
    role: string;
    staff_level: string | null;
    total: number;
};

type Props = {
    stats: {
        totalUsers: number;
        totalBranches: number;
        activeBranches: number;
    };
    usersByRole: UserByRole[];
};

const roleLabel = (role: string, staffLevel: string | null) => {
    if (role === 'staff' && staffLevel) {
        return `Staff — ${staffLevel[0].toUpperCase()}${staffLevel.slice(1)}`;
    }
    return role[0].toUpperCase() + role.slice(1);
};

export default function AdminDashboard({ stats, usersByRole }: Props) {
    return (
        <>
            <Head title="Dashboard" />
            <div className="flex h-full flex-1 flex-col gap-4 p-4">
                <div className="grid gap-4 sm:grid-cols-3">
                    <StatCard label="Total Users" value={stats.totalUsers} />
                    <StatCard label="Branches" value={stats.totalBranches} />
                    <StatCard label="Active Branches" value={stats.activeBranches} />
                </div>

                <Card>
                    <CardHeader>
                        <CardTitle>Users by Role</CardTitle>
                    </CardHeader>
                    <CardContent className="flex flex-wrap gap-2">
                        {usersByRole.map((row) => (
                            <Badge key={`${row.role}:${row.staff_level ?? ''}`} variant="secondary">
                                {roleLabel(row.role, row.staff_level)}: {row.total}
                            </Badge>
                        ))}
                    </CardContent>
                </Card>

                <div className="grid gap-4 sm:grid-cols-3">
                    <ComingSoonCard title="Lead Pipeline" phase="Phase 3" />
                    <ComingSoonCard title="Revenue & Finance" phase="Phase 5" />
                    <ComingSoonCard title="Cross-Branch P&L" phase="Phase 6" />
                </div>
            </div>
        </>
    );
}

AdminDashboard.layout = {
    breadcrumbs: [{ title: 'Dashboard', href: dashboard() }],
};

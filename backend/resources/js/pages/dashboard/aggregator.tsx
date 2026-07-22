import { Head } from '@inertiajs/react';
import { ComingSoonCard } from '@/components/coming-soon-card';
import { dashboard } from '@/routes';

export default function AggregatorDashboard() {
    return (
        <>
            <Head title="Dashboard" />
            <div className="flex h-full flex-1 flex-col gap-4 p-4">
                <div className="grid gap-4 sm:grid-cols-2">
                    <ComingSoonCard title="Assigned Students" phase="Phase 4" description="University-partner assignments go live in" />
                    <ComingSoonCard title="Commission Releases" phase="Phase 5" />
                </div>
            </div>
        </>
    );
}

AggregatorDashboard.layout = {
    breadcrumbs: [{ title: 'Dashboard', href: dashboard() }],
};
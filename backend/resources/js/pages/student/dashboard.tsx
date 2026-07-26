import { Head } from '@inertiajs/react';
import { ComingSoonCard } from '@/components/coming-soon-card';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

type Profile = {
    name: string;
    email: string;
};

export default function StudentDashboard({ profile }: { profile: Profile }) {
    return (
        <>
            <Head title="Dashboard" />
            <div className="flex h-full flex-1 flex-col gap-4 p-4">
                <Card>
                    <CardHeader>
                        <CardTitle>Welcome, {profile.name}</CardTitle>
                    </CardHeader>
                    <CardContent className="text-sm text-muted-foreground">{profile.email}</CardContent>
                </Card>

                <div className="grid gap-4 sm:grid-cols-3">
                    <ComingSoonCard title="My Applications" phase="Phase 4" />
                    <ComingSoonCard title="Documents" phase="Phase 5" />
                    <ComingSoonCard title="Payments" phase="Phase 5" />
                </div>
            </div>
        </>
    );
}

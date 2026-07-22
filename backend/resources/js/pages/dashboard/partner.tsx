import { Head } from '@inertiajs/react';
import { ComingSoonCard } from '@/components/coming-soon-card';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { dashboard } from '@/routes';

export default function PartnerDashboard({ referralLink }: { referralLink: string }) {
    return (
        <>
            <Head title="Dashboard" />
            <div className="flex h-full flex-1 flex-col gap-4 p-4">
                <Card>
                    <CardHeader>
                        <CardTitle>Your Referral Link</CardTitle>
                        <CardDescription>Share this with students — leads created through it are attributed to you.</CardDescription>
                    </CardHeader>
                    <CardContent className="flex gap-2">
                        <Input readOnly value={referralLink} />
                        <Button variant="secondary" onClick={() => navigator.clipboard.writeText(referralLink)}>
                            Copy
                        </Button>
                    </CardContent>
                </Card>

                <div className="grid gap-4 sm:grid-cols-2">
                    <ComingSoonCard title="Referral Status" phase="Phase 3" />
                    <ComingSoonCard title="Earned Commission" phase="Phase 5" />
                </div>
            </div>
        </>
    );
}

PartnerDashboard.layout = {
    breadcrumbs: [{ title: 'Dashboard', href: dashboard() }],
};

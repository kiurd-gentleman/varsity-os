import { Head, router } from '@inertiajs/react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { dashboard } from '@/routes';

type ChecklistItem = { name: string; status: 'pending' | 'done' };
type VisaApplication = { id: number; stage: string; decision: string; refusal_reason: string | null } | null;
type Application = {
    id: number;
    status: string;
    checklist: ChecklistItem[];
    client: { id: number; name: string; phone: string };
    university: { id: number; name: string; country: string };
    course: { id: number; name: string } | null;
    visa_application: VisaApplication;
};

const STATUSES = ['draft', 'submitted', 'under_review', 'offer', 'conditional_offer', 'rejected', 'withdrawn'];
const VISA_STAGES = ['preparing', 'submitted', 'biometrics', 'decision'];

export default function ApplicationShow({ application }: { application: Application }) {
    const toggleChecklist = (index: number) => {
        const checklist = application.checklist.map((item, i) => (i === index ? { ...item, status: item.status === 'done' ? 'pending' : 'done' } : item));
        router.patch(`/applications/${application.id}`, { checklist }, { preserveScroll: true });
    };

    const setStatus = (status: string) => router.patch(`/applications/${application.id}`, { status }, { preserveScroll: true });

    const startVisa = () => router.post(`/applications/${application.id}/visa`, {}, { preserveScroll: true });
    const setVisaField = (field: string, value: string) => {
        if (!application.visa_application) return;
        router.patch(`/visa-applications/${application.visa_application.id}`, { [field]: value }, { preserveScroll: true });
    };
    const reapply = () => {
        if (!application.visa_application) return;
        router.post(`/visa-applications/${application.visa_application.id}/reapply`, {}, { preserveScroll: true });
    };

    const doneCount = application.checklist.filter((c) => c.status === 'done').length;

    return (
        <>
            <Head title="Application" />
            <div className="flex h-full flex-1 flex-col gap-4 p-4">
                <Card>
                    <CardHeader>
                        <CardTitle>
                            {application.client.name} → {application.university.name}
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="flex items-center gap-3">
                        <Select value={application.status} onValueChange={setStatus}>
                            <SelectTrigger className="w-[220px]">
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                {STATUSES.map((s) => (
                                    <SelectItem key={s} value={s}>
                                        {s.replace('_', ' ')}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                        <span className="text-sm text-muted-foreground">
                            Checklist: {doneCount}/{application.checklist.length}
                        </span>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle className="text-base">Document Checklist</CardTitle>
                    </CardHeader>
                    <CardContent className="grid gap-2">
                        {application.checklist.map((item, i) => (
                            <label key={item.name} className="flex items-center gap-2 text-sm">
                                <Checkbox checked={item.status === 'done'} onCheckedChange={() => toggleChecklist(i)} />
                                {item.name}
                            </label>
                        ))}
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle className="text-base">Visa Tracking</CardTitle>
                    </CardHeader>
                    <CardContent>
                        {!application.visa_application ? (
                            <Button size="sm" onClick={startVisa}>
                                Start Visa Tracking
                            </Button>
                        ) : (
                            <div className="flex flex-wrap items-center gap-3">
                                <Select value={application.visa_application.stage} onValueChange={(v) => setVisaField('stage', v)}>
                                    <SelectTrigger className="w-[180px]">
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {VISA_STAGES.map((s) => (
                                            <SelectItem key={s} value={s}>
                                                {s}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                                <Select value={application.visa_application.decision} onValueChange={(v) => setVisaField('decision', v)}>
                                    <SelectTrigger className="w-[160px]">
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="pending">Pending</SelectItem>
                                        <SelectItem value="approved">Approved</SelectItem>
                                        <SelectItem value="refused">Refused</SelectItem>
                                    </SelectContent>
                                </Select>
                                {application.visa_application.decision === 'refused' && (
                                    <>
                                        <Badge variant="destructive">{application.visa_application.refusal_reason ?? 'Refused'}</Badge>
                                        <Button size="sm" variant="outline" onClick={reapply}>
                                            Reapply
                                        </Button>
                                    </>
                                )}
                            </div>
                        )}
                    </CardContent>
                </Card>
            </div>
        </>
    );
}

ApplicationShow.layout = {
    breadcrumbs: [
        { title: 'Dashboard', href: dashboard() },
        { title: 'Applications', href: '/applications' },
    ],
};

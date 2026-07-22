import { Head, Link, router, useForm } from '@inertiajs/react';
import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { dashboard } from '@/routes';

type RankingItem = {
    id: number;
    position: number;
    course: { id: number; name: string; university: { id: number; name: string; country: string } };
};

type CourseRanking = {
    id: number;
    status: 'draft' | 'locked' | 'confirmed';
    items: RankingItem[];
};

type AvailableCourse = { id: number; name: string; university_id: number };

type Application = {
    id: number;
    status: string;
    intake: string | null;
    university: { id: number; name: string; country: string };
    course: { id: number; name: string } | null;
    visa_application: { id: number; stage: string; decision: string } | null;
};

type StudentDocument = {
    id: number;
    type: string;
    file_name: string;
    status: 'pending' | 'approved' | 'rejected';
    reject_reason: string | null;
};

type Client = {
    id: number;
    name: string;
    phone: string;
    email: string | null;
    status: string;
    branch: { name: string } | null;
    assignee: { name: string } | null;
    applications: Application[];
    documents: StudentDocument[];
};

const DOC_TYPES = ['passport', 'certificate', 'ielts', 'sop', 'bank', 'sponsor', 'offer', 'other'];
const DOC_STATUS_VARIANT = { pending: 'outline', approved: 'default', rejected: 'destructive' } as const;

export default function ClientShow({
    client,
    courseRanking,
    availableCourses,
}: {
    client: Client;
    courseRanking: CourseRanking;
    availableCourses: AvailableCourse[];
}) {
    const [open, setOpen] = useState(false);
    const [addCourseId, setAddCourseId] = useState('');
    const form = useForm({ client_id: String(client.id), university_id: '', course_id: '', intake: '' });
    const docForm = useForm<{ type: string; file: File | null }>({ type: 'passport', file: null });

    const submit = () => form.post('/applications', { onSuccess: () => setOpen(false) });

    const uploadDocument = () => {
        docForm.post(`/clients/${client.id}/documents`, { forceFormData: true, onSuccess: () => docForm.reset() });
    };
    const approveDoc = (doc: StudentDocument) => router.patch(`/documents/${doc.id}/approve`, {}, { preserveScroll: true });
    const rejectDoc = (doc: StudentDocument) => {
        const reason = window.prompt('Reason for rejecting this document?');
        if (reason) router.patch(`/documents/${doc.id}/reject`, { reason }, { preserveScroll: true });
    };

    const addToRanking = () => {
        if (!addCourseId) return;
        router.post(`/clients/${client.id}/course-ranking/courses`, { course_id: addCourseId }, { preserveScroll: true });
        setAddCourseId('');
    };
    const removeFromRanking = (itemId: number) => router.delete(`/course-ranking-items/${itemId}`, { preserveScroll: true });
    const lockRanking = () => router.post(`/clients/${client.id}/course-ranking/lock`, {}, { preserveScroll: true });
    const confirmRanking = () => {
        if (window.confirm('Confirm this ranking? This creates a real application for every ranked course and assigns aggregators.')) {
            router.post(`/clients/${client.id}/course-ranking/confirm`, {}, { preserveScroll: true });
        }
    };

    return (
        <>
            <Head title={client.name} />
            <div className="flex h-full flex-1 flex-col gap-4 p-4">
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            {client.name}
                            <Badge variant="outline">{client.status}</Badge>
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="grid grid-cols-2 gap-2 text-sm text-muted-foreground sm:grid-cols-4">
                        <div>Phone: {client.phone}</div>
                        <div>Email: {client.email ?? '—'}</div>
                        <div>Branch: {client.branch?.name ?? '—'}</div>
                        <div>Counselor: {client.assignee?.name ?? '—'}</div>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2 text-base">
                            Course Ranking
                            <Badge variant={courseRanking.status === 'confirmed' ? 'default' : 'outline'}>{courseRanking.status}</Badge>
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="flex flex-col gap-3">
                        {courseRanking.status === 'draft' && (
                            <div className="flex gap-2">
                                <Select value={addCourseId} onValueChange={setAddCourseId}>
                                    <SelectTrigger className="w-[280px]">
                                        <SelectValue placeholder="Add a course to the ranking…" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {availableCourses.map((c) => (
                                            <SelectItem key={c.id} value={String(c.id)}>
                                                {c.name}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                                <Button size="sm" onClick={addToRanking} disabled={!addCourseId}>
                                    Add
                                </Button>
                            </div>
                        )}

                        <div className="grid gap-2">
                            {courseRanking.items.map((item) => (
                                <div key={item.id} className="flex items-center justify-between rounded-md border p-2 text-sm">
                                    <span>
                                        #{item.position} — {item.course.name} ({item.course.university.name}, {item.course.university.country})
                                    </span>
                                    {courseRanking.status === 'draft' && (
                                        <Button size="sm" variant="ghost" onClick={() => removeFromRanking(item.id)}>
                                            Remove
                                        </Button>
                                    )}
                                </div>
                            ))}
                            {courseRanking.items.length === 0 && <p className="text-sm text-muted-foreground">No courses ranked yet.</p>}
                        </div>

                        <div className="flex gap-2">
                            {courseRanking.status === 'draft' && courseRanking.items.length > 0 && (
                                <Button size="sm" variant="outline" onClick={lockRanking}>
                                    Lock Ranking
                                </Button>
                            )}
                            {courseRanking.status === 'locked' && (
                                <Button size="sm" onClick={confirmRanking}>
                                    Confirm — Create Applications
                                </Button>
                            )}
                            {courseRanking.status === 'confirmed' && (
                                <p className="text-sm text-muted-foreground">
                                    Confirmed — an application exists below for every ranked course.
                                </p>
                            )}
                        </div>
                    </CardContent>
                </Card>

                <div className="flex items-center justify-between">
                    <h2 className="text-lg font-semibold">Applications</h2>
                    <Dialog open={open} onOpenChange={setOpen}>
                        <DialogTrigger asChild>
                            <Button size="sm">Start Application</Button>
                        </DialogTrigger>
                        <DialogContent>
                            <DialogHeader>
                                <DialogTitle>Start Application</DialogTitle>
                            </DialogHeader>
                            <div className="grid gap-3">
                                <div>
                                    <Label>University ID</Label>
                                    <input
                                        className="flex h-9 w-full rounded-md border bg-transparent px-3 text-sm"
                                        value={form.data.university_id}
                                        onChange={(e) => form.setData('university_id', e.target.value)}
                                    />
                                    {form.errors.university_id && <p className="text-sm text-destructive">{form.errors.university_id}</p>}
                                </div>
                                <div>
                                    <Label>Intake</Label>
                                    <input
                                        className="flex h-9 w-full rounded-md border bg-transparent px-3 text-sm"
                                        value={form.data.intake}
                                        onChange={(e) => form.setData('intake', e.target.value)}
                                    />
                                </div>
                            </div>
                            <DialogFooter>
                                <Button onClick={submit} disabled={form.processing}>
                                    Create
                                </Button>
                            </DialogFooter>
                        </DialogContent>
                    </Dialog>
                </div>

                <div className="grid gap-3">
                    {client.applications.map((app) => (
                        <Link key={app.id} href={`/applications/${app.id}`}>
                            <Card className="transition-colors hover:bg-muted/50">
                                <CardContent className="flex items-center justify-between py-4">
                                    <div>
                                        <div className="font-medium">
                                            {app.university.name} — {app.course?.name ?? 'General'}
                                        </div>
                                        <div className="text-sm text-muted-foreground">{app.intake ?? 'No intake set'}</div>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        {app.visa_application && <Badge variant="secondary">Visa: {app.visa_application.stage}</Badge>}
                                        <Badge>{app.status}</Badge>
                                    </div>
                                </CardContent>
                            </Card>
                        </Link>
                    ))}
                    {client.applications.length === 0 && <p className="text-sm text-muted-foreground">No applications yet.</p>}
                </div>

                <div className="flex items-center justify-between pt-2">
                    <h2 className="text-lg font-semibold">Documents</h2>
                </div>
                <Card>
                    <CardContent className="flex flex-wrap items-end gap-2 pt-6">
                        <div>
                            <Label>Type</Label>
                            <Select value={docForm.data.type} onValueChange={(v) => docForm.setData('type', v)}>
                                <SelectTrigger className="w-[160px]">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    {DOC_TYPES.map((t) => (
                                        <SelectItem key={t} value={t}>
                                            {t}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                        <div>
                            <Label>File</Label>
                            <input type="file" onChange={(e) => docForm.setData('file', e.target.files?.[0] ?? null)} className="text-sm" />
                        </div>
                        <Button onClick={uploadDocument} disabled={docForm.processing || !docForm.data.file}>
                            Upload
                        </Button>
                    </CardContent>
                </Card>

                <div className="grid gap-2">
                    {client.documents.map((doc) => (
                        <Card key={doc.id}>
                            <CardContent className="flex items-center justify-between py-3">
                                <div>
                                    <span className="font-medium capitalize">{doc.type}</span>
                                    <span className="ml-2 text-sm text-muted-foreground">{doc.file_name}</span>
                                    {doc.status === 'rejected' && doc.reject_reason && (
                                        <span className="ml-2 text-sm text-destructive">— {doc.reject_reason}</span>
                                    )}
                                </div>
                                <div className="flex items-center gap-2">
                                    <Badge variant={DOC_STATUS_VARIANT[doc.status]}>{doc.status}</Badge>
                                    {doc.status !== 'approved' && (
                                        <Button size="sm" variant="outline" onClick={() => approveDoc(doc)}>
                                            Approve
                                        </Button>
                                    )}
                                    {doc.status !== 'rejected' && (
                                        <Button size="sm" variant="ghost" onClick={() => rejectDoc(doc)}>
                                            Reject
                                        </Button>
                                    )}
                                </div>
                            </CardContent>
                        </Card>
                    ))}
                    {client.documents.length === 0 && <p className="text-sm text-muted-foreground">No documents uploaded yet.</p>}
                </div>
            </div>
        </>
    );
}

ClientShow.layout = {
    breadcrumbs: [
        { title: 'Dashboard', href: dashboard() },
        { title: 'Clients', href: '/clients' },
    ],
};

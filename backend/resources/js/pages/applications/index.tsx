import { Head, Link } from '@inertiajs/react';
import { PaginationBar } from '@/components/pagination-bar';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { dashboard } from '@/routes';
import type { Paginated } from '@/types';

type Row = {
    id: number;
    status: string;
    intake: string | null;
    client: { id: number; name: string };
    university: { id: number; name: string; country: string };
    course: { id: number; name: string } | null;
};

export default function ApplicationsIndex({ applications }: { applications: Paginated<Row> }) {
    return (
        <>
            <Head title="Applications" />
            <div className="flex h-full flex-1 flex-col gap-4 p-4">
                <div className="rounded-xl border">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Client</TableHead>
                                <TableHead>University</TableHead>
                                <TableHead>Course</TableHead>
                                <TableHead>Intake</TableHead>
                                <TableHead>Status</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {applications.data.map((a) => (
                                <TableRow key={a.id}>
                                    <TableCell className="font-medium">
                                        <Link href={`/applications/${a.id}`} className="hover:underline">
                                            {a.client.name}
                                        </Link>
                                    </TableCell>
                                    <TableCell>
                                        {a.university.name} ({a.university.country})
                                    </TableCell>
                                    <TableCell>{a.course?.name ?? '—'}</TableCell>
                                    <TableCell>{a.intake ?? '—'}</TableCell>
                                    <TableCell>
                                        <Badge>{a.status}</Badge>
                                    </TableCell>
                                </TableRow>
                            ))}
                            {applications.data.length === 0 && (
                                <TableRow>
                                    <TableCell colSpan={5} className="text-center text-muted-foreground">
                                        No applications yet.
                                    </TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </div>
                <PaginationBar links={applications.links} />
            </div>
        </>
    );
}

ApplicationsIndex.layout = {
    breadcrumbs: [
        { title: 'Dashboard', href: dashboard() },
        { title: 'Applications', href: '/applications' },
    ],
};

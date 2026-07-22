import { Head } from '@inertiajs/react';
import { PaginationBar } from '@/components/pagination-bar';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { dashboard } from '@/routes';
import type { Paginated } from '@/types';

type LogRow = {
    id: number;
    action: string;
    entity: string;
    entity_id: number;
    created_at: string;
    user: { id: number; name: string } | null;
};

export default function AuditLogIndex({ logs }: { logs: Paginated<LogRow> }) {
    return (
        <>
            <Head title="Audit Log" />
            <div className="flex h-full flex-1 flex-col gap-4 p-4">
                <div className="rounded-xl border">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>When</TableHead>
                                <TableHead>User</TableHead>
                                <TableHead>Action</TableHead>
                                <TableHead>Entity</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {logs.data.map((log) => (
                                <TableRow key={log.id}>
                                    <TableCell>{new Date(log.created_at).toLocaleString()}</TableCell>
                                    <TableCell>{log.user?.name ?? 'System'}</TableCell>
                                    <TableCell>
                                        <Badge variant="outline">{log.action}</Badge>
                                    </TableCell>
                                    <TableCell>
                                        {log.entity} #{log.entity_id}
                                    </TableCell>
                                </TableRow>
                            ))}
                            {logs.data.length === 0 && (
                                <TableRow>
                                    <TableCell colSpan={4} className="text-center text-muted-foreground">
                                        No activity recorded yet.
                                    </TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </div>
                <PaginationBar links={logs.links} />
            </div>
        </>
    );
}

AuditLogIndex.layout = {
    breadcrumbs: [
        { title: 'Dashboard', href: dashboard() },
        { title: 'Admin', href: '/admin' },
        { title: 'Audit Log', href: '/admin/audit-log' },
    ],
};

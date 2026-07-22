import { Head, router } from '@inertiajs/react';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { MoreVertical } from 'lucide-react';
import { useState } from 'react';
import * as XLSX from 'xlsx';
import { PaginationBar } from '@/components/pagination-bar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { usePermissions } from '@/hooks/use-permissions';
import { dashboard } from '@/routes';
import type { Paginated } from '@/types';

type CommissionRow = {
    id: number;
    type: string;
    amount: string;
    currency: string;
    status: 'pending' | 'approved' | 'paid';
    calc_breakdown: Record<string, unknown> | null;
    recipient: { id: number; name: string } | null;
    aggregator: { id: number; name: string } | null;
    client: { id: number; name: string } | null;
};

type Props = { commissions: Paginated<CommissionRow>; filters: { q?: string } };

const TYPE_LABEL: Record<string, string> = {
    visa: 'Visa Commission',
    referral_stage1: 'Referral (Stage 1)',
    referral_stage2: 'Referral (Stage 2)',
    partner_milestone: 'Partner Milestone',
    aggregator_release: 'Aggregator Release',
};

export default function CommissionsIndex({ commissions, filters }: Props) {
    const { can } = usePermissions();
    const [q, setQ] = useState(filters.q ?? '');
    const [viewing, setViewing] = useState<CommissionRow | null>(null);

    const approve = (id: number) =>
        router.patch(
            `/commissions/${id}/approve`,
            {},
            { preserveScroll: true },
        );
    const markPaid = (id: number) =>
        router.patch(
            `/commissions/${id}/mark-paid`,
            {},
            { preserveScroll: true },
        );

    const search = (value: string) => {
        setQ(value);
        router.get(
            '/commissions',
            { q: value },
            { preserveState: true, replace: true },
        );
    };

    const fetchAllFiltered = async (): Promise<CommissionRow[]> => {
        const params = new URLSearchParams();

        if (q) {
            params.set('q', q);
        }

        const res = await fetch(`/commissions/export?${params.toString()}`, {
            headers: { Accept: 'application/json' },
        });

        return (await res.json()) as CommissionRow[];
    };

    const exportPdf = async () => {
        const rows = await fetchAllFiltered();
        const doc = new jsPDF();
        doc.setFontSize(14);
        doc.text('Commissions', 14, 15);
        autoTable(doc, {
            startY: 20,
            head: [['Type', 'Recipient', 'Client', 'Amount', 'Status']],
            body: rows.map((c) => [
                TYPE_LABEL[c.type] ?? c.type,
                c.recipient?.name ?? c.aggregator?.name ?? '—',
                c.client?.name ?? '—',
                `${c.currency} ${c.amount}`,
                c.status,
            ]),
            styles: { fontSize: 8 },
        });
        doc.save('commissions.pdf');
    };

    const exportExcel = async () => {
        const rows = await fetchAllFiltered();
        const sheet = XLSX.utils.json_to_sheet(
            rows.map((c) => ({
                Type: TYPE_LABEL[c.type] ?? c.type,
                Recipient: c.recipient?.name ?? c.aggregator?.name ?? '',
                Client: c.client?.name ?? '',
                Currency: c.currency,
                Amount: c.amount,
                Status: c.status,
            })),
        );
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, sheet, 'Commissions');
        XLSX.writeFile(workbook, 'commissions.xlsx');
    };

    return (
        <>
            <Head title="Commissions" />
            <div className="flex h-full flex-1 flex-col gap-4 p-4">
                <div className="flex flex-wrap items-center gap-2">
                    <Input
                        placeholder="🔍 Search recipient, client…"
                        value={q}
                        onChange={(e) => search(e.target.value)}
                        className="max-w-xs"
                    />
                    <div className="ml-auto flex gap-2">
                        <Button variant="outline" onClick={exportPdf}>
                            Export PDF
                        </Button>
                        <Button variant="outline" onClick={exportExcel}>
                            Export Excel
                        </Button>
                    </div>
                </div>

                <div className="rounded-xl border">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Type</TableHead>
                                <TableHead>Recipient</TableHead>
                                <TableHead>Client</TableHead>
                                <TableHead>Amount</TableHead>
                                <TableHead>Status</TableHead>
                                {can('manageCommission') && <TableHead />}
                                <TableHead className="w-[60px]">
                                    Actions
                                </TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {commissions.data.map((c) => (
                                <TableRow key={c.id}>
                                    <TableCell className="font-medium">
                                        {TYPE_LABEL[c.type] ?? c.type}
                                    </TableCell>
                                    <TableCell>
                                        {c.recipient?.name ??
                                            c.aggregator?.name ??
                                            '—'}
                                    </TableCell>
                                    <TableCell>
                                        {c.client?.name ?? '—'}
                                    </TableCell>
                                    <TableCell>
                                        {c.currency} {c.amount}
                                    </TableCell>
                                    <TableCell>
                                        <Badge
                                            variant={
                                                c.status === 'paid'
                                                    ? 'default'
                                                    : 'outline'
                                            }
                                        >
                                            {c.status}
                                        </Badge>
                                    </TableCell>
                                    {can('manageCommission') && (
                                        <TableCell className="flex gap-1">
                                            {c.status === 'pending' && (
                                                <Button
                                                    size="sm"
                                                    variant="outline"
                                                    onClick={() =>
                                                        approve(c.id)
                                                    }
                                                >
                                                    Approve
                                                </Button>
                                            )}
                                            {c.status === 'approved' && (
                                                <Button
                                                    size="sm"
                                                    onClick={() =>
                                                        markPaid(c.id)
                                                    }
                                                >
                                                    Mark Paid
                                                </Button>
                                            )}
                                        </TableCell>
                                    )}
                                    <TableCell>
                                        <DropdownMenu>
                                            <DropdownMenuTrigger asChild>
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    className="h-8 w-8"
                                                >
                                                    <MoreVertical className="h-4 w-4" />
                                                </Button>
                                            </DropdownMenuTrigger>
                                            <DropdownMenuContent align="end">
                                                <DropdownMenuItem
                                                    onClick={() =>
                                                        setViewing(c)
                                                    }
                                                >
                                                    View
                                                </DropdownMenuItem>
                                            </DropdownMenuContent>
                                        </DropdownMenu>
                                    </TableCell>
                                </TableRow>
                            ))}
                            {commissions.data.length === 0 && (
                                <TableRow>
                                    <TableCell
                                        colSpan={7}
                                        className="text-center text-muted-foreground"
                                    >
                                        No commissions yet.
                                    </TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </div>
                <PaginationBar links={commissions.links} />

                <Dialog
                    open={!!viewing}
                    onOpenChange={(v) => !v && setViewing(null)}
                >
                    <DialogContent>
                        <DialogHeader>
                            <DialogTitle>
                                {viewing
                                    ? (TYPE_LABEL[viewing.type] ?? viewing.type)
                                    : ''}
                            </DialogTitle>
                        </DialogHeader>
                        {viewing && (
                            <div className="grid grid-cols-2 gap-3 text-sm">
                                <div>
                                    <div className="text-muted-foreground">
                                        Recipient
                                    </div>
                                    <div>
                                        {viewing.recipient?.name ??
                                            viewing.aggregator?.name ??
                                            '—'}
                                    </div>
                                </div>
                                <div>
                                    <div className="text-muted-foreground">
                                        Client
                                    </div>
                                    <div>{viewing.client?.name ?? '—'}</div>
                                </div>
                                <div>
                                    <div className="text-muted-foreground">
                                        Amount
                                    </div>
                                    <div>
                                        {viewing.currency} {viewing.amount}
                                    </div>
                                </div>
                                <div>
                                    <div className="text-muted-foreground">
                                        Status
                                    </div>
                                    <Badge
                                        variant={
                                            viewing.status === 'paid'
                                                ? 'default'
                                                : 'outline'
                                        }
                                    >
                                        {viewing.status}
                                    </Badge>
                                </div>
                                <div className="col-span-2">
                                    <div className="text-muted-foreground">
                                        Calculation breakdown
                                    </div>
                                    <pre className="overflow-x-auto rounded-md border p-2 text-xs">
                                        {JSON.stringify(
                                            viewing.calc_breakdown,
                                            null,
                                            2,
                                        )}
                                    </pre>
                                </div>
                            </div>
                        )}
                    </DialogContent>
                </Dialog>
            </div>
        </>
    );
}

CommissionsIndex.layout = {
    breadcrumbs: [
        { title: 'Dashboard', href: dashboard() },
        { title: 'Commissions', href: '/commissions' },
    ],
};

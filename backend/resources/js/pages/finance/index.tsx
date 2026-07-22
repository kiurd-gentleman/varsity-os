import { Head, router, useForm } from '@inertiajs/react';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { MoreVertical } from 'lucide-react';
import { useState } from 'react';
import * as XLSX from 'xlsx';
import { PaginationBar } from '@/components/pagination-bar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
    Dialog,
    DialogContent,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { dashboard } from '@/routes';
import type { Paginated } from '@/types';

type PaymentRow = {
    id: number;
    amount: string;
    method: string;
    verification_status: string;
};
type FinancialItem = {
    id: number;
    fee_type: string;
    amount: string;
    discount: string;
    status: 'pending' | 'invoiced' | 'partially_paid' | 'paid';
    client: { id: number; name: string };
    payments: PaymentRow[];
};

type PendingPayment = {
    id: number;
    amount: string;
    method: string;
    receipt_no: string;
    financial_item: { id: number; fee_type: string; client: { name: string } };
};

type NamedRef = { id: number; name: string };

type Props = {
    items: Paginated<FinancialItem>;
    filters: { q?: string };
    pendingPayments: PendingPayment[];
    feeTypes: string[];
    methods: string[];
    clients: NamedRef[];
};

const STATUS_VARIANT = {
    pending: 'outline',
    invoiced: 'secondary',
    partially_paid: 'secondary',
    paid: 'default',
} as const;

export default function FinanceIndex({
    items,
    filters,
    pendingPayments,
    feeTypes,
    methods,
    clients,
}: Props) {
    const [q, setQ] = useState(filters.q ?? '');
    const [open, setOpen] = useState(false);
    const [payingFor, setPayingFor] = useState<FinancialItem | null>(null);
    const [refundingFor, setRefundingFor] = useState<FinancialItem | null>(
        null,
    );
    const [viewing, setViewing] = useState<FinancialItem | null>(null);

    const itemForm = useForm({
        client_id: '',
        fee_type: feeTypes[0],
        amount: '',
        discount: '0',
    });
    const paymentForm = useForm({ amount: '', method: methods[0], note: '' });
    const refundForm = useForm({ amount: '', reason: '' });

    const verify = (id: number) =>
        router.patch(`/payments/${id}/verify`, {}, { preserveScroll: true });
    const reject = (id: number) =>
        router.patch(`/payments/${id}/reject`, {}, { preserveScroll: true });

    const search = (value: string) => {
        setQ(value);
        router.get(
            '/finance',
            { q: value },
            { preserveState: true, replace: true },
        );
    };

    const submitItem = () => {
        if (!itemForm.data.client_id) {
            return;
        }

        itemForm.post(`/clients/${itemForm.data.client_id}/financial-items`, {
            onSuccess: () => {
                setOpen(false);
                itemForm.reset();
            },
        });
    };

    const openPayment = (item: FinancialItem) => {
        paymentForm.clearErrors();
        paymentForm.setData({ amount: '', method: methods[0], note: '' });
        setPayingFor(item);
    };

    const submitPayment = () => {
        if (!payingFor) {
            return;
        }

        paymentForm.post(`/financial-items/${payingFor.id}/payments`, {
            onSuccess: () => setPayingFor(null),
        });
    };

    const openRefund = (item: FinancialItem) => {
        refundForm.clearErrors();
        refundForm.setData({ amount: '', reason: '' });
        setRefundingFor(item);
    };

    const submitRefund = () => {
        if (!refundingFor) {
            return;
        }

        refundForm.post(`/financial-items/${refundingFor.id}/refund`, {
            onSuccess: () => setRefundingFor(null),
        });
    };

    const fetchAllFiltered = async (): Promise<FinancialItem[]> => {
        const params = new URLSearchParams();

        if (q) {
            params.set('q', q);
        }

        const res = await fetch(`/finance/export?${params.toString()}`, {
            headers: { Accept: 'application/json' },
        });

        return (await res.json()) as FinancialItem[];
    };

    const exportPdf = async () => {
        const rows = await fetchAllFiltered();
        const doc = new jsPDF();
        doc.setFontSize(14);
        doc.text('Finance', 14, 15);
        autoTable(doc, {
            startY: 20,
            head: [['Client', 'Fee Type', 'Amount', 'Discount', 'Status']],
            body: rows.map((i) => [
                i.client.name,
                i.fee_type,
                i.amount,
                i.discount,
                i.status,
            ]),
            styles: { fontSize: 8 },
        });
        doc.save('finance.pdf');
    };

    const exportExcel = async () => {
        const rows = await fetchAllFiltered();
        const sheet = XLSX.utils.json_to_sheet(
            rows.map((i) => ({
                Client: i.client.name,
                'Fee Type': i.fee_type,
                Amount: i.amount,
                Discount: i.discount,
                Status: i.status,
            })),
        );
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, sheet, 'Finance');
        XLSX.writeFile(workbook, 'finance.xlsx');
    };

    return (
        <>
            <Head title="Finance" />
            <div className="flex h-full flex-1 flex-col gap-4 p-4">
                <Card>
                    <CardHeader>
                        <CardTitle className="text-base">
                            Pending Payment Verification
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="grid gap-2">
                        {pendingPayments.map((p) => (
                            <div
                                key={p.id}
                                className="flex items-center justify-between rounded-md border p-2 text-sm"
                            >
                                <span>
                                    {p.financial_item.client.name} —{' '}
                                    {p.financial_item.fee_type} — {p.amount} (
                                    {p.method}) — {p.receipt_no}
                                </span>
                                <div className="flex gap-2">
                                    <Button
                                        size="sm"
                                        onClick={() => verify(p.id)}
                                    >
                                        Verify
                                    </Button>
                                    <Button
                                        size="sm"
                                        variant="ghost"
                                        onClick={() => reject(p.id)}
                                    >
                                        Reject
                                    </Button>
                                </div>
                            </div>
                        ))}
                        {pendingPayments.length === 0 && (
                            <p className="text-sm text-muted-foreground">
                                Nothing pending verification.
                            </p>
                        )}
                    </CardContent>
                </Card>

                <div className="flex flex-wrap items-center gap-2">
                    <Input
                        placeholder="🔍 Search client…"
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
                        <Dialog open={open} onOpenChange={setOpen}>
                            <DialogTrigger asChild>
                                <Button>New Financial Item</Button>
                            </DialogTrigger>
                            <DialogContent>
                                <DialogHeader>
                                    <DialogTitle>
                                        New Financial Item
                                    </DialogTitle>
                                </DialogHeader>
                                <div className="grid gap-3">
                                    <div>
                                        <Label>Client</Label>
                                        <Select
                                            value={itemForm.data.client_id}
                                            onValueChange={(v) =>
                                                itemForm.setData('client_id', v)
                                            }
                                        >
                                            <SelectTrigger>
                                                <SelectValue placeholder="Select client" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                {clients.map((c) => (
                                                    <SelectItem
                                                        key={c.id}
                                                        value={String(c.id)}
                                                    >
                                                        {c.name}
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                    </div>
                                    <div>
                                        <Label>Fee Type</Label>
                                        <Select
                                            value={itemForm.data.fee_type}
                                            onValueChange={(v) =>
                                                itemForm.setData('fee_type', v)
                                            }
                                        >
                                            <SelectTrigger>
                                                <SelectValue />
                                            </SelectTrigger>
                                            <SelectContent>
                                                {feeTypes.map((f) => (
                                                    <SelectItem
                                                        key={f}
                                                        value={f}
                                                    >
                                                        {f}
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                    </div>
                                    <div className="grid grid-cols-2 gap-3">
                                        <div>
                                            <Label>Amount</Label>
                                            <Input
                                                type="number"
                                                value={itemForm.data.amount}
                                                onChange={(e) =>
                                                    itemForm.setData(
                                                        'amount',
                                                        e.target.value,
                                                    )
                                                }
                                            />
                                            {itemForm.errors.amount && (
                                                <p className="text-sm text-destructive">
                                                    {itemForm.errors.amount}
                                                </p>
                                            )}
                                        </div>
                                        <div>
                                            <Label>Discount</Label>
                                            <Input
                                                type="number"
                                                value={itemForm.data.discount}
                                                onChange={(e) =>
                                                    itemForm.setData(
                                                        'discount',
                                                        e.target.value,
                                                    )
                                                }
                                            />
                                        </div>
                                    </div>
                                </div>
                                <DialogFooter>
                                    <Button
                                        onClick={submitItem}
                                        disabled={
                                            itemForm.processing ||
                                            !itemForm.data.client_id
                                        }
                                    >
                                        Save
                                    </Button>
                                </DialogFooter>
                            </DialogContent>
                        </Dialog>
                    </div>
                </div>

                <div className="rounded-xl border">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Client</TableHead>
                                <TableHead>Fee Type</TableHead>
                                <TableHead>Amount</TableHead>
                                <TableHead>Discount</TableHead>
                                <TableHead>Status</TableHead>
                                <TableHead />
                                <TableHead className="w-[60px]">
                                    Actions
                                </TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {items.data.map((item) => (
                                <TableRow key={item.id}>
                                    <TableCell className="font-medium">
                                        {item.client.name}
                                    </TableCell>
                                    <TableCell>{item.fee_type}</TableCell>
                                    <TableCell>{item.amount}</TableCell>
                                    <TableCell>{item.discount}</TableCell>
                                    <TableCell>
                                        <Badge
                                            variant={
                                                STATUS_VARIANT[item.status]
                                            }
                                        >
                                            {item.status.replace('_', ' ')}
                                        </Badge>
                                    </TableCell>
                                    <TableCell className="flex gap-1">
                                        <Button
                                            size="sm"
                                            variant="outline"
                                            onClick={() => openPayment(item)}
                                        >
                                            Record Payment
                                        </Button>
                                        <Button
                                            size="sm"
                                            variant="ghost"
                                            onClick={() => openRefund(item)}
                                        >
                                            Refund
                                        </Button>
                                    </TableCell>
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
                                                        setViewing(item)
                                                    }
                                                >
                                                    View
                                                </DropdownMenuItem>
                                            </DropdownMenuContent>
                                        </DropdownMenu>
                                    </TableCell>
                                </TableRow>
                            ))}
                            {items.data.length === 0 && (
                                <TableRow>
                                    <TableCell
                                        colSpan={7}
                                        className="text-center text-muted-foreground"
                                    >
                                        No financial items yet.
                                    </TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </div>

                <PaginationBar links={items.links} />

                <Dialog
                    open={!!payingFor}
                    onOpenChange={(v) => !v && setPayingFor(null)}
                >
                    <DialogContent>
                        <DialogHeader>
                            <DialogTitle>
                                Record Payment — {payingFor?.client.name}
                            </DialogTitle>
                        </DialogHeader>
                        <div className="grid gap-3">
                            <div>
                                <Label>Amount</Label>
                                <Input
                                    type="number"
                                    value={paymentForm.data.amount}
                                    onChange={(e) =>
                                        paymentForm.setData(
                                            'amount',
                                            e.target.value,
                                        )
                                    }
                                />
                                {paymentForm.errors.amount && (
                                    <p className="text-sm text-destructive">
                                        {paymentForm.errors.amount}
                                    </p>
                                )}
                            </div>
                            <div>
                                <Label>Method</Label>
                                <Select
                                    value={paymentForm.data.method}
                                    onValueChange={(v) =>
                                        paymentForm.setData('method', v)
                                    }
                                >
                                    <SelectTrigger>
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {methods.map((m) => (
                                            <SelectItem key={m} value={m}>
                                                {m}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                            <div>
                                <Label>Note</Label>
                                <Input
                                    value={paymentForm.data.note}
                                    onChange={(e) =>
                                        paymentForm.setData(
                                            'note',
                                            e.target.value,
                                        )
                                    }
                                />
                            </div>
                        </div>
                        <DialogFooter>
                            <Button
                                onClick={submitPayment}
                                disabled={paymentForm.processing}
                            >
                                Save
                            </Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>

                <Dialog
                    open={!!refundingFor}
                    onOpenChange={(v) => !v && setRefundingFor(null)}
                >
                    <DialogContent>
                        <DialogHeader>
                            <DialogTitle>
                                Issue Refund — {refundingFor?.client.name}
                            </DialogTitle>
                        </DialogHeader>
                        <div className="grid gap-3">
                            <div>
                                <Label>Amount</Label>
                                <Input
                                    type="number"
                                    value={refundForm.data.amount}
                                    onChange={(e) =>
                                        refundForm.setData(
                                            'amount',
                                            e.target.value,
                                        )
                                    }
                                />
                                {refundForm.errors.amount && (
                                    <p className="text-sm text-destructive">
                                        {refundForm.errors.amount}
                                    </p>
                                )}
                            </div>
                            <div>
                                <Label>Reason</Label>
                                <Input
                                    value={refundForm.data.reason}
                                    onChange={(e) =>
                                        refundForm.setData(
                                            'reason',
                                            e.target.value,
                                        )
                                    }
                                />
                                {refundForm.errors.reason && (
                                    <p className="text-sm text-destructive">
                                        {refundForm.errors.reason}
                                    </p>
                                )}
                            </div>
                        </div>
                        <DialogFooter>
                            <Button
                                onClick={submitRefund}
                                disabled={refundForm.processing}
                            >
                                Save
                            </Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>

                <Dialog
                    open={!!viewing}
                    onOpenChange={(v) => !v && setViewing(null)}
                >
                    <DialogContent>
                        <DialogHeader>
                            <DialogTitle>
                                {viewing?.client.name} — {viewing?.fee_type}
                            </DialogTitle>
                        </DialogHeader>
                        {viewing && (
                            <div className="grid gap-3 text-sm">
                                <div className="grid grid-cols-3 gap-3">
                                    <div>
                                        <div className="text-muted-foreground">
                                            Amount
                                        </div>
                                        <div>{viewing.amount}</div>
                                    </div>
                                    <div>
                                        <div className="text-muted-foreground">
                                            Discount
                                        </div>
                                        <div>{viewing.discount}</div>
                                    </div>
                                    <div>
                                        <div className="text-muted-foreground">
                                            Status
                                        </div>
                                        <Badge
                                            variant={
                                                STATUS_VARIANT[viewing.status]
                                            }
                                        >
                                            {viewing.status.replace('_', ' ')}
                                        </Badge>
                                    </div>
                                </div>
                                <div>
                                    <div className="mb-1 text-muted-foreground">
                                        Payments
                                    </div>
                                    {viewing.payments.length === 0 && (
                                        <p className="text-muted-foreground">
                                            None recorded yet.
                                        </p>
                                    )}
                                    {viewing.payments.map((p) => (
                                        <div
                                            key={p.id}
                                            className="flex justify-between rounded-md border p-2"
                                        >
                                            <span>
                                                {p.method} — {p.amount}
                                            </span>
                                            <span className="text-muted-foreground">
                                                {p.verification_status}
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                    </DialogContent>
                </Dialog>
            </div>
        </>
    );
}

FinanceIndex.layout = {
    breadcrumbs: [
        { title: 'Dashboard', href: dashboard() },
        { title: 'Finance', href: '/finance' },
    ],
};

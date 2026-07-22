import { Head, router, useForm } from '@inertiajs/react';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { MoreVertical } from 'lucide-react';
import { useState } from 'react';
import * as XLSX from 'xlsx';
import { PaginationBar } from '@/components/pagination-bar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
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

type Deduction = { id: number; type: string; amount: string };
type Salary = {
    id: number;
    month: string;
    basic: string;
    bonus: string;
    net: string;
    status: 'draft' | 'finalized' | 'paid';
    user: { id: number; name: string };
    deductions: Deduction[];
};

type Props = {
    salaries: Paginated<Salary>;
    filters: { q?: string };
    employees: { id: number; name: string }[];
};

export default function PayrollIndex({ salaries, filters, employees }: Props) {
    const [open, setOpen] = useState(false);
    const [q, setQ] = useState(filters.q ?? '');
    const [viewing, setViewing] = useState<Salary | null>(null);

    const form = useForm({
        user_id: '',
        month: new Date().toISOString().slice(0, 7) + '-01',
        basic: '',
        late_minutes: '0',
        leave_without_notice_days: '0',
        target_achieved: false,
        extra_bonus: '0',
        extra_deduction: '0',
    });

    const submit = () =>
        form.post('/payroll', {
            onSuccess: () => {
                setOpen(false);
                form.reset();
            },
        });
    const finalize = (id: number) =>
        router.patch(`/salaries/${id}/finalize`, {}, { preserveScroll: true });
    const markPaid = (id: number) =>
        router.patch(`/salaries/${id}/mark-paid`, {}, { preserveScroll: true });

    const search = (value: string) => {
        setQ(value);
        router.get(
            '/payroll',
            { q: value },
            { preserveState: true, replace: true },
        );
    };

    const fetchAllFiltered = async (): Promise<Salary[]> => {
        const params = new URLSearchParams();

        if (q) {
            params.set('q', q);
        }

        const res = await fetch(`/payroll/export?${params.toString()}`, {
            headers: { Accept: 'application/json' },
        });

        return (await res.json()) as Salary[];
    };

    const exportPdf = async () => {
        const rows = await fetchAllFiltered();
        const doc = new jsPDF();
        doc.setFontSize(14);
        doc.text('Payroll', 14, 15);
        autoTable(doc, {
            startY: 20,
            head: [['Employee', 'Month', 'Basic', 'Bonus', 'Net', 'Status']],
            body: rows.map((s) => [
                s.user.name,
                s.month,
                s.basic,
                s.bonus,
                s.net,
                s.status,
            ]),
            styles: { fontSize: 8 },
        });
        doc.save('payroll.pdf');
    };

    const exportExcel = async () => {
        const rows = await fetchAllFiltered();
        const sheet = XLSX.utils.json_to_sheet(
            rows.map((s) => ({
                Employee: s.user.name,
                Month: s.month,
                Basic: s.basic,
                Bonus: s.bonus,
                Deductions: s.deductions.reduce(
                    (sum, d) => sum + Number(d.amount),
                    0,
                ),
                Net: s.net,
                Status: s.status,
            })),
        );
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, sheet, 'Payroll');
        XLSX.writeFile(workbook, 'payroll.xlsx');
    };

    return (
        <>
            <Head title="Payroll" />
            <div className="flex h-full flex-1 flex-col gap-4 p-4">
                <div className="flex flex-wrap items-center gap-2">
                    <Input
                        placeholder="🔍 Search employee…"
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
                                <Button>Generate Salary</Button>
                            </DialogTrigger>
                            <DialogContent>
                                <DialogHeader>
                                    <DialogTitle>Generate Salary</DialogTitle>
                                </DialogHeader>
                                <div className="grid gap-3">
                                    <div>
                                        <Label>Employee</Label>
                                        <Select
                                            value={form.data.user_id}
                                            onValueChange={(v) =>
                                                form.setData('user_id', v)
                                            }
                                        >
                                            <SelectTrigger>
                                                <SelectValue placeholder="Select employee" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                {employees.map((e) => (
                                                    <SelectItem
                                                        key={e.id}
                                                        value={String(e.id)}
                                                    >
                                                        {e.name}
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                    </div>
                                    <div className="grid grid-cols-2 gap-3">
                                        <div>
                                            <Label>Month</Label>
                                            <Input
                                                type="date"
                                                value={form.data.month}
                                                onChange={(e) =>
                                                    form.setData(
                                                        'month',
                                                        e.target.value,
                                                    )
                                                }
                                            />
                                        </div>
                                        <div>
                                            <Label>Basic</Label>
                                            <Input
                                                type="number"
                                                value={form.data.basic}
                                                onChange={(e) =>
                                                    form.setData(
                                                        'basic',
                                                        e.target.value,
                                                    )
                                                }
                                            />
                                        </div>
                                    </div>
                                    <div className="grid grid-cols-2 gap-3">
                                        <div>
                                            <Label>Late minutes</Label>
                                            <Input
                                                type="number"
                                                value={form.data.late_minutes}
                                                onChange={(e) =>
                                                    form.setData(
                                                        'late_minutes',
                                                        e.target.value,
                                                    )
                                                }
                                            />
                                        </div>
                                        <div>
                                            <Label>Unnoticed leave days</Label>
                                            <Input
                                                type="number"
                                                value={
                                                    form.data
                                                        .leave_without_notice_days
                                                }
                                                onChange={(e) =>
                                                    form.setData(
                                                        'leave_without_notice_days',
                                                        e.target.value,
                                                    )
                                                }
                                            />
                                        </div>
                                    </div>
                                    <div className="grid grid-cols-2 gap-3">
                                        <div>
                                            <Label>Extra bonus</Label>
                                            <Input
                                                type="number"
                                                value={form.data.extra_bonus}
                                                onChange={(e) =>
                                                    form.setData(
                                                        'extra_bonus',
                                                        e.target.value,
                                                    )
                                                }
                                            />
                                        </div>
                                        <div>
                                            <Label>Extra deduction</Label>
                                            <Input
                                                type="number"
                                                value={
                                                    form.data.extra_deduction
                                                }
                                                onChange={(e) =>
                                                    form.setData(
                                                        'extra_deduction',
                                                        e.target.value,
                                                    )
                                                }
                                            />
                                        </div>
                                    </div>
                                    <label className="flex items-center gap-2 text-sm">
                                        <Checkbox
                                            checked={form.data.target_achieved}
                                            onCheckedChange={(v) =>
                                                form.setData(
                                                    'target_achieved',
                                                    !!v,
                                                )
                                            }
                                        />
                                        Target achieved (+5,000 bonus)
                                    </label>
                                </div>
                                <DialogFooter>
                                    <Button
                                        onClick={submit}
                                        disabled={form.processing}
                                    >
                                        Generate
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
                                <TableHead>Employee</TableHead>
                                <TableHead>Month</TableHead>
                                <TableHead>Basic</TableHead>
                                <TableHead>Bonus</TableHead>
                                <TableHead>Deductions</TableHead>
                                <TableHead>Net</TableHead>
                                <TableHead>Status</TableHead>
                                <TableHead />
                                <TableHead className="w-[60px]">
                                    Actions
                                </TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {salaries.data.map((s) => (
                                <TableRow key={s.id}>
                                    <TableCell className="font-medium">
                                        {s.user.name}
                                    </TableCell>
                                    <TableCell>{s.month}</TableCell>
                                    <TableCell>{s.basic}</TableCell>
                                    <TableCell>{s.bonus}</TableCell>
                                    <TableCell>
                                        {s.deductions.reduce(
                                            (sum, d) => sum + Number(d.amount),
                                            0,
                                        )}
                                    </TableCell>
                                    <TableCell className="font-medium">
                                        {s.net}
                                    </TableCell>
                                    <TableCell>
                                        <Badge
                                            variant={
                                                s.status === 'paid'
                                                    ? 'default'
                                                    : 'outline'
                                            }
                                        >
                                            {s.status}
                                        </Badge>
                                    </TableCell>
                                    <TableCell className="flex gap-1">
                                        {s.status === 'draft' && (
                                            <Button
                                                size="sm"
                                                variant="outline"
                                                onClick={() => finalize(s.id)}
                                            >
                                                Finalize
                                            </Button>
                                        )}
                                        {s.status === 'finalized' && (
                                            <Button
                                                size="sm"
                                                onClick={() => markPaid(s.id)}
                                            >
                                                Mark Paid
                                            </Button>
                                        )}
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
                                                        setViewing(s)
                                                    }
                                                >
                                                    View
                                                </DropdownMenuItem>
                                            </DropdownMenuContent>
                                        </DropdownMenu>
                                    </TableCell>
                                </TableRow>
                            ))}
                            {salaries.data.length === 0 && (
                                <TableRow>
                                    <TableCell
                                        colSpan={9}
                                        className="text-center text-muted-foreground"
                                    >
                                        No salaries generated yet.
                                    </TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </div>
                <PaginationBar links={salaries.links} />

                <Dialog
                    open={!!viewing}
                    onOpenChange={(v) => !v && setViewing(null)}
                >
                    <DialogContent>
                        <DialogHeader>
                            <DialogTitle>
                                {viewing?.user.name} — {viewing?.month}
                            </DialogTitle>
                        </DialogHeader>
                        {viewing && (
                            <div className="grid gap-3 text-sm">
                                <div className="grid grid-cols-3 gap-3">
                                    <div>
                                        <div className="text-muted-foreground">
                                            Basic
                                        </div>
                                        <div>{viewing.basic}</div>
                                    </div>
                                    <div>
                                        <div className="text-muted-foreground">
                                            Bonus
                                        </div>
                                        <div>{viewing.bonus}</div>
                                    </div>
                                    <div>
                                        <div className="text-muted-foreground">
                                            Net
                                        </div>
                                        <div className="font-medium">
                                            {viewing.net}
                                        </div>
                                    </div>
                                </div>
                                <div>
                                    <div className="mb-1 text-muted-foreground">
                                        Deductions
                                    </div>
                                    {viewing.deductions.length === 0 && (
                                        <p className="text-muted-foreground">
                                            None
                                        </p>
                                    )}
                                    {viewing.deductions.map((d) => (
                                        <div
                                            key={d.id}
                                            className="flex justify-between rounded-md border p-2"
                                        >
                                            <span className="capitalize">
                                                {d.type.replace(/_/g, ' ')}
                                            </span>
                                            <span>{d.amount}</span>
                                        </div>
                                    ))}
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
                            </div>
                        )}
                    </DialogContent>
                </Dialog>
            </div>
        </>
    );
}

PayrollIndex.layout = {
    breadcrumbs: [
        { title: 'Dashboard', href: dashboard() },
        { title: 'Payroll', href: '/payroll' },
    ],
};

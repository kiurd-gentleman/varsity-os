import { Head, router, useForm } from '@inertiajs/react';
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
import { usePermissions } from '@/hooks/use-permissions';
import { dashboard } from '@/routes';
import type { Paginated } from '@/types';

type LeadUser = { id: number; name: string };
type Lead = {
    id: number;
    name: string;
    phone: string;
    email: string | null;
    country_interest: string | null;
    course_interest: string | null;
    source: string;
    status: string;
    health: string | null;
    lost_reason: string | null;
    assignee: LeadUser | null;
    branch: { id: number; name: string } | null;
};

type Branch = { id: number; name: string };

type Props = {
    leads: Paginated<Lead>;
    filters: { status?: string; q?: string };
    statuses: string[];
    sources: string[];
    healthLevels: string[];
    countries: string[];
    assignableUsers: LeadUser[];
    // True for users with no branch of their own (admins) — staff always
    // have one and get it auto-assigned server-side, so they never see this.
    requiresBranch: boolean;
    branches: Branch[];
};

const STATUS_VARIANT: Record<
    string,
    'default' | 'secondary' | 'destructive' | 'outline'
> = {
    New: 'outline',
    Contacted: 'secondary',
    Counseling: 'secondary',
    Interested: 'secondary',
    Documents: 'secondary',
    'Ready to Convert': 'default',
    Converted: 'default',
    Lost: 'destructive',
};

export default function LeadsIndex({
    leads,
    filters,
    statuses,
    sources,
    healthLevels,
    countries,
    assignableUsers,
    requiresBranch,
    branches,
}: Props) {
    const { can } = usePermissions();
    const [open, setOpen] = useState(false);
    const [q, setQ] = useState(filters.q ?? '');
    const [editing, setEditing] = useState<Lead | null>(null);
    const [viewing, setViewing] = useState<Lead | null>(null);

    const form = useForm({
        name: '',
        phone: '',
        email: '',
        country_interest: '',
        course_interest: '',
        source: 'Website',
        health: '',
        assigned_to: '',
        branch_id: '',
        force: false,
    });

    const editForm = useForm({
        name: '',
        phone: '',
        email: '',
        country_interest: '',
        course_interest: '',
        source: 'Website',
        health: '',
        assigned_to: '',
        branch_id: '',
        status: 'New',
        lost_reason: '',
    });

    const submit = () => {
        form.transform((data) => data);
        form.post('/leads', {
            onSuccess: () => {
                setOpen(false);
                form.reset();
            },
        });
    };

    const submitAnyway = () => {
        form.transform((data) => ({ ...data, force: true }));
        form.post('/leads', {
            onSuccess: () => {
                setOpen(false);
                form.reset();
            },
        });
    };

    const openEdit = (lead: Lead) => {
        editForm.clearErrors();
        editForm.setData({
            name: lead.name,
            phone: lead.phone,
            email: lead.email ?? '',
            country_interest: lead.country_interest ?? '',
            course_interest: lead.course_interest ?? '',
            source: lead.source,
            health: lead.health ?? '',
            assigned_to: lead.assignee ? String(lead.assignee.id) : '',
            branch_id: lead.branch ? String(lead.branch.id) : '',
            status: lead.status,
            lost_reason: lead.lost_reason ?? '',
        });
        setEditing(lead);
    };

    const submitEdit = () => {
        if (!editing) {
            return;
        }

        editForm.put(`/leads/${editing.id}`, {
            onSuccess: () => setEditing(null),
        });
    };

    const search = (value: string) => {
        setQ(value);
        router.get(
            '/leads',
            { ...filters, q: value },
            { preserveState: true, replace: true },
        );
    };

    const filterByStatus = (status: string) => {
        router.get(
            '/leads',
            { ...filters, status: status === 'all' ? undefined : status },
            { preserveState: true, replace: true },
        );
    };

    const changeStatus = (lead: Lead, status: string) => {
        router.patch(`/leads/${lead.id}`, {
            status,
            lost_reason:
                status === 'Lost'
                    ? (window.prompt('Reason for losing this lead?') ?? '')
                    : undefined,
        });
    };

    const fetchAllFiltered = async (): Promise<Lead[]> => {
        const params = new URLSearchParams();

        if (filters.status) {
            params.set('status', filters.status);
        }

        if (q) {
            params.set('q', q);
        }

        const res = await fetch(`/leads/export?${params.toString()}`, {
            headers: { Accept: 'application/json' },
        });

        return (await res.json()) as Lead[];
    };

    const exportPdf = async () => {
        const rows = await fetchAllFiltered();
        const doc = new jsPDF();
        doc.setFontSize(14);
        doc.text('Leads', 14, 15);
        autoTable(doc, {
            startY: 20,
            head: [
                [
                    'Name',
                    'Phone',
                    'Email',
                    'Course',
                    'Country',
                    'Source',
                    'Status',
                    'Assignee',
                    'Branch',
                ],
            ],
            body: rows.map((l) => [
                l.name,
                l.phone,
                l.email ?? '—',
                l.course_interest ?? '—',
                l.country_interest ?? '—',
                l.source,
                l.status,
                l.assignee?.name ?? '—',
                l.branch?.name ?? '—',
            ]),
            styles: { fontSize: 8 },
        });
        doc.save('leads.pdf');
    };

    const exportExcel = async () => {
        const rows = await fetchAllFiltered();
        const sheet = XLSX.utils.json_to_sheet(
            rows.map((l) => ({
                Name: l.name,
                Phone: l.phone,
                Email: l.email ?? '',
                Course: l.course_interest ?? '',
                Country: l.country_interest ?? '',
                Source: l.source,
                Status: l.status,
                Health: l.health ?? '',
                Assignee: l.assignee?.name ?? '',
                Branch: l.branch?.name ?? '',
            })),
        );
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, sheet, 'Leads');
        XLSX.writeFile(workbook, 'leads.xlsx');
    };

    return (
        <>
            <Head title="Leads" />
            <div className="flex h-full flex-1 flex-col gap-4 p-4">
                <div className="flex flex-wrap items-center gap-2">
                    <Input
                        placeholder="🔍 Search name, phone, email…"
                        value={q}
                        onChange={(e) => search(e.target.value)}
                        className="max-w-xs"
                    />
                    <Select
                        value={filters.status ?? 'all'}
                        onValueChange={filterByStatus}
                    >
                        <SelectTrigger className="w-[180px]">
                            <SelectValue placeholder="All statuses" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">All statuses</SelectItem>
                            {statuses.map((s) => (
                                <SelectItem key={s} value={s}>
                                    {s}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>

                    <div className="ml-auto flex gap-2">
                        <Button variant="outline" onClick={exportPdf}>
                            Export PDF
                        </Button>
                        <Button variant="outline" onClick={exportExcel}>
                            Export Excel
                        </Button>

                        {can('leads') && (
                            <Dialog open={open} onOpenChange={setOpen}>
                                <DialogTrigger asChild>
                                    <Button>Add Lead</Button>
                                </DialogTrigger>
                                <DialogContent>
                                    <DialogHeader>
                                        <DialogTitle>Add Lead</DialogTitle>
                                    </DialogHeader>
                                    <div className="grid gap-3">
                                        <div className="grid grid-cols-2 gap-3">
                                            <div>
                                                <Label>Name</Label>
                                                <Input
                                                    value={form.data.name}
                                                    onChange={(e) =>
                                                        form.setData(
                                                            'name',
                                                            e.target.value,
                                                        )
                                                    }
                                                />
                                                {form.errors.name && (
                                                    <p className="text-sm text-destructive">
                                                        {form.errors.name}
                                                    </p>
                                                )}
                                            </div>
                                            <div>
                                                <Label>Phone</Label>
                                                <Input
                                                    value={form.data.phone}
                                                    onChange={(e) =>
                                                        form.setData(
                                                            'phone',
                                                            e.target.value,
                                                        )
                                                    }
                                                />
                                                {form.errors.phone && (
                                                    <div className="mt-1 flex items-center gap-2">
                                                        <p className="text-sm text-destructive">
                                                            {form.errors.phone}
                                                        </p>
                                                        <Button
                                                            type="button"
                                                            size="sm"
                                                            variant="outline"
                                                            onClick={
                                                                submitAnyway
                                                            }
                                                        >
                                                            Add anyway
                                                        </Button>
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                        <div>
                                            <Label>Email</Label>
                                            <Input
                                                value={form.data.email}
                                                onChange={(e) =>
                                                    form.setData(
                                                        'email',
                                                        e.target.value,
                                                    )
                                                }
                                            />
                                        </div>
                                        <div className="grid grid-cols-2 gap-3">
                                            <div>
                                                <Label>Course</Label>
                                                <Input
                                                    value={
                                                        form.data
                                                            .course_interest
                                                    }
                                                    onChange={(e) =>
                                                        form.setData(
                                                            'course_interest',
                                                            e.target.value,
                                                        )
                                                    }
                                                />
                                            </div>
                                            <div>
                                                <Label>Country</Label>
                                                <Select
                                                    value={
                                                        form.data
                                                            .country_interest
                                                    }
                                                    onValueChange={(v) =>
                                                        form.setData(
                                                            'country_interest',
                                                            v,
                                                        )
                                                    }
                                                >
                                                    <SelectTrigger>
                                                        <SelectValue placeholder="Not set" />
                                                    </SelectTrigger>
                                                    <SelectContent>
                                                        {countries.map((c) => (
                                                            <SelectItem
                                                                key={c}
                                                                value={c}
                                                            >
                                                                {c}
                                                            </SelectItem>
                                                        ))}
                                                    </SelectContent>
                                                </Select>
                                            </div>
                                        </div>
                                        <div className="grid grid-cols-2 gap-3">
                                            <div>
                                                <Label>Source</Label>
                                                <Select
                                                    value={form.data.source}
                                                    onValueChange={(v) =>
                                                        form.setData(
                                                            'source',
                                                            v,
                                                        )
                                                    }
                                                >
                                                    <SelectTrigger>
                                                        <SelectValue />
                                                    </SelectTrigger>
                                                    <SelectContent>
                                                        {sources.map((s) => (
                                                            <SelectItem
                                                                key={s}
                                                                value={s}
                                                            >
                                                                {s}
                                                            </SelectItem>
                                                        ))}
                                                    </SelectContent>
                                                </Select>
                                            </div>
                                            <div>
                                                <Label>Priority</Label>
                                                <Select
                                                    value={form.data.health}
                                                    onValueChange={(v) =>
                                                        form.setData(
                                                            'health',
                                                            v,
                                                        )
                                                    }
                                                >
                                                    <SelectTrigger>
                                                        <SelectValue placeholder="Not set" />
                                                    </SelectTrigger>
                                                    <SelectContent>
                                                        {healthLevels.map(
                                                            (h) => (
                                                                <SelectItem
                                                                    key={h}
                                                                    value={h}
                                                                >
                                                                    {h}
                                                                </SelectItem>
                                                            ),
                                                        )}
                                                    </SelectContent>
                                                </Select>
                                            </div>
                                        </div>
                                        <div className="grid grid-cols-2 gap-3">
                                            <div>
                                                <Label>Assign to</Label>
                                                <Select
                                                    value={
                                                        form.data.assigned_to
                                                    }
                                                    onValueChange={(v) =>
                                                        form.setData(
                                                            'assigned_to',
                                                            v,
                                                        )
                                                    }
                                                >
                                                    <SelectTrigger>
                                                        <SelectValue placeholder="Unassigned" />
                                                    </SelectTrigger>
                                                    <SelectContent>
                                                        {assignableUsers.map(
                                                            (u) => (
                                                                <SelectItem
                                                                    key={u.id}
                                                                    value={String(
                                                                        u.id,
                                                                    )}
                                                                >
                                                                    {u.name}
                                                                </SelectItem>
                                                            ),
                                                        )}
                                                    </SelectContent>
                                                </Select>
                                            </div>
                                            {requiresBranch && (
                                                <div>
                                                    <Label>Branch</Label>
                                                    <Select
                                                        value={
                                                            form.data.branch_id
                                                        }
                                                        onValueChange={(v) =>
                                                            form.setData(
                                                                'branch_id',
                                                                v,
                                                            )
                                                        }
                                                    >
                                                        <SelectTrigger>
                                                            <SelectValue placeholder="Select a branch…" />
                                                        </SelectTrigger>
                                                        <SelectContent>
                                                            {branches.map(
                                                                (b) => (
                                                                    <SelectItem
                                                                        key={
                                                                            b.id
                                                                        }
                                                                        value={String(
                                                                            b.id,
                                                                        )}
                                                                    >
                                                                        {b.name}
                                                                    </SelectItem>
                                                                ),
                                                            )}
                                                        </SelectContent>
                                                    </Select>
                                                    {form.errors.branch_id && (
                                                        <p className="text-sm text-destructive">
                                                            {
                                                                form.errors
                                                                    .branch_id
                                                            }
                                                        </p>
                                                    )}
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                    <DialogFooter>
                                        <Button
                                            onClick={submit}
                                            disabled={form.processing}
                                        >
                                            Save
                                        </Button>
                                    </DialogFooter>
                                </DialogContent>
                            </Dialog>
                        )}
                    </div>
                </div>

                <div className="rounded-xl border">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Name</TableHead>
                                <TableHead>Phone</TableHead>
                                <TableHead>Source</TableHead>
                                <TableHead>Status</TableHead>
                                <TableHead>Assignee</TableHead>
                                <TableHead>Branch</TableHead>
                                <TableHead className="w-[60px]">
                                    Actions
                                </TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {leads.data.map((lead) => (
                                <TableRow key={lead.id}>
                                    <TableCell className="font-medium">
                                        {lead.name}
                                    </TableCell>
                                    <TableCell>{lead.phone}</TableCell>
                                    <TableCell>{lead.source}</TableCell>
                                    <TableCell>
                                        <Select
                                            value={lead.status}
                                            onValueChange={(v) =>
                                                changeStatus(lead, v)
                                            }
                                        >
                                            <SelectTrigger className="h-7 w-[160px] border-none shadow-none">
                                                <Badge
                                                    variant={
                                                        STATUS_VARIANT[
                                                            lead.status
                                                        ] ?? 'outline'
                                                    }
                                                >
                                                    {lead.status}
                                                </Badge>
                                            </SelectTrigger>
                                            <SelectContent>
                                                {statuses.map((s) => (
                                                    <SelectItem
                                                        key={s}
                                                        value={s}
                                                    >
                                                        {s}
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                    </TableCell>
                                    <TableCell>
                                        {lead.assignee?.name ?? '—'}
                                    </TableCell>
                                    <TableCell>
                                        {lead.branch?.name ?? '—'}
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
                                                        openEdit(lead)
                                                    }
                                                >
                                                    Edit
                                                </DropdownMenuItem>
                                                <DropdownMenuItem
                                                    onClick={() =>
                                                        setViewing(lead)
                                                    }
                                                >
                                                    View
                                                </DropdownMenuItem>
                                            </DropdownMenuContent>
                                        </DropdownMenu>
                                    </TableCell>
                                </TableRow>
                            ))}
                            {leads.data.length === 0 && (
                                <TableRow>
                                    <TableCell
                                        colSpan={7}
                                        className="text-center text-muted-foreground"
                                    >
                                        No leads yet.
                                    </TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </div>

                <PaginationBar links={leads.links} />

                <Dialog
                    open={!!editing}
                    onOpenChange={(v) => !v && setEditing(null)}
                >
                    <DialogContent>
                        <DialogHeader>
                            <DialogTitle>Edit Lead</DialogTitle>
                        </DialogHeader>
                        <div className="grid gap-3">
                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <Label>Name</Label>
                                    <Input
                                        value={editForm.data.name}
                                        onChange={(e) =>
                                            editForm.setData(
                                                'name',
                                                e.target.value,
                                            )
                                        }
                                    />
                                    {editForm.errors.name && (
                                        <p className="text-sm text-destructive">
                                            {editForm.errors.name}
                                        </p>
                                    )}
                                </div>
                                <div>
                                    <Label>Phone</Label>
                                    <Input
                                        value={editForm.data.phone}
                                        onChange={(e) =>
                                            editForm.setData(
                                                'phone',
                                                e.target.value,
                                            )
                                        }
                                    />
                                    {editForm.errors.phone && (
                                        <p className="text-sm text-destructive">
                                            {editForm.errors.phone}
                                        </p>
                                    )}
                                </div>
                            </div>
                            <div>
                                <Label>Email</Label>
                                <Input
                                    value={editForm.data.email}
                                    onChange={(e) =>
                                        editForm.setData(
                                            'email',
                                            e.target.value,
                                        )
                                    }
                                />
                            </div>
                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <Label>Course</Label>
                                    <Input
                                        value={editForm.data.course_interest}
                                        onChange={(e) =>
                                            editForm.setData(
                                                'course_interest',
                                                e.target.value,
                                            )
                                        }
                                    />
                                </div>
                                <div>
                                    <Label>Country</Label>
                                    <Select
                                        value={editForm.data.country_interest}
                                        onValueChange={(v) =>
                                            editForm.setData(
                                                'country_interest',
                                                v,
                                            )
                                        }
                                    >
                                        <SelectTrigger>
                                            <SelectValue placeholder="Not set" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {countries.map((c) => (
                                                <SelectItem key={c} value={c}>
                                                    {c}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                            </div>
                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <Label>Source</Label>
                                    <Select
                                        value={editForm.data.source}
                                        onValueChange={(v) =>
                                            editForm.setData('source', v)
                                        }
                                    >
                                        <SelectTrigger>
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {sources.map((s) => (
                                                <SelectItem key={s} value={s}>
                                                    {s}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div>
                                    <Label>Priority</Label>
                                    <Select
                                        value={editForm.data.health}
                                        onValueChange={(v) =>
                                            editForm.setData('health', v)
                                        }
                                    >
                                        <SelectTrigger>
                                            <SelectValue placeholder="Not set" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {healthLevels.map((h) => (
                                                <SelectItem key={h} value={h}>
                                                    {h}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                            </div>
                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <Label>Assign to</Label>
                                    <Select
                                        value={editForm.data.assigned_to}
                                        onValueChange={(v) =>
                                            editForm.setData('assigned_to', v)
                                        }
                                    >
                                        <SelectTrigger>
                                            <SelectValue placeholder="Unassigned" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {assignableUsers.map((u) => (
                                                <SelectItem
                                                    key={u.id}
                                                    value={String(u.id)}
                                                >
                                                    {u.name}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div>
                                    <Label>Status</Label>
                                    <Select
                                        value={editForm.data.status}
                                        onValueChange={(v) =>
                                            editForm.setData('status', v)
                                        }
                                    >
                                        <SelectTrigger>
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {statuses.map((s) => (
                                                <SelectItem key={s} value={s}>
                                                    {s}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                            </div>
                            {requiresBranch && (
                                <div>
                                    <Label>Branch</Label>
                                    <Select
                                        value={editForm.data.branch_id}
                                        onValueChange={(v) =>
                                            editForm.setData('branch_id', v)
                                        }
                                    >
                                        <SelectTrigger>
                                            <SelectValue placeholder="Select a branch…" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {branches.map((b) => (
                                                <SelectItem
                                                    key={b.id}
                                                    value={String(b.id)}
                                                >
                                                    {b.name}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                    {editForm.errors.branch_id && (
                                        <p className="text-sm text-destructive">
                                            {editForm.errors.branch_id}
                                        </p>
                                    )}
                                </div>
                            )}
                            {editForm.data.status === 'Lost' && (
                                <div>
                                    <Label>Lost reason</Label>
                                    <Input
                                        value={editForm.data.lost_reason}
                                        onChange={(e) =>
                                            editForm.setData(
                                                'lost_reason',
                                                e.target.value,
                                            )
                                        }
                                    />
                                    {editForm.errors.lost_reason && (
                                        <p className="text-sm text-destructive">
                                            {editForm.errors.lost_reason}
                                        </p>
                                    )}
                                </div>
                            )}
                            {editForm.errors.status && (
                                <p className="text-sm text-destructive">
                                    {editForm.errors.status}
                                </p>
                            )}
                        </div>
                        <DialogFooter>
                            <Button
                                onClick={submitEdit}
                                disabled={editForm.processing}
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
                            <DialogTitle>{viewing?.name}</DialogTitle>
                        </DialogHeader>
                        {viewing && (
                            <div className="grid grid-cols-2 gap-3 text-sm">
                                <div>
                                    <div className="text-muted-foreground">
                                        Phone
                                    </div>
                                    <div>{viewing.phone}</div>
                                </div>
                                <div>
                                    <div className="text-muted-foreground">
                                        Email
                                    </div>
                                    <div>{viewing.email ?? '—'}</div>
                                </div>
                                <div>
                                    <div className="text-muted-foreground">
                                        Course
                                    </div>
                                    <div>{viewing.course_interest ?? '—'}</div>
                                </div>
                                <div>
                                    <div className="text-muted-foreground">
                                        Country
                                    </div>
                                    <div>{viewing.country_interest ?? '—'}</div>
                                </div>
                                <div>
                                    <div className="text-muted-foreground">
                                        Source
                                    </div>
                                    <div>{viewing.source}</div>
                                </div>
                                <div>
                                    <div className="text-muted-foreground">
                                        Priority
                                    </div>
                                    <div>{viewing.health ?? '—'}</div>
                                </div>
                                <div>
                                    <div className="text-muted-foreground">
                                        Status
                                    </div>
                                    <Badge
                                        variant={
                                            STATUS_VARIANT[viewing.status] ??
                                            'outline'
                                        }
                                    >
                                        {viewing.status}
                                    </Badge>
                                </div>
                                <div>
                                    <div className="text-muted-foreground">
                                        Assignee
                                    </div>
                                    <div>{viewing.assignee?.name ?? '—'}</div>
                                </div>
                                <div>
                                    <div className="text-muted-foreground">
                                        Branch
                                    </div>
                                    <div>{viewing.branch?.name ?? '—'}</div>
                                </div>
                                {viewing.status === 'Lost' && (
                                    <div className="col-span-2">
                                        <div className="text-muted-foreground">
                                            Lost reason
                                        </div>
                                        <div>{viewing.lost_reason ?? '—'}</div>
                                    </div>
                                )}
                            </div>
                        )}
                    </DialogContent>
                </Dialog>
            </div>
        </>
    );
}

LeadsIndex.layout = {
    breadcrumbs: [
        { title: 'Dashboard', href: dashboard() },
        { title: 'Leads', href: '/leads' },
    ],
};

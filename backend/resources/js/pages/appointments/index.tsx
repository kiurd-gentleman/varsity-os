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
import { Textarea } from '@/components/ui/textarea';
import { dashboard } from '@/routes';
import type { Paginated } from '@/types';

type NamedRef = { id: number; name: string };
type Appointment = {
    id: number;
    purpose: string;
    scheduled_at: string;
    status: 'pending' | 'confirmed' | 'completed' | 'cancelled';
    meeting_link: string | null;
    notes: string | null;
    lead: NamedRef | null;
    staff: NamedRef | null;
};

type Props = {
    appointments: Paginated<Appointment>;
    filters: { q?: string };
    leads: NamedRef[];
    staffUsers: NamedRef[];
    requiresBranch: boolean;
    branches: NamedRef[];
};

const STATUS_VARIANT = {
    pending: 'outline',
    confirmed: 'secondary',
    completed: 'default',
    cancelled: 'destructive',
} as const;

export default function AppointmentsIndex({
    appointments,
    filters,
    leads,
    staffUsers,
    requiresBranch,
    branches,
}: Props) {
    const [open, setOpen] = useState(false);
    const [q, setQ] = useState(filters.q ?? '');
    const [editing, setEditing] = useState<Appointment | null>(null);
    const [viewing, setViewing] = useState<Appointment | null>(null);

    const form = useForm({
        purpose: '',
        lead_id: '',
        staff_id: '',
        scheduled_at: '',
        meeting_link: '',
        notes: '',
        branch_id: '',
    });
    const editForm = useForm({
        purpose: '',
        lead_id: '',
        staff_id: '',
        scheduled_at: '',
        meeting_link: '',
        notes: '',
        branch_id: '',
        status: 'pending',
    });

    const submit = () =>
        form.post('/appointments', {
            onSuccess: () => {
                setOpen(false);
                form.reset();
            },
        });

    const openEdit = (a: Appointment) => {
        editForm.clearErrors();
        editForm.setData({
            purpose: a.purpose,
            lead_id: a.lead ? String(a.lead.id) : '',
            staff_id: a.staff ? String(a.staff.id) : '',
            scheduled_at: a.scheduled_at.slice(0, 16),
            meeting_link: a.meeting_link ?? '',
            notes: a.notes ?? '',
            branch_id: '',
            status: a.status,
        });
        setEditing(a);
    };

    const submitEdit = () => {
        if (!editing) {
            return;
        }

        editForm.put(`/appointments/${editing.id}`, {
            onSuccess: () => setEditing(null),
        });
    };

    const setStatus = (a: Appointment, status: string) =>
        router.patch(`/appointments/${a.id}`, { status });

    const search = (value: string) => {
        setQ(value);
        router.get(
            '/appointments',
            { q: value },
            { preserveState: true, replace: true },
        );
    };

    const fetchAllFiltered = async (): Promise<Appointment[]> => {
        const params = new URLSearchParams();

        if (q) {
            params.set('q', q);
        }

        const res = await fetch(`/appointments/export?${params.toString()}`, {
            headers: { Accept: 'application/json' },
        });

        return (await res.json()) as Appointment[];
    };

    const exportPdf = async () => {
        const rows = await fetchAllFiltered();
        const doc = new jsPDF();
        doc.setFontSize(14);
        doc.text('Appointments', 14, 15);
        autoTable(doc, {
            startY: 20,
            head: [['Purpose', 'When', 'Lead', 'Staff', 'Status']],
            body: rows.map((a) => [
                a.purpose,
                new Date(a.scheduled_at).toLocaleString(),
                a.lead?.name ?? '—',
                a.staff?.name ?? '—',
                a.status,
            ]),
            styles: { fontSize: 8 },
        });
        doc.save('appointments.pdf');
    };

    const exportExcel = async () => {
        const rows = await fetchAllFiltered();
        const sheet = XLSX.utils.json_to_sheet(
            rows.map((a) => ({
                Purpose: a.purpose,
                When: a.scheduled_at,
                Lead: a.lead?.name ?? '',
                Staff: a.staff?.name ?? '',
                Status: a.status,
                Notes: a.notes ?? '',
            })),
        );
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, sheet, 'Appointments');
        XLSX.writeFile(workbook, 'appointments.xlsx');
    };

    return (
        <>
            <Head title="Appointments" />
            <div className="flex h-full flex-1 flex-col gap-4 p-4">
                <div className="flex flex-wrap items-center gap-2">
                    <Input
                        placeholder="🔍 Search purpose…"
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
                                <Button>Book Appointment</Button>
                            </DialogTrigger>
                            <DialogContent>
                                <DialogHeader>
                                    <DialogTitle>Book Appointment</DialogTitle>
                                </DialogHeader>
                                <div className="grid gap-3">
                                    <div>
                                        <Label>Purpose</Label>
                                        <Input
                                            value={form.data.purpose}
                                            onChange={(e) =>
                                                form.setData(
                                                    'purpose',
                                                    e.target.value,
                                                )
                                            }
                                        />
                                        {form.errors.purpose && (
                                            <p className="text-sm text-destructive">
                                                {form.errors.purpose}
                                            </p>
                                        )}
                                    </div>
                                    <div className="grid grid-cols-2 gap-3">
                                        <div>
                                            <Label>Lead</Label>
                                            <Select
                                                value={form.data.lead_id}
                                                onValueChange={(v) =>
                                                    form.setData('lead_id', v)
                                                }
                                            >
                                                <SelectTrigger>
                                                    <SelectValue placeholder="Optional" />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    {leads.map((l) => (
                                                        <SelectItem
                                                            key={l.id}
                                                            value={String(l.id)}
                                                        >
                                                            {l.name}
                                                        </SelectItem>
                                                    ))}
                                                </SelectContent>
                                            </Select>
                                        </div>
                                        <div>
                                            <Label>Staff</Label>
                                            <Select
                                                value={form.data.staff_id}
                                                onValueChange={(v) =>
                                                    form.setData('staff_id', v)
                                                }
                                            >
                                                <SelectTrigger>
                                                    <SelectValue placeholder="Optional" />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    {staffUsers.map((s) => (
                                                        <SelectItem
                                                            key={s.id}
                                                            value={String(s.id)}
                                                        >
                                                            {s.name}
                                                        </SelectItem>
                                                    ))}
                                                </SelectContent>
                                            </Select>
                                        </div>
                                    </div>
                                    <div>
                                        <Label>Scheduled At</Label>
                                        <Input
                                            type="datetime-local"
                                            value={form.data.scheduled_at}
                                            onChange={(e) =>
                                                form.setData(
                                                    'scheduled_at',
                                                    e.target.value,
                                                )
                                            }
                                        />
                                        {form.errors.scheduled_at && (
                                            <p className="text-sm text-destructive">
                                                {form.errors.scheduled_at}
                                            </p>
                                        )}
                                    </div>
                                    <div>
                                        <Label>Meeting Link</Label>
                                        <Input
                                            value={form.data.meeting_link}
                                            onChange={(e) =>
                                                form.setData(
                                                    'meeting_link',
                                                    e.target.value,
                                                )
                                            }
                                        />
                                        {form.errors.meeting_link && (
                                            <p className="text-sm text-destructive">
                                                {form.errors.meeting_link}
                                            </p>
                                        )}
                                    </div>
                                    <div>
                                        <Label>Notes</Label>
                                        <Textarea
                                            value={form.data.notes}
                                            onChange={(e) =>
                                                form.setData(
                                                    'notes',
                                                    e.target.value,
                                                )
                                            }
                                        />
                                    </div>
                                    {requiresBranch && (
                                        <div>
                                            <Label>Branch</Label>
                                            <Select
                                                value={form.data.branch_id}
                                                onValueChange={(v) =>
                                                    form.setData('branch_id', v)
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
                                            {form.errors.branch_id && (
                                                <p className="text-sm text-destructive">
                                                    {form.errors.branch_id}
                                                </p>
                                            )}
                                        </div>
                                    )}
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
                    </div>
                </div>

                <div className="rounded-xl border">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Purpose</TableHead>
                                <TableHead>When</TableHead>
                                <TableHead>Lead</TableHead>
                                <TableHead>Staff</TableHead>
                                <TableHead>Status</TableHead>
                                <TableHead className="w-[60px]">
                                    Actions
                                </TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {appointments.data.map((a) => (
                                <TableRow key={a.id}>
                                    <TableCell className="font-medium">
                                        {a.purpose}
                                    </TableCell>
                                    <TableCell>
                                        {new Date(
                                            a.scheduled_at,
                                        ).toLocaleString()}
                                    </TableCell>
                                    <TableCell>{a.lead?.name ?? '—'}</TableCell>
                                    <TableCell>
                                        {a.staff?.name ?? '—'}
                                    </TableCell>
                                    <TableCell>
                                        <Select
                                            value={a.status}
                                            onValueChange={(v) =>
                                                setStatus(a, v)
                                            }
                                        >
                                            <SelectTrigger className="h-7 w-[140px] border-none shadow-none">
                                                <Badge
                                                    variant={
                                                        STATUS_VARIANT[a.status]
                                                    }
                                                >
                                                    {a.status}
                                                </Badge>
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="pending">
                                                    Pending
                                                </SelectItem>
                                                <SelectItem value="confirmed">
                                                    Confirmed
                                                </SelectItem>
                                                <SelectItem value="completed">
                                                    Completed
                                                </SelectItem>
                                                <SelectItem value="cancelled">
                                                    Cancelled
                                                </SelectItem>
                                            </SelectContent>
                                        </Select>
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
                                                    onClick={() => openEdit(a)}
                                                >
                                                    Edit
                                                </DropdownMenuItem>
                                                <DropdownMenuItem
                                                    onClick={() =>
                                                        setViewing(a)
                                                    }
                                                >
                                                    View
                                                </DropdownMenuItem>
                                            </DropdownMenuContent>
                                        </DropdownMenu>
                                    </TableCell>
                                </TableRow>
                            ))}
                            {appointments.data.length === 0 && (
                                <TableRow>
                                    <TableCell
                                        colSpan={6}
                                        className="text-center text-muted-foreground"
                                    >
                                        No appointments yet.
                                    </TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </div>

                <PaginationBar links={appointments.links} />

                <Dialog
                    open={!!editing}
                    onOpenChange={(v) => !v && setEditing(null)}
                >
                    <DialogContent>
                        <DialogHeader>
                            <DialogTitle>Edit Appointment</DialogTitle>
                        </DialogHeader>
                        <div className="grid gap-3">
                            <div>
                                <Label>Purpose</Label>
                                <Input
                                    value={editForm.data.purpose}
                                    onChange={(e) =>
                                        editForm.setData(
                                            'purpose',
                                            e.target.value,
                                        )
                                    }
                                />
                                {editForm.errors.purpose && (
                                    <p className="text-sm text-destructive">
                                        {editForm.errors.purpose}
                                    </p>
                                )}
                            </div>
                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <Label>Lead</Label>
                                    <Select
                                        value={editForm.data.lead_id}
                                        onValueChange={(v) =>
                                            editForm.setData('lead_id', v)
                                        }
                                    >
                                        <SelectTrigger>
                                            <SelectValue placeholder="Optional" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {leads.map((l) => (
                                                <SelectItem
                                                    key={l.id}
                                                    value={String(l.id)}
                                                >
                                                    {l.name}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div>
                                    <Label>Staff</Label>
                                    <Select
                                        value={editForm.data.staff_id}
                                        onValueChange={(v) =>
                                            editForm.setData('staff_id', v)
                                        }
                                    >
                                        <SelectTrigger>
                                            <SelectValue placeholder="Optional" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {staffUsers.map((s) => (
                                                <SelectItem
                                                    key={s.id}
                                                    value={String(s.id)}
                                                >
                                                    {s.name}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                            </div>
                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <Label>Scheduled At</Label>
                                    <Input
                                        type="datetime-local"
                                        value={editForm.data.scheduled_at}
                                        onChange={(e) =>
                                            editForm.setData(
                                                'scheduled_at',
                                                e.target.value,
                                            )
                                        }
                                    />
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
                                            <SelectItem value="pending">
                                                Pending
                                            </SelectItem>
                                            <SelectItem value="confirmed">
                                                Confirmed
                                            </SelectItem>
                                            <SelectItem value="completed">
                                                Completed
                                            </SelectItem>
                                            <SelectItem value="cancelled">
                                                Cancelled
                                            </SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                            </div>
                            <div>
                                <Label>Meeting Link</Label>
                                <Input
                                    value={editForm.data.meeting_link}
                                    onChange={(e) =>
                                        editForm.setData(
                                            'meeting_link',
                                            e.target.value,
                                        )
                                    }
                                />
                                {editForm.errors.meeting_link && (
                                    <p className="text-sm text-destructive">
                                        {editForm.errors.meeting_link}
                                    </p>
                                )}
                            </div>
                            <div>
                                <Label>Notes</Label>
                                <Textarea
                                    value={editForm.data.notes}
                                    onChange={(e) =>
                                        editForm.setData(
                                            'notes',
                                            e.target.value,
                                        )
                                    }
                                />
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
                                            <SelectValue placeholder="Leave unchanged" />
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
                            <DialogTitle>{viewing?.purpose}</DialogTitle>
                        </DialogHeader>
                        {viewing && (
                            <div className="grid grid-cols-2 gap-3 text-sm">
                                <div>
                                    <div className="text-muted-foreground">
                                        When
                                    </div>
                                    <div>
                                        {new Date(
                                            viewing.scheduled_at,
                                        ).toLocaleString()}
                                    </div>
                                </div>
                                <div>
                                    <div className="text-muted-foreground">
                                        Status
                                    </div>
                                    <Badge
                                        variant={STATUS_VARIANT[viewing.status]}
                                    >
                                        {viewing.status}
                                    </Badge>
                                </div>
                                <div>
                                    <div className="text-muted-foreground">
                                        Lead
                                    </div>
                                    <div>{viewing.lead?.name ?? '—'}</div>
                                </div>
                                <div>
                                    <div className="text-muted-foreground">
                                        Staff
                                    </div>
                                    <div>{viewing.staff?.name ?? '—'}</div>
                                </div>
                                <div className="col-span-2">
                                    <div className="text-muted-foreground">
                                        Meeting Link
                                    </div>
                                    <div>{viewing.meeting_link ?? '—'}</div>
                                </div>
                                <div className="col-span-2">
                                    <div className="text-muted-foreground">
                                        Notes
                                    </div>
                                    <div>{viewing.notes ?? '—'}</div>
                                </div>
                            </div>
                        )}
                    </DialogContent>
                </Dialog>
            </div>
        </>
    );
}

AppointmentsIndex.layout = {
    breadcrumbs: [
        { title: 'Dashboard', href: dashboard() },
        { title: 'Appointments', href: '/appointments' },
    ],
};

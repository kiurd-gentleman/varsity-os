import { Head, Link, router, useForm } from '@inertiajs/react';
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
type Client = {
    id: number;
    name: string;
    phone: string;
    email: string | null;
    dob: string | null;
    address: string | null;
    ielts: string | null;
    pte: string | null;
    passport_no: string | null;
    passport_expiry: string | null;
    budget: string | null;
    status: string;
    assignee: NamedRef | null;
    branch: NamedRef | null;
};

type Props = {
    clients: Paginated<Client>;
    filters: { q?: string; status?: string };
    statuses: string[];
    assignableUsers: NamedRef[];
    requiresBranch: boolean;
    branches: NamedRef[];
};

const STATUS_VARIANT: Record<string, 'default' | 'secondary' | 'outline'> = {
    active: 'outline',
    applied: 'secondary',
    offer: 'secondary',
    visa: 'secondary',
    enrolled: 'default',
    inactive: 'outline',
};

const emptyForm = {
    name: '',
    phone: '',
    email: '',
    dob: '',
    address: '',
    ielts: '',
    pte: '',
    passport_no: '',
    passport_expiry: '',
    budget: '',
    assigned_to: '',
    branch_id: '',
};

export default function ClientsIndex({
    clients,
    filters,
    statuses,
    assignableUsers,
    requiresBranch,
    branches,
}: Props) {
    const [open, setOpen] = useState(false);
    const [q, setQ] = useState(filters.q ?? '');
    const [editing, setEditing] = useState<Client | null>(null);

    const form = useForm(emptyForm);
    const editForm = useForm({ ...emptyForm, status: 'active' });

    const submit = () =>
        form.post('/clients', {
            onSuccess: () => {
                setOpen(false);
                form.reset();
            },
        });

    const openEdit = (c: Client) => {
        editForm.clearErrors();
        editForm.setData({
            name: c.name,
            phone: c.phone,
            email: c.email ?? '',
            dob: c.dob ?? '',
            address: c.address ?? '',
            ielts: c.ielts ?? '',
            pte: c.pte ?? '',
            passport_no: c.passport_no ?? '',
            passport_expiry: c.passport_expiry ?? '',
            budget: c.budget ?? '',
            assigned_to: c.assignee ? String(c.assignee.id) : '',
            branch_id: '',
            status: c.status,
        });
        setEditing(c);
    };

    const submitEdit = () => {
        if (!editing) {
            return;
        }

        editForm.put(`/clients/${editing.id}`, {
            onSuccess: () => setEditing(null),
        });
    };

    const search = (value: string) => {
        setQ(value);
        router.get(
            '/clients',
            { ...filters, q: value },
            { preserveState: true, replace: true },
        );
    };

    const filterByStatus = (status: string) =>
        router.get(
            '/clients',
            { ...filters, status: status === 'all' ? undefined : status },
            { preserveState: true, replace: true },
        );

    const fetchAllFiltered = async (): Promise<Client[]> => {
        const params = new URLSearchParams();

        if (filters.status) {
            params.set('status', filters.status);
        }

        if (q) {
            params.set('q', q);
        }

        const res = await fetch(`/clients/export?${params.toString()}`, {
            headers: { Accept: 'application/json' },
        });

        return (await res.json()) as Client[];
    };

    const exportPdf = async () => {
        const rows = await fetchAllFiltered();
        const doc = new jsPDF();
        doc.setFontSize(14);
        doc.text('Clients', 14, 15);
        autoTable(doc, {
            startY: 20,
            head: [['Name', 'Phone', 'Assignee', 'Branch', 'Status']],
            body: rows.map((c) => [
                c.name,
                c.phone,
                c.assignee?.name ?? '—',
                c.branch?.name ?? '—',
                c.status,
            ]),
            styles: { fontSize: 8 },
        });
        doc.save('clients.pdf');
    };

    const exportExcel = async () => {
        const rows = await fetchAllFiltered();
        const sheet = XLSX.utils.json_to_sheet(
            rows.map((c) => ({
                Name: c.name,
                Phone: c.phone,
                Email: c.email ?? '',
                Assignee: c.assignee?.name ?? '',
                Branch: c.branch?.name ?? '',
                Status: c.status,
                Budget: c.budget ?? '',
            })),
        );
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, sheet, 'Clients');
        XLSX.writeFile(workbook, 'clients.xlsx');
    };

    return (
        <>
            <Head title="Clients" />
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
                        <SelectTrigger className="w-[160px]">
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
                        <Dialog open={open} onOpenChange={setOpen}>
                            <DialogTrigger asChild>
                                <Button>Add Client</Button>
                            </DialogTrigger>
                            <DialogContent className="max-h-[85vh] overflow-y-auto">
                                <DialogHeader>
                                    <DialogTitle>Add Client</DialogTitle>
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
                                        </div>
                                    </div>
                                    <div className="grid grid-cols-2 gap-3">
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
                                        <div>
                                            <Label>Date of Birth</Label>
                                            <Input
                                                type="date"
                                                value={form.data.dob}
                                                onChange={(e) =>
                                                    form.setData(
                                                        'dob',
                                                        e.target.value,
                                                    )
                                                }
                                            />
                                        </div>
                                    </div>
                                    <div>
                                        <Label>Address</Label>
                                        <Textarea
                                            value={form.data.address}
                                            onChange={(e) =>
                                                form.setData(
                                                    'address',
                                                    e.target.value,
                                                )
                                            }
                                        />
                                    </div>
                                    <div className="grid grid-cols-2 gap-3">
                                        <div>
                                            <Label>IELTS</Label>
                                            <Input
                                                type="number"
                                                step="0.5"
                                                value={form.data.ielts}
                                                onChange={(e) =>
                                                    form.setData(
                                                        'ielts',
                                                        e.target.value,
                                                    )
                                                }
                                            />
                                        </div>
                                        <div>
                                            <Label>PTE</Label>
                                            <Input
                                                type="number"
                                                step="0.5"
                                                value={form.data.pte}
                                                onChange={(e) =>
                                                    form.setData(
                                                        'pte',
                                                        e.target.value,
                                                    )
                                                }
                                            />
                                        </div>
                                    </div>
                                    <div className="grid grid-cols-2 gap-3">
                                        <div>
                                            <Label>Passport No</Label>
                                            <Input
                                                value={form.data.passport_no}
                                                onChange={(e) =>
                                                    form.setData(
                                                        'passport_no',
                                                        e.target.value,
                                                    )
                                                }
                                            />
                                        </div>
                                        <div>
                                            <Label>Passport Expiry</Label>
                                            <Input
                                                type="date"
                                                value={
                                                    form.data.passport_expiry
                                                }
                                                onChange={(e) =>
                                                    form.setData(
                                                        'passport_expiry',
                                                        e.target.value,
                                                    )
                                                }
                                            />
                                            {form.errors.passport_expiry && (
                                                <p className="text-sm text-destructive">
                                                    {
                                                        form.errors
                                                            .passport_expiry
                                                    }
                                                </p>
                                            )}
                                        </div>
                                    </div>
                                    <div className="grid grid-cols-2 gap-3">
                                        <div>
                                            <Label>Budget</Label>
                                            <Input
                                                type="number"
                                                value={form.data.budget}
                                                onChange={(e) =>
                                                    form.setData(
                                                        'budget',
                                                        e.target.value,
                                                    )
                                                }
                                            />
                                        </div>
                                        <div>
                                            <Label>Assign to</Label>
                                            <Select
                                                value={form.data.assigned_to}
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
                                <TableHead>Name</TableHead>
                                <TableHead>Phone</TableHead>
                                <TableHead>Assignee</TableHead>
                                <TableHead>Branch</TableHead>
                                <TableHead>Status</TableHead>
                                <TableHead className="w-[60px]">
                                    Actions
                                </TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {clients.data.map((c) => (
                                <TableRow key={c.id}>
                                    <TableCell className="font-medium">
                                        <Link
                                            href={`/clients/${c.id}`}
                                            className="hover:underline"
                                        >
                                            {c.name}
                                        </Link>
                                    </TableCell>
                                    <TableCell>{c.phone}</TableCell>
                                    <TableCell>
                                        {c.assignee?.name ?? '—'}
                                    </TableCell>
                                    <TableCell>
                                        {c.branch?.name ?? '—'}
                                    </TableCell>
                                    <TableCell>
                                        <Badge
                                            variant={
                                                STATUS_VARIANT[c.status] ??
                                                'outline'
                                            }
                                        >
                                            {c.status}
                                        </Badge>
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
                                                    onClick={() => openEdit(c)}
                                                >
                                                    Edit
                                                </DropdownMenuItem>
                                                <DropdownMenuItem
                                                    onClick={() =>
                                                        router.visit(
                                                            `/clients/${c.id}`,
                                                        )
                                                    }
                                                >
                                                    View
                                                </DropdownMenuItem>
                                            </DropdownMenuContent>
                                        </DropdownMenu>
                                    </TableCell>
                                </TableRow>
                            ))}
                            {clients.data.length === 0 && (
                                <TableRow>
                                    <TableCell
                                        colSpan={6}
                                        className="text-center text-muted-foreground"
                                    >
                                        No clients yet — convert a lead or add
                                        one directly.
                                    </TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </div>

                <PaginationBar links={clients.links} />

                <Dialog
                    open={!!editing}
                    onOpenChange={(v) => !v && setEditing(null)}
                >
                    <DialogContent className="max-h-[85vh] overflow-y-auto">
                        <DialogHeader>
                            <DialogTitle>Edit Client</DialogTitle>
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
                                </div>
                            </div>
                            <div className="grid grid-cols-2 gap-3">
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
                                <div>
                                    <Label>Date of Birth</Label>
                                    <Input
                                        type="date"
                                        value={editForm.data.dob}
                                        onChange={(e) =>
                                            editForm.setData(
                                                'dob',
                                                e.target.value,
                                            )
                                        }
                                    />
                                </div>
                            </div>
                            <div>
                                <Label>Address</Label>
                                <Textarea
                                    value={editForm.data.address}
                                    onChange={(e) =>
                                        editForm.setData(
                                            'address',
                                            e.target.value,
                                        )
                                    }
                                />
                            </div>
                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <Label>IELTS</Label>
                                    <Input
                                        type="number"
                                        step="0.5"
                                        value={editForm.data.ielts}
                                        onChange={(e) =>
                                            editForm.setData(
                                                'ielts',
                                                e.target.value,
                                            )
                                        }
                                    />
                                </div>
                                <div>
                                    <Label>PTE</Label>
                                    <Input
                                        type="number"
                                        step="0.5"
                                        value={editForm.data.pte}
                                        onChange={(e) =>
                                            editForm.setData(
                                                'pte',
                                                e.target.value,
                                            )
                                        }
                                    />
                                </div>
                            </div>
                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <Label>Passport No</Label>
                                    <Input
                                        value={editForm.data.passport_no}
                                        onChange={(e) =>
                                            editForm.setData(
                                                'passport_no',
                                                e.target.value,
                                            )
                                        }
                                    />
                                </div>
                                <div>
                                    <Label>Passport Expiry</Label>
                                    <Input
                                        type="date"
                                        value={editForm.data.passport_expiry}
                                        onChange={(e) =>
                                            editForm.setData(
                                                'passport_expiry',
                                                e.target.value,
                                            )
                                        }
                                    />
                                </div>
                            </div>
                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <Label>Budget</Label>
                                    <Input
                                        type="number"
                                        value={editForm.data.budget}
                                        onChange={(e) =>
                                            editForm.setData(
                                                'budget',
                                                e.target.value,
                                            )
                                        }
                                    />
                                </div>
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
            </div>
        </>
    );
}

ClientsIndex.layout = {
    breadcrumbs: [
        { title: 'Dashboard', href: dashboard() },
        { title: 'Clients', href: '/clients' },
    ],
};

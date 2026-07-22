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
import { dashboard } from '@/routes';
import type { Paginated } from '@/types';

type BranchRow = {
    id: number;
    name: string;
    code: string;
    address: string | null;
    status: string;
    users_count: number;
};

type Props = { branches: Paginated<BranchRow>; filters: { q?: string } };

export default function AdminBranchesIndex({ branches, filters }: Props) {
    const [open, setOpen] = useState(false);
    const [q, setQ] = useState(filters.q ?? '');
    const [editing, setEditing] = useState<BranchRow | null>(null);
    const [viewing, setViewing] = useState<BranchRow | null>(null);

    const form = useForm({ name: '', code: '', address: '' });
    const editForm = useForm({ name: '', address: '', status: 'active' });

    const submit = () =>
        form.post('/admin/branches', {
            onSuccess: () => {
                setOpen(false);
                form.reset();
            },
        });

    const openEdit = (branch: BranchRow) => {
        editForm.clearErrors();
        editForm.setData({
            name: branch.name,
            address: branch.address ?? '',
            status: branch.status,
        });
        setEditing(branch);
    };

    const submitEdit = () => {
        if (!editing) {
            return;
        }

        editForm.put(`/admin/branches/${editing.id}`, {
            onSuccess: () => setEditing(null),
        });
    };

    const search = (value: string) => {
        setQ(value);
        router.get(
            '/admin/branches',
            { q: value },
            { preserveState: true, replace: true },
        );
    };

    const fetchAllFiltered = async (): Promise<BranchRow[]> => {
        const params = new URLSearchParams();

        if (q) {
            params.set('q', q);
        }

        const res = await fetch(`/admin/branches/export?${params.toString()}`, {
            headers: { Accept: 'application/json' },
        });

        return (await res.json()) as BranchRow[];
    };

    const exportPdf = async () => {
        const rows = await fetchAllFiltered();
        const doc = new jsPDF();
        doc.setFontSize(14);
        doc.text('Branches', 14, 15);
        autoTable(doc, {
            startY: 20,
            head: [['Name', 'Code', 'Staff', 'Status']],
            body: rows.map((b) => [
                b.name,
                b.code,
                String(b.users_count),
                b.status,
            ]),
            styles: { fontSize: 8 },
        });
        doc.save('branches.pdf');
    };

    const exportExcel = async () => {
        const rows = await fetchAllFiltered();
        const sheet = XLSX.utils.json_to_sheet(
            rows.map((b) => ({
                Name: b.name,
                Code: b.code,
                Address: b.address ?? '',
                Staff: b.users_count,
                Status: b.status,
            })),
        );
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, sheet, 'Branches');
        XLSX.writeFile(workbook, 'branches.xlsx');
    };

    return (
        <>
            <Head title="Branches" />
            <div className="flex h-full flex-1 flex-col gap-4 p-4">
                <div className="flex flex-wrap items-center gap-2">
                    <Input
                        placeholder="🔍 Search name, code…"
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
                                <Button>Create Branch</Button>
                            </DialogTrigger>
                            <DialogContent>
                                <DialogHeader>
                                    <DialogTitle>Create Branch</DialogTitle>
                                </DialogHeader>
                                <div className="grid gap-3">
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
                                    </div>
                                    <div>
                                        <Label>Code</Label>
                                        <Input
                                            value={form.data.code}
                                            onChange={(e) =>
                                                form.setData(
                                                    'code',
                                                    e.target.value,
                                                )
                                            }
                                        />
                                        {form.errors.code && (
                                            <p className="text-sm text-destructive">
                                                {form.errors.code}
                                            </p>
                                        )}
                                    </div>
                                    <div>
                                        <Label>Address</Label>
                                        <Input
                                            value={form.data.address}
                                            onChange={(e) =>
                                                form.setData(
                                                    'address',
                                                    e.target.value,
                                                )
                                            }
                                        />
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
                    </div>
                </div>

                <div className="rounded-xl border">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Name</TableHead>
                                <TableHead>Code</TableHead>
                                <TableHead>Staff</TableHead>
                                <TableHead>Status</TableHead>
                                <TableHead className="w-[60px]">
                                    Actions
                                </TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {branches.data.map((b) => (
                                <TableRow key={b.id}>
                                    <TableCell className="font-medium">
                                        {b.name}
                                    </TableCell>
                                    <TableCell>{b.code}</TableCell>
                                    <TableCell>{b.users_count}</TableCell>
                                    <TableCell>
                                        <Badge
                                            variant={
                                                b.status === 'active'
                                                    ? 'default'
                                                    : 'outline'
                                            }
                                        >
                                            {b.status}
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
                                                    onClick={() => openEdit(b)}
                                                >
                                                    Edit
                                                </DropdownMenuItem>
                                                <DropdownMenuItem
                                                    onClick={() =>
                                                        setViewing(b)
                                                    }
                                                >
                                                    View
                                                </DropdownMenuItem>
                                            </DropdownMenuContent>
                                        </DropdownMenu>
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </div>
                <PaginationBar links={branches.links} />

                <Dialog
                    open={!!editing}
                    onOpenChange={(v) => !v && setEditing(null)}
                >
                    <DialogContent>
                        <DialogHeader>
                            <DialogTitle>Edit Branch</DialogTitle>
                        </DialogHeader>
                        <div className="grid gap-3">
                            <div>
                                <Label>Name</Label>
                                <Input
                                    value={editForm.data.name}
                                    onChange={(e) =>
                                        editForm.setData('name', e.target.value)
                                    }
                                />
                                {editForm.errors.name && (
                                    <p className="text-sm text-destructive">
                                        {editForm.errors.name}
                                    </p>
                                )}
                            </div>
                            <div>
                                <Label>Address</Label>
                                <Input
                                    value={editForm.data.address}
                                    onChange={(e) =>
                                        editForm.setData(
                                            'address',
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
                                        <SelectItem value="active">
                                            Active
                                        </SelectItem>
                                        <SelectItem value="archived">
                                            Archived
                                        </SelectItem>
                                        <SelectItem value="closed">
                                            Closed
                                        </SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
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
                                        Code
                                    </div>
                                    <div>{viewing.code}</div>
                                </div>
                                <div>
                                    <div className="text-muted-foreground">
                                        Staff
                                    </div>
                                    <div>{viewing.users_count}</div>
                                </div>
                                <div className="col-span-2">
                                    <div className="text-muted-foreground">
                                        Address
                                    </div>
                                    <div>{viewing.address ?? '—'}</div>
                                </div>
                                <div>
                                    <div className="text-muted-foreground">
                                        Status
                                    </div>
                                    <Badge
                                        variant={
                                            viewing.status === 'active'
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

AdminBranchesIndex.layout = {
    breadcrumbs: [
        { title: 'Dashboard', href: dashboard() },
        { title: 'Admin', href: '/admin' },
        { title: 'Branches', href: '/admin/branches' },
    ],
};

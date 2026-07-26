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

type UserRow = {
    type: 'admin' | 'partner' | 'student';
    id: number;
    name: string;
    email: string;
    phone: string | null;
    role: string;
    staff_level: string | null;
    branch: { id: number; name: string } | null;
    active: boolean;
};

type Props = {
    users: Paginated<UserRow>;
    filters: { q?: string };
    branches: { id: number; name: string }[];
};

export default function AdminUsersIndex({ users, filters, branches }: Props) {
    const [open, setOpen] = useState(false);
    const [q, setQ] = useState(filters.q ?? '');
    const [editing, setEditing] = useState<UserRow | null>(null);
    const [viewing, setViewing] = useState<UserRow | null>(null);

    const form = useForm({
        name: '',
        email: '',
        phone: '',
        role: 'staff',
        staff_level: 'associate',
        branch_id: '',
    });
    const editForm = useForm({
        name: '',
        email: '',
        phone: '',
        role: 'staff',
        staff_level: 'associate',
        branch_id: '',
    });

    const submit = () =>
        form.post('/admin/users', {
            onSuccess: () => {
                setOpen(false);
                form.reset();
            },
        });
    const toggleActive = (user: UserRow) =>
        router.patch(
            `/admin/users/${user.type}/${user.id}`,
            { active: !user.active },
            { preserveScroll: true },
        );

    const openEdit = (user: UserRow) => {
        editForm.clearErrors();
        editForm.setData({
            name: user.name,
            email: user.email,
            phone: user.phone ?? '',
            role: user.role,
            staff_level: user.staff_level ?? '',
            branch_id: user.branch ? String(user.branch.id) : '',
        });
        setEditing(user);
    };

    const submitEdit = () => {
        if (!editing) {
            return;
        }

        editForm.put(`/admin/users/${editing.type}/${editing.id}`, {
            onSuccess: () => setEditing(null),
        });
    };

    const search = (value: string) => {
        setQ(value);
        router.get(
            '/admin/users',
            { q: value },
            { preserveState: true, replace: true },
        );
    };

    const fetchAllFiltered = async (): Promise<UserRow[]> => {
        const params = new URLSearchParams();

        if (q) {
            params.set('q', q);
        }

        const res = await fetch(`/admin/users/export?${params.toString()}`, {
            headers: { Accept: 'application/json' },
        });

        return (await res.json()) as UserRow[];
    };

    const exportPdf = async () => {
        const rows = await fetchAllFiltered();
        const doc = new jsPDF();
        doc.setFontSize(14);
        doc.text('Users', 14, 15);
        autoTable(doc, {
            startY: 20,
            head: [['Name', 'Email', 'Role', 'Branch', 'Status']],
            body: rows.map((u) => [
                u.name,
                u.email,
                u.staff_level ? `${u.role} (${u.staff_level})` : u.role,
                u.branch?.name ?? '—',
                u.active ? 'Active' : 'Inactive',
            ]),
            styles: { fontSize: 8 },
        });
        doc.save('users.pdf');
    };

    const exportExcel = async () => {
        const rows = await fetchAllFiltered();
        const sheet = XLSX.utils.json_to_sheet(
            rows.map((u) => ({
                Name: u.name,
                Email: u.email,
                Phone: u.phone ?? '',
                Role: u.role,
                'Staff Level': u.staff_level ?? '',
                Branch: u.branch?.name ?? '',
                Status: u.active ? 'Active' : 'Inactive',
            })),
        );
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, sheet, 'Users');
        XLSX.writeFile(workbook, 'users.xlsx');
    };

    return (
        <>
            <Head title="Users" />
            <div className="flex h-full flex-1 flex-col gap-4 p-4">
                <div className="flex flex-wrap items-center gap-2">
                    <Input
                        placeholder="🔍 Search name, email…"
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
                                <Button>Add User</Button>
                            </DialogTrigger>
                            <DialogContent>
                                <DialogHeader>
                                    <DialogTitle>Add User</DialogTitle>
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
                                            {form.errors.email && (
                                                <p className="text-sm text-destructive">
                                                    {form.errors.email}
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
                                    <div>
                                        <Label>Role</Label>
                                        <Select
                                            value={form.data.role}
                                            onValueChange={(v) =>
                                                form.setData('role', v)
                                            }
                                        >
                                            <SelectTrigger>
                                                <SelectValue />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="admin">
                                                    Admin
                                                </SelectItem>
                                                <SelectItem value="staff">
                                                    Staff
                                                </SelectItem>
                                                <SelectItem value="partner">
                                                    Partner
                                                </SelectItem>
                                                <SelectItem value="aggregator">
                                                    Aggregator
                                                </SelectItem>
                                                <SelectItem value="student">
                                                    Student
                                                </SelectItem>
                                            </SelectContent>
                                        </Select>
                                    </div>
                                    {form.data.role === 'staff' && (
                                        <div>
                                            <Label>Staff Level</Label>
                                            <Select
                                                value={form.data.staff_level}
                                                onValueChange={(v) =>
                                                    form.setData(
                                                        'staff_level',
                                                        v,
                                                    )
                                                }
                                            >
                                                <SelectTrigger>
                                                    <SelectValue />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    <SelectItem value="intern">
                                                        Intern
                                                    </SelectItem>
                                                    <SelectItem value="associate">
                                                        Associate
                                                    </SelectItem>
                                                    <SelectItem value="manager">
                                                        Manager
                                                    </SelectItem>
                                                </SelectContent>
                                            </Select>
                                        </div>
                                    )}
                                    <div>
                                        <Label>Branch</Label>
                                        <Select
                                            value={form.data.branch_id}
                                            onValueChange={(v) =>
                                                form.setData('branch_id', v)
                                            }
                                        >
                                            <SelectTrigger>
                                                <SelectValue placeholder="None" />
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
                                <TableHead>Email</TableHead>
                                <TableHead>Role</TableHead>
                                <TableHead>Branch</TableHead>
                                <TableHead>Status</TableHead>
                                <TableHead className="w-[60px]">
                                    Actions
                                </TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {users.data.map((u) => (
                                <TableRow key={u.id}>
                                    <TableCell className="font-medium">
                                        {u.name}
                                    </TableCell>
                                    <TableCell>{u.email}</TableCell>
                                    <TableCell>
                                        {u.role}
                                        {u.staff_level
                                            ? ` (${u.staff_level})`
                                            : ''}
                                    </TableCell>
                                    <TableCell>
                                        {u.branch?.name ?? '—'}
                                    </TableCell>
                                    <TableCell>
                                        <Badge
                                            variant={
                                                u.active ? 'default' : 'outline'
                                            }
                                            className="cursor-pointer"
                                            onClick={() => toggleActive(u)}
                                        >
                                            {u.active ? 'Active' : 'Inactive'}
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
                                                    onClick={() => openEdit(u)}
                                                >
                                                    Edit
                                                </DropdownMenuItem>
                                                <DropdownMenuItem
                                                    onClick={() =>
                                                        setViewing(u)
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
                <PaginationBar links={users.links} />

                <Dialog
                    open={!!editing}
                    onOpenChange={(v) => !v && setEditing(null)}
                >
                    <DialogContent>
                        <DialogHeader>
                            <DialogTitle>Edit User</DialogTitle>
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
                                    {editForm.errors.email && (
                                        <p className="text-sm text-destructive">
                                            {editForm.errors.email}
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
                                    <Label>Role</Label>
                                    <Select
                                        value={editForm.data.role}
                                        onValueChange={(v) =>
                                            editForm.setData('role', v)
                                        }
                                    >
                                        <SelectTrigger>
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="admin">
                                                Admin
                                            </SelectItem>
                                            <SelectItem value="staff">
                                                Staff
                                            </SelectItem>
                                            <SelectItem value="partner">
                                                Partner
                                            </SelectItem>
                                            <SelectItem value="aggregator">
                                                Aggregator
                                            </SelectItem>
                                            <SelectItem value="student">
                                                Student
                                            </SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                                {editForm.data.role === 'staff' && (
                                    <div>
                                        <Label>Staff Level</Label>
                                        <Select
                                            value={editForm.data.staff_level}
                                            onValueChange={(v) =>
                                                editForm.setData(
                                                    'staff_level',
                                                    v,
                                                )
                                            }
                                        >
                                            <SelectTrigger>
                                                <SelectValue />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="intern">
                                                    Intern
                                                </SelectItem>
                                                <SelectItem value="associate">
                                                    Associate
                                                </SelectItem>
                                                <SelectItem value="manager">
                                                    Manager
                                                </SelectItem>
                                            </SelectContent>
                                        </Select>
                                    </div>
                                )}
                            </div>
                            <div>
                                <Label>Branch</Label>
                                <Select
                                    value={editForm.data.branch_id}
                                    onValueChange={(v) =>
                                        editForm.setData('branch_id', v)
                                    }
                                >
                                    <SelectTrigger>
                                        <SelectValue placeholder="None" />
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
                                        Email
                                    </div>
                                    <div>{viewing.email}</div>
                                </div>
                                <div>
                                    <div className="text-muted-foreground">
                                        Phone
                                    </div>
                                    <div>{viewing.phone ?? '—'}</div>
                                </div>
                                <div>
                                    <div className="text-muted-foreground">
                                        Role
                                    </div>
                                    <div>
                                        {viewing.role}
                                        {viewing.staff_level
                                            ? ` (${viewing.staff_level})`
                                            : ''}
                                    </div>
                                </div>
                                <div>
                                    <div className="text-muted-foreground">
                                        Branch
                                    </div>
                                    <div>{viewing.branch?.name ?? '—'}</div>
                                </div>
                                <div>
                                    <div className="text-muted-foreground">
                                        Status
                                    </div>
                                    <Badge
                                        variant={
                                            viewing.active
                                                ? 'default'
                                                : 'outline'
                                        }
                                    >
                                        {viewing.active ? 'Active' : 'Inactive'}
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

AdminUsersIndex.layout = {
    breadcrumbs: [
        { title: 'Dashboard', href: dashboard() },
        { title: 'Admin', href: '/admin' },
        { title: 'Users', href: '/admin/users' },
    ],
};

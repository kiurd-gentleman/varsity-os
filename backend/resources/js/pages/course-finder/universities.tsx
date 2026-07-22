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
import { Switch } from '@/components/ui/switch';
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

type University = {
    id: number;
    name: string;
    country: string;
    city: string | null;
    logo_url: string | null;
    description: string | null;
    is_active: boolean;
    courses_count: number;
};

type Props = { universities: Paginated<University>; filters: { q?: string } };

export default function Universities({ universities, filters }: Props) {
    const [open, setOpen] = useState(false);
    const [q, setQ] = useState(filters.q ?? '');
    const [editing, setEditing] = useState<University | null>(null);
    const [viewing, setViewing] = useState<University | null>(null);

    const form = useForm({
        name: '',
        country: '',
        city: '',
        logo_url: '',
        description: '',
        is_active: true,
    });
    const editForm = useForm({
        name: '',
        country: '',
        city: '',
        logo_url: '',
        description: '',
        is_active: true,
    });

    const submit = () =>
        form.post('/universities', {
            onSuccess: () => {
                setOpen(false);
                form.reset();
            },
        });

    const openEdit = (u: University) => {
        editForm.clearErrors();
        editForm.setData({
            name: u.name,
            country: u.country,
            city: u.city ?? '',
            logo_url: u.logo_url ?? '',
            description: u.description ?? '',
            is_active: u.is_active,
        });
        setEditing(u);
    };

    const submitEdit = () => {
        if (!editing) {
            return;
        }

        editForm.put(`/universities/${editing.id}`, {
            onSuccess: () => setEditing(null),
        });
    };

    const search = (value: string) => {
        setQ(value);
        router.get(
            '/universities',
            { q: value },
            { preserveState: true, replace: true },
        );
    };

    const fetchAllFiltered = async (): Promise<University[]> => {
        const params = new URLSearchParams();

        if (q) {
            params.set('q', q);
        }

        const res = await fetch(`/universities/export?${params.toString()}`, {
            headers: { Accept: 'application/json' },
        });

        return (await res.json()) as University[];
    };

    const exportPdf = async () => {
        const rows = await fetchAllFiltered();
        const doc = new jsPDF();
        doc.setFontSize(14);
        doc.text('Universities', 14, 15);
        autoTable(doc, {
            startY: 20,
            head: [['Name', 'Country', 'City', 'Courses', 'Status']],
            body: rows.map((u) => [
                u.name,
                u.country,
                u.city ?? '—',
                String(u.courses_count),
                u.is_active ? 'Active' : 'Inactive',
            ]),
            styles: { fontSize: 8 },
        });
        doc.save('universities.pdf');
    };

    const exportExcel = async () => {
        const rows = await fetchAllFiltered();
        const sheet = XLSX.utils.json_to_sheet(
            rows.map((u) => ({
                Name: u.name,
                Country: u.country,
                City: u.city ?? '',
                Courses: u.courses_count,
                Status: u.is_active ? 'Active' : 'Inactive',
            })),
        );
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, sheet, 'Universities');
        XLSX.writeFile(workbook, 'universities.xlsx');
    };

    return (
        <>
            <Head title="Universities" />
            <div className="flex h-full flex-1 flex-col gap-4 p-4">
                <div className="flex flex-wrap items-center gap-2">
                    <Input
                        placeholder="🔍 Search name, country…"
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
                                <Button>Add University</Button>
                            </DialogTrigger>
                            <DialogContent>
                                <DialogHeader>
                                    <DialogTitle>Add University</DialogTitle>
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
                                        {form.errors.name && (
                                            <p className="text-sm text-destructive">
                                                {form.errors.name}
                                            </p>
                                        )}
                                    </div>
                                    <div className="grid grid-cols-2 gap-3">
                                        <div>
                                            <Label>Country</Label>
                                            <Input
                                                value={form.data.country}
                                                onChange={(e) =>
                                                    form.setData(
                                                        'country',
                                                        e.target.value,
                                                    )
                                                }
                                            />
                                        </div>
                                        <div>
                                            <Label>City</Label>
                                            <Input
                                                value={form.data.city}
                                                onChange={(e) =>
                                                    form.setData(
                                                        'city',
                                                        e.target.value,
                                                    )
                                                }
                                            />
                                        </div>
                                    </div>
                                    <div>
                                        <Label>Logo URL</Label>
                                        <Input
                                            value={form.data.logo_url}
                                            onChange={(e) =>
                                                form.setData(
                                                    'logo_url',
                                                    e.target.value,
                                                )
                                            }
                                        />
                                    </div>
                                    <div>
                                        <Label>Description</Label>
                                        <Textarea
                                            value={form.data.description}
                                            onChange={(e) =>
                                                form.setData(
                                                    'description',
                                                    e.target.value,
                                                )
                                            }
                                        />
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <Switch
                                            checked={form.data.is_active}
                                            onCheckedChange={(v) =>
                                                form.setData('is_active', v)
                                            }
                                        />
                                        <Label>Active</Label>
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
                                <TableHead>Country</TableHead>
                                <TableHead>Courses</TableHead>
                                <TableHead>Status</TableHead>
                                <TableHead className="w-[60px]">
                                    Actions
                                </TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {universities.data.map((u) => (
                                <TableRow key={u.id}>
                                    <TableCell className="font-medium">
                                        {u.name}
                                    </TableCell>
                                    <TableCell>
                                        {u.country}
                                        {u.city ? `, ${u.city}` : ''}
                                    </TableCell>
                                    <TableCell>{u.courses_count}</TableCell>
                                    <TableCell>
                                        <Badge
                                            variant={
                                                u.is_active
                                                    ? 'default'
                                                    : 'outline'
                                            }
                                        >
                                            {u.is_active
                                                ? 'Active'
                                                : 'Inactive'}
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
                            {universities.data.length === 0 && (
                                <TableRow>
                                    <TableCell
                                        colSpan={5}
                                        className="text-center text-muted-foreground"
                                    >
                                        No universities yet.
                                    </TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </div>

                <PaginationBar links={universities.links} />

                <Dialog
                    open={!!editing}
                    onOpenChange={(v) => !v && setEditing(null)}
                >
                    <DialogContent>
                        <DialogHeader>
                            <DialogTitle>Edit University</DialogTitle>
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
                                    <Label>Country</Label>
                                    <Input
                                        value={editForm.data.country}
                                        onChange={(e) =>
                                            editForm.setData(
                                                'country',
                                                e.target.value,
                                            )
                                        }
                                    />
                                </div>
                                <div>
                                    <Label>City</Label>
                                    <Input
                                        value={editForm.data.city}
                                        onChange={(e) =>
                                            editForm.setData(
                                                'city',
                                                e.target.value,
                                            )
                                        }
                                    />
                                </div>
                            </div>
                            <div>
                                <Label>Logo URL</Label>
                                <Input
                                    value={editForm.data.logo_url}
                                    onChange={(e) =>
                                        editForm.setData(
                                            'logo_url',
                                            e.target.value,
                                        )
                                    }
                                />
                            </div>
                            <div>
                                <Label>Description</Label>
                                <Textarea
                                    value={editForm.data.description}
                                    onChange={(e) =>
                                        editForm.setData(
                                            'description',
                                            e.target.value,
                                        )
                                    }
                                />
                            </div>
                            <div className="flex items-center gap-2">
                                <Switch
                                    checked={editForm.data.is_active}
                                    onCheckedChange={(v) =>
                                        editForm.setData('is_active', v)
                                    }
                                />
                                <Label>Active</Label>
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
                                        Country / City
                                    </div>
                                    <div>
                                        {viewing.country}
                                        {viewing.city
                                            ? `, ${viewing.city}`
                                            : ''}
                                    </div>
                                </div>
                                <div>
                                    <div className="text-muted-foreground">
                                        Courses
                                    </div>
                                    <div>{viewing.courses_count}</div>
                                </div>
                                <div>
                                    <div className="text-muted-foreground">
                                        Status
                                    </div>
                                    <Badge
                                        variant={
                                            viewing.is_active
                                                ? 'default'
                                                : 'outline'
                                        }
                                    >
                                        {viewing.is_active
                                            ? 'Active'
                                            : 'Inactive'}
                                    </Badge>
                                </div>
                                <div className="col-span-2">
                                    <div className="text-muted-foreground">
                                        Description
                                    </div>
                                    <div>{viewing.description ?? '—'}</div>
                                </div>
                            </div>
                        )}
                    </DialogContent>
                </Dialog>
            </div>
        </>
    );
}

Universities.layout = {
    breadcrumbs: [
        { title: 'Dashboard', href: dashboard() },
        { title: 'Universities', href: '/universities' },
    ],
};

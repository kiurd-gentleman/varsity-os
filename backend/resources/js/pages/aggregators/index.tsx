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

type Aggregator = {
    id: number;
    name: string;
    company: string | null;
    country: string | null;
    contact_email: string | null;
    contact_phone: string | null;
    status: 'active' | 'inactive';
};

type Props = { aggregators: Paginated<Aggregator>; filters: { q?: string } };

const emptyForm = {
    name: '',
    company: '',
    country: '',
    contact_email: '',
    contact_phone: '',
    status: 'active',
};

export default function AggregatorsIndex({ aggregators, filters }: Props) {
    const [open, setOpen] = useState(false);
    const [q, setQ] = useState(filters.q ?? '');
    const [editing, setEditing] = useState<Aggregator | null>(null);
    const [viewing, setViewing] = useState<Aggregator | null>(null);

    const form = useForm(emptyForm);
    const editForm = useForm(emptyForm);

    const submit = () =>
        form.post('/aggregators', {
            onSuccess: () => {
                setOpen(false);
                form.reset();
            },
        });

    const openEdit = (a: Aggregator) => {
        editForm.clearErrors();
        editForm.setData({
            name: a.name,
            company: a.company ?? '',
            country: a.country ?? '',
            contact_email: a.contact_email ?? '',
            contact_phone: a.contact_phone ?? '',
            status: a.status,
        });
        setEditing(a);
    };

    const submitEdit = () => {
        if (!editing) {
            return;
        }

        editForm.put(`/aggregators/${editing.id}`, {
            onSuccess: () => setEditing(null),
        });
    };

    const search = (value: string) => {
        setQ(value);
        router.get(
            '/aggregators',
            { q: value },
            { preserveState: true, replace: true },
        );
    };

    const fetchAllFiltered = async (): Promise<Aggregator[]> => {
        const params = new URLSearchParams();

        if (q) {
            params.set('q', q);
        }

        const res = await fetch(`/aggregators/export?${params.toString()}`, {
            headers: { Accept: 'application/json' },
        });

        return (await res.json()) as Aggregator[];
    };

    const exportPdf = async () => {
        const rows = await fetchAllFiltered();
        const doc = new jsPDF();
        doc.setFontSize(14);
        doc.text('Aggregators', 14, 15);
        autoTable(doc, {
            startY: 20,
            head: [['Name', 'Company', 'Country', 'Contact', 'Status']],
            body: rows.map((a) => [
                a.name,
                a.company ?? '—',
                a.country ?? '—',
                a.contact_email ?? '—',
                a.status,
            ]),
            styles: { fontSize: 8 },
        });
        doc.save('aggregators.pdf');
    };

    const exportExcel = async () => {
        const rows = await fetchAllFiltered();
        const sheet = XLSX.utils.json_to_sheet(
            rows.map((a) => ({
                Name: a.name,
                Company: a.company ?? '',
                Country: a.country ?? '',
                Email: a.contact_email ?? '',
                Phone: a.contact_phone ?? '',
                Status: a.status,
            })),
        );
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, sheet, 'Aggregators');
        XLSX.writeFile(workbook, 'aggregators.xlsx');
    };

    return (
        <>
            <Head title="Aggregators" />
            <div className="flex h-full flex-1 flex-col gap-4 p-4">
                <p className="text-sm text-muted-foreground">
                    Basic partner-agency directory. Team logins, portal
                    credentials, commission sheets, and contact-person
                    management are separate, larger features not yet built here.
                </p>
                <div className="flex flex-wrap items-center gap-2">
                    <Input
                        placeholder="🔍 Search name, company…"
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
                                <Button>Add Aggregator</Button>
                            </DialogTrigger>
                            <DialogContent>
                                <DialogHeader>
                                    <DialogTitle>Add Aggregator</DialogTitle>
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
                                    <div>
                                        <Label>Company</Label>
                                        <Input
                                            value={form.data.company}
                                            onChange={(e) =>
                                                form.setData(
                                                    'company',
                                                    e.target.value,
                                                )
                                            }
                                        />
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
                                            <Label>Contact Email</Label>
                                            <Input
                                                value={form.data.contact_email}
                                                onChange={(e) =>
                                                    form.setData(
                                                        'contact_email',
                                                        e.target.value,
                                                    )
                                                }
                                            />
                                        </div>
                                    </div>
                                    <div>
                                        <Label>Contact Phone</Label>
                                        <Input
                                            value={form.data.contact_phone}
                                            onChange={(e) =>
                                                form.setData(
                                                    'contact_phone',
                                                    e.target.value,
                                                )
                                            }
                                        />
                                    </div>
                                    <div>
                                        <Label>Status</Label>
                                        <Select
                                            value={form.data.status}
                                            onValueChange={(v) =>
                                                form.setData('status', v)
                                            }
                                        >
                                            <SelectTrigger>
                                                <SelectValue />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="active">
                                                    Active
                                                </SelectItem>
                                                <SelectItem value="inactive">
                                                    Inactive
                                                </SelectItem>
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
                                <TableHead>Company</TableHead>
                                <TableHead>Country</TableHead>
                                <TableHead>Contact</TableHead>
                                <TableHead>Status</TableHead>
                                <TableHead className="w-[60px]">
                                    Actions
                                </TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {aggregators.data.map((a) => (
                                <TableRow key={a.id}>
                                    <TableCell className="font-medium">
                                        {a.name}
                                    </TableCell>
                                    <TableCell>{a.company ?? '—'}</TableCell>
                                    <TableCell>{a.country ?? '—'}</TableCell>
                                    <TableCell>
                                        {a.contact_email ?? '—'}
                                    </TableCell>
                                    <TableCell>
                                        <Badge
                                            variant={
                                                a.status === 'active'
                                                    ? 'default'
                                                    : 'outline'
                                            }
                                        >
                                            {a.status}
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
                            {aggregators.data.length === 0 && (
                                <TableRow>
                                    <TableCell
                                        colSpan={6}
                                        className="text-center text-muted-foreground"
                                    >
                                        No aggregators yet.
                                    </TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </div>

                <PaginationBar links={aggregators.links} />

                <Dialog
                    open={!!editing}
                    onOpenChange={(v) => !v && setEditing(null)}
                >
                    <DialogContent>
                        <DialogHeader>
                            <DialogTitle>Edit Aggregator</DialogTitle>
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
                                <Label>Company</Label>
                                <Input
                                    value={editForm.data.company}
                                    onChange={(e) =>
                                        editForm.setData(
                                            'company',
                                            e.target.value,
                                        )
                                    }
                                />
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
                                    <Label>Contact Email</Label>
                                    <Input
                                        value={editForm.data.contact_email}
                                        onChange={(e) =>
                                            editForm.setData(
                                                'contact_email',
                                                e.target.value,
                                            )
                                        }
                                    />
                                </div>
                            </div>
                            <div>
                                <Label>Contact Phone</Label>
                                <Input
                                    value={editForm.data.contact_phone}
                                    onChange={(e) =>
                                        editForm.setData(
                                            'contact_phone',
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
                                        <SelectItem value="inactive">
                                            Inactive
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
                                        Company
                                    </div>
                                    <div>{viewing.company ?? '—'}</div>
                                </div>
                                <div>
                                    <div className="text-muted-foreground">
                                        Country
                                    </div>
                                    <div>{viewing.country ?? '—'}</div>
                                </div>
                                <div>
                                    <div className="text-muted-foreground">
                                        Email
                                    </div>
                                    <div>{viewing.contact_email ?? '—'}</div>
                                </div>
                                <div>
                                    <div className="text-muted-foreground">
                                        Phone
                                    </div>
                                    <div>{viewing.contact_phone ?? '—'}</div>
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

AggregatorsIndex.layout = {
    breadcrumbs: [
        { title: 'Dashboard', href: dashboard() },
        { title: 'Aggregators', href: '/aggregators' },
    ],
};

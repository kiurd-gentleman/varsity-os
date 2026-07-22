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
type Template = {
    id: number;
    name: string;
    category: string;
    type: string;
    placeholders: string[];
};
type Agreement = {
    id: number;
    category: string;
    type: string;
    subject_name: string;
    status: 'draft' | 'active' | 'expired';
    expiry_date: string | null;
    template: NamedRef | null;
    subject_user: NamedRef | null;
};

type VersionEntry = {
    id: number;
    version_number: number;
    reason: string | null;
    created_at: string;
};

type Props = {
    agreements: Paginated<Agreement>;
    filters: { q?: string; category?: string; type?: string; status?: string };
    templates: Template[];
    categories: string[];
    types: string[];
    subjectUsers: NamedRef[];
};

const STATUS_VARIANT = {
    draft: 'outline',
    active: 'default',
    expired: 'destructive',
} as const;

export default function AgreementsIndex({
    agreements,
    filters,
    templates,
    categories,
    types,
    subjectUsers,
}: Props) {
    const [open, setOpen] = useState(false);
    const [q, setQ] = useState(filters.q ?? '');
    const [historyFor, setHistoryFor] = useState<Agreement | null>(null);
    const [history, setHistory] = useState<VersionEntry[] | null>(null);
    const [editing, setEditing] = useState<Agreement | null>(null);
    const [viewing, setViewing] = useState<Agreement | null>(null);

    const viewHistory = async (agreement: Agreement) => {
        setHistoryFor(agreement);
        setHistory(null);
        const res = await fetch(`/agreements/${agreement.id}/history`, {
            headers: { Accept: 'application/json' },
        });
        setHistory(await res.json());
    };
    const form = useForm({
        template_id: '',
        category: categories[0],
        type: types[0],
        subject_name: '',
        subject_user_id: '',
        placeholders: {} as Record<string, string>,
        manual_body: '',
        expiry_date: '',
    });

    const editForm = useForm({
        category: categories[0],
        type: types[0],
        subject_name: '',
        subject_user_id: '',
        expiry_date: '',
    });

    const selectedTemplate = templates.find(
        (t) => String(t.id) === form.data.template_id,
    );

    const selectTemplate = (id: string) => {
        form.setData('template_id', id);
        const tpl = templates.find((t) => String(t.id) === id);

        if (tpl) {
            form.setData('category', tpl.category);
            form.setData('type', tpl.type);
            form.setData(
                'placeholders',
                Object.fromEntries(
                    tpl.placeholders.map((p) => [
                        p,
                        form.data.placeholders[p] ?? '',
                    ]),
                ),
            );
        }
    };

    const submit = () =>
        form.post('/agreements', {
            onSuccess: () => {
                setOpen(false);
                form.reset();
            },
        });

    const openEdit = (a: Agreement) => {
        editForm.clearErrors();
        editForm.setData({
            category: a.category,
            type: a.type,
            subject_name: a.subject_name,
            subject_user_id: a.subject_user ? String(a.subject_user.id) : '',
            expiry_date: a.expiry_date ?? '',
        });
        setEditing(a);
    };

    const submitEdit = () => {
        if (!editing) {
            return;
        }

        editForm.put(`/agreements/${editing.id}`, {
            onSuccess: () => setEditing(null),
        });
    };

    const search = (value: string) => {
        setQ(value);
        router.get(
            '/agreements',
            { ...filters, q: value },
            { preserveState: true, replace: true },
        );
    };

    const applyFilter = (patch: Record<string, string | undefined>) =>
        router.get(
            '/agreements',
            { ...filters, ...patch },
            { preserveState: true, replace: true },
        );

    const fetchAllFiltered = async (): Promise<Agreement[]> => {
        const params = new URLSearchParams();
        Object.entries(filters).forEach(([k, v]) => v && params.set(k, v));
        const res = await fetch(`/agreements/export?${params.toString()}`, {
            headers: { Accept: 'application/json' },
        });

        return (await res.json()) as Agreement[];
    };

    const exportPdf = async () => {
        const rows = await fetchAllFiltered();
        const doc = new jsPDF();
        doc.setFontSize(14);
        doc.text('Agreements', 14, 15);
        autoTable(doc, {
            startY: 20,
            head: [['Subject', 'Category', 'Type', 'Expiry', 'Status']],
            body: rows.map((a) => [
                a.subject_name,
                a.category,
                a.type,
                a.expiry_date ?? '—',
                a.status,
            ]),
            styles: { fontSize: 8 },
        });
        doc.save('agreements.pdf');
    };

    const exportExcel = async () => {
        const rows = await fetchAllFiltered();
        const sheet = XLSX.utils.json_to_sheet(
            rows.map((a) => ({
                Subject: a.subject_name,
                Category: a.category,
                Type: a.type,
                Expiry: a.expiry_date ?? '',
                Status: a.status,
                Template: a.template?.name ?? '',
            })),
        );
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, sheet, 'Agreements');
        XLSX.writeFile(workbook, 'agreements.xlsx');
    };

    return (
        <>
            <Head title="Agreements" />
            <div className="flex h-full flex-1 flex-col gap-4 p-4">
                <div className="flex flex-wrap items-center gap-2">
                    <Input
                        placeholder="🔍 Search subject…"
                        value={q}
                        onChange={(e) => search(e.target.value)}
                        className="max-w-[200px]"
                    />
                    <Select
                        value={filters.category ?? 'all'}
                        onValueChange={(v) =>
                            applyFilter({
                                category: v === 'all' ? undefined : v,
                            })
                        }
                    >
                        <SelectTrigger className="w-[150px]">
                            <SelectValue placeholder="All categories" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">All categories</SelectItem>
                            {categories.map((c) => (
                                <SelectItem key={c} value={c}>
                                    {c}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                    <Select
                        value={filters.type ?? 'all'}
                        onValueChange={(v) =>
                            applyFilter({ type: v === 'all' ? undefined : v })
                        }
                    >
                        <SelectTrigger className="w-[170px]">
                            <SelectValue placeholder="All types" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">All types</SelectItem>
                            {types.map((t) => (
                                <SelectItem key={t} value={t}>
                                    {t}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                    <Select
                        value={filters.status ?? 'all'}
                        onValueChange={(v) =>
                            applyFilter({ status: v === 'all' ? undefined : v })
                        }
                    >
                        <SelectTrigger className="w-[140px]">
                            <SelectValue placeholder="All statuses" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">All statuses</SelectItem>
                            <SelectItem value="draft">Draft</SelectItem>
                            <SelectItem value="active">Active</SelectItem>
                            <SelectItem value="expired">Expired</SelectItem>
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
                                <Button>New Agreement</Button>
                            </DialogTrigger>
                            <DialogContent>
                                <DialogHeader>
                                    <DialogTitle>New Agreement</DialogTitle>
                                </DialogHeader>
                                <div className="grid gap-3">
                                    <div>
                                        <Label>Template</Label>
                                        <Select
                                            value={form.data.template_id}
                                            onValueChange={selectTemplate}
                                        >
                                            <SelectTrigger>
                                                <SelectValue placeholder="Manual (no template)" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                {templates.map((t) => (
                                                    <SelectItem
                                                        key={t.id}
                                                        value={String(t.id)}
                                                    >
                                                        {t.name}
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                    </div>
                                    <div>
                                        <Label>
                                            Subject (person/company name)
                                        </Label>
                                        <Input
                                            value={form.data.subject_name}
                                            onChange={(e) =>
                                                form.setData(
                                                    'subject_name',
                                                    e.target.value,
                                                )
                                            }
                                        />
                                        {form.errors.subject_name && (
                                            <p className="text-sm text-destructive">
                                                {form.errors.subject_name}
                                            </p>
                                        )}
                                    </div>
                                    <div>
                                        <Label>
                                            Subject User (optional link to a
                                            real account)
                                        </Label>
                                        <Select
                                            value={form.data.subject_user_id}
                                            onValueChange={(v) =>
                                                form.setData(
                                                    'subject_user_id',
                                                    v,
                                                )
                                            }
                                        >
                                            <SelectTrigger>
                                                <SelectValue placeholder="None" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                {subjectUsers.map((u) => (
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

                                    {selectedTemplate ? (
                                        selectedTemplate.placeholders.map(
                                            (key) => (
                                                <div key={key}>
                                                    <Label>{key}</Label>
                                                    <Input
                                                        value={
                                                            form.data
                                                                .placeholders[
                                                                key
                                                            ] ?? ''
                                                        }
                                                        onChange={(e) =>
                                                            form.setData(
                                                                'placeholders',
                                                                {
                                                                    ...form.data
                                                                        .placeholders,
                                                                    [key]: e
                                                                        .target
                                                                        .value,
                                                                },
                                                            )
                                                        }
                                                    />
                                                </div>
                                            ),
                                        )
                                    ) : (
                                        <div>
                                            <Label>Body</Label>
                                            <Textarea
                                                rows={6}
                                                value={form.data.manual_body}
                                                onChange={(e) =>
                                                    form.setData(
                                                        'manual_body',
                                                        e.target.value,
                                                    )
                                                }
                                            />
                                        </div>
                                    )}

                                    <div>
                                        <Label>Expiry Date</Label>
                                        <Input
                                            type="date"
                                            value={form.data.expiry_date}
                                            onChange={(e) =>
                                                form.setData(
                                                    'expiry_date',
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
                                <TableHead>Subject</TableHead>
                                <TableHead>Category</TableHead>
                                <TableHead>Type</TableHead>
                                <TableHead>Expiry</TableHead>
                                <TableHead>Status</TableHead>
                                <TableHead />
                                <TableHead className="w-[60px]">
                                    Actions
                                </TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {agreements.data.map((a) => (
                                <TableRow key={a.id}>
                                    <TableCell className="font-medium">
                                        {a.subject_name}
                                    </TableCell>
                                    <TableCell>{a.category}</TableCell>
                                    <TableCell>{a.type}</TableCell>
                                    <TableCell>
                                        {a.expiry_date ?? '—'}
                                    </TableCell>
                                    <TableCell>
                                        <Badge
                                            variant={STATUS_VARIANT[a.status]}
                                        >
                                            {a.status}
                                        </Badge>
                                    </TableCell>
                                    <TableCell>
                                        <Button
                                            size="sm"
                                            variant="ghost"
                                            onClick={() => viewHistory(a)}
                                        >
                                            History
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
                            {agreements.data.length === 0 && (
                                <TableRow>
                                    <TableCell
                                        colSpan={7}
                                        className="text-center text-muted-foreground"
                                    >
                                        No agreements yet.
                                    </TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </div>

                <PaginationBar links={agreements.links} />

                <Dialog
                    open={!!historyFor}
                    onOpenChange={(v) => !v && setHistoryFor(null)}
                >
                    <DialogContent>
                        <DialogHeader>
                            <DialogTitle>
                                Version History — {historyFor?.subject_name}
                            </DialogTitle>
                        </DialogHeader>
                        <div className="grid gap-2">
                            {history === null && (
                                <p className="text-sm text-muted-foreground">
                                    Loading…
                                </p>
                            )}
                            {history?.map((v) => (
                                <div
                                    key={v.id}
                                    className="rounded-md border p-2 text-sm"
                                >
                                    <span className="font-medium">
                                        v{v.version_number}
                                    </span>{' '}
                                    — {v.reason ?? 'No reason recorded'} —{' '}
                                    <span className="text-muted-foreground">
                                        {new Date(
                                            v.created_at,
                                        ).toLocaleString()}
                                    </span>
                                </div>
                            ))}
                            {history?.length === 0 && (
                                <p className="text-sm text-muted-foreground">
                                    No versions recorded.
                                </p>
                            )}
                        </div>
                    </DialogContent>
                </Dialog>

                <Dialog
                    open={!!editing}
                    onOpenChange={(v) => !v && setEditing(null)}
                >
                    <DialogContent>
                        <DialogHeader>
                            <DialogTitle>Edit Agreement</DialogTitle>
                        </DialogHeader>
                        <div className="grid gap-3">
                            <div>
                                <Label>Subject Name</Label>
                                <Input
                                    value={editForm.data.subject_name}
                                    onChange={(e) =>
                                        editForm.setData(
                                            'subject_name',
                                            e.target.value,
                                        )
                                    }
                                />
                                {editForm.errors.subject_name && (
                                    <p className="text-sm text-destructive">
                                        {editForm.errors.subject_name}
                                    </p>
                                )}
                            </div>
                            <div>
                                <Label>Subject User</Label>
                                <Select
                                    value={editForm.data.subject_user_id}
                                    onValueChange={(v) =>
                                        editForm.setData('subject_user_id', v)
                                    }
                                >
                                    <SelectTrigger>
                                        <SelectValue placeholder="None" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {subjectUsers.map((u) => (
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
                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <Label>Category</Label>
                                    <Select
                                        value={editForm.data.category}
                                        onValueChange={(v) =>
                                            editForm.setData('category', v)
                                        }
                                    >
                                        <SelectTrigger>
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {categories.map((c) => (
                                                <SelectItem key={c} value={c}>
                                                    {c}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div>
                                    <Label>Type</Label>
                                    <Select
                                        value={editForm.data.type}
                                        onValueChange={(v) =>
                                            editForm.setData('type', v)
                                        }
                                    >
                                        <SelectTrigger>
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {types.map((t) => (
                                                <SelectItem key={t} value={t}>
                                                    {t}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                            </div>
                            <div>
                                <Label>Expiry Date</Label>
                                <Input
                                    type="date"
                                    value={editForm.data.expiry_date}
                                    onChange={(e) =>
                                        editForm.setData(
                                            'expiry_date',
                                            e.target.value,
                                        )
                                    }
                                />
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
                            <DialogTitle>{viewing?.subject_name}</DialogTitle>
                        </DialogHeader>
                        {viewing && (
                            <div className="grid grid-cols-2 gap-3 text-sm">
                                <div>
                                    <div className="text-muted-foreground">
                                        Category
                                    </div>
                                    <div>{viewing.category}</div>
                                </div>
                                <div>
                                    <div className="text-muted-foreground">
                                        Type
                                    </div>
                                    <div>{viewing.type}</div>
                                </div>
                                <div>
                                    <div className="text-muted-foreground">
                                        Template
                                    </div>
                                    <div>{viewing.template?.name ?? '—'}</div>
                                </div>
                                <div>
                                    <div className="text-muted-foreground">
                                        Subject User
                                    </div>
                                    <div>
                                        {viewing.subject_user?.name ?? '—'}
                                    </div>
                                </div>
                                <div>
                                    <div className="text-muted-foreground">
                                        Expiry
                                    </div>
                                    <div>{viewing.expiry_date ?? '—'}</div>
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
                            </div>
                        )}
                    </DialogContent>
                </Dialog>
            </div>
        </>
    );
}

AgreementsIndex.layout = {
    breadcrumbs: [
        { title: 'Dashboard', href: dashboard() },
        { title: 'Agreements', href: '/agreements' },
    ],
};

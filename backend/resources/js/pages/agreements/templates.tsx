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

type Template = {
    id: number;
    name: string;
    category: string;
    type: string;
    body: string;
    is_active: boolean;
};
type Props = {
    templates: Paginated<Template>;
    filters: { q?: string };
    categories: string[];
    types: string[];
};

export default function AgreementTemplates({
    templates,
    filters,
    categories,
    types,
}: Props) {
    const [open, setOpen] = useState(false);
    const [q, setQ] = useState(filters.q ?? '');
    const [editing, setEditing] = useState<Template | null>(null);
    const [viewing, setViewing] = useState<Template | null>(null);

    const form = useForm({
        name: '',
        category: categories[0],
        type: types[0],
        body: '',
        is_active: true,
    });
    const editForm = useForm({
        name: '',
        category: categories[0],
        type: types[0],
        body: '',
        is_active: true,
    });

    const submit = () =>
        form.post('/agreement-templates', {
            onSuccess: () => {
                setOpen(false);
                form.reset();
            },
        });

    const openEdit = (t: Template) => {
        editForm.clearErrors();
        editForm.setData({
            name: t.name,
            category: t.category,
            type: t.type,
            body: t.body,
            is_active: t.is_active,
        });
        setEditing(t);
    };

    const submitEdit = () => {
        if (!editing) {
            return;
        }

        editForm.put(`/agreement-templates/${editing.id}`, {
            onSuccess: () => setEditing(null),
        });
    };

    const search = (value: string) => {
        setQ(value);
        router.get(
            '/agreement-templates',
            { q: value },
            { preserveState: true, replace: true },
        );
    };

    const fetchAllFiltered = async (): Promise<Template[]> => {
        const params = new URLSearchParams();

        if (q) {
            params.set('q', q);
        }

        const res = await fetch(
            `/agreement-templates/export?${params.toString()}`,
            { headers: { Accept: 'application/json' } },
        );

        return (await res.json()) as Template[];
    };

    const exportPdf = async () => {
        const rows = await fetchAllFiltered();
        const doc = new jsPDF();
        doc.setFontSize(14);
        doc.text('Agreement Templates', 14, 15);
        autoTable(doc, {
            startY: 20,
            head: [['Name', 'Category', 'Type', 'Status']],
            body: rows.map((t) => [
                t.name,
                t.category,
                t.type,
                t.is_active ? 'Active' : 'Inactive',
            ]),
            styles: { fontSize: 8 },
        });
        doc.save('agreement-templates.pdf');
    };

    const exportExcel = async () => {
        const rows = await fetchAllFiltered();
        const sheet = XLSX.utils.json_to_sheet(
            rows.map((t) => ({
                Name: t.name,
                Category: t.category,
                Type: t.type,
                Status: t.is_active ? 'Active' : 'Inactive',
            })),
        );
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, sheet, 'Templates');
        XLSX.writeFile(workbook, 'agreement-templates.xlsx');
    };

    return (
        <>
            <Head title="Agreement Templates" />
            <div className="flex h-full flex-1 flex-col gap-4 p-4">
                <div className="flex flex-wrap items-center gap-2">
                    <Input
                        placeholder="🔍 Search name…"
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
                                <Button>Add Template</Button>
                            </DialogTrigger>
                            <DialogContent>
                                <DialogHeader>
                                    <DialogTitle>Add Template</DialogTitle>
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
                                            <Label>Category</Label>
                                            <Select
                                                value={form.data.category}
                                                onValueChange={(v) =>
                                                    form.setData('category', v)
                                                }
                                            >
                                                <SelectTrigger>
                                                    <SelectValue />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    {categories.map((c) => (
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
                                        <div>
                                            <Label>Type</Label>
                                            <Select
                                                value={form.data.type}
                                                onValueChange={(v) =>
                                                    form.setData('type', v)
                                                }
                                            >
                                                <SelectTrigger>
                                                    <SelectValue />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    {types.map((t) => (
                                                        <SelectItem
                                                            key={t}
                                                            value={t}
                                                        >
                                                            {t}
                                                        </SelectItem>
                                                    ))}
                                                </SelectContent>
                                            </Select>
                                        </div>
                                    </div>
                                    <div>
                                        <Label>Body</Label>
                                        <Textarea
                                            rows={8}
                                            placeholder="Use {{placeholder}} for fields filled in per agreement"
                                            value={form.data.body}
                                            onChange={(e) =>
                                                form.setData(
                                                    'body',
                                                    e.target.value,
                                                )
                                            }
                                        />
                                        {form.errors.body && (
                                            <p className="text-sm text-destructive">
                                                {form.errors.body}
                                            </p>
                                        )}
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
                                <TableHead>Category</TableHead>
                                <TableHead>Type</TableHead>
                                <TableHead>Status</TableHead>
                                <TableHead className="w-[60px]">
                                    Actions
                                </TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {templates.data.map((t) => (
                                <TableRow key={t.id}>
                                    <TableCell className="font-medium">
                                        {t.name}
                                    </TableCell>
                                    <TableCell>{t.category}</TableCell>
                                    <TableCell>{t.type}</TableCell>
                                    <TableCell>
                                        <Badge
                                            variant={
                                                t.is_active
                                                    ? 'default'
                                                    : 'outline'
                                            }
                                        >
                                            {t.is_active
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
                                                    onClick={() => openEdit(t)}
                                                >
                                                    Edit
                                                </DropdownMenuItem>
                                                <DropdownMenuItem
                                                    onClick={() =>
                                                        setViewing(t)
                                                    }
                                                >
                                                    View
                                                </DropdownMenuItem>
                                            </DropdownMenuContent>
                                        </DropdownMenu>
                                    </TableCell>
                                </TableRow>
                            ))}
                            {templates.data.length === 0 && (
                                <TableRow>
                                    <TableCell
                                        colSpan={5}
                                        className="text-center text-muted-foreground"
                                    >
                                        No templates yet.
                                    </TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </div>

                <PaginationBar links={templates.links} />

                <Dialog
                    open={!!editing}
                    onOpenChange={(v) => !v && setEditing(null)}
                >
                    <DialogContent>
                        <DialogHeader>
                            <DialogTitle>Edit Template</DialogTitle>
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
                                <Label>Body</Label>
                                <Textarea
                                    rows={8}
                                    value={editForm.data.body}
                                    onChange={(e) =>
                                        editForm.setData('body', e.target.value)
                                    }
                                />
                                {editForm.errors.body && (
                                    <p className="text-sm text-destructive">
                                        {editForm.errors.body}
                                    </p>
                                )}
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
                            <div className="grid gap-3 text-sm">
                                <div className="grid grid-cols-2 gap-3">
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
                                </div>
                                <div>
                                    <div className="text-muted-foreground">
                                        Body
                                    </div>
                                    <div className="rounded-md border p-2 whitespace-pre-wrap">
                                        {viewing.body}
                                    </div>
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
                            </div>
                        )}
                    </DialogContent>
                </Dialog>
            </div>
        </>
    );
}

AgreementTemplates.layout = {
    breadcrumbs: [
        { title: 'Dashboard', href: dashboard() },
        { title: 'Agreement Templates', href: '/agreement-templates' },
    ],
};

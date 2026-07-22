import { Head, router, useForm } from '@inertiajs/react';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { MoreVertical } from 'lucide-react';
import { useState } from 'react';
import * as XLSX from 'xlsx';
import { PaginationBar } from '@/components/pagination-bar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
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

type AiSuggestion = { id: number; reason: string };

type Scholarship = {
    id: number;
    name: string;
    country: string | null;
    level: string;
    description: string | null;
    tags: string[] | null;
    deadline_text: string | null;
    deadline_date: string | null;
    is_active: boolean;
};

type Props = {
    scholarships: Paginated<Scholarship>;
    filters: { q?: string };
    levels: string[];
};

export default function ScholarshipsIndex({
    scholarships,
    filters,
    levels,
}: Props) {
    const [open, setOpen] = useState(false);
    const [q, setQ] = useState(filters.q ?? '');
    const [editing, setEditing] = useState<Scholarship | null>(null);
    const [viewing, setViewing] = useState<Scholarship | null>(null);

    const form = useForm({
        name: '',
        country: '',
        level: 'Any Level',
        description: '',
        tags: '',
        deadline_text: '',
        is_active: true,
    });
    const editForm = useForm({
        name: '',
        country: '',
        level: 'Any Level',
        description: '',
        tags: '',
        deadline_text: '',
        is_active: true,
    });

    const [aiQuery, setAiQuery] = useState('');
    const [aiSuggestions, setAiSuggestions] = useState<AiSuggestion[] | null>(
        null,
    );
    const [aiLoading, setAiLoading] = useState(false);

    const submit = () => {
        form.transform((data) => ({
            ...data,
            tags: data.tags
                ? data.tags
                      .split(',')
                      .map((t) => t.trim())
                      .filter(Boolean)
                : [],
        }));
        form.post('/scholarships', {
            onSuccess: () => {
                setOpen(false);
                form.reset();
            },
        });
    };

    const openEdit = (s: Scholarship) => {
        editForm.clearErrors();
        editForm.setData({
            name: s.name,
            country: s.country ?? '',
            level: s.level,
            description: s.description ?? '',
            tags: (s.tags ?? []).join(', '),
            deadline_text: s.deadline_text ?? '',
            is_active: s.is_active,
        });
        setEditing(s);
    };

    const submitEdit = () => {
        if (!editing) {
            return;
        }

        editForm.transform((data) => ({
            ...data,
            tags: data.tags
                ? data.tags
                      .split(',')
                      .map((t) => t.trim())
                      .filter(Boolean)
                : [],
        }));
        editForm.put(`/scholarships/${editing.id}`, {
            onSuccess: () => setEditing(null),
        });
    };

    const search = (value: string) => {
        setQ(value);
        router.get(
            '/scholarships',
            { q: value },
            { preserveState: true, replace: true },
        );
    };

    const runAiSuggest = async () => {
        if (!aiQuery.trim()) {
            return;
        }

        setAiLoading(true);

        try {
            const xsrf = decodeURIComponent(
                document.cookie.match(/XSRF-TOKEN=([^;]+)/)?.[1] ?? '',
            );
            const res = await fetch('/api/ai/scholarship-search', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Accept: 'application/json',
                    'X-XSRF-TOKEN': xsrf,
                },
                credentials: 'include',
                body: JSON.stringify({ query: aiQuery }),
            });
            const data = await res.json();
            setAiSuggestions(data.suggestions ?? []);
        } finally {
            setAiLoading(false);
        }
    };

    const fetchAllFiltered = async (): Promise<Scholarship[]> => {
        const params = new URLSearchParams();

        if (q) {
            params.set('q', q);
        }

        const res = await fetch(`/scholarships/export?${params.toString()}`, {
            headers: { Accept: 'application/json' },
        });

        return (await res.json()) as Scholarship[];
    };

    const exportPdf = async () => {
        const rows = await fetchAllFiltered();
        const doc = new jsPDF();
        doc.setFontSize(14);
        doc.text('Scholarships', 14, 15);
        autoTable(doc, {
            startY: 20,
            head: [['Name', 'Country', 'Level', 'Deadline', 'Status']],
            body: rows.map((s) => [
                s.name,
                s.country ?? '—',
                s.level,
                s.deadline_date ?? s.deadline_text ?? '—',
                s.is_active ? 'Active' : 'Inactive',
            ]),
            styles: { fontSize: 8 },
        });
        doc.save('scholarships.pdf');
    };

    const exportExcel = async () => {
        const rows = await fetchAllFiltered();
        const sheet = XLSX.utils.json_to_sheet(
            rows.map((s) => ({
                Name: s.name,
                Country: s.country ?? '',
                Level: s.level,
                Deadline: s.deadline_date ?? s.deadline_text ?? '',
                Tags: (s.tags ?? []).join(', '),
                Status: s.is_active ? 'Active' : 'Inactive',
            })),
        );
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, sheet, 'Scholarships');
        XLSX.writeFile(workbook, 'scholarships.xlsx');
    };

    return (
        <>
            <Head title="Scholarships" />
            <div className="flex h-full flex-1 flex-col gap-4 p-4">
                <Card>
                    <CardHeader>
                        <CardTitle className="text-base">AI Suggest</CardTitle>
                        <p className="text-sm text-muted-foreground">
                            Advisory only — review before sharing with a
                            student.
                        </p>
                    </CardHeader>
                    <CardContent className="flex flex-col gap-2">
                        <div className="flex gap-2">
                            <Input
                                placeholder="e.g. Fully funded scholarships for a business master's in the UK"
                                value={aiQuery}
                                onChange={(e) => setAiQuery(e.target.value)}
                            />
                            <Button
                                onClick={runAiSuggest}
                                disabled={aiLoading || !aiQuery.trim()}
                            >
                                {aiLoading ? 'Thinking…' : 'Suggest'}
                            </Button>
                        </div>
                        {aiSuggestions && (
                            <div className="grid gap-2">
                                {aiSuggestions.map((s) => {
                                    const scholarship = scholarships.data.find(
                                        (sch) => sch.id === s.id,
                                    );

                                    return (
                                        <div
                                            key={s.id}
                                            className="rounded-md border p-2 text-sm"
                                        >
                                            <span className="font-medium">
                                                {scholarship?.name ??
                                                    `Scholarship #${s.id}`}
                                            </span>{' '}
                                            — {s.reason}
                                        </div>
                                    );
                                })}
                                {aiSuggestions.length === 0 && (
                                    <p className="text-sm text-muted-foreground">
                                        No suggestions came back.
                                    </p>
                                )}
                            </div>
                        )}
                    </CardContent>
                </Card>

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
                                <Button>Add Scholarship</Button>
                            </DialogTrigger>
                            <DialogContent>
                                <DialogHeader>
                                    <DialogTitle>Add Scholarship</DialogTitle>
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
                                            <Label>Level</Label>
                                            <Select
                                                value={form.data.level}
                                                onValueChange={(v) =>
                                                    form.setData('level', v)
                                                }
                                            >
                                                <SelectTrigger>
                                                    <SelectValue />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    {levels.map((l) => (
                                                        <SelectItem
                                                            key={l}
                                                            value={l}
                                                        >
                                                            {l}
                                                        </SelectItem>
                                                    ))}
                                                </SelectContent>
                                            </Select>
                                        </div>
                                    </div>
                                    <div>
                                        <Label>Deadline</Label>
                                        <Input
                                            placeholder='A date, or free text like "October, Annual"'
                                            value={form.data.deadline_text}
                                            onChange={(e) =>
                                                form.setData(
                                                    'deadline_text',
                                                    e.target.value,
                                                )
                                            }
                                        />
                                    </div>
                                    <div>
                                        <Label>Tags (comma-separated)</Label>
                                        <Input
                                            value={form.data.tags}
                                            onChange={(e) =>
                                                form.setData(
                                                    'tags',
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
                                <TableHead>Level</TableHead>
                                <TableHead>Deadline</TableHead>
                                <TableHead>Status</TableHead>
                                <TableHead className="w-[60px]">
                                    Actions
                                </TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {scholarships.data.map((s) => (
                                <TableRow key={s.id}>
                                    <TableCell className="font-medium">
                                        {s.name}
                                    </TableCell>
                                    <TableCell>{s.country ?? '—'}</TableCell>
                                    <TableCell>{s.level}</TableCell>
                                    <TableCell>
                                        {s.deadline_date ??
                                            s.deadline_text ??
                                            '—'}
                                    </TableCell>
                                    <TableCell>
                                        <Badge
                                            variant={
                                                s.is_active
                                                    ? 'default'
                                                    : 'outline'
                                            }
                                        >
                                            {s.is_active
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
                                                    onClick={() => openEdit(s)}
                                                >
                                                    Edit
                                                </DropdownMenuItem>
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
                            {scholarships.data.length === 0 && (
                                <TableRow>
                                    <TableCell
                                        colSpan={6}
                                        className="text-center text-muted-foreground"
                                    >
                                        No scholarships yet.
                                    </TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </div>

                <PaginationBar links={scholarships.links} />

                <Dialog
                    open={!!editing}
                    onOpenChange={(v) => !v && setEditing(null)}
                >
                    <DialogContent>
                        <DialogHeader>
                            <DialogTitle>Edit Scholarship</DialogTitle>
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
                                    <Label>Level</Label>
                                    <Select
                                        value={editForm.data.level}
                                        onValueChange={(v) =>
                                            editForm.setData('level', v)
                                        }
                                    >
                                        <SelectTrigger>
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {levels.map((l) => (
                                                <SelectItem key={l} value={l}>
                                                    {l}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                            </div>
                            <div>
                                <Label>Deadline</Label>
                                <Input
                                    value={editForm.data.deadline_text}
                                    onChange={(e) =>
                                        editForm.setData(
                                            'deadline_text',
                                            e.target.value,
                                        )
                                    }
                                />
                            </div>
                            <div>
                                <Label>Tags (comma-separated)</Label>
                                <Input
                                    value={editForm.data.tags}
                                    onChange={(e) =>
                                        editForm.setData('tags', e.target.value)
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
                                        Country
                                    </div>
                                    <div>{viewing.country ?? '—'}</div>
                                </div>
                                <div>
                                    <div className="text-muted-foreground">
                                        Level
                                    </div>
                                    <div>{viewing.level}</div>
                                </div>
                                <div>
                                    <div className="text-muted-foreground">
                                        Deadline
                                    </div>
                                    <div>
                                        {viewing.deadline_date ??
                                            viewing.deadline_text ??
                                            '—'}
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
                                <div className="col-span-2">
                                    <div className="text-muted-foreground">
                                        Tags
                                    </div>
                                    <div>
                                        {(viewing.tags ?? []).join(', ') || '—'}
                                    </div>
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

ScholarshipsIndex.layout = {
    breadcrumbs: [
        { title: 'Dashboard', href: dashboard() },
        { title: 'Scholarships', href: '/scholarships' },
    ],
};

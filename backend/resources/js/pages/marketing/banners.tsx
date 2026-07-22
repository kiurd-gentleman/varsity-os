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
import { dashboard } from '@/routes';
import type { Paginated } from '@/types';

type Banner = {
    id: number;
    title: string;
    image_url: string | null;
    link_url: string | null;
    starts_at: string | null;
    ends_at: string | null;
    is_active: boolean;
    clicks: number;
};

type Props = { banners: Paginated<Banner>; filters: { q?: string } };

export default function Banners({ banners, filters }: Props) {
    const [open, setOpen] = useState(false);
    const [q, setQ] = useState(filters.q ?? '');
    const [editing, setEditing] = useState<Banner | null>(null);
    const [viewing, setViewing] = useState<Banner | null>(null);

    const form = useForm({
        title: '',
        image_url: '',
        link_url: '',
        starts_at: '',
        ends_at: '',
        is_active: true,
    });
    const editForm = useForm({
        title: '',
        image_url: '',
        link_url: '',
        starts_at: '',
        ends_at: '',
        is_active: true,
    });

    const submit = () =>
        form.post('/banners', {
            onSuccess: () => {
                setOpen(false);
                form.reset();
            },
        });

    const openEdit = (b: Banner) => {
        editForm.clearErrors();
        editForm.setData({
            title: b.title,
            image_url: b.image_url ?? '',
            link_url: b.link_url ?? '',
            starts_at: b.starts_at ? b.starts_at.slice(0, 16) : '',
            ends_at: b.ends_at ? b.ends_at.slice(0, 16) : '',
            is_active: b.is_active,
        });
        setEditing(b);
    };

    const submitEdit = () => {
        if (!editing) {
            return;
        }

        editForm.put(`/banners/${editing.id}`, {
            onSuccess: () => setEditing(null),
        });
    };

    const search = (value: string) => {
        setQ(value);
        router.get(
            '/banners',
            { q: value },
            { preserveState: true, replace: true },
        );
    };

    const fetchAllFiltered = async (): Promise<Banner[]> => {
        const params = new URLSearchParams();

        if (q) {
            params.set('q', q);
        }

        const res = await fetch(`/banners/export?${params.toString()}`, {
            headers: { Accept: 'application/json' },
        });

        return (await res.json()) as Banner[];
    };

    const exportPdf = async () => {
        const rows = await fetchAllFiltered();
        const doc = new jsPDF();
        doc.setFontSize(14);
        doc.text('Banners', 14, 15);
        autoTable(doc, {
            startY: 20,
            head: [['Title', 'Window', 'Clicks', 'Status']],
            body: rows.map((b) => [
                b.title,
                `${b.starts_at ? new Date(b.starts_at).toLocaleDateString() : '—'} – ${b.ends_at ? new Date(b.ends_at).toLocaleDateString() : '—'}`,
                String(b.clicks),
                b.is_active ? 'Active' : 'Inactive',
            ]),
            styles: { fontSize: 8 },
        });
        doc.save('banners.pdf');
    };

    const exportExcel = async () => {
        const rows = await fetchAllFiltered();
        const sheet = XLSX.utils.json_to_sheet(
            rows.map((b) => ({
                Title: b.title,
                'Link URL': b.link_url ?? '',
                Starts: b.starts_at ?? '',
                Ends: b.ends_at ?? '',
                Clicks: b.clicks,
                Status: b.is_active ? 'Active' : 'Inactive',
            })),
        );
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, sheet, 'Banners');
        XLSX.writeFile(workbook, 'banners.xlsx');
    };

    return (
        <>
            <Head title="Marketing — Banners" />
            <div className="flex h-full flex-1 flex-col gap-4 p-4">
                <div className="flex flex-wrap items-center gap-2">
                    <Input
                        placeholder="🔍 Search title…"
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
                                <Button>Add Banner</Button>
                            </DialogTrigger>
                            <DialogContent>
                                <DialogHeader>
                                    <DialogTitle>Add Banner</DialogTitle>
                                </DialogHeader>
                                <div className="grid gap-3">
                                    <div>
                                        <Label>Title</Label>
                                        <Input
                                            value={form.data.title}
                                            onChange={(e) =>
                                                form.setData(
                                                    'title',
                                                    e.target.value,
                                                )
                                            }
                                        />
                                        {form.errors.title && (
                                            <p className="text-sm text-destructive">
                                                {form.errors.title}
                                            </p>
                                        )}
                                    </div>
                                    <div>
                                        <Label>Image URL</Label>
                                        <Input
                                            value={form.data.image_url}
                                            onChange={(e) =>
                                                form.setData(
                                                    'image_url',
                                                    e.target.value,
                                                )
                                            }
                                        />
                                    </div>
                                    <div>
                                        <Label>Link URL</Label>
                                        <Input
                                            value={form.data.link_url}
                                            onChange={(e) =>
                                                form.setData(
                                                    'link_url',
                                                    e.target.value,
                                                )
                                            }
                                        />
                                    </div>
                                    <div className="grid grid-cols-2 gap-3">
                                        <div>
                                            <Label>Starts</Label>
                                            <Input
                                                type="datetime-local"
                                                value={form.data.starts_at}
                                                onChange={(e) =>
                                                    form.setData(
                                                        'starts_at',
                                                        e.target.value,
                                                    )
                                                }
                                            />
                                        </div>
                                        <div>
                                            <Label>Ends</Label>
                                            <Input
                                                type="datetime-local"
                                                value={form.data.ends_at}
                                                onChange={(e) =>
                                                    form.setData(
                                                        'ends_at',
                                                        e.target.value,
                                                    )
                                                }
                                            />
                                            {form.errors.ends_at && (
                                                <p className="text-sm text-destructive">
                                                    {form.errors.ends_at}
                                                </p>
                                            )}
                                        </div>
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
                                <TableHead>Title</TableHead>
                                <TableHead>Window</TableHead>
                                <TableHead>Clicks</TableHead>
                                <TableHead>Status</TableHead>
                                <TableHead className="w-[60px]">
                                    Actions
                                </TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {banners.data.map((b) => (
                                <TableRow key={b.id}>
                                    <TableCell className="font-medium">
                                        {b.title}
                                    </TableCell>
                                    <TableCell>
                                        {b.starts_at
                                            ? new Date(
                                                  b.starts_at,
                                              ).toLocaleDateString()
                                            : '—'}{' '}
                                        –{' '}
                                        {b.ends_at
                                            ? new Date(
                                                  b.ends_at,
                                              ).toLocaleDateString()
                                            : '—'}
                                    </TableCell>
                                    <TableCell>{b.clicks}</TableCell>
                                    <TableCell>
                                        <Badge
                                            variant={
                                                b.is_active
                                                    ? 'default'
                                                    : 'outline'
                                            }
                                        >
                                            {b.is_active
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
                            {banners.data.length === 0 && (
                                <TableRow>
                                    <TableCell
                                        colSpan={5}
                                        className="text-center text-muted-foreground"
                                    >
                                        No banners yet.
                                    </TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </div>

                <PaginationBar links={banners.links} />

                <Dialog
                    open={!!editing}
                    onOpenChange={(v) => !v && setEditing(null)}
                >
                    <DialogContent>
                        <DialogHeader>
                            <DialogTitle>Edit Banner</DialogTitle>
                        </DialogHeader>
                        <div className="grid gap-3">
                            <div>
                                <Label>Title</Label>
                                <Input
                                    value={editForm.data.title}
                                    onChange={(e) =>
                                        editForm.setData(
                                            'title',
                                            e.target.value,
                                        )
                                    }
                                />
                                {editForm.errors.title && (
                                    <p className="text-sm text-destructive">
                                        {editForm.errors.title}
                                    </p>
                                )}
                            </div>
                            <div>
                                <Label>Image URL</Label>
                                <Input
                                    value={editForm.data.image_url}
                                    onChange={(e) =>
                                        editForm.setData(
                                            'image_url',
                                            e.target.value,
                                        )
                                    }
                                />
                            </div>
                            <div>
                                <Label>Link URL</Label>
                                <Input
                                    value={editForm.data.link_url}
                                    onChange={(e) =>
                                        editForm.setData(
                                            'link_url',
                                            e.target.value,
                                        )
                                    }
                                />
                            </div>
                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <Label>Starts</Label>
                                    <Input
                                        type="datetime-local"
                                        value={editForm.data.starts_at}
                                        onChange={(e) =>
                                            editForm.setData(
                                                'starts_at',
                                                e.target.value,
                                            )
                                        }
                                    />
                                </div>
                                <div>
                                    <Label>Ends</Label>
                                    <Input
                                        type="datetime-local"
                                        value={editForm.data.ends_at}
                                        onChange={(e) =>
                                            editForm.setData(
                                                'ends_at',
                                                e.target.value,
                                            )
                                        }
                                    />
                                    {editForm.errors.ends_at && (
                                        <p className="text-sm text-destructive">
                                            {editForm.errors.ends_at}
                                        </p>
                                    )}
                                </div>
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
                            <DialogTitle>{viewing?.title}</DialogTitle>
                        </DialogHeader>
                        {viewing && (
                            <div className="grid grid-cols-2 gap-3 text-sm">
                                <div className="col-span-2">
                                    <div className="text-muted-foreground">
                                        Link URL
                                    </div>
                                    <div>{viewing.link_url ?? '—'}</div>
                                </div>
                                <div>
                                    <div className="text-muted-foreground">
                                        Starts
                                    </div>
                                    <div>
                                        {viewing.starts_at
                                            ? new Date(
                                                  viewing.starts_at,
                                              ).toLocaleString()
                                            : '—'}
                                    </div>
                                </div>
                                <div>
                                    <div className="text-muted-foreground">
                                        Ends
                                    </div>
                                    <div>
                                        {viewing.ends_at
                                            ? new Date(
                                                  viewing.ends_at,
                                              ).toLocaleString()
                                            : '—'}
                                    </div>
                                </div>
                                <div>
                                    <div className="text-muted-foreground">
                                        Clicks
                                    </div>
                                    <div>{viewing.clicks}</div>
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

Banners.layout = {
    breadcrumbs: [
        { title: 'Dashboard', href: dashboard() },
        { title: 'Marketing', href: '/banners' },
    ],
};

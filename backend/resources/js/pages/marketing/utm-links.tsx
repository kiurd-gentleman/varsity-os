import { Head, router, useForm } from '@inertiajs/react';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { MoreVertical } from 'lucide-react';
import { useState } from 'react';
import * as XLSX from 'xlsx';
import { PaginationBar } from '@/components/pagination-bar';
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

type Branch = { id: number; name: string };
type UtmLink = {
    id: number;
    name: string;
    base_url: string;
    utm_source: string;
    utm_medium: string;
    utm_campaign: string;
    utm_content: string | null;
    full_url: string;
    clicks: number;
    branch: Branch | null;
};

type Props = {
    utmLinks: Paginated<UtmLink>;
    filters: { q?: string };
    branches: Branch[];
};

export default function UtmLinks({ utmLinks, filters, branches }: Props) {
    const [open, setOpen] = useState(false);
    const [q, setQ] = useState(filters.q ?? '');
    const [editing, setEditing] = useState<UtmLink | null>(null);
    const [viewing, setViewing] = useState<UtmLink | null>(null);

    const form = useForm({
        name: '',
        base_url: '',
        utm_source: '',
        utm_medium: '',
        utm_campaign: '',
        utm_content: '',
        branch_id: '',
    });
    const editForm = useForm({
        name: '',
        base_url: '',
        utm_source: '',
        utm_medium: '',
        utm_campaign: '',
        utm_content: '',
        branch_id: '',
    });

    const submit = () =>
        form.post('/utm-links', {
            onSuccess: () => {
                setOpen(false);
                form.reset();
            },
        });

    const openEdit = (link: UtmLink) => {
        editForm.clearErrors();
        editForm.setData({
            name: link.name,
            base_url: link.base_url,
            utm_source: link.utm_source,
            utm_medium: link.utm_medium,
            utm_campaign: link.utm_campaign,
            utm_content: link.utm_content ?? '',
            branch_id: link.branch ? String(link.branch.id) : '',
        });
        setEditing(link);
    };

    const submitEdit = () => {
        if (!editing) {
            return;
        }

        editForm.put(`/utm-links/${editing.id}`, {
            onSuccess: () => setEditing(null),
        });
    };

    const search = (value: string) => {
        setQ(value);
        router.get(
            '/utm-links',
            { q: value },
            { preserveState: true, replace: true },
        );
    };

    const fetchAllFiltered = async (): Promise<UtmLink[]> => {
        const params = new URLSearchParams();

        if (q) {
            params.set('q', q);
        }

        const res = await fetch(`/utm-links/export?${params.toString()}`, {
            headers: { Accept: 'application/json' },
        });

        return (await res.json()) as UtmLink[];
    };

    const exportPdf = async () => {
        const rows = await fetchAllFiltered();
        const doc = new jsPDF();
        doc.setFontSize(14);
        doc.text('UTM Links', 14, 15);
        autoTable(doc, {
            startY: 20,
            head: [['Name', 'Full URL', 'Branch', 'Clicks']],
            body: rows.map((l) => [
                l.name,
                l.full_url,
                l.branch?.name ?? '—',
                String(l.clicks),
            ]),
            styles: { fontSize: 7 },
        });
        doc.save('utm-links.pdf');
    };

    const exportExcel = async () => {
        const rows = await fetchAllFiltered();
        const sheet = XLSX.utils.json_to_sheet(
            rows.map((l) => ({
                Name: l.name,
                'Full URL': l.full_url,
                Source: l.utm_source,
                Medium: l.utm_medium,
                Campaign: l.utm_campaign,
                Content: l.utm_content ?? '',
                Branch: l.branch?.name ?? '',
                Clicks: l.clicks,
            })),
        );
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, sheet, 'UTM Links');
        XLSX.writeFile(workbook, 'utm-links.xlsx');
    };

    return (
        <>
            <Head title="Marketing — UTM Links" />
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
                                <Button>Add UTM Link</Button>
                            </DialogTrigger>
                            <DialogContent>
                                <DialogHeader>
                                    <DialogTitle>Add UTM Link</DialogTitle>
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
                                        <Label>Base URL</Label>
                                        <Input
                                            value={form.data.base_url}
                                            onChange={(e) =>
                                                form.setData(
                                                    'base_url',
                                                    e.target.value,
                                                )
                                            }
                                        />
                                        {form.errors.base_url && (
                                            <p className="text-sm text-destructive">
                                                {form.errors.base_url}
                                            </p>
                                        )}
                                    </div>
                                    <div className="grid grid-cols-3 gap-3">
                                        <div>
                                            <Label>Source</Label>
                                            <Input
                                                value={form.data.utm_source}
                                                onChange={(e) =>
                                                    form.setData(
                                                        'utm_source',
                                                        e.target.value,
                                                    )
                                                }
                                            />
                                        </div>
                                        <div>
                                            <Label>Medium</Label>
                                            <Input
                                                value={form.data.utm_medium}
                                                onChange={(e) =>
                                                    form.setData(
                                                        'utm_medium',
                                                        e.target.value,
                                                    )
                                                }
                                            />
                                        </div>
                                        <div>
                                            <Label>Campaign</Label>
                                            <Input
                                                value={form.data.utm_campaign}
                                                onChange={(e) =>
                                                    form.setData(
                                                        'utm_campaign',
                                                        e.target.value,
                                                    )
                                                }
                                            />
                                        </div>
                                    </div>
                                    <div>
                                        <Label>Content</Label>
                                        <Input
                                            value={form.data.utm_content}
                                            onChange={(e) =>
                                                form.setData(
                                                    'utm_content',
                                                    e.target.value,
                                                )
                                            }
                                        />
                                    </div>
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
                                <TableHead>Full URL</TableHead>
                                <TableHead>Branch</TableHead>
                                <TableHead>Clicks</TableHead>
                                <TableHead className="w-[60px]">
                                    Actions
                                </TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {utmLinks.data.map((link) => (
                                <TableRow key={link.id}>
                                    <TableCell className="font-medium">
                                        {link.name}
                                    </TableCell>
                                    <TableCell className="max-w-md truncate">
                                        <a
                                            href={link.full_url}
                                            target="_blank"
                                            rel="noreferrer"
                                            className="text-primary underline-offset-4 hover:underline"
                                        >
                                            {link.full_url}
                                        </a>
                                    </TableCell>
                                    <TableCell>
                                        {link.branch?.name ?? '—'}
                                    </TableCell>
                                    <TableCell>{link.clicks}</TableCell>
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
                                                    onClick={() =>
                                                        openEdit(link)
                                                    }
                                                >
                                                    Edit
                                                </DropdownMenuItem>
                                                <DropdownMenuItem
                                                    onClick={() =>
                                                        setViewing(link)
                                                    }
                                                >
                                                    View
                                                </DropdownMenuItem>
                                            </DropdownMenuContent>
                                        </DropdownMenu>
                                    </TableCell>
                                </TableRow>
                            ))}
                            {utmLinks.data.length === 0 && (
                                <TableRow>
                                    <TableCell
                                        colSpan={5}
                                        className="text-center text-muted-foreground"
                                    >
                                        No UTM links yet.
                                    </TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </div>

                <PaginationBar links={utmLinks.links} />

                <Dialog
                    open={!!editing}
                    onOpenChange={(v) => !v && setEditing(null)}
                >
                    <DialogContent>
                        <DialogHeader>
                            <DialogTitle>Edit UTM Link</DialogTitle>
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
                                <Label>Base URL</Label>
                                <Input
                                    value={editForm.data.base_url}
                                    onChange={(e) =>
                                        editForm.setData(
                                            'base_url',
                                            e.target.value,
                                        )
                                    }
                                />
                                {editForm.errors.base_url && (
                                    <p className="text-sm text-destructive">
                                        {editForm.errors.base_url}
                                    </p>
                                )}
                            </div>
                            <div className="grid grid-cols-3 gap-3">
                                <div>
                                    <Label>Source</Label>
                                    <Input
                                        value={editForm.data.utm_source}
                                        onChange={(e) =>
                                            editForm.setData(
                                                'utm_source',
                                                e.target.value,
                                            )
                                        }
                                    />
                                </div>
                                <div>
                                    <Label>Medium</Label>
                                    <Input
                                        value={editForm.data.utm_medium}
                                        onChange={(e) =>
                                            editForm.setData(
                                                'utm_medium',
                                                e.target.value,
                                            )
                                        }
                                    />
                                </div>
                                <div>
                                    <Label>Campaign</Label>
                                    <Input
                                        value={editForm.data.utm_campaign}
                                        onChange={(e) =>
                                            editForm.setData(
                                                'utm_campaign',
                                                e.target.value,
                                            )
                                        }
                                    />
                                </div>
                            </div>
                            <div>
                                <Label>Content</Label>
                                <Input
                                    value={editForm.data.utm_content}
                                    onChange={(e) =>
                                        editForm.setData(
                                            'utm_content',
                                            e.target.value,
                                        )
                                    }
                                />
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
                                <div className="col-span-2">
                                    <div className="text-muted-foreground">
                                        Full URL
                                    </div>
                                    <div className="break-all">
                                        {viewing.full_url}
                                    </div>
                                </div>
                                <div>
                                    <div className="text-muted-foreground">
                                        Source / Medium
                                    </div>
                                    <div>
                                        {viewing.utm_source} /{' '}
                                        {viewing.utm_medium}
                                    </div>
                                </div>
                                <div>
                                    <div className="text-muted-foreground">
                                        Campaign
                                    </div>
                                    <div>{viewing.utm_campaign}</div>
                                </div>
                                <div>
                                    <div className="text-muted-foreground">
                                        Branch
                                    </div>
                                    <div>{viewing.branch?.name ?? '—'}</div>
                                </div>
                                <div>
                                    <div className="text-muted-foreground">
                                        Clicks
                                    </div>
                                    <div>{viewing.clicks}</div>
                                </div>
                            </div>
                        )}
                    </DialogContent>
                </Dialog>
            </div>
        </>
    );
}

UtmLinks.layout = {
    breadcrumbs: [
        { title: 'Dashboard', href: dashboard() },
        { title: 'Marketing', href: '/utm-links' },
    ],
};

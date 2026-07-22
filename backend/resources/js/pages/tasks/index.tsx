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

type TaskUser = { id: number; name: string };
type Task = {
    id: number;
    title: string;
    description: string | null;
    due_at: string | null;
    priority: 'low' | 'med' | 'high';
    status: 'open' | 'done' | 'cancelled';
    assignee: TaskUser | null;
};

type Props = {
    tasks: Paginated<Task>;
    filters: { status?: string; q?: string };
    assignableUsers: TaskUser[];
    requiresBranch: boolean;
    branches: TaskUser[];
};

const PRIORITY_VARIANT = {
    low: 'outline',
    med: 'secondary',
    high: 'destructive',
} as const;

export default function TasksIndex({
    tasks,
    filters,
    assignableUsers,
    requiresBranch,
    branches,
}: Props) {
    const [open, setOpen] = useState(false);
    const [q, setQ] = useState(filters.q ?? '');
    const [editing, setEditing] = useState<Task | null>(null);
    const [viewing, setViewing] = useState<Task | null>(null);

    const form = useForm({
        title: '',
        description: '',
        assignee_id: '',
        due_at: '',
        priority: 'med',
        branch_id: '',
    });
    const editForm = useForm({
        title: '',
        description: '',
        assignee_id: '',
        due_at: '',
        priority: 'med',
        status: 'open',
        branch_id: '',
    });

    const submit = () =>
        form.post('/tasks', {
            onSuccess: () => {
                setOpen(false);
                form.reset();
            },
        });

    const openEdit = (task: Task) => {
        editForm.clearErrors();
        editForm.setData({
            title: task.title,
            description: task.description ?? '',
            assignee_id: task.assignee ? String(task.assignee.id) : '',
            due_at: task.due_at ? task.due_at.slice(0, 16) : '',
            priority: task.priority,
            status: task.status,
            branch_id: '',
        });
        setEditing(task);
    };

    const submitEdit = () => {
        if (!editing) {
            return;
        }

        editForm.put(`/tasks/${editing.id}`, {
            onSuccess: () => setEditing(null),
        });
    };

    const setStatus = (task: Task, status: string) =>
        router.patch(`/tasks/${task.id}`, { status });

    const search = (value: string) => {
        setQ(value);
        router.get(
            '/tasks',
            { ...filters, q: value },
            { preserveState: true, replace: true },
        );
    };

    const filterByStatus = (status: string) =>
        router.get(
            '/tasks',
            { ...filters, status: status === 'all' ? undefined : status },
            { preserveState: true, replace: true },
        );

    const fetchAllFiltered = async (): Promise<Task[]> => {
        const params = new URLSearchParams();

        if (filters.status) {
            params.set('status', filters.status);
        }

        if (q) {
            params.set('q', q);
        }

        const res = await fetch(`/tasks/export?${params.toString()}`, {
            headers: { Accept: 'application/json' },
        });

        return (await res.json()) as Task[];
    };

    const exportPdf = async () => {
        const rows = await fetchAllFiltered();
        const doc = new jsPDF();
        doc.setFontSize(14);
        doc.text('Tasks', 14, 15);
        autoTable(doc, {
            startY: 20,
            head: [['Title', 'Due', 'Priority', 'Assignee', 'Status']],
            body: rows.map((t) => [
                t.title,
                t.due_at ? new Date(t.due_at).toLocaleString() : '—',
                t.priority,
                t.assignee?.name ?? '—',
                t.status,
            ]),
            styles: { fontSize: 8 },
        });
        doc.save('tasks.pdf');
    };

    const exportExcel = async () => {
        const rows = await fetchAllFiltered();
        const sheet = XLSX.utils.json_to_sheet(
            rows.map((t) => ({
                Title: t.title,
                Description: t.description ?? '',
                Due: t.due_at ?? '',
                Priority: t.priority,
                Assignee: t.assignee?.name ?? '',
                Status: t.status,
            })),
        );
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, sheet, 'Tasks');
        XLSX.writeFile(workbook, 'tasks.xlsx');
    };

    return (
        <>
            <Head title="Tasks" />
            <div className="flex h-full flex-1 flex-col gap-4 p-4">
                <div className="flex flex-wrap items-center gap-2">
                    <Input
                        placeholder="🔍 Search title, description…"
                        value={q}
                        onChange={(e) => search(e.target.value)}
                        className="max-w-xs"
                    />
                    <Select
                        value={filters.status ?? 'all'}
                        onValueChange={filterByStatus}
                    >
                        <SelectTrigger className="w-[180px]">
                            <SelectValue placeholder="All statuses" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">All statuses</SelectItem>
                            <SelectItem value="open">Open</SelectItem>
                            <SelectItem value="done">Done</SelectItem>
                            <SelectItem value="cancelled">Cancelled</SelectItem>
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
                                <Button>Add Task</Button>
                            </DialogTrigger>
                            <DialogContent>
                                <DialogHeader>
                                    <DialogTitle>Add Task</DialogTitle>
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
                                    <div>
                                        <Label>Assignee</Label>
                                        <Select
                                            value={form.data.assignee_id}
                                            onValueChange={(v) =>
                                                form.setData('assignee_id', v)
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
                                    <div>
                                        <Label>Due</Label>
                                        <Input
                                            type="datetime-local"
                                            value={form.data.due_at}
                                            onChange={(e) =>
                                                form.setData(
                                                    'due_at',
                                                    e.target.value,
                                                )
                                            }
                                        />
                                    </div>
                                    <div>
                                        <Label>Priority</Label>
                                        <Select
                                            value={form.data.priority}
                                            onValueChange={(v) =>
                                                form.setData('priority', v)
                                            }
                                        >
                                            <SelectTrigger>
                                                <SelectValue />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="low">
                                                    Low
                                                </SelectItem>
                                                <SelectItem value="med">
                                                    Medium
                                                </SelectItem>
                                                <SelectItem value="high">
                                                    High
                                                </SelectItem>
                                            </SelectContent>
                                        </Select>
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
                                <TableHead>Title</TableHead>
                                <TableHead>Due</TableHead>
                                <TableHead>Priority</TableHead>
                                <TableHead>Assignee</TableHead>
                                <TableHead>Status</TableHead>
                                <TableHead className="w-[60px]">
                                    Actions
                                </TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {tasks.data.map((task) => (
                                <TableRow key={task.id}>
                                    <TableCell className="font-medium">
                                        {task.title}
                                    </TableCell>
                                    <TableCell>
                                        {task.due_at
                                            ? new Date(
                                                  task.due_at,
                                              ).toLocaleString()
                                            : '—'}
                                    </TableCell>
                                    <TableCell>
                                        <Badge
                                            variant={
                                                PRIORITY_VARIANT[task.priority]
                                            }
                                        >
                                            {task.priority}
                                        </Badge>
                                    </TableCell>
                                    <TableCell>
                                        {task.assignee?.name ?? '—'}
                                    </TableCell>
                                    <TableCell>
                                        <Select
                                            value={task.status}
                                            onValueChange={(v) =>
                                                setStatus(task, v)
                                            }
                                        >
                                            <SelectTrigger className="h-7 w-[130px] border-none shadow-none">
                                                <SelectValue />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="open">
                                                    Open
                                                </SelectItem>
                                                <SelectItem value="done">
                                                    Done
                                                </SelectItem>
                                                <SelectItem value="cancelled">
                                                    Cancelled
                                                </SelectItem>
                                            </SelectContent>
                                        </Select>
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
                                                    onClick={() =>
                                                        openEdit(task)
                                                    }
                                                >
                                                    Edit
                                                </DropdownMenuItem>
                                                <DropdownMenuItem
                                                    onClick={() =>
                                                        setViewing(task)
                                                    }
                                                >
                                                    View
                                                </DropdownMenuItem>
                                            </DropdownMenuContent>
                                        </DropdownMenu>
                                    </TableCell>
                                </TableRow>
                            ))}
                            {tasks.data.length === 0 && (
                                <TableRow>
                                    <TableCell
                                        colSpan={6}
                                        className="text-center text-muted-foreground"
                                    >
                                        No tasks yet.
                                    </TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </div>

                <PaginationBar links={tasks.links} />

                <Dialog
                    open={!!editing}
                    onOpenChange={(v) => !v && setEditing(null)}
                >
                    <DialogContent>
                        <DialogHeader>
                            <DialogTitle>Edit Task</DialogTitle>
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
                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <Label>Assignee</Label>
                                    <Select
                                        value={editForm.data.assignee_id}
                                        onValueChange={(v) =>
                                            editForm.setData('assignee_id', v)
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
                                <div>
                                    <Label>Due</Label>
                                    <Input
                                        type="datetime-local"
                                        value={editForm.data.due_at}
                                        onChange={(e) =>
                                            editForm.setData(
                                                'due_at',
                                                e.target.value,
                                            )
                                        }
                                    />
                                </div>
                            </div>
                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <Label>Priority</Label>
                                    <Select
                                        value={editForm.data.priority}
                                        onValueChange={(v) =>
                                            editForm.setData('priority', v)
                                        }
                                    >
                                        <SelectTrigger>
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="low">
                                                Low
                                            </SelectItem>
                                            <SelectItem value="med">
                                                Medium
                                            </SelectItem>
                                            <SelectItem value="high">
                                                High
                                            </SelectItem>
                                        </SelectContent>
                                    </Select>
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
                                            <SelectItem value="open">
                                                Open
                                            </SelectItem>
                                            <SelectItem value="done">
                                                Done
                                            </SelectItem>
                                            <SelectItem value="cancelled">
                                                Cancelled
                                            </SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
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
                                        Description
                                    </div>
                                    <div>{viewing.description ?? '—'}</div>
                                </div>
                                <div>
                                    <div className="text-muted-foreground">
                                        Due
                                    </div>
                                    <div>
                                        {viewing.due_at
                                            ? new Date(
                                                  viewing.due_at,
                                              ).toLocaleString()
                                            : '—'}
                                    </div>
                                </div>
                                <div>
                                    <div className="text-muted-foreground">
                                        Priority
                                    </div>
                                    <Badge
                                        variant={
                                            PRIORITY_VARIANT[viewing.priority]
                                        }
                                    >
                                        {viewing.priority}
                                    </Badge>
                                </div>
                                <div>
                                    <div className="text-muted-foreground">
                                        Assignee
                                    </div>
                                    <div>{viewing.assignee?.name ?? '—'}</div>
                                </div>
                                <div>
                                    <div className="text-muted-foreground">
                                        Status
                                    </div>
                                    <div>{viewing.status}</div>
                                </div>
                            </div>
                        )}
                    </DialogContent>
                </Dialog>
            </div>
        </>
    );
}

TasksIndex.layout = {
    breadcrumbs: [
        { title: 'Dashboard', href: dashboard() },
        { title: 'Tasks', href: '/tasks' },
    ],
};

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
import { dashboard } from '@/routes';
import type { Paginated } from '@/types';

type Course = {
    id: number;
    name: string;
    degree_level: string;
    subject: string | null;
    tuition: string | null;
    ielts_min: string | null;
    intake: string | null;
    deadline: string | null;
    is_active: boolean;
    university: { id: number; name: string; country: string };
};

type Props = {
    courses: Paginated<Course>;
    filters: {
        q?: string;
        country?: string;
        subject?: string;
        max_budget?: string;
        max_ielts?: string;
    };
    countries: string[];
    universities: { id: number; name: string }[];
    degreeLevels: string[];
};

type AiSuggestion = { id: number; reason: string };

const emptyCourseForm = {
    university_id: '',
    name: '',
    degree_level: 'UG',
    subject: '',
    tuition: '',
    ielts_min: '',
    intake: '',
    deadline: '',
    is_active: true,
};

export default function CourseFinderIndex({
    courses,
    filters,
    countries,
    universities,
    degreeLevels,
}: Props) {
    const [open, setOpen] = useState(false);
    const [q, setQ] = useState(filters.q ?? '');
    const [editing, setEditing] = useState<Course | null>(null);
    const [viewing, setViewing] = useState<Course | null>(null);

    const form = useForm(emptyCourseForm);
    const editForm = useForm(emptyCourseForm);

    const [aiQuery, setAiQuery] = useState('');
    const [aiSuggestions, setAiSuggestions] = useState<AiSuggestion[] | null>(
        null,
    );
    const [aiLoading, setAiLoading] = useState(false);

    const submit = () =>
        form.post('/courses', {
            onSuccess: () => {
                setOpen(false);
                form.reset();
            },
        });

    const openEdit = (course: Course) => {
        editForm.clearErrors();
        editForm.setData({
            university_id: String(course.university.id),
            name: course.name,
            degree_level: course.degree_level,
            subject: course.subject ?? '',
            tuition: course.tuition ?? '',
            ielts_min: course.ielts_min ?? '',
            intake: course.intake ?? '',
            deadline: course.deadline ?? '',
            is_active: course.is_active,
        });
        setEditing(course);
    };

    const submitEdit = () => {
        if (!editing) {
            return;
        }

        editForm.put(`/courses/${editing.id}`, {
            onSuccess: () => setEditing(null),
        });
    };

    const applyFilter = (patch: Record<string, string | undefined>) =>
        router.get(
            '/courses',
            { ...filters, ...patch },
            { preserveState: true, replace: true },
        );

    const search = (value: string) => {
        setQ(value);
        applyFilter({ q: value || undefined });
    };

    // Server-side AI proxy (Api\AiSearchController) — the API key never
    // reaches the browser; this just sends the free-text query.
    const runAiSuggest = async () => {
        if (!aiQuery.trim()) {
            return;
        }

        setAiLoading(true);

        try {
            const xsrf = decodeURIComponent(
                document.cookie.match(/XSRF-TOKEN=([^;]+)/)?.[1] ?? '',
            );
            const res = await fetch('/api/ai/course-search', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Accept: 'application/json',
                    'X-XSRF-TOKEN': xsrf,
                },
                credentials: 'include',
                body: JSON.stringify({
                    query: aiQuery,
                    country: filters.country,
                    budget: filters.max_budget,
                }),
            });
            const data = await res.json();
            setAiSuggestions(data.suggestions ?? []);
        } finally {
            setAiLoading(false);
        }
    };

    const fetchAllFiltered = async (): Promise<Course[]> => {
        const params = new URLSearchParams();
        Object.entries(filters).forEach(([k, v]) => v && params.set(k, v));
        const res = await fetch(`/courses/export?${params.toString()}`, {
            headers: { Accept: 'application/json' },
        });

        return (await res.json()) as Course[];
    };

    const exportPdf = async () => {
        const rows = await fetchAllFiltered();
        const doc = new jsPDF();
        doc.setFontSize(14);
        doc.text('Courses', 14, 15);
        autoTable(doc, {
            startY: 20,
            head: [['Course', 'University', 'Level', 'Tuition', 'IELTS']],
            body: rows.map((c) => [
                c.name,
                c.university.name,
                c.degree_level,
                c.tuition ?? '—',
                c.ielts_min ?? '—',
            ]),
            styles: { fontSize: 8 },
        });
        doc.save('courses.pdf');
    };

    const exportExcel = async () => {
        const rows = await fetchAllFiltered();
        const sheet = XLSX.utils.json_to_sheet(
            rows.map((c) => ({
                Course: c.name,
                University: c.university.name,
                Country: c.university.country,
                Level: c.degree_level,
                Subject: c.subject ?? '',
                Tuition: c.tuition ?? '',
                IELTS: c.ielts_min ?? '',
                Intake: c.intake ?? '',
                Deadline: c.deadline ?? '',
                Status: c.is_active ? 'Active' : 'Inactive',
            })),
        );
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, sheet, 'Courses');
        XLSX.writeFile(workbook, 'courses.xlsx');
    };

    return (
        <>
            <Head title="Course Finder" />
            <div className="flex h-full flex-1 flex-col gap-4 p-4">
                <Card>
                    <CardHeader>
                        <CardTitle className="text-base">AI Suggest</CardTitle>
                        <p className="text-sm text-muted-foreground">
                            Advisory only — review before adding anything to a
                            student&apos;s shortlist.
                        </p>
                    </CardHeader>
                    <CardContent className="flex flex-col gap-2">
                        <div className="flex gap-2">
                            <Input
                                placeholder="e.g. Affordable computer science masters in Canada with low IELTS requirement"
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
                                    const course = courses.data.find(
                                        (c) => c.id === s.id,
                                    );

                                    return (
                                        <div
                                            key={s.id}
                                            className="rounded-md border p-2 text-sm"
                                        >
                                            <span className="font-medium">
                                                {course?.name ??
                                                    `Course #${s.id}`}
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
                        placeholder="🔍 Search course name…"
                        value={q}
                        onChange={(e) => search(e.target.value)}
                        className="max-w-[200px]"
                    />
                    <Select
                        value={filters.country ?? 'all'}
                        onValueChange={(v) =>
                            applyFilter({
                                country: v === 'all' ? undefined : v,
                            })
                        }
                    >
                        <SelectTrigger className="w-[180px]">
                            <SelectValue placeholder="All countries" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">All countries</SelectItem>
                            {countries.map((c) => (
                                <SelectItem key={c} value={c}>
                                    {c}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                    <Input
                        placeholder="Subject"
                        className="max-w-[180px]"
                        defaultValue={filters.subject}
                        onBlur={(e) =>
                            applyFilter({
                                subject: e.target.value || undefined,
                            })
                        }
                    />
                    <Input
                        placeholder="Max budget"
                        type="number"
                        className="max-w-[140px]"
                        defaultValue={filters.max_budget}
                        onBlur={(e) =>
                            applyFilter({
                                max_budget: e.target.value || undefined,
                            })
                        }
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
                                <Button>Add Course</Button>
                            </DialogTrigger>
                            <DialogContent>
                                <DialogHeader>
                                    <DialogTitle>Add Course</DialogTitle>
                                </DialogHeader>
                                <div className="grid gap-3">
                                    <div>
                                        <Label>University</Label>
                                        <Select
                                            value={form.data.university_id}
                                            onValueChange={(v) =>
                                                form.setData('university_id', v)
                                            }
                                        >
                                            <SelectTrigger>
                                                <SelectValue placeholder="Select university" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                {universities.map((u) => (
                                                    <SelectItem
                                                        key={u.id}
                                                        value={String(u.id)}
                                                    >
                                                        {u.name}
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                        {form.errors.university_id && (
                                            <p className="text-sm text-destructive">
                                                {form.errors.university_id}
                                            </p>
                                        )}
                                    </div>
                                    <div>
                                        <Label>Course Name</Label>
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
                                        <Label>Degree Level</Label>
                                        <Select
                                            value={form.data.degree_level}
                                            onValueChange={(v) =>
                                                form.setData('degree_level', v)
                                            }
                                        >
                                            <SelectTrigger>
                                                <SelectValue />
                                            </SelectTrigger>
                                            <SelectContent>
                                                {degreeLevels.map((d) => (
                                                    <SelectItem
                                                        key={d}
                                                        value={d}
                                                    >
                                                        {d}
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                    </div>
                                    <div className="grid grid-cols-2 gap-3">
                                        <div>
                                            <Label>Tuition</Label>
                                            <Input
                                                type="number"
                                                value={form.data.tuition}
                                                onChange={(e) =>
                                                    form.setData(
                                                        'tuition',
                                                        e.target.value,
                                                    )
                                                }
                                            />
                                        </div>
                                        <div>
                                            <Label>IELTS Min</Label>
                                            <Input
                                                type="number"
                                                step="0.5"
                                                value={form.data.ielts_min}
                                                onChange={(e) =>
                                                    form.setData(
                                                        'ielts_min',
                                                        e.target.value,
                                                    )
                                                }
                                            />
                                        </div>
                                    </div>
                                    <div className="grid grid-cols-2 gap-3">
                                        <div>
                                            <Label>Intake</Label>
                                            <Input
                                                value={form.data.intake}
                                                onChange={(e) =>
                                                    form.setData(
                                                        'intake',
                                                        e.target.value,
                                                    )
                                                }
                                            />
                                        </div>
                                        <div>
                                            <Label>Deadline</Label>
                                            <Input
                                                type="date"
                                                value={form.data.deadline}
                                                onChange={(e) =>
                                                    form.setData(
                                                        'deadline',
                                                        e.target.value,
                                                    )
                                                }
                                            />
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

                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {courses.data.map((course) => (
                        <Card key={course.id}>
                            <CardHeader className="flex flex-row items-start justify-between gap-2 space-y-0">
                                <div>
                                    <CardTitle className="text-base">
                                        {course.name}
                                    </CardTitle>
                                    <p className="text-sm text-muted-foreground">
                                        {course.university.name} ·{' '}
                                        {course.university.country}
                                    </p>
                                </div>
                                <DropdownMenu>
                                    <DropdownMenuTrigger asChild>
                                        <Button
                                            variant="ghost"
                                            size="icon"
                                            className="h-8 w-8 shrink-0"
                                        >
                                            <MoreVertical className="h-4 w-4" />
                                        </Button>
                                    </DropdownMenuTrigger>
                                    <DropdownMenuContent align="end">
                                        <DropdownMenuItem
                                            onClick={() => openEdit(course)}
                                        >
                                            Edit
                                        </DropdownMenuItem>
                                        <DropdownMenuItem
                                            onClick={() => setViewing(course)}
                                        >
                                            View
                                        </DropdownMenuItem>
                                    </DropdownMenuContent>
                                </DropdownMenu>
                            </CardHeader>
                            <CardContent className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
                                <span>{course.degree_level}</span>
                                {course.subject && (
                                    <span>{course.subject}</span>
                                )}
                                {course.tuition && (
                                    <span>Tuition: {course.tuition}</span>
                                )}
                                {course.ielts_min && (
                                    <span>IELTS ≥ {course.ielts_min}</span>
                                )}
                                {course.intake && (
                                    <span>Intake: {course.intake}</span>
                                )}
                            </CardContent>
                        </Card>
                    ))}
                    {courses.data.length === 0 && (
                        <p className="text-sm text-muted-foreground">
                            No courses match these filters yet.
                        </p>
                    )}
                </div>

                <PaginationBar links={courses.links} />

                <Dialog
                    open={!!editing}
                    onOpenChange={(v) => !v && setEditing(null)}
                >
                    <DialogContent>
                        <DialogHeader>
                            <DialogTitle>Edit Course</DialogTitle>
                        </DialogHeader>
                        <div className="grid gap-3">
                            <div>
                                <Label>University</Label>
                                <Select
                                    value={editForm.data.university_id}
                                    onValueChange={(v) =>
                                        editForm.setData('university_id', v)
                                    }
                                >
                                    <SelectTrigger>
                                        <SelectValue placeholder="Select university" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {universities.map((u) => (
                                            <SelectItem
                                                key={u.id}
                                                value={String(u.id)}
                                            >
                                                {u.name}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                                {editForm.errors.university_id && (
                                    <p className="text-sm text-destructive">
                                        {editForm.errors.university_id}
                                    </p>
                                )}
                            </div>
                            <div>
                                <Label>Course Name</Label>
                                <Input
                                    value={editForm.data.name}
                                    onChange={(e) =>
                                        editForm.setData('name', e.target.value)
                                    }
                                />
                            </div>
                            <div>
                                <Label>Degree Level</Label>
                                <Select
                                    value={editForm.data.degree_level}
                                    onValueChange={(v) =>
                                        editForm.setData('degree_level', v)
                                    }
                                >
                                    <SelectTrigger>
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {degreeLevels.map((d) => (
                                            <SelectItem key={d} value={d}>
                                                {d}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <Label>Tuition</Label>
                                    <Input
                                        type="number"
                                        value={editForm.data.tuition}
                                        onChange={(e) =>
                                            editForm.setData(
                                                'tuition',
                                                e.target.value,
                                            )
                                        }
                                    />
                                </div>
                                <div>
                                    <Label>IELTS Min</Label>
                                    <Input
                                        type="number"
                                        step="0.5"
                                        value={editForm.data.ielts_min}
                                        onChange={(e) =>
                                            editForm.setData(
                                                'ielts_min',
                                                e.target.value,
                                            )
                                        }
                                    />
                                </div>
                            </div>
                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <Label>Intake</Label>
                                    <Input
                                        value={editForm.data.intake}
                                        onChange={(e) =>
                                            editForm.setData(
                                                'intake',
                                                e.target.value,
                                            )
                                        }
                                    />
                                </div>
                                <div>
                                    <Label>Deadline</Label>
                                    <Input
                                        type="date"
                                        value={editForm.data.deadline}
                                        onChange={(e) =>
                                            editForm.setData(
                                                'deadline',
                                                e.target.value,
                                            )
                                        }
                                    />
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
                            <DialogTitle>{viewing?.name}</DialogTitle>
                        </DialogHeader>
                        {viewing && (
                            <div className="grid grid-cols-2 gap-3 text-sm">
                                <div>
                                    <div className="text-muted-foreground">
                                        University
                                    </div>
                                    <div>
                                        {viewing.university.name} (
                                        {viewing.university.country})
                                    </div>
                                </div>
                                <div>
                                    <div className="text-muted-foreground">
                                        Level
                                    </div>
                                    <div>{viewing.degree_level}</div>
                                </div>
                                <div>
                                    <div className="text-muted-foreground">
                                        Tuition
                                    </div>
                                    <div>{viewing.tuition ?? '—'}</div>
                                </div>
                                <div>
                                    <div className="text-muted-foreground">
                                        IELTS Min
                                    </div>
                                    <div>{viewing.ielts_min ?? '—'}</div>
                                </div>
                                <div>
                                    <div className="text-muted-foreground">
                                        Intake
                                    </div>
                                    <div>{viewing.intake ?? '—'}</div>
                                </div>
                                <div>
                                    <div className="text-muted-foreground">
                                        Deadline
                                    </div>
                                    <div>{viewing.deadline ?? '—'}</div>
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

CourseFinderIndex.layout = {
    breadcrumbs: [
        { title: 'Dashboard', href: dashboard() },
        { title: 'Course Finder', href: '/courses' },
    ],
};

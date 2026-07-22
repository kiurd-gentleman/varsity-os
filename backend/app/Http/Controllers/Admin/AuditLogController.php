<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\ActivityLog;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class AuditLogController extends Controller
{
    public function index(Request $request): Response
    {
        $logs = ActivityLog::with('user:id,name')
            ->when($request->string('entity')->isNotEmpty(), fn ($q) => $q->where('entity', $request->string('entity')))
            ->when($request->string('action')->isNotEmpty(), fn ($q) => $q->where('action', $request->string('action')))
            ->latest('created_at')
            ->paginate(30)
            ->withQueryString();

        return Inertia::render('admin/audit-log/index', [
            'logs' => $logs,
            'filters' => $request->only('entity', 'action'),
            'entities' => ActivityLog::query()->distinct()->orderBy('entity')->pluck('entity'),
        ]);
    }
}

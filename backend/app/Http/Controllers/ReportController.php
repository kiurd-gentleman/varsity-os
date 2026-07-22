<?php

namespace App\Http\Controllers;

use App\Models\Branch;
use App\Models\Commission;
use App\Models\Lead;
use App\Models\Payment;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class ReportController extends Controller
{
    public function index(Request $request): Response
    {
        abort_if(! $request->user()->can('dashboard'), 403);

        $pipeline = Lead::query()->selectRaw('status, count(*) as total')->groupBy('status')->pluck('total', 'status');

        $revenueByBranch = Payment::query()
            ->join('financial_items', 'payments.financial_item_id', '=', 'financial_items.id')
            ->where('payments.verification_status', 'verified')
            ->selectRaw('financial_items.branch_id, sum(payments.amount) as total')
            ->groupBy('financial_items.branch_id')
            ->get()
            ->map(fn ($row) => [
                'branch' => Branch::find($row->branch_id)?->name ?? 'Unassigned',
                'total' => $row->total,
            ]);

        $commissionsByStatus = Commission::query()->selectRaw('status, count(*) as total, sum(amount) as amount')->groupBy('status')->get();

        return Inertia::render('reports/index', [
            'pipeline' => $pipeline,
            'revenueByBranch' => $revenueByBranch,
            'commissionsByStatus' => $commissionsByStatus,
        ]);
    }
}

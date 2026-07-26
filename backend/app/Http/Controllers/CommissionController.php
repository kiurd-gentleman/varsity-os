<?php

namespace App\Http\Controllers;

use App\Models\Admin\User as AdminUser;
use App\Models\Commission;
use App\Models\Partner\User as PartnerUser;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class CommissionController extends Controller
{
    public function index(Request $request): Response
    {
        return Inertia::render('commissions/index', [
            'commissions' => $this->filteredQuery($request)->paginate(10)->withQueryString(),
            'filters' => $request->only('q'),
        ]);
    }

    public function export(Request $request): JsonResponse
    {
        return response()->json($this->filteredQuery($request)->get());
    }

    private function filteredQuery(Request $request)
    {
        $user = $request->user();
        $canSeeSheet = $user->can('viewCommissionSheet') || $user->can('manageCommission');
        $isOwnRecipient = in_array($user->role, ['partner', 'aggregator'], true);

        abort_if(! $canSeeSheet && ! $isOwnRecipient, 403);

        $query = Commission::with(['recipient', 'aggregator:id,name', 'client:id,name'])
            ->when($request->string('q')->isNotEmpty(), function ($q) use ($request) {
                $term = '%'.$request->string('q').'%';
                // recipient is polymorphic (admin_users/partner_users) —
                // whereHas doesn't support morphTo, whereHasMorph does.
                $q->where(fn ($q) => $q->whereHasMorph('recipient', [AdminUser::class, PartnerUser::class], fn ($r) => $r->where('name', 'like', $term))
                    ->orWhereHas('client', fn ($c) => $c->where('name', 'like', $term)));
            })
            ->latest();

        // Everyone except full commission-sheet viewers/managers only ever
        // sees their own commission history (partners by recipient_user_id
        // + recipient_type, aggregators by aggregator_id).
        if (! $canSeeSheet) {
            $user->role === 'aggregator' && $user->aggregator_id
                ? $query->where('aggregator_id', $user->aggregator_id)
                : $query->where('recipient_type', $user->getMorphClass())->where('recipient_user_id', $user->id);
        }

        return $query;
    }

    public function approve(Request $request, Commission $commission): RedirectResponse
    {
        abort_if(! $request->user()->can('manageCommission'), 403);
        $commission->update(['status' => 'approved']);

        return back();
    }

    public function markPaid(Request $request, Commission $commission): RedirectResponse
    {
        abort_if(! $request->user()->can('manageCommission'), 403);
        $commission->update(['status' => 'paid']);

        return back();
    }
}

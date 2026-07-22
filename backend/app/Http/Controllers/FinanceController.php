<?php

namespace App\Http\Controllers;

use App\Models\Client;
use App\Models\FinancialItem;
use App\Models\Payment;
use App\Notifications\GeneralNotification;
use App\Services\FinanceService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class FinanceController extends Controller
{
    public function __construct(private readonly FinanceService $finance) {}

    public function index(Request $request): Response
    {
        abort_if(! $request->user()->can('payments'), 403);

        return Inertia::render('finance/index', [
            'items' => $this->filteredQuery($request)->paginate(10)->withQueryString(),
            'filters' => $request->only('q'),
            'pendingPayments' => Payment::with('financialItem.client:id,name')->where('verification_status', 'pending_verification')->get(),
            'feeTypes' => FinancialItem::FEE_TYPES,
            'methods' => Payment::METHODS,
            'clients' => Client::orderBy('name')->get(['id', 'name']),
        ]);
    }

    public function export(Request $request): JsonResponse
    {
        abort_if(! $request->user()->can('payments'), 403);

        return response()->json($this->filteredQuery($request)->get());
    }

    private function filteredQuery(Request $request)
    {
        return FinancialItem::query()
            ->with(['client:id,name', 'payments'])
            ->when($request->string('q')->isNotEmpty(), function ($q) use ($request) {
                $term = '%'.$request->string('q').'%';
                $q->whereHas('client', fn ($c) => $c->where('name', 'like', $term));
            })
            ->latest();
    }

    public function storeItem(Request $request, Client $client): RedirectResponse
    {
        abort_if(! $request->user()->can('payments'), 403);

        $data = $request->validate([
            'fee_type' => ['required', Rule::in(FinancialItem::FEE_TYPES)],
            'amount' => ['required', 'numeric', 'min:0'],
            'discount' => ['nullable', 'numeric', 'min:0'],
        ]);

        $this->finance->createItem($client, $data, $request->user());

        return back();
    }

    public function storePayment(Request $request, FinancialItem $financialItem): RedirectResponse
    {
        abort_if(! $request->user()->can('payments'), 403);

        $data = $request->validate([
            'amount' => ['required', 'numeric', 'min:0.01'],
            'method' => ['required', Rule::in(Payment::METHODS)],
            'note' => ['nullable', 'string', 'max:255'],
        ]);

        $this->finance->recordPayment($financialItem, $data, $request->user());

        return back();
    }

    public function verifyPayment(Request $request, Payment $payment): RedirectResponse
    {
        abort_if(! $request->user()->can('payments'), 403);

        $this->finance->verifyPayment($payment, $request->user());

        $client = $payment->financialItem->client;
        ($client->user ?? $client->assignee)?->notify(new GeneralNotification(
            'Payment verified',
            "A payment of {$payment->amount} ({$payment->receipt_no}) for {$client->name} was verified.",
            '/finance',
            'payment_verified',
        ));

        return back();
    }

    public function rejectPayment(Request $request, Payment $payment): RedirectResponse
    {
        abort_if(! $request->user()->can('payments'), 403);

        $this->finance->rejectPayment($payment, $request->user());

        return back();
    }

    public function refund(Request $request, FinancialItem $financialItem): RedirectResponse
    {
        abort_if(! $request->user()->can('payments'), 403);

        $data = $request->validate(['amount' => ['required', 'numeric', 'min:0.01'], 'reason' => ['required', 'string', 'max:255']]);

        $this->finance->issueRefund($financialItem, $data['amount'], $data['reason'], $request->user());

        return back();
    }
}

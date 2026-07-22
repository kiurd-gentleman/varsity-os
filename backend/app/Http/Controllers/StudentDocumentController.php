<?php

namespace App\Http\Controllers;

use App\Models\Client;
use App\Models\StudentDocument;
use App\Notifications\GeneralNotification;
use App\Services\DocumentService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class StudentDocumentController extends Controller
{
    public function __construct(private readonly DocumentService $documents) {}

    public function store(Request $request, Client $client): RedirectResponse
    {
        abort_if(! $request->user()->can('clients'), 403);

        $data = $request->validate([
            'type' => ['required', Rule::in(StudentDocument::TYPES)],
            'file' => ['required', 'file', 'max:10240'],
        ]);

        $this->documents->upload($client, $data['type'], $data['file']);

        return back();
    }

    public function approve(Request $request, StudentDocument $studentDocument): RedirectResponse
    {
        abort_if(! $request->user()->can('approveDocuments'), 403);

        $this->documents->approve($studentDocument, $request->user());

        return back();
    }

    public function reject(Request $request, StudentDocument $studentDocument): RedirectResponse
    {
        abort_if(! $request->user()->can('approveDocuments'), 403);

        $data = $request->validate(['reason' => ['required', 'string', 'max:255']]);
        $this->documents->reject($studentDocument, $request->user(), $data['reason']);

        $client = $studentDocument->client;
        $notifyTarget = $client->user ?? $client->assignee;
        $notifyTarget?->notify(new GeneralNotification(
            'Document rejected',
            "{$studentDocument->type} for {$client->name} was rejected: {$data['reason']}",
            "/clients/{$client->id}",
            'document_rejected',
        ));

        return back();
    }

    public function override(Request $request, StudentDocument $studentDocument): RedirectResponse
    {
        abort_if(! $request->user()->can('approveDocuments'), 403);

        $data = $request->validate([
            'application_id' => ['required', 'exists:applications,id'],
            'status' => ['required', Rule::in(['pending', 'approved', 'rejected'])],
            'reason' => ['nullable', 'string', 'max:255'],
        ]);

        $this->documents->setOverride($studentDocument, $data['application_id'], $data['status'], $request->user(), $data['reason'] ?? null);

        return back();
    }
}

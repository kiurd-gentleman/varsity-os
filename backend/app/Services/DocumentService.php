<?php

namespace App\Services;

use App\Models\Client;
use App\Models\DocumentStatusOverride;
use App\Models\StudentDocument;
use App\Models\Admin\User;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;

/**
 * Ported from documentEngine.js. One canonical document per (student, type);
 * approving/rejecting normally sets the canonical status, but a specific
 * application can override it without touching the underlying file.
 */
class DocumentService
{
    public function upload(Client $client, string $type, UploadedFile $file): StudentDocument
    {
        $path = $file->store("clients/{$client->id}/documents", 'public');

        return StudentDocument::create([
            'client_id' => $client->id,
            'type' => $type,
            'file_path' => $path,
            'file_name' => $file->getClientOriginalName(),
            'mime' => $file->getMimeType(),
            'size' => $file->getSize(),
            'status' => 'pending',
        ]);
    }

    public function approve(StudentDocument $document, User $verifiedBy): StudentDocument
    {
        $document->update(['status' => 'approved', 'reject_reason' => null, 'verified_by' => $verifiedBy->id]);

        return $document;
    }

    public function reject(StudentDocument $document, User $verifiedBy, string $reason): StudentDocument
    {
        $document->update(['status' => 'rejected', 'reject_reason' => $reason, 'verified_by' => $verifiedBy->id]);

        return $document;
    }

    public function setOverride(StudentDocument $document, int $applicationId, string $status, User $setBy, ?string $reason = null): DocumentStatusOverride
    {
        return DocumentStatusOverride::updateOrCreate(
            ['student_document_id' => $document->id, 'application_id' => $applicationId],
            ['status' => $status, 'reason' => $reason, 'set_by' => $setBy->id],
        );
    }

    public function removeOverride(StudentDocument $document, int $applicationId): void
    {
        DocumentStatusOverride::where('student_document_id', $document->id)
            ->where('application_id', $applicationId)
            ->delete();
    }

    /**
     * Public disk today (no S3 bucket configured in this environment), so
     * this returns a plain URL rather than a real signed/expiring one.
     * Swapping the 'public' disk for 's3' in config/filesystems.php and
     * changing this to Storage::disk('s3')->temporaryUrl(...) is the only
     * change needed to get real pre-signed, expiring downloads.
     */
    public function downloadUrl(StudentDocument $document): string
    {
        return Storage::disk('public')->url($document->file_path);
    }
}

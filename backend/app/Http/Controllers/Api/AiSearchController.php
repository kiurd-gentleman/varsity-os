<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ActivityLog;
use App\Models\Course;
use App\Models\Scholarship;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

/**
 * Permanent, server-side, rate-limited replacement for the old app's
 * CourseFinder/Scholarships "AI Suggest" calls — which hit
 * https://api.anthropic.com directly from the browser with an embedded API
 * key. The key now lives only in this server's environment and is never
 * shipped to the client. Registered behind the `throttle:ai` limiter
 * (see RouteServiceProvider-equivalent in bootstrap) and every call is
 * logged for cost/abuse visibility.
 *
 * Results are always advisory: the counselor reviews and can override every
 * suggestion before anything is sent to a student — nothing here auto-sends.
 */
class AiSearchController extends Controller
{
    public function courseSearch(Request $request): JsonResponse
    {
        $data = $request->validate([
            'query' => ['required', 'string', 'max:1000'],
            'country' => ['nullable', 'string'],
            'budget' => ['nullable', 'numeric'],
        ]);

        $candidates = Course::with('university:id,name,country')
            ->where('is_active', true)
            ->when($data['country'] ?? null, fn ($q, $c) => $q->whereHas('university', fn ($u) => $u->where('country', $c)))
            ->when($data['budget'] ?? null, fn ($q, $b) => $q->where('tuition', '<=', $b))
            ->limit(30)
            ->get(['id', 'name', 'university_id', 'subject', 'tuition', 'ielts_min']);

        $suggestions = $this->askAi($data['query'], $candidates, $request->user()->id, 'course_search');

        return response()->json(['suggestions' => $suggestions]);
    }

    public function scholarshipSearch(Request $request): JsonResponse
    {
        $data = $request->validate(['query' => ['required', 'string', 'max:1000']]);

        $candidates = Scholarship::where('is_active', true)->limit(30)->get(['id', 'name', 'country', 'level', 'tags']);

        $suggestions = $this->askAi($data['query'], $candidates, $request->user()->id, 'scholarship_search');

        return response()->json(['suggestions' => $suggestions]);
    }

    private function askAi(string $query, $candidates, int $userId, string $context): array
    {
        $apiKey = config('services.anthropic.api_key');

        if (! $apiKey) {
            Log::warning('AI search requested but ANTHROPIC_API_KEY is not configured.');

            return [];
        }

        $response = Http::withHeaders([
            'x-api-key' => $apiKey,
            'anthropic-version' => '2023-06-01',
        ])->post('https://api.anthropic.com/v1/messages', [
            'model' => 'claude-sonnet-5',
            'max_tokens' => 1024,
            'messages' => [[
                'role' => 'user',
                'content' => "Student request: {$query}\n\nCandidates (JSON): ".$candidates->toJson()
                    ."\n\nReturn a JSON array of the best-matching candidate IDs ranked with a one-sentence reason each, as [{id, reason}]. Only use IDs from the candidate list.",
            ]],
        ]);

        ActivityLog::create([
            'user_id' => $userId,
            'action' => 'export', // closest existing action enum value to "external API call"; a dedicated value can be added later
            'entity' => 'AiSearch',
            'entity_id' => 0,
            'after' => ['context' => $context, 'query' => $query, 'status' => $response->status()],
        ]);

        if (! $response->successful()) {
            Log::error('AI search request failed', ['status' => $response->status(), 'body' => $response->body()]);

            return [];
        }

        $text = data_get($response->json(), 'content.0.text', '[]');
        $parsed = json_decode($text, true);

        return is_array($parsed) ? $parsed : [];
    }
}

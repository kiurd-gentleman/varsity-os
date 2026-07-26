<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Admin\User as AdminUser;
use App\Models\Branch;
use App\Models\Partner\User as PartnerUser;
use App\Models\Student\User as StudentUser;
use App\Support\PortalUsers;
use Illuminate\Contracts\Auth\Authenticatable;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

/**
 * Manages logins across all 3 portal tables from one screen — this is an
 * admin-only tool, not something another portal ever sees, so it isn't
 * split per-portal like Chat/Commission. Since the 3 tables don't share a
 * schema, listing merges them in PHP rather than a SQL UNION (small admin
 * dataset, simplicity over a cross-table query).
 */
class UserController extends Controller
{
    public function index(Request $request): Response
    {
        $all = $this->filtered($request);
        $page = (int) $request->integer('page', 1);
        $perPage = 10;

        $paginator = new LengthAwarePaginator(
            $all->forPage($page, $perPage)->values(),
            $all->count(),
            $perPage,
            $page,
            ['path' => $request->url(), 'query' => $request->query()],
        );

        return Inertia::render('admin/users/index', [
            'users' => $paginator,
            'filters' => $request->only('q'),
            'branches' => Branch::where('status', 'active')->get(['id', 'name']),
        ]);
    }

    public function export(Request $request): JsonResponse
    {
        return response()->json($this->filtered($request)->values());
    }

    private function filtered(Request $request): Collection
    {
        $admins = AdminUser::with('branch:id,name')->get()->map(fn (AdminUser $u) => $this->tag($u, 'admin'));
        $partners = PartnerUser::get()->map(fn (PartnerUser $u) => $this->tag($u, 'partner'));
        $students = StudentUser::get()->map(fn (StudentUser $u) => $this->tag($u, 'student'));

        $all = $admins->concat($partners)->concat($students);

        if ($request->filled('q')) {
            $term = mb_strtolower($request->string('q'));
            $all = $all->filter(fn (array $u) => str_contains(mb_strtolower($u['name']), $term) || str_contains(mb_strtolower($u['email']), $term));
        }

        return $all->sortByDesc('created_at')->values();
    }

    /** @return array<string, mixed> */
    private function tag(Authenticatable $user, string $type): array
    {
        return [
            'type' => $type,
            'id' => $user->id,
            'name' => $user->name,
            'email' => $user->email,
            'phone' => $user->phone,
            'role' => $type === 'admin' ? $user->role : $type,
            'staff_level' => $type === 'admin' ? $user->staff_level : null,
            'branch' => $type === 'admin' ? $user->branch : null,
            'active' => $user->active,
            'created_at' => $user->created_at,
        ];
    }

    /** branch_id/staff_level are always submitted, even blank — normalize to null before validating. */
    private function normalizeNullable(Request $request): void
    {
        $request->merge([
            'branch_id' => $request->filled('branch_id') ? $request->input('branch_id') : null,
            'staff_level' => $request->filled('staff_level') ? $request->input('staff_level') : null,
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $this->normalizeNullable($request);

        $data = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'email'],
            'phone' => ['nullable', 'string', 'max:30'],
            'role' => ['required', Rule::in(['admin', 'staff', 'partner', 'aggregator', 'student'])],
            'staff_level' => ['nullable', Rule::in(['intern', 'associate', 'manager']), 'required_if:role,staff'],
            'branch_id' => ['nullable', 'exists:branches,id'],
        ]);

        $password = Hash::make(str()->random(16)); // password reset flow sends the real credential

        match (true) {
            in_array($data['role'], ['admin', 'staff'], true) => AdminUser::create([
                'name' => $data['name'],
                'email' => $data['email'],
                'phone' => $data['phone'] ?? null,
                'role' => $data['role'],
                'staff_level' => $data['staff_level'] ?? null,
                'branch_id' => $data['branch_id'] ?? null,
                'password' => $password,
                'email_verified_at' => now(),
            ]),
            in_array($data['role'], ['partner', 'aggregator'], true) => PartnerUser::create([
                'name' => $data['name'],
                'email' => $data['email'],
                'phone' => $data['phone'] ?? null,
                'role' => $data['role'],
                'password' => $password,
            ]),
            default => StudentUser::create([
                'name' => $data['name'],
                'email' => $data['email'],
                'phone' => $data['phone'] ?? null,
                'password' => $password,
            ]),
        };

        return to_route('admin.users.index');
    }

    public function update(Request $request, string $type, int $id): RedirectResponse
    {
        $user = $this->resolve($type, $id);
        $this->normalizeNullable($request);

        $data = $request->validate([
            'name' => ['sometimes', 'required', 'string', 'max:255'],
            'email' => ['sometimes', 'required', 'email', Rule::unique($user::class, 'email')->ignore($user->id)],
            'phone' => ['nullable', 'string', 'max:30'],
            'branch_id' => $type === 'admin' ? ['nullable', 'exists:branches,id'] : ['prohibited'],
            'staff_level' => $type === 'admin' ? ['nullable', Rule::in(['intern', 'associate', 'manager'])] : ['prohibited'],
            'active' => ['sometimes', 'boolean'],
        ]);

        $user->update($data);

        return to_route('admin.users.index');
    }

    public function destroy(string $type, int $id): RedirectResponse
    {
        $this->resolve($type, $id)->delete();

        return to_route('admin.users.index');
    }

    private function resolve(string $type, int $id): AdminUser|PartnerUser|StudentUser
    {
        $user = PortalUsers::find($type, $id);
        abort_if(! $user, 404);

        return $user;
    }
}

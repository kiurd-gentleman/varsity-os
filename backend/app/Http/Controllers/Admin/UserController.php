<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Branch;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class UserController extends Controller
{
    public function index(Request $request): Response
    {
        return Inertia::render('admin/users/index', [
            'users' => $this->filteredQuery($request)->paginate(10)->withQueryString(),
            'filters' => $request->only('q'),
            'branches' => Branch::where('status', 'active')->get(['id', 'name']),
        ]);
    }

    public function export(Request $request): JsonResponse
    {
        return response()->json($this->filteredQuery($request)->get());
    }

    private function filteredQuery(Request $request)
    {
        return User::with('branch:id,name')
            ->when($request->string('q')->isNotEmpty(), function ($q) use ($request) {
                $term = '%'.$request->string('q').'%';
                $q->where(fn ($q) => $q->where('name', 'like', $term)->orWhere('email', 'like', $term));
            })
            ->latest();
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
            'email' => ['required', 'email', 'unique:users,email'],
            'phone' => ['nullable', 'string', 'max:30'],
            'role' => ['required', Rule::in(['admin', 'staff', 'partner', 'aggregator', 'student'])],
            'staff_level' => ['nullable', Rule::in(['intern', 'associate', 'manager']), 'required_if:role,staff'],
            'branch_id' => ['nullable', 'exists:branches,id'],
        ]);

        User::create([
            ...$data,
            'password' => Hash::make(str()->random(16)), // password reset flow sends the real credential
            'email_verified_at' => now(),
        ]);

        return to_route('admin.users.index');
    }

    public function update(Request $request, User $user): RedirectResponse
    {
        $this->normalizeNullable($request);

        $data = $request->validate([
            'name' => ['sometimes', 'required', 'string', 'max:255'],
            'email' => ['sometimes', 'required', 'email', Rule::unique('users', 'email')->ignore($user->id)],
            'phone' => ['nullable', 'string', 'max:30'],
            'role' => ['sometimes', 'required', Rule::in(['admin', 'staff', 'partner', 'aggregator', 'student'])],
            'staff_level' => ['nullable', Rule::in(['intern', 'associate', 'manager'])],
            'branch_id' => ['nullable', 'exists:branches,id'],
            'active' => ['sometimes', 'boolean'],
        ]);

        $user->update($data);

        return to_route('admin.users.index');
    }

    public function destroy(User $user): RedirectResponse
    {
        $user->delete();

        return to_route('admin.users.index');
    }
}

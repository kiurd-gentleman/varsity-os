<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Branch;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class BranchController extends Controller
{
    public function index(Request $request): Response
    {
        return Inertia::render('admin/branches/index', [
            'branches' => $this->filteredQuery($request)->withCount('users')->paginate(10)->withQueryString(),
            'filters' => $request->only('q'),
        ]);
    }

    public function export(Request $request): JsonResponse
    {
        return response()->json($this->filteredQuery($request)->withCount('users')->get());
    }

    private function filteredQuery(Request $request)
    {
        return Branch::query()
            ->when($request->string('q')->isNotEmpty(), function ($q) use ($request) {
                $term = '%'.$request->string('q').'%';
                $q->where(fn ($q) => $q->where('name', 'like', $term)->orWhere('code', 'like', $term));
            })
            ->latest();
    }

    public function store(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'code' => ['required', 'string', 'max:50', 'unique:branches,code'],
            'address' => ['nullable', 'string'],
        ]);

        Branch::create($data);

        return to_route('admin.branches.index');
    }

    public function update(Request $request, Branch $branch): RedirectResponse
    {
        $data = $request->validate([
            'name' => ['sometimes', 'required', 'string', 'max:255'],
            'address' => ['nullable', 'string'],
            'status' => ['sometimes', Rule::in(['active', 'archived', 'closed'])],
        ]);

        $branch->update($data);

        return to_route('admin.branches.index');
    }

    public function destroy(Branch $branch): RedirectResponse
    {
        $branch->update(['status' => 'archived']);

        return to_route('admin.branches.index');
    }
}

<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreBannerRequest;
use App\Models\Banner;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class BannerController extends Controller
{
    public function index(Request $request): Response
    {
        return Inertia::render('marketing/banners', [
            'banners' => $this->filteredQuery($request)->paginate(10)->withQueryString(),
            'filters' => $request->only('q'),
        ]);
    }

    public function export(Request $request): JsonResponse
    {
        return response()->json($this->filteredQuery($request)->get());
    }

    private function filteredQuery(Request $request)
    {
        return Banner::query()
            ->when($request->string('q')->isNotEmpty(), fn ($q) => $q->where('title', 'like', '%'.$request->string('q').'%'))
            ->latest();
    }

    public function store(StoreBannerRequest $request): RedirectResponse
    {
        Banner::create($request->validated());

        return to_route('banners.index');
    }

    public function update(StoreBannerRequest $request, Banner $banner): RedirectResponse
    {
        $banner->update($request->validated());

        return to_route('banners.index');
    }

    public function destroy(Banner $banner): RedirectResponse
    {
        $banner->delete();

        return to_route('banners.index');
    }
}
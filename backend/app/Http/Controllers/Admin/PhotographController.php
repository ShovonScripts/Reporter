<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Photograph;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PhotographController extends Controller
{
    public function index(): JsonResponse
    {
        $photographs = Photograph::with('media:id,path,mime,width,height,alt_text,credit,rights_confirmed')
            ->orderBy('position')
            ->orderByDesc('created_at')
            ->get();

        return response()->json(['data' => $photographs]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'media_id' => 'required|exists:media,id',
            'title' => 'required|string|max:255',
            'caption' => 'nullable|string',
            'location' => 'nullable|string|max:255',
            'taken_at' => 'nullable|date',
            'is_published' => 'boolean',
            'position' => 'nullable|integer|min:0',
        ]);

        if (! isset($validated['position'])) {
            $max = Photograph::max('position') ?? -1;
            $validated['position'] = $max + 1;
        }

        $photograph = Photograph::create($validated);

        return response()->json(
            $photograph->load('media:id,path,mime,width,height,alt_text,credit,rights_confirmed'),
            201
        );
    }

    public function update(Request $request, int $id): JsonResponse
    {
        $photograph = Photograph::findOrFail($id);

        $validated = $request->validate([
            'media_id' => 'sometimes|required|exists:media,id',
            'title' => 'sometimes|required|string|max:255',
            'caption' => 'nullable|string',
            'location' => 'nullable|string|max:255',
            'taken_at' => 'nullable|date',
            'is_published' => 'boolean',
            'position' => 'nullable|integer|min:0',
        ]);

        $photograph->update($validated);

        return response()->json(
            $photograph->load('media:id,path,mime,width,height,alt_text,credit,rights_confirmed')
        );
    }

    public function destroy(int $id): JsonResponse
    {
        $photograph = Photograph::findOrFail($id);
        $photograph->delete();

        return response()->json(['message' => 'Photograph deleted.']);
    }

    public function reorder(Request $request): JsonResponse
    {
        $request->validate([
            'ids' => 'required|array',
            'ids.*' => 'integer|exists:photographs,id',
        ]);

        foreach ($request->ids as $position => $id) {
            Photograph::where('id', $id)->update(['position' => $position]);
        }

        return response()->json(['message' => 'Photographs reordered.']);
    }
}

<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Photograph;
use App\Models\SiteSetting;
use Illuminate\Http\JsonResponse;

class PhotographController extends Controller
{
    public function index(): JsonResponse
    {
        $enabled = filter_var(SiteSetting::get('show_photography', true), FILTER_VALIDATE_BOOLEAN);

        if (! $enabled) {
            return response()->json([
                'enabled' => false,
                'data' => [],
            ]);
        }

        $photographs = Photograph::published()
            ->with('media:id,path,mime,width,height,alt_text,credit,rights_confirmed')
            ->orderBy('position')
            ->orderByDesc('created_at')
            ->get()
            ->filter(fn (Photograph $p) => $p->media && $p->media->canBePublic())
            ->values()
            ->map(fn (Photograph $p) => [
                'id' => $p->id,
                'title' => $p->title,
                'caption' => $p->caption,
                'location' => $p->location,
                'taken_at' => $p->taken_at?->toDateString(),
                'image' => [
                    'url' => $p->media->url,
                    'width' => $p->media->width,
                    'height' => $p->media->height,
                    'alt_text' => $p->media->alt_text ?: $p->title,
                    'credit' => $p->media->credit,
                ],
            ]);

        return response()->json([
            'enabled' => true,
            'data' => $photographs,
        ]);
    }
}

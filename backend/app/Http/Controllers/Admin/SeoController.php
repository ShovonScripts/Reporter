<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Article;
use App\Models\CaseFile;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class SeoController extends Controller
{
    public function audit(Request $request): JsonResponse
    {
        $typeFilter = $request->input('type', 'all');
        $statusFilter = $request->input('filter', 'all');
        $search = trim((string) $request->input('q', ''));
        $perPage = max(1, min(100, (int) $request->input('per_page', 25)));
        $page = max(1, (int) $request->input('page', 1));

        $items = collect();

        if ($typeFilter === 'all' || $typeFilter === 'article') {
            $articles = Article::with(['ogMedia:id,path,alt_text', 'featuredMedia:id,path,alt_text'])
                ->orderByDesc('published_at')
                ->orderByDesc('id')
                ->get([
                    'id',
                    'title',
                    'slug',
                    'summary',
                    'status',
                    'published_at',
                    'featured_media_id',
                    'seo_title',
                    'seo_description',
                    'og_media_id',
                    'canonical_url',
                ]);

            foreach ($articles as $article) {
                $items->push($this->evaluateItem('article', $article));
            }
        }

        if ($typeFilter === 'all' || $typeFilter === 'case_file') {
            $caseFiles = CaseFile::with(['ogMedia:id,path,alt_text', 'featuredMedia:id,path,alt_text'])
                ->orderByDesc('id')
                ->get([
                    'id',
                    'title',
                    'slug',
                    'deck',
                    'status',
                    'featured_media_id',
                    'seo_title',
                    'seo_description',
                    'og_media_id',
                ]);

            foreach ($caseFiles as $caseFile) {
                $items->push($this->evaluateItem('case_file', $caseFile));
            }
        }

        $totalItems = $items->count();
        $missingTitleCount = $items->filter(fn ($i) => !filled($i['seo_title']))->count();
        $missingDescriptionCount = $items->filter(fn ($i) => !filled($i['seo_description']))->count();
        $missingImageCount = $items->filter(fn ($i) => !$i['has_image'])->count();
        $optimizedCount = $items->filter(fn ($i) => count($i['issues']) === 0)->count();
        $averageScore = $totalItems > 0 ? (int) round($items->avg('score')) : 100;

        if ($search !== '') {
            $needle = mb_strtolower($search);
            $items = $items->filter(function ($item) use ($needle) {
                return str_contains(mb_strtolower($item['title']), $needle)
                    || str_contains(mb_strtolower($item['slug']), $needle)
                    || str_contains(mb_strtolower((string) $item['seo_title']), $needle);
            });
        }

        if ($statusFilter === 'needs_attention') {
            $items = $items->filter(fn ($item) => count($item['issues']) > 0);
        } elseif ($statusFilter === 'optimized') {
            $items = $items->filter(fn ($item) => count($item['issues']) === 0);
        }

        $filteredTotal = $items->count();
        $lastPage = max(1, (int) ceil($filteredTotal / $perPage));
        $page = min($page, $lastPage);
        $pagedItems = $items->forPage($page, $perPage)->values();

        return response()->json([
            'summary' => [
                'total_items' => $totalItems,
                'average_score' => $averageScore,
                'optimized_count' => $optimizedCount,
                'missing_title_count' => $missingTitleCount,
                'missing_description_count' => $missingDescriptionCount,
                'missing_image_count' => $missingImageCount,
            ],
            'data' => $pagedItems,
            'meta' => [
                'current_page' => $page,
                'last_page' => $lastPage,
                'per_page' => $perPage,
                'total' => $filteredTotal,
            ],
        ]);
    }

    public function updateItem(Request $request, string $type, int $id): JsonResponse
    {
        $validated = $request->validate([
            'seo_title' => 'nullable|string|max:255',
            'seo_description' => 'nullable|string|max:500',
            'og_media_id' => 'nullable|integer|exists:media,id',
            'canonical_url' => 'nullable|url|max:500',
        ]);

        if ($type === 'article') {
            $model = Article::findOrFail($id);
            $model->update([
                'seo_title' => $validated['seo_title'] ?? null,
                'seo_description' => $validated['seo_description'] ?? null,
                'og_media_id' => $validated['og_media_id'] ?? null,
                'canonical_url' => $validated['canonical_url'] ?? null,
            ]);
            $model->load(['ogMedia:id,path,alt_text', 'featuredMedia:id,path,alt_text']);

            return response()->json($this->evaluateItem('article', $model));
        }

        if ($type === 'case_file') {
            $model = CaseFile::findOrFail($id);
            $model->update([
                'seo_title' => $validated['seo_title'] ?? null,
                'seo_description' => $validated['seo_description'] ?? null,
                'og_media_id' => $validated['og_media_id'] ?? null,
            ]);
            $model->load(['ogMedia:id,path,alt_text', 'featuredMedia:id,path,alt_text']);

            return response()->json($this->evaluateItem('case_file', $model));
        }

        return response()->json(['message' => 'Invalid content type.'], 422);
    }

    public function autoFill(): JsonResponse
    {
        $updatedCount = 0;

        $articles = Article::where(function ($query) {
            $query->whereNull('seo_title')
                ->orWhere('seo_title', '')
                ->orWhereNull('seo_description')
                ->orWhere('seo_description', '');
        })->get();

        foreach ($articles as $article) {
            $dirty = false;
            if (!filled($article->seo_title) && filled($article->title)) {
                $article->seo_title = Str::limit(trim($article->title), 60, '');
                $dirty = true;
            }
            if (!filled($article->seo_description) && filled($article->summary)) {
                $cleanSummary = trim(preg_replace('/\s+/', ' ', strip_tags($article->summary)));
                if ($cleanSummary !== '') {
                    $article->seo_description = Str::limit($cleanSummary, 155, '...');
                    $dirty = true;
                }
            }
            if ($dirty) {
                $article->save();
                $updatedCount++;
            }
        }

        $caseFiles = CaseFile::where(function ($query) {
            $query->whereNull('seo_title')
                ->orWhere('seo_title', '')
                ->orWhereNull('seo_description')
                ->orWhere('seo_description', '');
        })->get();

        foreach ($caseFiles as $caseFile) {
            $dirty = false;
            if (!filled($caseFile->seo_title) && filled($caseFile->title)) {
                $caseFile->seo_title = Str::limit(trim($caseFile->title), 60, '');
                $dirty = true;
            }
            if (!filled($caseFile->seo_description) && filled($caseFile->deck)) {
                $cleanDeck = trim(preg_replace('/\s+/', ' ', strip_tags($caseFile->deck)));
                if ($cleanDeck !== '') {
                    $caseFile->seo_description = Str::limit($cleanDeck, 155, '...');
                    $dirty = true;
                }
            }
            if ($dirty) {
                $caseFile->save();
                $updatedCount++;
            }
        }

        return response()->json([
            'message' => $updatedCount > 0
                ? "Auto-filled SEO metadata for {$updatedCount} item(s)."
                : 'All items already have SEO titles and descriptions.',
            'updated_count' => $updatedCount,
        ]);
    }

    private function evaluateItem(string $type, Article|CaseFile $model): array
    {
        $issues = [];
        $score = 0;

        $seoTitle = $model->seo_title;
        $seoDescription = $model->seo_description;
        $hasImage = $model->og_media_id !== null || $model->featured_media_id !== null;

        if (filled($seoTitle)) {
            $len = mb_strlen($seoTitle);
            if ($len <= 60) {
                $score += 35;
            } else {
                $score += 25;
                $issues[] = 'SEO title exceeds 60 characters';
            }
        } else {
            $issues[] = 'Missing SEO title';
        }

        if (filled($seoDescription)) {
            $len = mb_strlen($seoDescription);
            if ($len <= 160) {
                $score += 35;
            } else {
                $score += 25;
                $issues[] = 'Meta description exceeds 160 characters';
            }
        } else {
            $issues[] = 'Missing meta description';
        }

        if ($hasImage) {
            $score += 30;
        } else {
            $issues[] = 'No OG or featured image';
        }

        $ogMedia = $model->ogMedia;
        $featuredMedia = $model->featuredMedia;
        $effectiveImage = $ogMedia ?: $featuredMedia;

        return [
            'id' => $model->id,
            'type' => $type,
            'title' => $model->title,
            'slug' => $model->slug,
            'status' => $model->status,
            'fallback_description' => $type === 'article' ? $model->summary : $model->deck,
            'seo_title' => $seoTitle,
            'seo_description' => $seoDescription,
            'canonical_url' => $type === 'article' ? $model->canonical_url : null,
            'og_media_id' => $model->og_media_id,
            'og_image' => $ogMedia ? [
                'id' => $ogMedia->id,
                'path' => $ogMedia->path,
                'alt_text' => $ogMedia->alt_text,
                'url' => $ogMedia->url,
            ] : null,
            'preview_image_url' => $effectiveImage?->url,
            'has_image' => $hasImage,
            'score' => $score,
            'issues' => $issues,
            'public_path' => $type === 'article' ? "/archive/{$model->slug}" : "/case-files/{$model->slug}",
        ];
    }
}

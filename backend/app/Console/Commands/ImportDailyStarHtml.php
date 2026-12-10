<?php

namespace App\Console\Commands;

use App\Models\Article;
use App\Models\Category;
use App\Models\Media;
use App\Models\Publication;
use Carbon\Carbon;
use DOMDocument;
use DOMXPath;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class ImportDailyStarHtml extends Command
{
    protected $signature = 'import:dailystar-html
        {path : Path to a saved Daily Star author HTML file or directory}
        {--publish : Publish imported articles immediately instead of saving as draft}
        {--with-images : Download card thumbnails and attach as featured media}';

    protected $description = 'Import external Daily Star article metadata (title, date, URL, category) from saved author page HTML';

    public function handle(): int
    {
        $targetPath = $this->argument('path');
        if (! file_exists($targetPath)) {
            $this->error("Path not found: {$targetPath}");

            return self::FAILURE;
        }

        $files = is_dir($targetPath)
            ? glob(rtrim($targetPath, DIRECTORY_SEPARATOR).DIRECTORY_SEPARATOR.'*.{html,htm,md}', GLOB_BRACE) ?: []
            : [$targetPath];

        if (empty($files)) {
            $this->warn('No HTML/MD files found to import.');

            return self::SUCCESS;
        }

        $publication = Publication::firstOrCreate(
            ['slug' => 'the-daily-star'],
            ['name' => 'The Daily Star', 'website_url' => 'https://www.thedailystar.net']
        );

        $status = $this->option('publish') ? 'published' : 'draft';
        $imported = 0;
        $updated = 0;

        foreach ($files as $file) {
            $html = file_get_contents($file);
            if (! $html) {
                continue;
            }

            libxml_use_internal_errors(true);
            $dom = new DOMDocument;
            $dom->loadHTML('<?xml encoding="utf-8" ?>'.$html);
            libxml_clear_errors();

            $xpath = new DOMXPath($dom);
            $titleNodes = $xpath->query("//h3[contains(concat(' ', normalize-space(@class), ' '), ' card-title ')]");

            if (! $titleNodes) {
                continue;
            }

            foreach ($titleNodes as $titleNode) {
                $linkNode = $xpath->query('.//a', $titleNode)->item(0);
                if (! $linkNode) {
                    continue;
                }

                $title = trim(preg_replace('/\s+/', ' ', $linkNode->textContent ?? '') ?? '');
                $href = trim((string) $linkNode->attributes?->getNamedItem('href')?->nodeValue);

                if ($title === '' || $href === '') {
                    continue;
                }

                // Walk up to the enclosing card container that holds both card-intro and time
                $card = $titleNode->parentNode;
                while ($card && $card->nodeType === XML_ELEMENT_NODE) {
                    $hasTime = $xpath->query('.//time[@datetime]', $card)->length > 0;
                    $hasIntro = $xpath->query(".//*[contains(@class, 'card-intro')]", $card)->length > 0;
                    if ($hasTime && $hasIntro) {
                        break;
                    }
                    $card = $card->parentNode;
                }
                $context = $card ?: $titleNode->parentNode;

                $originalUrl = str_starts_with($href, 'http')
                    ? $href
                    : 'https://www.thedailystar.net'.(str_starts_with($href, '/') ? '' : '/').$href;

                $timeNode = $context ? $xpath->query('.//time[@datetime]', $context)->item(0) : null;
                $datetimeRaw = trim((string) $timeNode?->attributes?->getNamedItem('datetime')?->nodeValue);
                $publishedAt = $datetimeRaw !== '' ? Carbon::parse($datetimeRaw) : now();

                $introNode = $context ? $xpath->query(".//*[contains(@class, 'card-intro')]", $context)->item(0) : null;
                $summary = trim(preg_replace('/\s+/', ' ', $introNode?->textContent ?? '') ?? '');

                $existing = Article::where('original_url', $originalUrl)->first();
                $slug = $existing ? $existing->slug : $this->uniqueSlug($title);

                $featuredMediaId = $existing?->featured_media_id;
                $showImage = $existing?->show_image ?? false;

                if ($this->option('with-images') && ! $featuredMediaId && $context) {
                    $imgNode = $xpath->query('.//img[@src]', $context)->item(0);
                    if (! $imgNode && $context->parentNode) {
                        $imgNode = $xpath->query('.//img[@src]', $context->parentNode)->item(0);
                    }
                    $imgSrc = trim((string) $imgNode?->attributes?->getNamedItem('src')?->nodeValue);
                    $imgAlt = trim((string) $imgNode?->attributes?->getNamedItem('alt')?->nodeValue);

                    if ($imgSrc !== '' && ! str_contains($imgSrc, 'data:image')) {
                        $media = $this->downloadMedia($imgSrc, $imgAlt ?: $title);
                        if ($media) {
                            $featuredMediaId = $media->id;
                            $showImage = true;
                        }
                    }
                }

                $article = Article::updateOrCreate(
                    ['original_url' => $originalUrl],
                    [
                        'type' => 'external',
                        'title' => $title,
                        'slug' => $slug,
                        'summary' => $summary !== '' ? $summary : null,
                        'status' => $status,
                        'published_at' => $publishedAt,
                        'publication_id' => $publication->id,
                        'featured_media_id' => $featuredMediaId,
                        'show_image' => $showImage,
                    ]
                );

                $categorySlug = $this->inferCategorySlug($originalUrl);
                $category = Category::where('slug', $categorySlug)->first();
                if ($category) {
                    $article->categories()->syncWithoutDetaching([
                        $category->id => ['is_primary' => true],
                    ]);
                }

                if ($existing) {
                    $updated++;
                } else {
                    $imported++;
                }

                $this->line("  [{$status}] {$title} ({$publishedAt->toDateString()})");
            }
        }

        $this->info("Done. Imported: {$imported}, Updated: {$updated}.");

        return self::SUCCESS;
    }

    private function uniqueSlug(string $title): string
    {
        $base = Str::slug($title) ?: 'dispatch';
        $slug = $base;
        $counter = 1;

        while (Article::where('slug', $slug)->exists()) {
            $slug = $base.'-'.$counter++;
        }

        return $slug;
    }

    private function inferCategorySlug(string $url): string
    {
        if (str_contains($url, 'human-rights')) {
            return 'human-rights';
        }
        if (str_contains($url, 'law') || str_contains($url, 'court') || str_contains($url, 'tribunal')) {
            return 'courts-and-law';
        }
        if (str_contains($url, 'investigation')) {
            return 'investigations';
        }

        return 'crime-and-justice';
    }

    private function downloadMedia(string $imgSrc, string $altText): ?Media
    {
        $url = str_starts_with($imgSrc, 'http')
            ? $imgSrc
            : 'https://www.thedailystar.net'.(str_starts_with($imgSrc, '/') ? '' : '/').$imgSrc;

        try {
            $response = Http::timeout(10)->get($url);
            if ($response->failed()) {
                return null;
            }

            $bytes = $response->body();
            if ($bytes === '') {
                return null;
            }

            $contentType = strtolower((string) $response->header('Content-Type'));
            $ext = match (true) {
                str_contains($contentType, 'avif') || str_ends_with(strtolower($url), '.avif') => 'avif',
                str_contains($contentType, 'webp') || str_ends_with(strtolower($url), '.webp') => 'webp',
                str_contains($contentType, 'png') || str_ends_with(strtolower($url), '.png') => 'png',
                default => 'jpg',
            };
            $mime = match ($ext) {
                'avif' => 'image/avif',
                'webp' => 'image/webp',
                'png' => 'image/png',
                default => 'image/jpeg',
            };

            $path = 'uploads/'.date('Y/m').'/'.Str::random(24).'.'.$ext;
            Storage::disk('public')->put($path, $bytes);

            $info = @getimagesizefromstring($bytes);

            return Media::create([
                'path' => $path,
                'mime' => $mime,
                'width' => $info[0] ?? null,
                'height' => $info[1] ?? null,
                'alt_text' => Str::limit($altText, 480),
                'credit' => 'The Daily Star',
                'rights_confirmed' => true,
            ]);
        } catch (\Throwable) {
            return null;
        }
    }
}

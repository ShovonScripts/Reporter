<?php

namespace App\Console\Commands;

use App\Models\Article;
use App\Models\Category;
use App\Models\Media;
use App\Models\Publication;
use Carbon\Carbon;
use Illuminate\Console\Command;
use Illuminate\Http\Client\Pool;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use ZipArchive;

class ImportArticlesExcel extends Command
{
    protected $signature = 'import:excel
        {path : Path to the .xlsx file}
        {--publish : Publish imported articles immediately}
        {--with-images : Download image URLs and attach as featured media}';

    protected $description = 'Import Emrul Hasan Bappi articles from an Excel (.xlsx) file';

    public function handle(): int
    {
        $path = $this->argument('path');
        if (! file_exists($path)) {
            $this->error("File not found: {$path}");

            return self::FAILURE;
        }

        $rows = $this->readXlsxRows($path);
        if (count($rows) < 2) {
            $this->warn('No data rows found in Excel file.');

            return self::SUCCESS;
        }

        // Skip header row
        array_shift($rows);

        $publication = Publication::firstOrCreate(
            ['slug' => 'the-daily-star'],
            ['name' => 'The Daily Star', 'website_url' => 'https://www.thedailystar.net']
        );

        $status = $this->option('publish') ? 'published' : 'draft';
        $imported = 0;
        $updated = 0;
        $pendingImages = [];

        foreach ($rows as $row) {
            $title = trim((string) ($row[3] ?? ''));
            $summary = trim((string) ($row[4] ?? ''));
            $originalUrl = trim((string) ($row[5] ?? ''));
            $imageUrl = trim((string) ($row[6] ?? ''));
            $imageAlt = trim((string) ($row[7] ?? ''));

            if ($title === '') {
                continue;
            }

            $publishedAt = $this->parseExcelDate((string) ($row[1] ?? ''), (string) ($row[2] ?? ''));
            $existing = $originalUrl !== ''
                ? Article::where('original_url', $originalUrl)->first()
                : Article::where('title', $title)->first();
            $slug = $existing ? $existing->slug : $this->uniqueSlug($title);

            $payload = [
                'type' => 'external',
                'title' => $title,
                'slug' => $slug,
                'summary' => $summary !== '' ? $summary : null,
                'status' => $status,
                'published_at' => $publishedAt,
                'publication_id' => $publication->id,
                'original_url' => $originalUrl !== '' ? $originalUrl : null,
                'show_image' => $existing?->show_image ?? false,
            ];

            if ($existing) {
                $existing->update($payload);
                $article = $existing;
            } else {
                $article = Article::create($payload);
            }

            $categorySlug = $this->inferCategorySlug($originalUrl, $title.' '.$summary);
            $category = Category::where('slug', $categorySlug)->first();
            if ($category) {
                $article->categories()->syncWithoutDetaching([
                    $category->id => ['is_primary' => true],
                ]);
            }

            if ($this->option('with-images') && ! $article->featured_media_id && $imageUrl !== '') {
                $pendingImages[] = [
                    'article' => $article,
                    'url' => $imageUrl,
                    'alt' => $imageAlt !== '' ? $imageAlt : $title,
                ];
            }

            if ($existing) {
                $updated++;
            } else {
                $imported++;
            }
        }

        $this->info("Articles processed — Imported: {$imported}, Updated: {$updated}.");

        if ($this->option('with-images') && count($pendingImages) > 0) {
            $this->info('Downloading '.count($pendingImages).' images in parallel...');
            $downloaded = 0;

            foreach (array_chunk($pendingImages, 12) as $chunk) {
                $responses = Http::pool(function (Pool $pool) use ($chunk) {
                    foreach ($chunk as $idx => $item) {
                        $pool->as((string) $idx)->timeout(10)->get($item['url']);
                    }
                });

                foreach ($chunk as $idx => $item) {
                    $res = $responses[(string) $idx] ?? null;
                    if (! $res || $res instanceof \Throwable || $res->failed()) {
                        continue;
                    }

                    $bytes = $res->body();
                    if ($bytes === '') {
                        continue;
                    }

                    $url = $item['url'];
                    $contentType = strtolower((string) $res->header('Content-Type'));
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

                    $storagePath = 'uploads/'.date('Y/m').'/'.Str::random(24).'.'.$ext;
                    Storage::disk('public')->put($storagePath, $bytes);
                    $info = @getimagesizefromstring($bytes);

                    $media = Media::create([
                        'path' => $storagePath,
                        'mime' => $mime,
                        'width' => $info[0] ?? null,
                        'height' => $info[1] ?? null,
                        'alt_text' => Str::limit($item['alt'], 480),
                        'credit' => 'The Daily Star',
                        'rights_confirmed' => true,
                    ]);

                    $item['article']->update([
                        'featured_media_id' => $media->id,
                        'show_image' => true,
                    ]);
                    $downloaded++;
                }
            }

            $this->info("Images downloaded and attached: {$downloaded}.");
        }

        return self::SUCCESS;
    }

    /**
     * @return array<int, array<int, string>>
     */
    private function readXlsxRows(string $filePath): array
    {
        $z = new ZipArchive;
        if ($z->open($filePath) !== true) {
            return [];
        }

        $sharedStrings = [];
        $ssXml = $z->getFromName('xl/sharedStrings.xml');
        if ($ssXml !== false) {
            $sx = simplexml_load_string($ssXml);
            if ($sx) {
                foreach ($sx->si as $si) {
                    $sharedStrings[] = dom_import_simplexml($si)->textContent;
                }
            }
        }

        $sheetXml = $z->getFromName('xl/worksheets/sheet1.xml');
        $z->close();
        if ($sheetXml === false) {
            return [];
        }

        $sx = simplexml_load_string($sheetXml);
        if (! $sx || ! isset($sx->sheetData->row)) {
            return [];
        }

        $rows = [];
        foreach ($sx->sheetData->row as $row) {
            $cols = [];
            foreach ($row->c as $c) {
                $ref = (string) $c['r'];
                $colLetters = preg_replace('/[0-9]+/', '', $ref) ?: 'A';
                $colIdx = $this->colLettersToIndex($colLetters);

                $t = (string) $c['t'];
                $v = isset($c->v) ? (string) $c->v : '';
                if ($t === 's') {
                    $v = $sharedStrings[(int) $v] ?? '';
                } elseif ($t === 'inlineStr' && isset($c->is)) {
                    $v = dom_import_simplexml($c->is)->textContent;
                }
                $cols[$colIdx] = $v;
            }
            if (! empty($cols)) {
                $max = max(array_keys($cols));
                $normalized = [];
                for ($i = 0; $i <= $max; $i++) {
                    $normalized[] = $cols[$i] ?? '';
                }
                $rows[] = $normalized;
            }
        }

        return $rows;
    }

    private function colLettersToIndex(string $letters): int
    {
        $index = 0;
        $letters = strtoupper($letters);
        for ($i = 0; $i < strlen($letters); $i++) {
            $index = $index * 26 + (ord($letters[$i]) - ord('A') + 1);
        }

        return $index - 1;
    }

    private function parseExcelDate(string $serialOrDate, string $timeStr): Carbon
    {
        if (is_numeric($serialOrDate) && (float) $serialOrDate > 25569) {
            $unix = (int) round(((float) $serialOrDate - 25569) * 86400);
            $datePart = gmdate('Y-m-d', $unix);
        } elseif ($serialOrDate !== '') {
            $datePart = Carbon::parse($serialOrDate)->toDateString();
        } else {
            return now();
        }

        $timePart = preg_match('/^\d{1,2}:\d{2}(:\d{2})?$/', $timeStr) ? $timeStr : '00:00:00';

        return Carbon::parse("{$datePart} {$timePart}", 'Asia/Dhaka')->utc();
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

    private function inferCategorySlug(string $url, string $text): string
    {
        $haystack = strtolower($url.' '.$text);

        if (str_contains($haystack, 'human-rights') || str_contains($haystack, 'human rights')) {
            return 'human-rights';
        }
        if (str_contains($haystack, 'court') || str_contains($haystack, 'tribunal') || str_contains($haystack, 'bail') || str_contains($haystack, 'verdict') || str_contains($haystack, 'judge') || str_contains($haystack, 'hc ')) {
            return 'courts-and-law';
        }
        if (str_contains($haystack, 'investigation') || str_contains($haystack, 'probe')) {
            return 'investigations';
        }

        return 'crime-and-justice';
    }
}

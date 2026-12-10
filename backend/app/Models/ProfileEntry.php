<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ProfileEntry extends Model
{
    protected $fillable = [
        'kind',
        'title',
        'organisation',
        'logo_media_id',
        'start_date',
        'end_date',
        'description',
        'url',
        'verified',
        'position',
    ];

    protected $casts = [
        'logo_media_id' => 'integer',
        'start_date' => 'date',
        'end_date' => 'date',
        'verified' => 'boolean',
        'position' => 'integer',
        'created_at' => 'datetime',
        'updated_at' => 'datetime',
    ];

    public function logoMedia(): BelongsTo
    {
        return $this->belongsTo(Media::class, 'logo_media_id');
    }

    public function scopeVerified($query)
    {
        return $query->where('verified', true);
    }

    public function scopeCareer($query)
    {
        return $query->where('kind', 'career');
    }

    public function scopeEducation($query)
    {
        return $query->where('kind', 'education');
    }

    public function scopeRecognition($query)
    {
        return $query->where('kind', 'recognition');
    }

    public function isCurrent(): bool
    {
        return $this->end_date === null;
    }
}

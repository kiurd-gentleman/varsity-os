<?php

namespace App\Models\Partner;

use App\Contracts\HasPermissions;
use App\Models\Aggregator;
use App\Models\Concerns\HasPermissionRegistry;
use App\Models\Concerns\Participates;
use App\Models\PermissionProfile;
use App\Notifications\PortalResetPassword;
use Database\Factories\Partner\UserFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;

/**
 * The partner/aggregator portal's login — table partner_users. `role`
 * distinguishes the two ('partner' | 'aggregator'); `aggregator_id` links
 * an aggregator login to its directory record in `aggregators` (only ever
 * set when role=aggregator).
 *
 * @property int $id
 * @property string $name
 * @property string $email
 * @property string|null $phone
 * @property string $password
 * @property string $role
 * @property int|null $aggregator_id
 * @property bool $active
 */
#[Fillable(['name', 'email', 'phone', 'password', 'role', 'aggregator_id', 'active'])]
#[Hidden(['password', 'remember_token'])]
class User extends Authenticatable implements HasPermissions
{
    use HasFactory, HasPermissionRegistry, Notifiable, Participates, SoftDeletes;

    protected $table = 'partner_users';

    protected function casts(): array
    {
        return ['active' => 'boolean'];
    }

    /** Basename "User" collides with Admin\User and Student\User for the default factory-name convention. */
    protected static function newFactory(): UserFactory
    {
        return UserFactory::new();
    }

    public function aggregator(): BelongsTo
    {
        return $this->belongsTo(Aggregator::class);
    }

    public function permissionProfileKey(): string
    {
        return PermissionProfile::keyFor($this->role, null);
    }

    /** @param  string  $token */
    public function sendPasswordResetNotification($token): void
    {
        $url = route('partner.password.reset', ['token' => $token, 'email' => $this->email]);

        $this->notify(new PortalResetPassword($url));
    }
}

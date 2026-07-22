<?php

namespace App\Models;

// use Illuminate\Contracts\Auth\MustVerifyEmail;
use App\Support\PermissionRegistry;
use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Illuminate\Support\Carbon;
use Laravel\Fortify\Contracts\PasskeyUser;
use Laravel\Fortify\PasskeyAuthenticatable;
use Laravel\Fortify\TwoFactorAuthenticatable;

/**
 * @property int $id
 * @property string $name
 * @property string $email
 * @property Carbon|null $email_verified_at
 * @property string $password
 * @property string $role
 * @property string|null $staff_level
 * @property int|null $branch_id
 * @property string|null $phone
 * @property bool $active
 * @property string|null $two_factor_secret
 * @property string|null $two_factor_recovery_codes
 * @property Carbon|null $two_factor_confirmed_at
 * @property string|null $remember_token
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
#[Fillable(['name', 'email', 'password', 'role', 'staff_level', 'branch_id', 'aggregator_id', 'phone', 'active'])]
#[Hidden(['password', 'two_factor_secret', 'two_factor_recovery_codes', 'remember_token'])]
class User extends Authenticatable implements PasskeyUser
{
    /** @use HasFactory<UserFactory> */
    use HasFactory, Notifiable, PasskeyAuthenticatable, SoftDeletes, TwoFactorAuthenticatable;

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
            'two_factor_confirmed_at' => 'datetime',
            'active' => 'boolean',
        ];
    }

    public function branch(): BelongsTo
    {
        return $this->belongsTo(Branch::class);
    }

    /** Only set for role=aggregator accounts — links the login to its directory record. */
    public function aggregator(): BelongsTo
    {
        return $this->belongsTo(Aggregator::class);
    }

    public function chatThreads(): BelongsToMany
    {
        return $this->belongsToMany(CommunicationThread::class, 'thread_participants')->withPivot('last_read_at')->withTimestamps();
    }

    /**
     * The permission-profile key this user resolves to (e.g. "staff:manager").
     */
    public function permissionProfileKey(): string
    {
        return PermissionProfile::keyFor($this->role, $this->staff_level);
    }

    /**
     * Flat {key: bool} permission map for this user, mirroring the old app's
     * DEFAULT_PERMISSIONS[role] shape so the same permission keys stay meaningful.
     */
    public function permissions(): array
    {
        return app(PermissionRegistry::class)->forProfile($this->permissionProfileKey());
    }

    public function seesAllBranches(): bool
    {
        return (bool) ($this->permissions()['seeAllBranches'] ?? false);
    }
}

<?php

namespace App\Models\Admin;

use App\Contracts\HasPermissions;
use App\Models\Branch;
use App\Models\Concerns\HasPermissionRegistry;
use App\Models\Concerns\Participates;
use App\Models\PermissionProfile;
use Database\Factories\Admin\UserFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Illuminate\Support\Carbon;
use Laravel\Fortify\Contracts\PasskeyUser;
use Laravel\Fortify\PasskeyAuthenticatable;
use Laravel\Fortify\TwoFactorAuthenticatable;

/**
 * The staff/admin portal's login — table admin_users (renamed from the
 * original single `users` table; partner/aggregator/student rows moved out
 * to their own tables — see the 2026_07_26_210000 migration). Every other
 * model in the app that has a User-typed relation (Lead, Task, Client,
 * Payment, etc.) meant *this* class specifically — none of those needed to
 * change.
 *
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
#[Fillable(['name', 'email', 'password', 'role', 'staff_level', 'branch_id', 'phone', 'active'])]
#[Hidden(['password', 'two_factor_secret', 'two_factor_recovery_codes', 'remember_token'])]
class User extends Authenticatable implements HasPermissions, PasskeyUser
{
    /** @use HasFactory<UserFactory> */
    use HasFactory, HasPermissionRegistry, Notifiable, Participates, PasskeyAuthenticatable, SoftDeletes, TwoFactorAuthenticatable;

    protected $table = 'admin_users';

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

    /**
     * The permission-profile key this user resolves to (e.g. "staff:manager").
     */
    public function permissionProfileKey(): string
    {
        return PermissionProfile::keyFor($this->role, $this->staff_level);
    }
}

<?php

namespace App\Models\Student;

use App\Contracts\HasPermissions;
use App\Models\Concerns\HasPermissionRegistry;
use App\Models\Concerns\Participates;
use App\Notifications\PortalResetPassword;
use Database\Factories\Student\UserFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;

/**
 * The student self-service portal's login — table student_users. The only
 * role this portal serves, so `role` is a computed constant rather than a
 * real column (nothing else needs a role value here, but HandleInertiaRequests
 * and the permission profile lookup read `$user->role` generically across
 * all 3 portal models).
 *
 * @property int $id
 * @property string $name
 * @property string $email
 * @property string|null $phone
 * @property string $password
 * @property bool $active
 */
#[Fillable(['name', 'email', 'phone', 'password', 'active'])]
#[Hidden(['password', 'remember_token'])]
class User extends Authenticatable implements HasPermissions
{
    use HasFactory, HasPermissionRegistry, Notifiable, Participates, SoftDeletes;

    protected $table = 'student_users';

    protected function casts(): array
    {
        return ['active' => 'boolean'];
    }

    /** Basename "User" collides with Admin\User and Partner\User for the default factory-name convention. */
    protected static function newFactory(): UserFactory
    {
        return UserFactory::new();
    }

    protected function role(): Attribute
    {
        return Attribute::make(get: fn () => 'student');
    }

    public function permissionProfileKey(): string
    {
        return 'student';
    }

    /** @param  string  $token */
    public function sendPasswordResetNotification($token): void
    {
        $url = route('student.password.reset', ['token' => $token, 'email' => $this->email]);

        $this->notify(new PortalResetPassword($url));
    }
}

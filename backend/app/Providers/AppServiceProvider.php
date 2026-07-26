<?php

namespace App\Providers;

use App\Models\Admin\User as AdminUser;
use App\Models\Partner\User as PartnerUser;
use App\Models\Student\User as StudentUser;
use Carbon\CarbonImmutable;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Database\Eloquent\Relations\Relation;
use Illuminate\Support\Facades\Date;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;
use Illuminate\Validation\Rules\Password;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        $this->configureDefaults();

        // Short, stable aliases for the polymorphic *_type columns
        // (messages.sender_type, commissions.recipient_type,
        // agreements.subject_type, activity_log.user_type,
        // thread_participants.participant_type) — decouples the stored DB
        // value from these classes' namespace/location.
        Relation::enforceMorphMap([
            'admin' => AdminUser::class,
            'partner' => PartnerUser::class,
            'student' => StudentUser::class,
        ]);

        // The AI search proxy — a real cost-control measure now that calls
        // are server-side and no longer bounded only by a browser's own
        // request pace.
        RateLimiter::for('ai', fn ($request) => Limit::perMinute(10)->by($request->user()?->id ?: $request->ip()));
    }

    /**
     * Configure default behaviors for production-ready applications.
     */
    protected function configureDefaults(): void
    {
        Date::use(CarbonImmutable::class);

        DB::prohibitDestructiveCommands(
            app()->isProduction(),
        );

        Password::defaults(fn (): ?Password => app()->isProduction()
            ? Password::min(12)
                ->mixedCase()
                ->letters()
                ->numbers()
                ->symbols()
                ->uncompromised()
            : null,
        );
    }
}

import { usePage } from '@inertiajs/react';
import type { Auth } from '@/types';

/**
 * Reads the permission map shared by HandleInertiaRequests (server-authoritative,
 * backed by the permission_profile_permissions table) — the same `can(key)`
 * mental model as the old app's useAuth().can(key), except the actual
 * enforcement now also happens server-side via Gates/middleware, not just here.
 */
export function usePermissions() {
    const { auth } = usePage<{ auth: Auth }>().props;

    const can = (key: string): boolean => !!auth.permissions[key];

    return {
        can,
        role: auth.role,
        staffLevel: auth.staffLevel,
        branch: auth.branch,
        permissions: auth.permissions,
    };
}

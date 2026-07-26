import { Link, router } from '@inertiajs/react';
import { LogOut } from 'lucide-react';
import {
    DropdownMenuGroup,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu';
import { UserInfo } from '@/components/user-info';
import { useMobileNavigation } from '@/hooks/use-mobile-navigation';
import type { User } from '@/types';

/**
 * Deliberately narrower than the staff portal's UserMenuContent — no
 * Settings link yet. /settings/profile is a shared route (see
 * routes/web.php) but its page still renders inside the staff AppLayout
 * shell, so it's left off here until the partner/student portals get
 * their own settings view.
 */
export function PortalUserMenu({ user }: { user: User }) {
    const cleanup = useMobileNavigation();

    return (
        <>
            <DropdownMenuLabel className="p-0 font-normal">
                <div className="flex items-center gap-2 px-1 py-1.5 text-left text-sm">
                    <UserInfo user={user} showEmail />
                </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuGroup>
                <DropdownMenuItem asChild>
                    <Link
                        className="block w-full cursor-pointer"
                        href="/logout"
                        method="post"
                        as="button"
                        onClick={() => {
                            cleanup();
                            router.flushAll();
                        }}
                        data-test="logout-button"
                    >
                        <LogOut className="mr-2" />
                        Log out
                    </Link>
                </DropdownMenuItem>
            </DropdownMenuGroup>
        </>
    );
}

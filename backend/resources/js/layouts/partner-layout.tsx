import { usePage } from '@inertiajs/react';
import type { PropsWithChildren } from 'react';
import AppLogo from '@/components/app-logo';
import { PortalUserMenu } from '@/components/portal-user-menu';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { UserInfo } from '@/components/user-info';

/**
 * The partner/aggregator portal's own shell — no staff CRM sidebar, no
 * cross-domain links. Kept separate from StudentLayout even though they're
 * nearly identical today, since the two portals are expected to diverge
 * (aggregator team logins, commission sheets — Phase 4-5).
 */
export default function PartnerLayout({ children }: PropsWithChildren) {
    const { auth } = usePage().props;

    return (
        <div className="flex min-h-svh flex-col bg-background">
            <header className="border-b border-sidebar-border/80">
                <div className="mx-auto flex h-16 w-full max-w-5xl items-center gap-4 px-4">
                    <div className="flex items-center">
                        <AppLogo />
                    </div>
                    {auth.user && (
                        <div className="ml-auto">
                            <DropdownMenu>
                                <DropdownMenuTrigger className="flex items-center gap-2 rounded-full outline-none">
                                    <UserInfo user={auth.user} />
                                </DropdownMenuTrigger>
                                <DropdownMenuContent className="w-56" align="end">
                                    <PortalUserMenu user={auth.user} />
                                </DropdownMenuContent>
                            </DropdownMenu>
                        </div>
                    )}
                </div>
            </header>
            <main className="mx-auto w-full max-w-5xl flex-1 p-4">{children}</main>
        </div>
    );
}

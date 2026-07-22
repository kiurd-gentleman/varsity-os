import { Link, usePage } from '@inertiajs/react';
import {
    BadgePercent,
    BarChart3,
    BellRing,
    CalendarClock,
    Coins,
    MessageCircle,
    FileSignature,
    GraduationCap,
    LayoutGrid,
    Megaphone,
    Network,
    ShieldCheck,
    Target,
    Users,
    UserPlus,
    Wallet,
} from 'lucide-react';
import AppLogo from '@/components/app-logo';
import { NavMain } from '@/components/nav-main';
import { NavUser } from '@/components/nav-user';
import {
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarHeader,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
} from '@/components/ui/sidebar';
import { usePermissions } from '@/hooks/use-permissions';
import { dashboard } from '@/routes';
import type { NavItem } from '@/types';

export function AppSidebar() {
    const { can, role } = usePermissions();
    const unreadNotifications = usePage<{ unreadNotifications: number }>().props.unreadNotifications;
    const seesCommissions = can('viewCommissionSheet') || can('manageCommission') || can('seeReferralStatus') || role === 'aggregator';

    // Permission-gated nav, mirroring the old app's sidebar-driven-by-permissions
    // pattern — server-enforced now (the route itself is protected too), this
    // just keeps users from seeing links they aren't allowed to use.
    const mainNavItems: NavItem[] = [
        { title: 'Dashboard', href: dashboard(), icon: LayoutGrid },
        { title: unreadNotifications > 0 ? `Notifications (${unreadNotifications})` : 'Notifications', href: '/notifications', icon: BellRing },
        ...(can('leads') ? [{ title: 'Leads', href: '/leads', icon: UserPlus }] : []),
        ...(can('clients') ? [{ title: 'Clients', href: '/clients', icon: Users }] : []),
        ...(can('tasks') ? [{ title: 'Tasks', href: '/tasks', icon: CalendarClock }] : []),
        ...(can('coursefinder') ? [{ title: 'Course Finder', href: '/courses', icon: GraduationCap }] : []),
        ...(can('scholarships') ? [{ title: 'Scholarships', href: '/scholarships', icon: Target }] : []),
        ...(can('appointments') ? [{ title: 'Appointments', href: '/appointments', icon: CalendarClock }] : []),
        ...(can('marketing') ? [{ title: 'Marketing', href: '/banners', icon: Megaphone }] : []),
        ...(can('viewAgreements') ? [{ title: 'Agreements', href: '/agreements', icon: FileSignature }] : []),
        ...(can('manageAggregators') ? [{ title: 'Aggregators', href: '/aggregators', icon: Network }] : []),
        ...(can('chat') ? [{ title: 'Chat', href: '/chat', icon: MessageCircle }] : []),
        ...(can('payments') ? [{ title: 'Finance', href: '/finance', icon: Wallet }] : []),
        ...(can('manageSalary') ? [{ title: 'Payroll', href: '/payroll', icon: Coins }] : []),
        ...(seesCommissions ? [{ title: 'Commissions', href: '/commissions', icon: BadgePercent }] : []),
        ...(can('dashboard') ? [{ title: 'Reports', href: '/reports', icon: BarChart3 }] : []),
        ...(can('settings') ? [{ title: 'Admin', href: '/admin', icon: ShieldCheck }] : []),
    ];

    return (
        <Sidebar collapsible="icon" variant="inset">
            <SidebarHeader>
                <SidebarMenu>
                    <SidebarMenuItem>
                        <SidebarMenuButton size="lg" asChild>
                            <Link href={dashboard()} prefetch>
                                <AppLogo />
                            </Link>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                </SidebarMenu>
            </SidebarHeader>

            <SidebarContent>
                <NavMain items={mainNavItems} />
            </SidebarContent>

            <SidebarFooter>
                <NavUser />
            </SidebarFooter>
        </Sidebar>
    );
}

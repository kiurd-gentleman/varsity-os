import { Link, usePage } from '@inertiajs/react';
import { FileSignature, GraduationCap, ShieldCheck, UsersRound, Workflow } from 'lucide-react';
import AppLogoIcon from '@/components/app-logo-icon';
import { home } from '@/routes';
import type { AuthLayoutProps } from '@/types';

const FEATURES = [
    {
        icon: Workflow,
        text: 'Leads-to-enrollment pipeline in a single view',
    },
    {
        icon: UsersRound,
        text: 'Real-time collaboration across teams & branches',
    },
    {
        icon: GraduationCap,
        text: 'Course finder, scholarships & agreements built in',
    },
    {
        icon: ShieldCheck,
        text: 'Role-based access control with full audit trails',
    },
];

export default function AuthSplitLayout({
    children,
    title,
    description,
}: AuthLayoutProps) {
    const { name } = usePage().props;
    const brand = name || 'VarsityOS';

    return (
        <div className="grid min-h-dvh lg:grid-cols-2">
            <div className="relative hidden flex-col justify-between overflow-hidden bg-gradient-to-br from-[#08130F] via-[#0B1B18] to-[#0A1420] p-10 text-white lg:flex">
                <div
                    aria-hidden
                    className="pointer-events-none absolute -top-24 -left-24 h-96 w-96 rounded-full bg-emerald-500/25 blur-3xl"
                />
                <div
                    aria-hidden
                    className="pointer-events-none absolute -right-16 -bottom-32 h-[28rem] w-[28rem] rounded-full bg-blue-500/20 blur-3xl"
                />
                <div
                    aria-hidden
                    className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.04)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.04)_1px,transparent_1px)] bg-[size:44px_44px]"
                />

                <Link
                    href={home()}
                    className="relative z-10 flex items-center gap-3 text-lg font-semibold tracking-tight"
                >
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 to-blue-500 shadow-lg shadow-emerald-500/30">
                        <GraduationCap className="h-5 w-5 text-white" />
                    </div>
                    {brand}
                </Link>

                <div className="relative z-10 max-w-md">
                    <h2 className="text-3xl leading-tight font-semibold text-balance">
                        Run your study-abroad consultancy from one command
                        center
                    </h2>
                    <p className="mt-3 text-sm text-white/60">
                        Leads, clients, teams and finances — everything your
                        agency needs, in one place.
                    </p>

                    <ul className="mt-10 space-y-4">
                        {FEATURES.map(({ icon: Icon, text }) => (
                            <li
                                key={text}
                                className="flex items-center gap-3 text-sm text-white/80"
                            >
                                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/10">
                                    <Icon className="h-4 w-4 text-emerald-400" />
                                </span>
                                {text}
                            </li>
                        ))}
                    </ul>
                </div>

                <p className="relative z-10 text-xs text-white/40">
                    &copy; {new Date().getFullYear()} {brand}. Built for
                    education consultancies.
                </p>
            </div>

            <div className="flex flex-col items-center justify-center bg-background p-6 sm:p-10">
                <div className="w-full max-w-sm">
                    <Link
                        href={home()}
                        className="mb-8 flex items-center justify-center gap-2 lg:hidden"
                    >
                        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-emerald-500 to-blue-500">
                            <AppLogoIcon className="size-5 fill-current text-white" />
                        </div>
                        <span className="text-base font-semibold tracking-tight">
                            {brand}
                        </span>
                    </Link>

                    <div className="rounded-2xl border border-border/60 bg-card p-8 shadow-xl shadow-black/5 sm:p-10">
                        <div className="mb-6 space-y-1.5 text-center sm:text-left">
                            <h1 className="text-2xl font-semibold tracking-tight">
                                {title}
                            </h1>
                            <p className="text-sm text-muted-foreground">
                                {description}
                            </p>
                        </div>
                        {children}
                    </div>

                    <p className="mt-6 flex items-center justify-center gap-1.5 text-center text-xs text-muted-foreground">
                        <FileSignature className="h-3.5 w-3.5" />
                        Secure sign-in protected by {brand}
                    </p>
                </div>
            </div>
        </div>
    );
}
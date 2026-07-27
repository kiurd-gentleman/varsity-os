import { Link, usePage } from '@inertiajs/react';
import { Lock, ShieldCheck } from 'lucide-react';
import AppLogoIcon from '@/components/app-logo-icon';
import { home } from '@/routes';
import type { AuthLayoutProps } from '@/types';

const TICKS = Array.from({ length: 12 }, (_, i) => i * 30);

const BOXES = [
    true, true, false,
    true, false, false,
    false, true, false,
    false, false, true,
];

export default function AuthSplitLayout({
    children,
    title,
    description,
}: AuthLayoutProps) {
    const { name } = usePage().props;
    const brand = name || 'VarsityOS';

    return (
        <div className="grid min-h-dvh lg:grid-cols-[1.25fr_1fr]">
            <div className="relative hidden overflow-hidden border-r border-white/10 bg-gradient-to-br from-[#3a3f45] to-[#1e2226] p-10 text-[#dfe4e8] lg:flex lg:flex-col">
                <div
                    aria-hidden
                    className="pointer-events-none absolute inset-0 bg-[repeating-linear-gradient(90deg,rgba(255,255,255,0.02)_0px,rgba(255,255,255,0.02)_2px,transparent_2px,transparent_34px)]"
                />
                <div
                    aria-hidden
                    className="pointer-events-none absolute top-0 left-0 h-72 w-72 rounded-full bg-[radial-gradient(circle,rgba(255,255,255,0.06),transparent_70%)]"
                />
                {[
                    'top-6 left-6',
                    'top-6 right-6',
                    'bottom-6 left-6',
                    'bottom-6 right-6',
                ].map((pos) => (
                    <div
                        key={pos}
                        aria-hidden
                        className={`pointer-events-none absolute ${pos} h-2 w-2 rounded-full bg-[#0f1113] shadow-[inset_0_1px_0_rgba(255,255,255,0.15),0_1px_1px_rgba(0,0,0,0.6)]`}
                    />
                ))}

                <Link
                    href={home()}
                    className="relative z-10 flex items-center gap-3 text-lg font-semibold tracking-tight"
                >
                    <div className="flex h-9 w-9 items-center justify-center rounded-md border border-white/10 bg-[#101214]">
                        <AppLogoIcon className="h-4 w-4 fill-current text-[#e0a63c]" />
                    </div>
                    <span>
                        {brand}
                        <span className="block text-[11px] font-normal tracking-[0.14em] text-white/40 uppercase">
                            Admin vault
                        </span>
                    </span>
                </Link>

                <div className="relative z-10 mt-10 flex items-center gap-8">
                    <div
                        aria-hidden
                        className="relative h-[130px] w-[130px] shrink-0 rounded-full bg-[radial-gradient(circle_at_35%_30%,#4c5259,#23262a_70%)] shadow-[0_10px_24px_rgba(0,0,0,0.4),inset_0_0_0_3px_#111315,inset_0_0_0_6px_rgba(255,255,255,0.05)]"
                    >
                        <div className="absolute inset-3.5 rounded-full border border-white/10" />
                        {TICKS.map((deg) => (
                            <div
                                key={deg}
                                className="absolute top-1.5 left-1/2 h-2.5 w-0.5 origin-[50%_59px] bg-white/15"
                                style={{ transform: `rotate(${deg}deg)` }}
                            />
                        ))}
                        <div
                            className="absolute top-1/2 left-1/2 h-2.5 w-11 -translate-y-1/2 rounded-sm bg-gradient-to-r from-[#e0a63c] to-[#a97620]"
                            style={{ transformOrigin: '0 50%', transform: 'rotate(35deg)' }}
                        />
                    </div>
                    <div className="max-w-md">
                        <h2 className="text-2xl leading-tight font-semibold text-balance">
                            Nothing moves without your combination.
                        </h2>
                        <p className="mt-3 text-sm text-white/50">
                            Branches, payroll and permissions, sealed behind
                            one console only admins can open.
                        </p>
                    </div>
                </div>

                <div className="relative z-10 mt-10">
                    <div className="grid grid-cols-6 gap-1.5">
                        {BOXES.map((active, i) => (
                            <div
                                key={i}
                                className={`relative flex aspect-square items-center justify-center rounded-[3px] border ${active ? 'border-[#5fbf7a]' : 'border-white/10'} bg-white/[0.02]`}
                            >
                                <div
                                    className={`h-1 w-1 rounded-full ${active ? 'bg-[#5fbf7a] shadow-[0_0_5px_#5fbf7a]' : 'bg-white/25'}`}
                                />
                            </div>
                        ))}
                    </div>
                    <p className="mt-3 text-xs tracking-wide text-white/40 uppercase">
                        Every branch has its own vault
                    </p>
                </div>

                <p className="relative z-10 mt-10 flex items-center gap-1.5 text-xs text-white/30">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    &copy; {new Date().getFullYear()} {brand}. All admin
                    activity is logged and audited.
                </p>
            </div>

            <div className="flex flex-col items-center justify-center bg-black/10 p-6 sm:p-10">
                <div className="w-full max-w-sm">
                    <Link
                        href={home()}
                        className="mb-8 flex items-center justify-center gap-2 lg:hidden"
                    >
                        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-[#3a3f45] to-[#1e2226]">
                            <AppLogoIcon className="size-5 fill-current text-[#e0a63c]" />
                        </div>
                        <span className="text-base font-semibold tracking-tight">
                            {brand}
                        </span>
                    </Link>

                    <div className="rounded-[10px] border border-white/10 bg-[#181a1c] shadow-[0_20px_50px_-20px_rgba(0,0,0,0.6)]">
                        <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
                            <span className="text-xs font-medium text-[#dfe4e8]/80">
                                Vault access
                            </span>
                            <span className="flex items-center gap-1.5 text-[11px] font-medium tracking-wide text-[#5fbf7a] uppercase">
                                <span className="h-1.5 w-1.5 rounded-full bg-[#5fbf7a] shadow-[0_0_6px_#5fbf7a]" />
                                Secured
                            </span>
                        </div>

                        <div className="p-6 sm:p-8">
                            <div className="mb-6 space-y-1.5">
                                <h1 className="text-2xl font-semibold tracking-tight text-[#dfe4e8]">
                                    {title}
                                </h1>
                                <p className="text-sm text-[#9aa4ab]">
                                    {description}
                                </p>
                            </div>
                            {children}
                        </div>
                    </div>

                    <p className="mt-6 flex items-center justify-center gap-1.5 text-center text-xs text-muted-foreground">
                        <Lock className="h-3.5 w-3.5" />
                        Vault access secured by {brand}
                    </p>
                </div>
            </div>
        </div>
    );
}

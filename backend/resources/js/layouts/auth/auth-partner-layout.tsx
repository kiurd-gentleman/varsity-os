import { Link, usePage } from '@inertiajs/react';
import { Handshake } from 'lucide-react';
import { home } from '@/routes';
import type { AuthLayoutProps } from '@/types';

const CITIES = [
    { label: 'Your agency', top: '46%', left: '8%', home: true },
    { label: 'Toronto', top: '14%', left: '38%' },
    { label: 'Melbourne', top: '58%', left: '52%' },
    { label: 'Munich', top: '20%', left: '76%' },
    { label: 'Manchester', top: '72%', left: '82%' },
];

export default function AuthPartnerLayout({
    children,
    title,
    description,
}: AuthLayoutProps) {
    const { name } = usePage().props;
    const brand = name || 'VarsityOS';

    return (
        <div className="grid min-h-dvh lg:grid-cols-[1.15fr_1fr]">
            <div className="relative hidden overflow-hidden bg-[#e7ddc6] p-10 text-[#25301f] lg:flex lg:flex-col">
                <div
                    aria-hidden
                    className="pointer-events-none absolute top-[15%] left-[15%] h-72 w-72 rounded-full bg-[#2f5c52]/[0.08] blur-3xl"
                />
                <div
                    aria-hidden
                    className="pointer-events-none absolute right-[15%] bottom-[10%] h-72 w-72 rounded-full bg-[#a13c2b]/[0.06] blur-3xl"
                />

                <Link
                    href={home()}
                    className="relative z-10 mb-8 flex items-center gap-3"
                    style={{ fontFamily: 'Georgia, serif' }}
                >
                    <div className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-[#2f5c52] text-[#2f5c52]">
                        <Handshake className="h-4 w-4" />
                    </div>
                    <span>
                        <span className="block text-[1.02rem] font-bold">
                            {brand}
                        </span>
                        <span className="block font-sans text-[10px] font-semibold tracking-[0.14em] text-[#2f5c52] uppercase">
                            Partner network
                        </span>
                    </span>
                </Link>

                <div className="relative z-10 max-w-md">
                    <h2
                        className="mb-2 text-[1.75rem] leading-tight font-bold text-balance"
                        style={{ fontFamily: 'Georgia, serif' }}
                    >
                        Every route your students take, mapped.
                    </h2>
                    <p className="mb-8 max-w-[34ch] text-sm leading-relaxed text-[#54604a]">
                        From your first referral to their visa stamp — see
                        the whole journey, and what it earns you.
                    </p>
                </div>

                <div className="relative z-10 h-56 rounded-md border border-[#c7b98f] bg-white/25">
                    <svg
                        viewBox="0 0 400 220"
                        preserveAspectRatio="none"
                        className="absolute inset-0 h-full w-full"
                        aria-hidden
                    >
                        <path
                            d="M32,101 C120,60 150,40 152,32"
                            fill="none"
                            stroke="#2f5c52"
                            strokeWidth="1.4"
                            strokeDasharray="4 4"
                            opacity="0.65"
                        />
                        <path
                            d="M32,101 C140,150 180,130 208,128"
                            fill="none"
                            stroke="#2f5c52"
                            strokeWidth="1.4"
                            strokeDasharray="4 4"
                            opacity="0.65"
                        />
                        <path
                            d="M32,101 C220,90 260,50 304,44"
                            fill="none"
                            stroke="#2f5c52"
                            strokeWidth="1.4"
                            strokeDasharray="4 4"
                            opacity="0.65"
                        />
                        <path
                            d="M208,128 C260,140 300,160 328,158"
                            fill="none"
                            stroke="#2f5c52"
                            strokeWidth="1.4"
                            strokeDasharray="4 4"
                            opacity="0.65"
                        />
                    </svg>
                    {CITIES.map((city) => (
                        <div
                            key={city.label}
                            className="absolute flex flex-col items-center"
                            style={{ top: city.top, left: city.left }}
                        >
                            <span className="h-2.5 w-2.5 rounded-full bg-[#a13c2b] shadow-[0_0_0_3px_rgba(161,60,43,0.18)]" />
                            <span className="mt-1 font-sans text-[10px] font-bold whitespace-nowrap">
                                {city.label}
                            </span>
                        </div>
                    ))}
                </div>

                <div className="relative z-10 mt-6 flex items-center gap-3">
                    <div
                        className="flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-full border-2 border-[#a13c2b] text-center text-[10px] leading-none font-bold tracking-wide text-[#a13c2b] uppercase"
                        style={{ transform: 'rotate(-8deg)' }}
                    >
                        Gold
                        <span className="mt-0.5 text-[9px]">tier</span>
                    </div>
                    <p className="font-sans text-sm text-[#54604a]">
                        Gold-tier partner since 2022 — priority commission
                        &amp; a co-branded microsite included.
                    </p>
                </div>
            </div>

            <div className="flex flex-col items-center justify-center bg-background p-6 sm:p-10">
                <div className="w-full max-w-sm">
                    <Link
                        href={home()}
                        className="mb-8 flex items-center justify-center gap-2 lg:hidden"
                    >
                        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#2f5c52]">
                            <Handshake className="size-4 text-[#e7ddc6]" />
                        </div>
                        <span className="text-base font-semibold tracking-tight">
                            {brand}
                        </span>
                    </Link>

                    <div className="border border-[#c7b98f] bg-[#f4efe0] shadow-xl shadow-black/5">
                        <div className="flex items-center justify-between bg-[#2f5c52] px-6 py-3.5 text-[11px] font-semibold tracking-[0.12em] text-[#f4efe0] uppercase">
                            <span>Partner access</span>
                            <span>No. 00482</span>
                        </div>

                        <div className="p-6 sm:p-8">
                            <div
                                className="mb-6 space-y-1.5"
                                style={{ fontFamily: 'Georgia, serif' }}
                            >
                                <h1 className="text-2xl font-bold tracking-tight text-[#25301f]">
                                    {title}
                                </h1>
                                <p className="font-sans text-sm text-[#5c684f]">
                                    {description}
                                </p>
                            </div>
                            {children}

                            <div className="mt-5 border-t border-dashed border-[#c7b98f] pt-3 font-mono text-[10px] leading-relaxed tracking-wide break-all text-[#8a9077] select-none">
                                P&lt;VOSPARTNER&lt;&lt;AGENCY&lt;ACCESS&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;
                                <br />
                                0048200482VOS4821006M3001019&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;&lt;04
                            </div>
                        </div>
                    </div>

                    <p className="mt-6 text-center text-xs text-muted-foreground">
                        Need access? Contact your {brand} account manager
                    </p>
                </div>
            </div>
        </div>
    );
}

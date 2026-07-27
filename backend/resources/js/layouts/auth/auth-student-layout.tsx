import { Link, usePage } from '@inertiajs/react';
import { GraduationCap } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { home } from '@/routes';
import type { AuthLayoutProps } from '@/types';

const FLIGHT_ROUTE = 'M 30 140 C 250 40, 480 40, 690 50';

export default function AuthStudentLayout({
    children,
    title,
    description,
}: AuthLayoutProps) {
    const { name } = usePage().props;
    const brand = name || 'VarsityOS';
    const svgRef = useRef<SVGSVGElement>(null);

    useEffect(() => {
        if (
            window.matchMedia('(prefers-reduced-motion: reduce)').matches &&
            svgRef.current
        ) {
            svgRef.current.pauseAnimations();
        }
    }, []);

    return (
        <div className="flex min-h-dvh flex-col bg-gradient-to-b from-[#161335] via-[#2f2145] to-[#a85138] text-[#faf3e4]">
            <div className="relative h-[270px] overflow-hidden">
                <div
                    aria-hidden
                    className="pointer-events-none absolute inset-0 opacity-80 bg-[radial-gradient(1px_1px_at_12%_20%,rgba(255,255,255,0.8),transparent),radial-gradient(1px_1px_at_28%_45%,rgba(255,255,255,0.6),transparent),radial-gradient(1px_1px_at_47%_15%,rgba(255,255,255,0.7),transparent),radial-gradient(1px_1px_at_63%_35%,rgba(255,255,255,0.5),transparent),radial-gradient(1px_1px_at_81%_22%,rgba(255,255,255,0.7),transparent),radial-gradient(1px_1px_at_92%_48%,rgba(255,255,255,0.5),transparent)]"
                />

                {[
                    { top: '26%', size: 'h-9 w-[120px]', dur: '34s', delay: '0s' },
                    { top: '44%', size: 'h-7 w-[90px]', dur: '26s', delay: '4s' },
                    { top: '12%', size: 'h-6 w-[70px]', dur: '40s', delay: '10s' },
                ].map((cloud, i) => (
                    <div
                        key={i}
                        aria-hidden
                        className={`motion-safe:animate-[drift-cloud_var(--dur)_linear_infinite] pointer-events-none absolute -left-[15%] rounded-full bg-white/[0.14] blur-[6px] ${cloud.size}`}
                        style={{
                            top: cloud.top,
                            // @ts-expect-error -- custom property consumed by the arbitrary animation duration above
                            '--dur': cloud.dur,
                            animationDelay: cloud.delay,
                        }}
                    />
                ))}

                <Link
                    href={home()}
                    className="relative z-10 mt-5 ml-6 inline-flex items-center gap-2.5 sm:ml-8"
                >
                    <div className="flex h-8 w-8 items-center justify-center rounded-md bg-white/15 backdrop-blur-sm">
                        <GraduationCap className="h-4 w-4 text-white" />
                    </div>
                    <span className="font-semibold tracking-tight text-white">
                        {brand}
                    </span>
                </Link>

                <div className="relative z-10 px-6 pt-4 text-center sm:px-8">
                    <h2 className="text-xl font-bold tracking-tight text-balance text-white [text-shadow:0_2px_10px_rgba(0,0,0,0.3)] sm:text-2xl">
                        Wherever you&rsquo;re headed, we&rsquo;ll help you
                        land.
                    </h2>
                    <p className="mt-1 text-sm text-white/65">
                        Log in to keep your application moving.
                    </p>
                </div>

                <div className="relative mt-2 h-[170px]">
                    <svg
                        ref={svgRef}
                        className="absolute inset-0 h-full w-full overflow-visible"
                        viewBox="0 0 720 170"
                        preserveAspectRatio="none"
                        aria-hidden
                    >
                        <path
                            id="flight-route"
                            d={FLIGHT_ROUTE}
                            fill="none"
                            stroke="rgba(250,243,228,0.35)"
                            strokeWidth={2}
                            strokeDasharray="6 6"
                        />
                        <path
                            fill="#ffffff"
                            d="M -6.8,5.9 L 6.8,0 L -6.8,-5.9 L -6.8,-1.3 L 2.9,0 L -6.8,1.3 Z"
                            style={{
                                filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.4))',
                            }}
                        >
                            <animateMotion
                                dur="8s"
                                repeatCount="indefinite"
                                rotate="auto"
                            >
                                <mpath xlinkHref="#flight-route" />
                            </animateMotion>
                            <animate
                                attributeName="opacity"
                                values="0;1;1;0"
                                keyTimes="0;0.06;0.94;1"
                                dur="8s"
                                repeatCount="indefinite"
                            />
                        </path>
                    </svg>

                    <div
                        className="absolute flex -translate-x-1/2 flex-col items-center gap-1"
                        style={{ bottom: '14%', left: '2%' }}
                    >
                        <span className="h-2.5 w-2.5 rounded-full bg-[#f2a33d] shadow-[0_0_8px_rgba(242,163,61,0.6)]" />
                        <span className="text-[11px] font-semibold tracking-wide text-white/85">
                            Home
                        </span>
                    </div>
                    <div
                        className="absolute flex translate-x-1/2 flex-col items-center gap-1"
                        style={{ bottom: '66%', right: '2%' }}
                    >
                        <span className="h-2.5 w-2.5 rounded-full bg-[#f2a33d] shadow-[0_0_8px_rgba(242,163,61,0.6)]" />
                        <span className="text-[11px] font-semibold tracking-wide text-white/85">
                            Destination
                        </span>
                    </div>
                </div>
            </div>

            <div className="relative flex flex-1 items-center justify-center px-4 pt-2 pb-10 sm:px-8">
                <div
                    aria-hidden
                    className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_1px_1px,rgba(250,243,228,0.05)_1px,transparent_0)] bg-[size:20px_20px]"
                />

                <div className="relative z-10 grid w-full max-w-3xl grid-cols-1 overflow-hidden rounded-2xl bg-[#faf3e4] text-[#241d12] shadow-[0_30px_60px_-20px_rgba(0,0,0,0.55)] sm:grid-cols-[1fr_auto]">
                    <div className="p-8 sm:p-9">
                        <div className="mb-5 flex items-center justify-between text-[11px] tracking-[0.14em] text-[#a8895a] uppercase">
                            <span>Boarding pass · Student portal</span>
                            <span className="font-mono tracking-[0.06em]">
                                VOS-2291
                            </span>
                        </div>
                        <div className="mb-6 space-y-1.5">
                            <h1 className="text-2xl font-extrabold tracking-tight">
                                {title}
                            </h1>
                            <p className="text-sm text-[#6b5c3f]">
                                {description}
                            </p>
                        </div>
                        {children}
                    </div>

                    <div className="hidden w-[150px] flex-col justify-between border-l-2 border-dashed border-[#d9c9a3] bg-[repeating-linear-gradient(180deg,transparent_0_6px,rgba(36,29,18,0.04)_6px_7px)] p-5 sm:flex">
                        <div>
                            <p className="text-[10px] tracking-[0.09em] text-[#9a8a63] uppercase">
                                Gate
                            </p>
                            <p className="mb-3 font-mono text-sm font-bold">
                                DASH-01
                            </p>
                            <p className="text-[10px] tracking-[0.09em] text-[#9a8a63] uppercase">
                                Seq
                            </p>
                            <p className="font-mono text-sm font-bold">
                                0042
                            </p>
                        </div>
                        <div
                            aria-hidden
                            className="h-9 bg-[repeating-linear-gradient(90deg,#241d12_0_2px,transparent_2px_4px,#241d12_4px_5px,transparent_5px_9px)] opacity-85"
                        />
                    </div>
                </div>
            </div>
        </div>
    );
}

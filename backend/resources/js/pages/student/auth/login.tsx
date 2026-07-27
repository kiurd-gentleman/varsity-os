import { Form, Head } from '@inertiajs/react';
import { CheckCircle2, Mail } from 'lucide-react';
import InputError from '@/components/input-error';
import PasswordInput from '@/components/password-input';
import TextLink from '@/components/text-link';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';

export default function StudentLogin({ status }: { status?: string }) {
    return (
        <>
            <Head title="Student log in" />

            {/* Relative path, not the Wayfinder helper — see partner/auth/login.tsx for why. */}
            <Form
                action="/login"
                method="post"
                resetOnSuccess={['password']}
                className="flex flex-col gap-6"
            >
                {({ processing, errors }) => (
                    <div className="grid gap-6">
                        <div className="grid gap-2">
                            <Label
                                htmlFor="email"
                                className="text-xs tracking-wide text-[#9a8a63] uppercase"
                            >
                                Email address
                            </Label>
                            <div className="relative">
                                <Mail className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-[#9a8a63]/70" />
                                <Input
                                    id="email"
                                    type="email"
                                    name="email"
                                    required
                                    autoFocus
                                    autoComplete="email"
                                    placeholder="you@email.com"
                                    className="border-[#d9c9a3] bg-[#fffdf7] pl-9 text-[#241d12] placeholder:text-[#9a8a63]/70 focus-visible:border-[#c98a2e] focus-visible:ring-[#f2a33d]/25"
                                />
                            </div>
                            <InputError message={errors.email} />
                        </div>

                        <div className="grid gap-2">
                            <div className="flex items-center">
                                <Label
                                    htmlFor="password"
                                    className="text-xs tracking-wide text-[#9a8a63] uppercase"
                                >
                                    Password
                                </Label>
                                <TextLink
                                    href="/forgot-password"
                                    className="ml-auto text-sm font-semibold text-[#a8672a] decoration-[#a8672a]/40"
                                >
                                    Forgot your password?
                                </TextLink>
                            </div>
                            <PasswordInput
                                id="password"
                                name="password"
                                required
                                autoComplete="current-password"
                                placeholder="Password"
                                className="border-[#d9c9a3] bg-[#fffdf7] text-[#241d12] placeholder:text-[#9a8a63]/70 focus-visible:border-[#c98a2e] focus-visible:ring-[#f2a33d]/25 [&+button]:text-[#9a8a63]/80 [&+button:hover]:text-[#241d12]"
                            />
                            <InputError message={errors.password} />
                        </div>

                        <div className="flex items-center space-x-3">
                            <Checkbox
                                id="remember"
                                name="remember"
                                className="border-[#d9c9a3] data-[state=checked]:border-[#c98a2e] data-[state=checked]:bg-[#c98a2e] data-[state=checked]:text-[#fffdf7]"
                            />
                            <Label htmlFor="remember" className="text-[#241d12]">
                                Remember me
                            </Label>
                        </div>

                        <Button
                            type="submit"
                            className="w-full bg-gradient-to-r from-[#f2a33d] to-[#e2762f] font-extrabold text-[#241a08] shadow-lg shadow-black/10 transition-all hover:brightness-105"
                            disabled={processing}
                        >
                            {processing && <Spinner />}
                            Continue
                        </Button>
                    </div>
                )}
            </Form>

            {status && (
                <div className="mt-4 flex items-center justify-center gap-2 rounded-lg bg-emerald-500/10 py-2 text-center text-sm font-medium text-emerald-600 dark:text-emerald-400">
                    <CheckCircle2 className="size-4" />
                    {status}
                </div>
            )}
        </>
    );
}

StudentLogin.layout = {
    title: 'Welcome back',
    description: 'Log in to track your applications and message your team',
};

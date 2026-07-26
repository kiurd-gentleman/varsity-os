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

export default function PartnerLogin({ status }: { status?: string }) {
    return (
        <>
            <Head title="Partner log in" />

            {/*
                Plain relative path, not the Wayfinder helper — this route
                has a domain() constraint, and Wayfinder bakes an absolute
                URL for it at build time with no live request to infer the
                dev port from, so it's wrong in local dev (works in prod on
                a default port). A relative path always resolves against
                the current page's own origin, which is exactly right here
                since login never needs to leave its own portal's domain.
            */}
            <Form
                action="/login"
                method="post"
                resetOnSuccess={['password']}
                className="flex flex-col gap-6"
            >
                {({ processing, errors }) => (
                    <div className="grid gap-6">
                        <div className="grid gap-2">
                            <Label htmlFor="email">Email address</Label>
                            <div className="relative">
                                <Mail className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                                <Input
                                    id="email"
                                    type="email"
                                    name="email"
                                    required
                                    autoFocus
                                    autoComplete="email"
                                    placeholder="email@example.com"
                                    className="pl-9"
                                />
                            </div>
                            <InputError message={errors.email} />
                        </div>

                        <div className="grid gap-2">
                            <div className="flex items-center">
                                <Label htmlFor="password">Password</Label>
                                <TextLink href="/forgot-password" className="ml-auto text-sm">
                                    Forgot your password?
                                </TextLink>
                            </div>
                            <PasswordInput
                                id="password"
                                name="password"
                                required
                                autoComplete="current-password"
                                placeholder="Password"
                            />
                            <InputError message={errors.password} />
                        </div>

                        <div className="flex items-center space-x-3">
                            <Checkbox id="remember" name="remember" />
                            <Label htmlFor="remember">Remember me</Label>
                        </div>

                        <Button type="submit" className="w-full" disabled={processing}>
                            {processing && <Spinner />}
                            Log in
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

PartnerLogin.layout = {
    title: 'Partner portal',
    description: 'Log in to your partner account',
};

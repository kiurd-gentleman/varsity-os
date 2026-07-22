import { Head, Link } from '@inertiajs/react';
import { ShieldCheck, Building2, ScrollText, Users } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

const LINKS = [
    { href: '/admin/users', title: 'Users', description: 'Create staff/partner/student accounts, assign roles and branches.', icon: Users },
    { href: '/admin/branches', title: 'Branches', description: 'Create and manage branch locations.', icon: Building2 },
    { href: '/admin/permissions', title: 'Roles & Permissions', description: 'Edit the permission matrix — changes apply immediately.', icon: ShieldCheck },
    { href: '/admin/audit-log', title: 'Audit Log', description: 'Immutable trail of every create/update/delete across the system.', icon: ScrollText },
];

export default function AdminIndex() {
    return (
        <>
            <Head title="Admin" />
            <div className="flex h-full flex-1 flex-col gap-4 p-4">
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    {LINKS.map((link) => (
                        <Link key={link.href} href={link.href}>
                            <Card className="h-full transition-colors hover:bg-muted/50">
                                <CardHeader>
                                    <link.icon className="mb-2 size-6 text-muted-foreground" />
                                    <CardTitle className="text-base">{link.title}</CardTitle>
                                </CardHeader>
                                <CardContent className="text-sm text-muted-foreground">{link.description}</CardContent>
                            </Card>
                        </Link>
                    ))}
                </div>
            </div>
        </>
    );
}

AdminIndex.layout = {
    breadcrumbs: [{ title: 'Admin', href: '/admin' }],
};

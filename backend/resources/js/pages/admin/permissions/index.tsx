import { Head, router } from '@inertiajs/react';
import { Switch } from '@/components/ui/switch';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { dashboard } from '@/routes';

type Permission = { key: string; label: string; category: string | null };
type Profile = { key: string; label: string; grants: Record<string, boolean> };

export default function PermissionsIndex({ permissions, profiles }: { permissions: Permission[]; profiles: Profile[] }) {
    const toggle = (profileKey: string, permissionKey: string, allowed: boolean) => {
        router.patch(
            '/admin/permissions',
            { profile_key: profileKey, permission_key: permissionKey, allowed },
            { preserveScroll: true, preserveState: true },
        );
    };

    return (
        <>
            <Head title="Roles & Permissions" />
            <div className="flex h-full flex-1 flex-col gap-4 p-4">
                <p className="text-sm text-muted-foreground">
                    Changes apply immediately — no deploy needed, same as the old app&apos;s settings.permissions[role] override.
                </p>
                <div className="overflow-x-auto rounded-xl border">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead className="sticky left-0 bg-background">Permission</TableHead>
                                {profiles.map((p) => (
                                    <TableHead key={p.key} className="text-center">
                                        {p.label}
                                    </TableHead>
                                ))}
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {permissions.map((perm) => (
                                <TableRow key={perm.key}>
                                    <TableCell className="sticky left-0 bg-background font-medium">{perm.label}</TableCell>
                                    {profiles.map((profile) => (
                                        <TableCell key={profile.key} className="text-center">
                                            <Switch
                                                checked={!!profile.grants[perm.key]}
                                                onCheckedChange={(v) => toggle(profile.key, perm.key, v)}
                                            />
                                        </TableCell>
                                    ))}
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </div>
            </div>
        </>
    );
}

PermissionsIndex.layout = {
    breadcrumbs: [
        { title: 'Dashboard', href: dashboard() },
        { title: 'Admin', href: '/admin' },
        { title: 'Permissions', href: '/admin/permissions' },
    ],
};

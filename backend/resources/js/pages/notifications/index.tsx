import { Head, Link, router } from '@inertiajs/react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { dashboard } from '@/routes';
import type { Paginated } from '@/types';

type NotificationRow = {
    id: string;
    data: { title: string; body: string; link: string | null };
    read_at: string | null;
    created_at: string;
};

export default function NotificationsIndex({ notifications }: { notifications: Paginated<NotificationRow> }) {
    const markRead = (id: string) => router.patch(`/notifications/${id}/read`, {}, { preserveScroll: true });
    const markAllRead = () => router.patch('/notifications/read-all', {}, { preserveScroll: true });

    return (
        <>
            <Head title="Notifications" />
            <div className="flex h-full flex-1 flex-col gap-4 p-4">
                <Button size="sm" variant="outline" className="ml-auto" onClick={markAllRead}>
                    Mark all read
                </Button>
                <div className="grid gap-2">
                    {notifications.data.map((n) => (
                        <Card key={n.id} className={n.read_at ? 'opacity-60' : ''}>
                            <CardContent className="flex items-center justify-between py-3">
                                <div>
                                    <div className="font-medium">{n.data.title}</div>
                                    <div className="text-sm text-muted-foreground">{n.data.body}</div>
                                </div>
                                <div className="flex items-center gap-2">
                                    {n.data.link && (
                                        <Link href={n.data.link} className="text-sm text-primary underline-offset-4 hover:underline">
                                            View
                                        </Link>
                                    )}
                                    {!n.read_at && (
                                        <Button size="sm" variant="ghost" onClick={() => markRead(n.id)}>
                                            Mark read
                                        </Button>
                                    )}
                                </div>
                            </CardContent>
                        </Card>
                    ))}
                    {notifications.data.length === 0 && <p className="text-sm text-muted-foreground">No notifications yet.</p>}
                </div>
            </div>
        </>
    );
}

NotificationsIndex.layout = {
    breadcrumbs: [
        { title: 'Dashboard', href: dashboard() },
        { title: 'Notifications', href: '/notifications' },
    ],
};

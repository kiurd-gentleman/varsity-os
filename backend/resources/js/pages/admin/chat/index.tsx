import { Head, Link, router } from '@inertiajs/react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { dashboard } from '@/routes';

type Person = { id: number; name: string; type: 'admin' | 'partner' | 'student' };
type Thread = { id: number; participants: Person[] };

export default function ChatIndex({ threads, contacts }: { threads: Thread[]; contacts: Person[] }) {
    const start = (contact: Person) => router.post(`/chat/start/${contact.type}/${contact.id}`);

    return (
        <>
            <Head title="Chat" />
            <div className="flex h-full flex-1 gap-4 p-4">
                <div className="w-1/3 space-y-2">
                    <h2 className="text-sm font-semibold text-muted-foreground">Conversations</h2>
                    {threads.map((t) => (
                        <Link key={t.id} href={`/chat/${t.id}`}>
                            <Card className="transition-colors hover:bg-muted/50">
                                <CardContent className="py-3 text-sm">
                                    {t.participants.map((p) => p.name).join(', ')}
                                </CardContent>
                            </Card>
                        </Link>
                    ))}
                    {threads.length === 0 && <p className="text-sm text-muted-foreground">No conversations yet.</p>}
                </div>
                <div className="w-2/3">
                    <Card>
                        <CardHeader>
                            <CardTitle className="text-base">Start a conversation</CardTitle>
                        </CardHeader>
                        <CardContent className="grid gap-2">
                            {contacts.map((c) => (
                                <button
                                    key={`${c.type}-${c.id}`}
                                    onClick={() => start(c)}
                                    className="rounded-md border p-2 text-left text-sm hover:bg-muted/50"
                                >
                                    {c.name}
                                </button>
                            ))}
                        </CardContent>
                    </Card>
                </div>
            </div>
        </>
    );
}

ChatIndex.layout = {
    breadcrumbs: [
        { title: 'Dashboard', href: dashboard() },
        { title: 'Chat', href: '/chat' },
    ],
};

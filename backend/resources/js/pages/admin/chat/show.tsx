import { Head, router, useForm, usePage } from '@inertiajs/react';
import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { dashboard } from '@/routes';
import type { Auth } from '@/types';

type PortalType = 'admin' | 'partner' | 'student';
type Person = { id: number; name: string; type?: PortalType };
type MessageRow = { id: number; body: string; sender_id: number; sender: Person; created_at: string };
type Thread = { id: number; participants: Person[] };

export default function ChatShow({ thread, messages: initialMessages }: { thread: Thread; messages: MessageRow[] }) {
    const { auth } = usePage<{ auth: Auth }>().props;
    // The current portal's own morph type — messages from *this* guard all
    // carry it, so "is this my message" can't be fooled by a different
    // portal's row sharing the same numeric id.
    const myType: PortalType = auth.role === 'partner' || auth.role === 'aggregator' ? 'partner' : auth.role === 'student' ? 'student' : 'admin';
    const [messages, setMessages] = useState(initialMessages);
    const form = useForm({ body: '' });
    const bottomRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        let channel: ReturnType<typeof window.Echo.private> | undefined;

        import('@/echo').then(() => {
            channel = window.Echo.private(`thread.${thread.id}`).listen(
                '.message.sent',
                (e: Omit<MessageRow, 'sender'> & { sender_type: PortalType; sender_name: string }) => {
                    setMessages((prev) => [
                        ...prev,
                        { id: e.id, body: e.body, sender_id: e.sender_id, sender: { id: e.sender_id, name: e.sender_name, type: e.sender_type }, created_at: e.created_at },
                    ]);
                },
            );
        });

        return () => {
            channel?.stopListening('.message.sent');
            window.Echo?.leave(`thread.${thread.id}`);
        };
    }, [thread.id]);

    useEffect(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }), [messages]);

    const isMine = (m: MessageRow) => m.sender_id === auth.user.id && (m.sender.type ?? 'admin') === myType;

    const send = () => {
        const body = form.data.body.trim();

        if (!body) {
            return;
        }

        form.setData('body', '');
        setMessages((prev) => [
            ...prev,
            { id: Date.now(), body, sender_id: auth.user.id, sender: { id: auth.user.id, name: auth.user.name, type: myType }, created_at: new Date().toISOString() },
        ]);
        router.post(`/chat/${thread.id}/messages`, { body }, { preserveScroll: true });
    };

    return (
        <>
            <Head title="Chat" />
            <div className="flex h-full flex-1 flex-col gap-2 p-4">
                <h2 className="text-sm font-semibold text-muted-foreground">{thread.participants.map((p) => p.name).join(', ')}</h2>
                <div className="flex-1 space-y-2 overflow-y-auto rounded-xl border p-3">
                    {messages.map((m) => (
                        <div key={m.id} className={`flex ${isMine(m) ? 'justify-end' : 'justify-start'}`}>
                            <div className={`max-w-[70%] rounded-lg px-3 py-2 text-sm ${isMine(m) ? 'bg-primary text-primary-foreground' : 'bg-muted'}`}>{m.body}</div>
                        </div>
                    ))}
                    <div ref={bottomRef} />
                </div>
                <div className="flex gap-2">
                    <Input
                        value={form.data.body}
                        onChange={(e) => form.setData('body', e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && send()}
                        placeholder="Type a message…"
                    />
                    <Button onClick={send}>Send</Button>
                </div>
            </div>
        </>
    );
}

ChatShow.layout = {
    breadcrumbs: [
        { title: 'Dashboard', href: dashboard() },
        { title: 'Chat', href: '/chat' },
    ],
};

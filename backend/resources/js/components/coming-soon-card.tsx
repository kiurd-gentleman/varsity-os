import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

/**
 * Mirrors the old app's ModulePlaceholder pattern (App.jsx) — an honest
 * empty state for widgets whose backing module hasn't been built yet,
 * rather than showing fabricated data.
 */
export function ComingSoonCard({ title, phase, description }: { title: string; phase: string; description?: string }) {
    return (
        <Card className="border-dashed">
            <CardHeader>
                <CardTitle className="text-sm font-medium text-muted-foreground">{title}</CardTitle>
            </CardHeader>
            <CardContent>
                <p className="text-sm text-muted-foreground">
                    {description ?? 'This widget goes live once its module is built.'} <span className="font-medium text-foreground">{phase}</span>.
                </p>
            </CardContent>
        </Card>
    );
}

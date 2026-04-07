
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

type StatsCardProps = {
    title: string;
    value: string;
    icon: LucideIcon;
    description?: string;
    onClick?: () => void;
    urgent?: boolean;
};

export function StatsCard({ title, value, icon: Icon, description, onClick, urgent }: StatsCardProps) {
    return (
        <Card 
            className={cn(
                "transition-all duration-300",
                onClick && "cursor-pointer hover:bg-muted/50",
                urgent && "border-destructive bg-destructive/5 animate-pulse shadow-[0_0_15px_rgba(239,68,68,0.2)]"
            )}
            onClick={onClick}
        >
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">{title}</CardTitle>
                <Icon className={cn("h-4 w-4 text-muted-foreground", urgent && "text-destructive")} />
            </CardHeader>
            <CardContent>
                <div className={cn("text-2xl font-bold", urgent && "text-destructive")}>{value}</div>
                {description && <p className="text-xs text-muted-foreground">{description}</p>}
            </CardContent>
        </Card>
    );
}

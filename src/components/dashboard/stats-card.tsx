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
                onClick && "cursor-pointer active:scale-95 sm:hover:bg-muted/50",
                urgent && "border-destructive bg-destructive/5 animate-pulse shadow-[0_0_15px_rgba(239,68,68,0.2)]"
            )}
            onClick={onClick}
        >
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-[10px] sm:text-xs font-black uppercase tracking-wider text-muted-foreground">{title}</CardTitle>
                <Icon className={cn("h-4 w-4 text-muted-foreground", urgent && "text-destructive")} />
            </CardHeader>
            <CardContent>
                <div className={cn("text-xl sm:text-2xl font-black text-primary", urgent && "text-destructive")}>{value}</div>
                {description && <p className="text-[9px] sm:text-[10px] text-muted-foreground font-bold uppercase mt-1">{description}</p>}
            </CardContent>
        </Card>
    );
}

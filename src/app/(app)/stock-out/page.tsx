
import { StockOutForm } from "@/components/stock-out/stock-out-form";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { products } from "@/lib/data";

export default function StockOutPage() {
    return (
        <div className="flex justify-center">
            <Card className="w-full max-w-2xl">
                <CardHeader>
                    <CardTitle className="text-2xl font-headline">Log Outgoing Stock</CardTitle>
                    <CardDescription>Record items that are being removed from the inventory.</CardDescription>
                </CardHeader>
                <CardContent>
                    <StockOutForm products={products.map(p => p.name)}/>
                </CardContent>
            </Card>
        </div>
    );
}

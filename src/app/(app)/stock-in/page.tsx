
import { StockInForm } from "@/components/stock-in/stock-in-form";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { products } from "@/lib/data";

export default function StockInPage() {
    return (
        <div className="flex justify-center">
            <Card className="w-full max-w-2xl">
                <CardHeader>
                    <CardTitle className="text-2xl font-headline">Log Incoming Stock</CardTitle>
                    <CardDescription>Add new inventory arrivals to the system.</CardDescription>
                </CardHeader>
                <CardContent>
                    <StockInForm products={products.map(p => p.name)}/>
                </CardContent>
            </Card>
        </div>
    );
}

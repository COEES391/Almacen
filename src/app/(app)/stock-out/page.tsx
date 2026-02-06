
import { StockOutForm } from "@/components/stock-out/stock-out-form";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { products, stockLogs } from "@/lib/data";

export default function StockOutPage() {
    return (
        <div className="flex justify-center">
            <Card className="w-full max-w-2xl">
                <CardHeader>
                    <CardTitle className="text-2xl font-headline">Registrar salida de stock</CardTitle>
                    <CardDescription>Registre los artículos que se retiran del inventario usando el buscador o un escáner de códigos de barras.</CardDescription>
                </CardHeader>
                <CardContent>
                    <StockOutForm products={products} logs={stockLogs} />
                </CardContent>
            </Card>
        </div>
    );
}

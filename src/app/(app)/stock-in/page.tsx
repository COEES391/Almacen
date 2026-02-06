
import { StockInForm } from "@/components/stock-in/stock-in-form";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { products } from "@/lib/data";

export default function StockInPage() {
    return (
        <div className="flex justify-center">
            <Card className="w-full max-w-2xl">
                <CardHeader>
                    <CardTitle className="text-2xl font-headline">Registrar stock entrante</CardTitle>
                    <CardDescription>Añada las nuevas llegadas de inventario al sistema usando el buscador o un escáner de códigos de barras.</CardDescription>
                </CardHeader>
                <CardContent>
                    <StockInForm products={products}/>
                </CardContent>
            </Card>
        </div>
    );
}

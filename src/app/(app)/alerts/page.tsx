
import { AlertConfigForm } from "@/components/alerts/alert-config-form";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { products } from "@/lib/data";

export default function AlertsPage() {
    return (
        <div className="flex justify-center">
            <Card className="w-full max-w-2xl">
                <CardHeader>
                    <CardTitle className="text-2xl font-headline">Configurar Alertas de Stock</CardTitle>
                    <CardDescription>
                        Defina los umbrales de stock mínimo y máximo para cada producto para recibir alertas.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <AlertConfigForm products={products} />
                </CardContent>
            </Card>
        </div>
    );
}

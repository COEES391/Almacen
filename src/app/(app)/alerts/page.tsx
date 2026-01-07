
import { AlertConfigForm } from "@/components/alerts/alert-config-form";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { products } from "@/lib/data";

export default function AlertsPage() {
    return (
        <div className="flex justify-center">
            <Card className="w-full max-w-2xl">
                <CardHeader>
                    <CardTitle className="text-2xl font-headline">Alertas de stock bajo con IA</CardTitle>
                    <CardDescription>
                        Configure alertas inteligentes para evitar la escasez de existencias.
                        Nuestra IA recomendará un umbral de alerta óptimo basado en los datos de su producto.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <AlertConfigForm products={products} />
                </CardContent>
            </Card>
        </div>
    );
}


import { AlertConfigForm } from "@/components/alerts/alert-config-form";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { products } from "@/lib/data";

export default function AlertsPage() {
    return (
        <div className="flex justify-center">
            <Card className="w-full max-w-2xl">
                <CardHeader>
                    <CardTitle className="text-2xl font-headline">AI-Powered Low Stock Alerts</CardTitle>
                    <CardDescription>
                        Configure intelligent alerts to prevent stock shortages. 
                        Our AI will recommend an optimal alert threshold based on your product data.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <AlertConfigForm products={products} />
                </CardContent>
            </Card>
        </div>
    );
}

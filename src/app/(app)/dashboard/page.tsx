
import { StatsCard } from '@/components/dashboard/stats-card';
import { StockTable } from '@/components/dashboard/stock-table';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { products, stockLogs } from '@/lib/data';
import { DollarSign, Package, PackageMinus, PackagePlus } from 'lucide-react';

export default function DashboardPage() {
    const totalProducts = products.length;
    const lowStockItems = products.filter(p => p.quantity < 20).length;
    const stockInCount = stockLogs.filter(l => l.type === 'in').length;
    const stockOutCount = stockLogs.filter(l => l.type === 'out').length;

    return (
        <div className="flex flex-col gap-6">
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                <StatsCard title="Total Products" value={totalProducts.toString()} icon={Package} />
                <StatsCard title="Low Stock Items" value={lowStockItems.toString()} icon={PackageMinus} description="Items with less than 20 units" />
                <StatsCard title="Stock In Logs" value={stockInCount.toString()} icon={PackagePlus} />
                <StatsCard title="Stock Out Logs" value={stockOutCount.toString()} icon={PackageMinus} />
            </div>
            <Card>
                <CardHeader>
                    <CardTitle>Current Inventory</CardTitle>
                    <CardDescription>A list of all products currently in stock.</CardDescription>
                </CardHeader>
                <CardContent>
                    <StockTable products={products} />
                </CardContent>
            </Card>
        </div>
    );
}

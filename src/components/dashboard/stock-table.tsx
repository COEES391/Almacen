
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import type { Product } from "@/lib/definitions";

type StockTableProps = {
    products: Product[];
};

function getStatus(quantity: number): { text: string; variant: "default" | "secondary" | "destructive" } {
    if (quantity === 0) {
        return { text: "Out of Stock", variant: "destructive" };
    }
    if (quantity < 20) {
        return { text: "Low Stock", variant: "secondary" };
    }
    return { text: "In Stock", variant: "default" };
}

export function StockTable({ products }: StockTableProps) {
    return (
        <div className="rounded-md border">
            <Table>
                <TableHeader>
                    <TableRow>
                        <TableHead>Product</TableHead>
                        <TableHead>SKU</TableHead>
                        <TableHead className="text-right">Quantity</TableHead>
                        <TableHead>Supplier</TableHead>
                        <TableHead>Status</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {products.map((product) => {
                        const status = getStatus(product.quantity);
                        return (
                            <TableRow key={product.id}>
                                <TableCell className="font-medium">{product.name}</TableCell>
                                <TableCell>{product.sku}</TableCell>
                                <TableCell className="text-right">{product.quantity}</TableCell>
                                <TableCell>{product.supplier}</TableCell>
                                <TableCell>
                                    <Badge variant={status.variant} className={status.variant === 'secondary' ? 'bg-amber-500 text-white' : ''}>
                                        {status.text}
                                    </Badge>
                                </TableCell>
                            </TableRow>
                        );
                    })}
                </TableBody>
            </Table>
        </div>
    );
}

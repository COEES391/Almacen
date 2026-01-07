
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import type { Product } from "@/lib/definitions";
import Image from "next/image";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

type StockTableProps = {
    products: Product[];
};

function getStatus(quantity: number): { text: string; variant: "default" | "secondary" | "destructive" } {
    if (quantity === 0) {
        return { text: "Agotado", variant: "destructive" };
    }
    if (quantity < 20) {
        return { text: "Stock bajo", variant: "secondary" };
    }
    return { text: "En stock", variant: "default" };
}

export function StockTable({ products }: StockTableProps) {
    return (
        <div className="rounded-md border">
            <Table>
                <TableHeader>
                    <TableRow>
                        <TableHead className="w-[80px]">Imagen</TableHead>
                        <TableHead>Producto</TableHead>
                        <TableHead>SKU</TableHead>
                        <TableHead className="text-right">Cantidad</TableHead>
                        <TableHead>Proveedor</TableHead>
                        <TableHead>Almacén</TableHead>
                        <TableHead>Estado</TableHead>
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {products.map((product) => {
                        const status = getStatus(product.quantity);
                        return (
                            <TableRow key={product.id}>
                                <TableCell>
                                  <Avatar className="h-10 w-10 rounded-md">
                                    {product.imageUrl && <AvatarImage src={product.imageUrl} alt={product.name} className="object-cover" data-ai-hint={product.imageHint || 'product image'} />}
                                    <AvatarFallback className="rounded-md">{product.name.charAt(0)}</AvatarFallback>
                                  </Avatar>
                                </TableCell>
                                <TableCell className="font-medium">{product.name}</TableCell>
                                <TableCell>{product.sku}</TableCell>
                                <TableCell className="text-right">{product.quantity}</TableCell>
                                <TableCell>{product.supplier}</TableCell>
                                <TableCell>{product.warehouse}</TableCell>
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

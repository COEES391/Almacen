
'use client';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import type { Product } from "@/lib/definitions";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { deleteProduct } from "@/lib/actions";
import { useToast } from "@/hooks/use-toast";


type StockTableProps = {
    products: Product[];
    onEdit: (product: Product) => void;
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

export function StockTable({ products, onEdit }: StockTableProps) {
    const { toast } = useToast();

    const handleDelete = async (productId: string) => {
        const formData = new FormData();
        formData.append('id', productId);
        
        const result = await deleteProduct(formData);
        if(result.success) {
            toast({ title: "Éxito", description: result.message });
        } else {
            toast({ variant: "destructive", title: "Error", description: result.message });
        }
    };
    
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
                        <TableHead className="w-[100px] text-right">Acciones</TableHead>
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
                                <TableCell className="text-right">
                                    <DropdownMenu>
                                        <DropdownMenuTrigger asChild>
                                            <Button variant="ghost" size="icon">
                                                <MoreHorizontal className="h-4 w-4" />
                                                <span className="sr-only">Más acciones</span>
                                            </Button>
                                        </DropdownMenuTrigger>
                                        <DropdownMenuContent align="end">
                                            <DropdownMenuItem onClick={() => onEdit(product)}>
                                                <Pencil className="mr-2 h-4 w-4" />
                                                Editar
                                            </DropdownMenuItem>
                                            <DropdownMenuItem onClick={() => handleDelete(product.id)} className="text-destructive">
                                                <Trash2 className="mr-2 h-4 w-4" />
                                                Eliminar
                                            </DropdownMenuItem>
                                        </DropdownMenuContent>
                                    </DropdownMenu>
                                </TableCell>
                            </TableRow>
                        );
                    })}
                </TableBody>
            </Table>
        </div>
    );
}

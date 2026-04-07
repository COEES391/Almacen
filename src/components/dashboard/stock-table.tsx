
'use client';
import { useState, useEffect } from 'react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import type { Product, ProductLocation, User } from "@/lib/definitions";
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
    role?: User['role'];
};

type DisplayRow = Product & {
    location: ProductLocation;
    isFirst: boolean;
    rowSpan: number;
}

function getStatus(quantity: number, minThreshold: number = 20): { text: string; variant: "default" | "secondary" | "destructive" } {
    if (quantity === 0) {
        return { text: "Agotado", variant: "destructive" };
    }
    if (quantity <= minThreshold) {
        return { text: "Stock bajo", variant: "secondary" };
    }
    return { text: "En stock", variant: "default" };
}

export function StockTable({ products, onEdit, role = 'Admin' }: StockTableProps) {
    const { toast } = useToast();
    const [mounted, setMounted] = useState(false);

    useEffect(() => {
        setMounted(true);
    }, []);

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
    
    const displayRows: DisplayRow[] = products.flatMap(product => 
        product.locations.map((location, index) => ({
            ...product,
            location,
            isFirst: index === 0,
            rowSpan: product.locations.length,
        }))
    );

    return (
        <div className="rounded-md border">
            <Table>
                <TableHeader>
                    <TableRow>
                        <TableHead className="w-[80px]">Imagen</TableHead>
                        <TableHead>Producto</TableHead>
                        <TableHead>SKU</TableHead>
                        <TableHead>Proveedor</TableHead>
                        <TableHead>Almacén</TableHead>
                        <TableHead className="text-right">Cantidad</TableHead>
                        <TableHead>Estado</TableHead>
                        {role === 'Admin' && <TableHead className="w-[100px] text-right">Acciones</TableHead>}
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {displayRows.map((row) => {
                        const status = getStatus(row.location.quantity, row.minStockThreshold);
                        return (
                            <TableRow key={`${row.id}-${row.location.warehouse}`}>
                                {row.isFirst && (
                                    <>
                                        <TableCell rowSpan={row.rowSpan}>
                                          <Avatar className="h-10 w-10 rounded-md">
                                            {row.imageUrl && <AvatarImage src={row.imageUrl} alt={row.name} className="object-cover" data-ai-hint={row.imageHint || 'product image'} />}
                                            <AvatarFallback className="rounded-md">{row.name.charAt(0)}</AvatarFallback>
                                          </Avatar>
                                        </TableCell>
                                        <TableCell className="font-medium" rowSpan={row.rowSpan}>{row.name}</TableCell>
                                        <TableCell rowSpan={row.rowSpan}>{row.sku}</TableCell>
                                        <TableCell rowSpan={row.rowSpan}>{row.supplier}</TableCell>
                                    </>
                                )}
                                <TableCell>{row.location.warehouse}</TableCell>
                                <TableCell className="text-right">{row.location.quantity}</TableCell>
                                <TableCell>
                                    <Badge variant={status.variant} className={status.variant === 'secondary' ? 'bg-amber-500 text-white' : ''}>
                                        {status.text}
                                    </Badge>
                                </TableCell>
                                 {row.isFirst && role === 'Admin' && (
                                    <TableCell className="text-right align-top" rowSpan={row.rowSpan}>
                                        {mounted && (
                                            <DropdownMenu>
                                                <DropdownMenuTrigger asChild>
                                                    <Button variant="ghost" size="icon">
                                                        <MoreHorizontal className="h-4 w-4" />
                                                        <span className="sr-only">Más acciones</span>
                                                    </Button>
                                                </DropdownMenuTrigger>
                                                <DropdownMenuContent align="end">
                                                    <DropdownMenuItem onClick={() => onEdit(row)}>
                                                        <Pencil className="mr-2 h-4 w-4" />
                                                        Editar
                                                    </DropdownMenuItem>
                                                    <DropdownMenuItem onClick={() => handleDelete(row.id)} className="text-destructive">
                                                        <Trash2 className="mr-2 h-4 w-4" />
                                                        Eliminar
                                                    </DropdownMenuItem>
                                                </DropdownMenuContent>
                                            </DropdownMenu>
                                        )}
                                    </TableCell>
                                )}
                            </TableRow>
                        );
                    })}
                </TableBody>
            </Table>
        </div>
    );
}

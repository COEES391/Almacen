
'use client';
import { useState, useEffect } from 'react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { Product, ProductLocation, User } from "@/lib/definitions";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { MoreHorizontal, Pencil, Trash2, ImagePlus } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { deleteProduct } from "@/lib/actions";
import { useToast } from "@/hooks/use-toast";
import { useFirestore, updateDocumentNonBlocking } from '@/firebase';
import { doc } from 'firebase/firestore';

type ProductsTableProps = {
    products: Product[];
    onEdit: (product: Product) => void;
    role?: User['role'];
};

type DisplayRow = Product & {
    location: ProductLocation;
    isFirst: boolean;
    rowSpan: number;
}


export function ProductsTable({ products, onEdit, role = 'Admin' }: ProductsTableProps) {
    const { toast } = useToast();
    const [mounted, setMounted] = useState(false);
    const db = useFirestore();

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

    const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>, productId: string) => {
        const file = e.target.files?.[0];
        if (!file || !db) return;

        if (!file.type.startsWith('image/')) {
            toast({
                variant: "destructive",
                title: "Error de formato",
                description: "Por favor, seleccione un archivo de imagen válido (JPG o PNG).",
            });
            return;
        }

        const reader = new FileReader();
        reader.onload = (event) => {
            const base64 = event.target?.result as string;
            const docRef = doc(db, 'inventory_items', productId);
            
            updateDocumentNonBlocking(docRef, { 
                imageUrl: base64,
                updatedAt: new Date().toISOString() 
            });

            toast({
                title: "Imagen actualizada",
                description: "La imagen se ha guardado correctamente en la nube.",
            });
        };
        reader.readAsDataURL(file);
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
                        {role === 'Admin' && <TableHead className="w-[100px] text-right">Acciones</TableHead>}
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {displayRows.map((row) => (
                        <TableRow key={`${row.id}-${row.location.warehouse}`}>
                            {row.isFirst && (
                                <>
                                    <TableCell rowSpan={row.rowSpan}>
                                        <div 
                                            className={`relative group ${role === 'Admin' ? 'cursor-pointer' : ''}`}
                                            onClick={() => role === 'Admin' && document.getElementById(`file-upload-${row.id}`)?.click()}
                                        >
                                            <Avatar className="h-10 w-10 rounded-md transition-all group-hover:ring-2 group-hover:ring-primary/50">
                                                {row.imageUrl && <AvatarImage src={row.imageUrl} alt={row.name} className="object-cover" data-ai-hint={row.imageHint || 'product image'} />}
                                                <AvatarFallback className="rounded-md">{row.name.charAt(0)}</AvatarFallback>
                                            </Avatar>
                                            
                                            {role === 'Admin' && (
                                                <>
                                                    <input 
                                                        type="file"
                                                        id={`file-upload-${row.id}`}
                                                        className="hidden"
                                                        accept="image/png, image/jpeg"
                                                        onChange={(e) => handleImageUpload(e, row.id)}
                                                    />
                                                    <div className="absolute inset-0 flex items-center justify-center bg-black/40 rounded-md opacity-0 group-hover:opacity-100 transition-opacity">
                                                        <ImagePlus className="h-4 w-4 text-white" />
                                                    </div>
                                                </>
                                            )}
                                        </div>
                                    </TableCell>
                                    <TableCell className="font-medium" rowSpan={row.rowSpan}>{row.name}</TableCell>
                                    <TableCell rowSpan={row.rowSpan}>{row.sku}</TableCell>
                                    <TableCell rowSpan={row.rowSpan}>{row.supplier}</TableCell>
                                </>
                            )}
                            <TableCell>{row.location.warehouse}</TableCell>
                            <TableCell className="text-right font-bold">
                              {row.location.quantity} {row.location.unit}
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
                    ))}
                    {displayRows.length === 0 && (
                        <TableRow>
                            <TableCell colSpan={role === 'Admin' ? 7 : 6} className="text-center py-8 text-muted-foreground">
                                No hay productos en el inventario.
                            </TableCell>
                        </TableRow>
                    )}
                </TableBody>
            </Table>
        </div>
    );
}

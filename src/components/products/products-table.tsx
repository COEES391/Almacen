'use client';
import { useState, useEffect } from 'react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { MoreHorizontal, Pencil, Trash2, ImagePlus, Loader2 } from "lucide-react";
import type { Product, ProductLocation, User } from "@/lib/definitions";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useToast } from '@/hooks/use-toast';
import { useFirestore, updateDocumentNonBlocking, deleteDocumentNonBlocking } from '@/firebase';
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
    const [productToDelete, setProductToDelete] = useState<string | null>(null);

    useEffect(() => {
        setMounted(true);
    }, []);

    const confirmDelete = () => {
        if (!db || !productToDelete) return;
        const docRef = doc(db, 'inventory_items', productToDelete);
        deleteDocumentNonBlocking(docRef);
        setProductToDelete(null);
        toast({ 
            title: "Éxito", 
            description: "Producto eliminado correctamente del catálogo." 
        });
    };

    const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>, productId: string) => {
        const file = e.target.files?.[0];
        if (!file || !db) return;

        if (!file.type.startsWith('image/')) {
            toast({
                variant: "destructive",
                title: "Error de archivo",
                description: "Por favor, seleccione una imagen válida.",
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
        <div className="rounded-md">
            <Table>
                <TableHeader className="bg-muted/30 sticky top-0 z-10 shadow-sm backdrop-blur-md">
                    <TableRow>
                        <TableHead className="w-[80px]">Ref.</TableHead>
                        <TableHead>Producto</TableHead>
                        <TableHead>SKU</TableHead>
                        <TableHead>Proveedor</TableHead>
                        <TableHead>Bodega</TableHead>
                        <TableHead className="text-right">Stock</TableHead>
                        {role === 'Admin' && <TableHead className="w-[100px] text-right">Acciones</TableHead>}
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {displayRows.map((row) => (
                        <TableRow key={`${row.id}-${row.location.warehouse}`} className="hover:bg-muted/10 transition-colors">
                            {row.isFirst && (
                                <>
                                    <TableCell rowSpan={row.rowSpan}>
                                        <div 
                                            className={`relative group ${role === 'Admin' ? 'cursor-pointer' : ''}`}
                                            onClick={() => role === 'Admin' && document.getElementById(`file-upload-${row.id}`)?.click()}
                                        >
                                            <Avatar className="h-10 w-10 rounded-md border border-muted shadow-sm transition-all group-hover:ring-2 group-hover:ring-primary/30">
                                                {row.imageUrl && <AvatarImage src={row.imageUrl} alt={row.name} className="object-cover" data-ai-hint={row.imageHint || 'product'} />}
                                                <AvatarFallback className="rounded-md bg-muted/50">{row.name.charAt(0)}</AvatarFallback>
                                            </Avatar>
                                            
                                            {role === 'Admin' && (
                                                <>
                                                    <input 
                                                        type="file"
                                                        id={`file-upload-${row.id}`}
                                                        className="hidden"
                                                        accept="image/*"
                                                        onChange={(e) => handleImageUpload(e, row.id)}
                                                    />
                                                    <div className="absolute inset-0 flex items-center justify-center bg-black/40 rounded-md opacity-0 group-hover:opacity-100 transition-opacity">
                                                        <ImagePlus className="h-4 w-4 text-white" />
                                                    </div>
                                                </>
                                            )}
                                        </div>
                                    </TableCell>
                                    <TableCell className="font-semibold" rowSpan={row.rowSpan}>{row.name}</TableCell>
                                    <TableCell className="font-mono text-xs" rowSpan={row.rowSpan}>{row.sku}</TableCell>
                                    <TableCell rowSpan={row.rowSpan}>{row.supplier}</TableCell>
                                </>
                            )}
                            <TableCell className="text-muted-foreground">{row.location.warehouse}</TableCell>
                            <TableCell className="text-right">
                                <span className="font-black text-primary">{row.location.quantity}</span>{' '}
                                <span className="text-[10px] text-muted-foreground uppercase font-bold">{row.location.unit}</span>
                            </TableCell>
                            {row.isFirst && role === 'Admin' && (
                                <TableCell className="text-right align-top" rowSpan={row.rowSpan}>
                                    {mounted && (
                                        <DropdownMenu>
                                            <DropdownMenuTrigger asChild>
                                                <Button variant="ghost" size="icon" className="h-8 w-8 hover:bg-primary/10">
                                                    <MoreHorizontal className="h-4 w-4" />
                                                </Button>
                                            </DropdownMenuTrigger>
                                            <DropdownMenuContent align="end" className="w-[160px]">
                                                <DropdownMenuItem onSelect={(e) => { e.preventDefault(); onEdit(row); }}>
                                                    <Pencil className="mr-2 h-4 w-4" />
                                                    Editar Ficha
                                                </DropdownMenuItem>
                                                <DropdownMenuItem 
                                                    onSelect={(e) => { e.preventDefault(); setProductToDelete(row.id); }}
                                                    className="text-destructive focus:bg-destructive/10 focus:text-destructive"
                                                >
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
                    {products.length === 0 && (
                        <TableRow>
                            <TableCell colSpan={role === 'Admin' ? 7 : 6} className="text-center py-12 text-muted-foreground">
                                <div className="flex flex-col items-center gap-2 opacity-40">
                                    <Loader2 className="h-8 w-8 animate-spin" />
                                    <p>Sincronizando catálogo...</p>
                                </div>
                            </TableCell>
                        </TableRow>
                    )}
                </TableBody>
            </Table>

            <AlertDialog open={!!productToDelete} onOpenChange={(open) => !open && setProductToDelete(null)}>
                <AlertDialogContent className="w-[95vw] sm:max-w-md">
                    <AlertDialogHeader>
                        <AlertDialogTitle className="text-destructive uppercase font-headline">Mensaje de Advertencia</AlertDialogTitle>
                        <AlertDialogDescription className="text-sm font-medium text-foreground py-2">
                            ¿Estás seguro de que quieres eliminar permanentemente este producto?
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter className="flex flex-col sm:flex-row gap-2">
                        <AlertDialogCancel className="w-full sm:w-auto uppercase font-bold">Cancelar</AlertDialogCancel>
                        <AlertDialogAction onClick={confirmDelete} className="w-full sm:w-auto bg-destructive text-destructive-foreground hover:bg-destructive/90 uppercase font-bold">
                            Eliminar
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    );
}


'use client';
import { useState, useEffect } from 'react';
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { MoreHorizontal, Pencil, Trash2, ImagePlus, Package, Warehouse, AlertTriangle, CheckCircle2 } from "lucide-react";
import type { Product, User } from "@/lib/definitions";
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
import { cn } from '@/lib/utils';
import { PlaceHolderImages } from '@/lib/placeholder-images';

type ProductsTableProps = {
    products: Product[];
    onEdit: (product: Product) => void;
    role?: User['role'];
};

export function ProductsTable({ products, onEdit, role = 'Admin' }: ProductsTableProps) {
    const { toast } = useToast();
    const [mounted, setMounted] = useState(false);
    const db = useFirestore();
    const [productToDelete, setProductToDelete] = useState<string | null>(null);

    const oilPlaceholder = PlaceHolderImages.find(p => p.id === 'oil-product-placeholder')?.imageUrl;

    useEffect(() => {
        setMounted(true);
    }, []);

    const confirmDelete = () => {
        if (!db || !productToDelete) return;
        const docRef = doc(db, 'inventory_items', productToDelete);
        deleteDocumentNonBlocking(docRef);
        setProductToDelete(null);
        toast({ 
            title: "Registro eliminado", 
            description: "El producto se ha removido del inventario global." 
        });
    };

    const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>, productId: string) => {
        const file = e.target.files?.[0];
        if (!file || !db) return;

        if (!file.type.startsWith('image/')) {
            toast({
                variant: "destructive",
                title: "Error de formato",
                description: "Sólo se permiten archivos de imagen.",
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
                description: "La ficha visual se ha guardado en la nube.",
            });
        };
        reader.readAsDataURL(file);
    };

    if (!mounted) return null;

    return (
        <div className="p-4 space-y-3 pb-[180px]">
            {products.map((product) => {
                const totalStock = product.locations.reduce((sum, l) => sum + l.quantity, 0);
                const isLowStock = totalStock <= (product.minStockThreshold || 10);
                const mainUnit = product.locations[0]?.unit || 'piezas';

                return (
                    <div 
                        key={product.id} 
                        className="flex items-center bg-white border border-[#f1f5f9] hover:border-primary/20 hover:shadow-md transition-all rounded-xl p-4 gap-4 group relative"
                    >
                        {/* Imagen del Producto */}
                        <div 
                            className={cn(
                                "w-14 h-14 bg-[#f8fafc] rounded-lg border flex items-center justify-center p-1 shrink-0 overflow-hidden shadow-sm relative group/image",
                                role === 'Admin' ? "cursor-pointer" : ""
                            )}
                            onClick={() => role === 'Admin' && document.getElementById(`file-upload-${product.id}`)?.click()}
                        >
                            <img 
                                src={product.imageUrl || oilPlaceholder} 
                                alt={product.name} 
                                className="h-full w-full object-contain" 
                                data-ai-hint="motor oil bottle"
                            />
                            
                            {role === 'Admin' && (
                                <>
                                    <input 
                                        type="file"
                                        id={`file-upload-${product.id}`}
                                        className="hidden"
                                        accept="image/*"
                                        onChange={(e) => handleImageUpload(e, product.id)}
                                    />
                                    <div className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 group-hover/image:opacity-100 transition-opacity">
                                        <ImagePlus className="h-4 w-4 text-white" />
                                    </div>
                                </>
                            )}
                        </div>

                        {/* Nombre y SKU */}
                        <div className="flex-1 min-w-0">
                            <h3 className="text-[14px] font-black text-[#1a1f36] truncate leading-tight group-hover:text-primary transition-colors uppercase tracking-tight">
                                {product.name}
                            </h3>
                            <p className="text-[10px] font-bold text-muted-foreground mt-1 uppercase tracking-widest bg-muted/40 w-fit px-2 rounded">
                                SKU: {product.sku}
                            </p>
                        </div>

                        {/* Sección Bodega Principal */}
                        <div className="hidden lg:flex px-4 border-x border-[#f1f5f9] flex-col justify-center h-14 min-w-[140px]">
                            <span className="text-[8px] font-black text-muted-foreground uppercase tracking-[0.2em] leading-none flex items-center gap-1">
                                <Warehouse className="h-3 w-3" />
                                Bodega
                            </span>
                            <span className="font-black text-[#1a1f36] uppercase text-[11px] mt-2 truncate max-w-[130px]">
                                {product.locations[0]?.warehouse || 'ALMACÉN GRAL'}
                            </span>
                        </div>

                        {/* Cantidad y Unidad */}
                        <div className="flex items-baseline gap-1.5 px-2 min-w-[80px] justify-end">
                            <span className="text-xl font-black text-[#1a1f36]">{totalStock}</span>
                            <span className="text-[10px] font-black text-[#1a1f36] lowercase">{mainUnit}</span>
                        </div>

                        {/* Badge de Estado */}
                        <div className="shrink-0 min-w-[120px] flex items-center justify-end gap-2">
                            <Badge className={cn(
                                "px-3 py-1 rounded-full font-black text-[10px] gap-1.5 border-none shadow-none uppercase tracking-tighter",
                                isLowStock ? "bg-red-100 text-red-700" : "bg-[#e7f5ed] text-[#2d9d5c]"
                            )}>
                                {isLowStock ? <AlertTriangle className="h-3.5 w-3.5" /> : <CheckCircle2 className="h-3.5 w-3.5" />}
                                <span className="hidden sm:inline">{isLowStock ? 'Stock bajo' : 'En stock'}</span>
                            </Badge>

                            {/* Acciones para Admin */}
                            {role === 'Admin' && (
                                <DropdownMenu>
                                    <DropdownMenuTrigger asChild>
                                        <Button variant="ghost" size="icon" className="h-8 w-8 hover:bg-primary/10 text-[#1a1f36]">
                                            <MoreHorizontal className="h-5 w-5" />
                                        </Button>
                                    </DropdownMenuTrigger>
                                    <DropdownMenuContent align="end" className="w-[160px] font-bold">
                                        <DropdownMenuItem onClick={() => onEdit(product)}>
                                            <Pencil className="mr-2 h-4 w-4" />
                                            Editar Ficha
                                        </DropdownMenuItem>
                                        <DropdownMenuItem 
                                            onClick={() => setProductToDelete(product.id)}
                                            className="text-destructive focus:bg-destructive/10 focus:text-destructive"
                                        >
                                            <Trash2 className="mr-2 h-4 w-4" />
                                            Eliminar
                                        </DropdownMenuItem>
                                    </DropdownMenuContent>
                                </DropdownMenu>
                            )}
                        </div>
                    </div>
                );
            })}

            {products.length === 0 && (
                <div className="py-32 text-center space-y-4 opacity-30 mt-10 border-2 border-dashed rounded-xl">
                    <Package className="h-16 w-16 mx-auto text-muted-foreground" />
                    <p className="font-black text-base uppercase tracking-[0.3em]">Sin resultados en almacén</p>
                </div>
            )}

            <AlertDialog open={!!productToDelete} onOpenChange={(open) => !open && setProductToDelete(null)}>
                <AlertDialogContent className="w-[95vw] sm:max-w-md">
                    <AlertDialogHeader>
                        <AlertDialogTitle className="text-destructive uppercase font-headline">Advertencia de Sistema</AlertDialogTitle>
                        <AlertDialogDescription className="text-sm font-medium text-foreground py-2">
                            ¿Confirma la eliminación permanente de este producto del catálogo de LUBATOL PRO? Esta acción no se puede deshacer.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter className="flex flex-col sm:flex-row gap-2">
                        <AlertDialogCancel className="w-full sm:w-auto uppercase font-bold">Cancelar</AlertDialogCancel>
                        <AlertDialogAction onClick={confirmDelete} className="w-full sm:w-auto bg-destructive text-destructive-foreground hover:bg-destructive/90 uppercase font-bold">
                            Eliminar Registro
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    );
}

'use client';
import { useState, useEffect } from 'react';
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { MoreHorizontal, Pencil, Trash2, ImagePlus, Loader2, Package, Warehouse, Box, AlertTriangle, CheckCircle2 } from "lucide-react";
import type { Product, User } from "@/lib/definitions";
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
import { cn } from '@/lib/utils';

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

    if (!mounted) return null;

    return (
        <div className="p-4 space-y-4">
            {products.map((product) => {
                const totalStock = product.locations.reduce((sum, l) => sum + l.quantity, 0);
                const isLowStock = totalStock <= (product.minStockThreshold || 10);

                return (
                    <div 
                        key={product.id} 
                        className="flex flex-col lg:flex-row items-center bg-white/50 hover:bg-white transition-all rounded-xl p-4 gap-6 border border-[#f1f5f9] hover:border-primary/20 hover:shadow-md group"
                    >
                        {/* Imagen del Producto con opción de carga para Admin */}
                        <div 
                            className={cn(
                                "w-20 h-20 bg-[#f8fafc] rounded-lg border flex items-center justify-center p-1 shrink-0 overflow-hidden shadow-sm relative group/image",
                                role === 'Admin' ? "cursor-pointer" : ""
                            )}
                            onClick={() => role === 'Admin' && document.getElementById(`file-upload-${product.id}`)?.click()}
                        >
                            {product.imageUrl ? (
                                <img src={product.imageUrl} alt={product.name} className="h-full w-full object-contain" />
                            ) : (
                                <Package className="h-8 w-8 text-muted-foreground/20" />
                            )}
                            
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
                                        <ImagePlus className="h-5 w-5 text-white" />
                                    </div>
                                </>
                            )}
                        </div>

                        {/* Información Principal */}
                        <div className="flex-1 min-w-0 text-center lg:text-left">
                            <h3 className="text-[16px] font-black text-[#1a1f36] truncate leading-tight group-hover:text-primary transition-colors">
                                {product.name}
                            </h3>
                            <div className="flex flex-wrap items-center justify-center lg:justify-start gap-2 mt-2">
                                <Badge variant="outline" className="text-[10px] font-bold uppercase tracking-widest bg-muted/40 border-none">
                                    SKU: {product.sku}
                                </Badge>
                                <span className="text-[10px] font-bold text-muted-foreground uppercase">
                                    PROV: {product.supplier}
                                </span>
                            </div>
                        </div>

                        {/* Ubicaciones (Bodegas) */}
                        <div className="flex flex-col gap-2 px-6 border-x border-[#f1f5f9] min-w-[200px]">
                            <span className="text-[9px] font-black text-muted-foreground uppercase tracking-[0.2em] leading-none mb-1">Bodegas Activas</span>
                            <div className="space-y-1">
                                {product.locations.map((loc, idx) => (
                                    <div key={idx} className="flex items-center justify-between gap-4">
                                        <span className="text-[11px] font-bold text-[#1a1f36] uppercase flex items-center gap-1">
                                            <Warehouse className="h-3 w-3 text-muted-foreground" />
                                            {loc.warehouse}
                                        </span>
                                        <span className="text-[11px] font-black text-primary">
                                            {loc.quantity} <span className="text-[9px] text-muted-foreground lowercase">{loc.unit}</span>
                                        </span>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* Estado y Stock Total */}
                        <div className="flex items-center gap-6 shrink-0 min-w-[150px] justify-center lg:justify-end">
                            <div className="text-right">
                                <div className="text-2xl font-black text-[#1a1f36] leading-none">{totalStock}</div>
                                <div className="text-[10px] font-black text-muted-foreground uppercase tracking-tighter">Existencia Total</div>
                            </div>
                            
                            <Badge className={cn(
                                "px-4 py-1.5 rounded-full font-black text-[11px] gap-2 border-none shadow-none uppercase tracking-tighter",
                                isLowStock ? "bg-red-100 text-red-700" : "bg-[#e7f5ed] text-[#2d9d5c]"
                            )}>
                                {isLowStock ? <AlertTriangle className="h-4 w-4" /> : <CheckCircle2 className="h-4 w-4" />}
                                {isLowStock ? 'Bajo' : 'OK'}
                            </Badge>

                            {/* Menú de Acciones para Admin */}
                            {role === 'Admin' && (
                                <DropdownMenu>
                                    <DropdownMenuTrigger asChild>
                                        <Button variant="ghost" size="icon" className="h-9 w-9 hover:bg-primary/10">
                                            <MoreHorizontal className="h-5 w-5" />
                                        </Button>
                                    </DropdownMenuTrigger>
                                    <DropdownMenuContent align="end" className="w-[160px]">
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
                <div className="py-32 text-center space-y-4 opacity-30">
                    <Box className="h-16 w-16 mx-auto text-muted-foreground" />
                    <p className="font-black text-base uppercase tracking-[0.3em]">Sin resultados en almacén</p>
                </div>
            )}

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

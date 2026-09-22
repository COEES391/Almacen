'use client';
import { useState, useEffect } from 'react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import type { Product, ProductLocation, User } from "@/lib/definitions";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { MoreHorizontal, Pencil, Trash2, ImagePlus, FileDown, Table as TableIcon } from "lucide-react";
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
import { useToast } from "@/hooks/use-toast";
import { useFirestore, deleteDocumentNonBlocking, updateDocumentNonBlocking } from '@/firebase';
import { doc } from 'firebase/firestore';
import * as XLSX from 'xlsx';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';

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
        toast({ title: "Éxito", description: "Producto eliminado de la base de datos." });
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
                description: "La imagen se ha guardado correctamente.",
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

    const exportToExcel = () => {
        const dataToExport = displayRows.map(row => ({
            Producto: row.name,
            SKU: row.sku,
            Proveedor: row.supplier,
            Almacén: row.location.warehouse,
            Cantidad: row.location.quantity,
            Unidad: row.location.unit,
            Estado: getStatus(row.location.quantity, row.minStockThreshold).text
        }));

        const worksheet = XLSX.utils.json_to_sheet(dataToExport);
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, worksheet, "Inventario");
        XLSX.writeFile(workbook, "Inventario_LUBATOL_PRO.xlsx");
        
        toast({
            title: "Excel generado",
            description: "El archivo se ha descargado correctamente.",
        });
    };

    const exportToPDF = () => {
        const doc = new jsPDF();
        const tableData = displayRows.map(row => [
            row.name,
            row.sku,
            row.supplier,
            row.location.warehouse,
            `${row.location.quantity} ${row.location.unit}`,
            getStatus(row.location.quantity, row.minStockThreshold).text
        ]);

        doc.setFontSize(18);
        doc.text("Reporte de Inventario Actual - LUBATOL PRO", 14, 22);
        doc.setFontSize(11);
        doc.setTextColor(100);
        doc.text(`Generado el: ${new Date().toLocaleString()}`, 14, 30);

        autoTable(doc, {
            startY: 35,
            head: [['Producto', 'SKU', 'Proveedor', 'Almacén', 'Cantidad', 'Estado']],
            body: tableData,
            theme: 'striped',
            headStyles: { fillColor: [0, 102, 102] },
        });

        doc.save("Inventario_LUBATOL_PRO.pdf");

        toast({
            title: "PDF generado",
            description: "El reporte se ha descargado correctamente.",
        });
    };

    return (
        <div className="space-y-4">
            <div className="flex flex-wrap gap-2 justify-end">
                <Button variant="outline" size="sm" onClick={exportToExcel} className="gap-2">
                    <TableIcon className="h-4 w-4 text-green-600" />
                    Exportar Excel
                </Button>
                <Button variant="outline" size="sm" onClick={exportToPDF} className="gap-2">
                    <FileDown className="h-4 w-4 text-red-600" />
                    Exportar PDF
                </Button>
            </div>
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
                                                <div 
                                                    className={`relative group ${role === 'Admin' ? 'cursor-pointer' : ''}`}
                                                    onClick={() => role === 'Admin' && document.getElementById(`dash-upload-${row.id}`)?.click()}
                                                >
                                                    <Avatar className="h-10 w-10 rounded-md transition-all group-hover:ring-2 group-hover:ring-primary/50">
                                                        {row.imageUrl && <AvatarImage src={row.imageUrl} alt={row.name} className="object-cover" data-ai-hint={row.imageHint || 'product image'} />}
                                                        <AvatarFallback className="rounded-md">{row.name.charAt(0)}</AvatarFallback>
                                                    </Avatar>
                                                    
                                                    {role === 'Admin' && (
                                                        <>
                                                            <input 
                                                                type="file"
                                                                id={`dash-upload-${row.id}`}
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
                                                        <DropdownMenuItem onSelect={(e) => { e.preventDefault(); onEdit(row); }}>
                                                            <Pencil className="mr-2 h-4 w-4" />
                                                            Editar
                                                        </DropdownMenuItem>
                                                        <DropdownMenuItem 
                                                            onSelect={(e) => { e.preventDefault(); setProductToDelete(row.id); }}
                                                            className="text-destructive"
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
                            );
                        })}
                        {displayRows.length === 0 && (
                            <TableRow>
                                <TableCell colSpan={role === 'Admin' ? 8 : 7} className="text-center py-8 text-muted-foreground">
                                    No hay productos en el inventario.
                                </TableCell>
                            </TableRow>
                        )}
                    </TableBody>
                </Table>
            </div>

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
                            Eliminar Producto
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    );
}

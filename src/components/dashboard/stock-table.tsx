
'use client';
import { Badge } from "@/components/ui/badge";
import type { Product, User } from "@/lib/definitions";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { MoreHorizontal, FileDown, Table as TableIcon, CheckCircle2, AlertTriangle } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useToast } from "@/hooks/use-toast";
import * as XLSX from 'xlsx';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';

type StockTableProps = {
    products: Product[];
    onEdit: (product: Product) => void;
    role?: User['role'];
};

export function StockTable({ products, onEdit, role = 'Admin' }: StockTableProps) {
    const { toast } = useToast();

    const exportToExcel = () => {
        const dataToExport = products.map(p => ({
            Producto: p.name,
            SKU: p.sku,
            Proveedor: p.supplier,
            Bodega: p.locations.map(l => l.warehouse).join(', '),
            Cantidad: p.locations.reduce((s, l) => s + l.quantity, 0),
            Estado: p.locations.reduce((s, l) => s + l.quantity, 0) <= (p.minStockThreshold || 10) ? 'Stock bajo' : 'En stock'
        }));
        const worksheet = XLSX.utils.json_to_sheet(dataToExport);
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, worksheet, "Inventario");
        XLSX.writeFile(workbook, "Inventario_LUBATOL_PRO.xlsx");
        toast({ title: "Excel generado", description: "Descarga exitosa." });
    };

    const exportToPDF = () => {
        const doc = new jsPDF();
        const tableData = products.map(p => [
            p.name, p.sku, p.supplier, 
            p.locations.map(l => l.warehouse).join(', '),
            p.locations.reduce((s, l) => s + l.quantity, 0).toString(),
            p.locations.reduce((s, l) => s + l.quantity, 0) <= (p.minStockThreshold || 10) ? 'Stock bajo' : 'En stock'
        ]);
        autoTable(doc, {
            head: [['Producto', 'SKU', 'Proveedor', 'Bodega', 'Cant', 'Estado']],
            body: tableData,
            theme: 'striped',
            headStyles: { fillColor: [124, 58, 237] },
        });
        doc.save("Inventario_LUBATOL_PRO.pdf");
        toast({ title: "PDF generado", description: "Descarga exitosa." });
    };

    return (
        <div className="space-y-6">
            {/* Action buttons positioned next to section title visually */}
            <div className="flex justify-end gap-3 -mt-16 sm:mt-0">
                <Button variant="outline" size="sm" onClick={exportToExcel} className="gap-2 border-primary text-primary hover:bg-primary/5 font-bold h-10 px-4">
                    <TableIcon className="h-4 w-4" />
                    Exportar Excel
                </Button>
                <Button variant="outline" size="sm" onClick={exportToPDF} className="gap-2 border-primary text-primary hover:bg-primary/5 font-bold h-10 px-4">
                    <FileDown className="h-4 w-4" />
                    Exportar PDF
                </Button>
            </div>

            {/* Styled row list based on image */}
            <div className="space-y-3">
                {products.map((product) => {
                    const totalQuantity = product.locations.reduce((sum, l) => sum + l.quantity, 0);
                    const unit = product.locations[0]?.unit || 'piezas';
                    const isLowStock = totalQuantity <= (product.minStockThreshold || 10);

                    return (
                        <div key={product.id} className="flex flex-col sm:flex-row items-center bg-[#eff2f9]/50 hover:bg-[#eff2f9] transition-all rounded-xl p-4 gap-4 border border-transparent hover:border-primary/10 shadow-sm">
                            {/* Product Avatar/Image */}
                            <Avatar className="h-16 w-20 rounded-lg border bg-white flex-shrink-0 shadow-sm">
                                <AvatarImage src={product.imageUrl} alt={product.name} className="object-contain p-1" />
                                <AvatarFallback className="rounded-lg">{product.name.charAt(0)}</AvatarFallback>
                            </Avatar>

                            {/* Product Details */}
                            <div className="flex-1 min-w-0 text-center sm:text-left">
                                <h3 className="text-xl font-black text-[#1a1f36] truncate">{product.name}</h3>
                                <div className="flex items-center justify-center sm:justify-start gap-2 text-sm text-muted-foreground mt-1">
                                    <span>SKU: {product.sku}</span>
                                    <span>•</span>
                                    <span>Proveedor: {product.supplier}</span>
                                </div>
                            </div>

                            {/* Warehouse divider info */}
                            <div className="flex flex-col items-center sm:items-start px-6 border-x border-muted/50 w-full sm:w-auto">
                                <span className="text-[10px] font-black text-muted-foreground uppercase tracking-widest">Bodega</span>
                                <span className="font-bold text-[#1a1f36] uppercase">{product.locations[0]?.warehouse || 'General'}</span>
                            </div>

                            {/* Stock quantity */}
                            <div className="flex items-center gap-2 w-full sm:w-auto justify-center sm:justify-end px-4">
                                <span className="text-3xl font-black text-[#1a1f36]">{totalQuantity}</span>
                                <span className="text-lg font-bold text-[#1a1f36] lowercase">{unit}</span>
                            </div>

                            {/* Status and Action dropdown */}
                            <div className="flex items-center gap-4 w-full sm:w-auto justify-center">
                                {isLowStock ? (
                                    <Badge className="bg-destructive/10 text-destructive hover:bg-destructive/15 px-4 py-1.5 rounded-full font-bold flex items-center gap-2 text-sm">
                                        <AlertTriangle className="h-4 w-4" />
                                        Stock bajo
                                    </Badge>
                                ) : (
                                    <Badge className="bg-[#e7f5ed] text-[#2d9d5c] hover:bg-[#e7f5ed] px-4 py-1.5 rounded-full font-bold flex items-center gap-2 text-sm">
                                        <CheckCircle2 className="h-4 w-4" />
                                        En stock
                                    </Badge>
                                )}
                                
                                <DropdownMenu>
                                    <DropdownMenuTrigger asChild>
                                        <Button variant="ghost" size="icon" className="h-10 w-10 text-[#1a1f36]">
                                            <MoreHorizontal className="h-6 w-6" />
                                        </Button>
                                    </DropdownMenuTrigger>
                                    <DropdownMenuContent align="end">
                                        <DropdownMenuItem onClick={() => onEdit(product)}>
                                            Editar Ficha
                                        </DropdownMenuItem>
                                    </DropdownMenuContent>
                                </DropdownMenu>
                            </div>
                        </div>
                    );
                })}

                {products.length === 0 && (
                    <div className="text-center py-20 bg-muted/20 rounded-xl border-2 border-dashed">
                        <p className="text-muted-foreground font-bold">No hay productos registrados en el inventario.</p>
                    </div>
                )}
            </div>
        </div>
    );
}

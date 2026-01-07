
'use client';
import { useState } from 'react';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { UsersTable } from "@/components/users/users-table";
import { UserForm } from "@/components/users/user-form";
import { users } from "@/lib/data";
import type { User } from "@/lib/definitions";
import { PlusCircle } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";


export default function UsersPage() {
    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const [selectedUser, setSelectedUser] = useState<User | null>(null);

    const handleAddUser = () => {
        setSelectedUser(null);
        setIsDialogOpen(true);
    };

    const handleEditUser = (user: User) => {
        setSelectedUser(user);
        setIsDialogOpen(true);
    };

    const handleDialogClose = (open: boolean) => {
        if (!open) {
            setSelectedUser(null);
        }
        setIsDialogOpen(open);
    }

    return (
        <div className="flex flex-col gap-6">
            <Card>
                <CardHeader className="flex flex-row items-center justify-between">
                    <div>
                        <CardTitle>Usuarios</CardTitle>
                        <CardDescription>Administre los usuarios y sus privilegios.</CardDescription>
                    </div>
                    <Button onClick={handleAddUser}>
                        <PlusCircle className="mr-2 h-4 w-4" />
                        Agregar Usuario
                    </Button>
                </CardHeader>
                <CardContent>
                    <UsersTable users={users} onEdit={handleEditUser} />
                </CardContent>
            </Card>

            <Dialog open={isDialogOpen} onOpenChange={handleDialogClose}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>{selectedUser ? 'Editar Usuario' : 'Agregar Nuevo Usuario'}</DialogTitle>
                        <DialogDescription>
                           {selectedUser ? 'Modifique los detalles del usuario.' : 'Complete el formulario para agregar un nuevo usuario.'}
                        </DialogDescription>
                    </DialogHeader>
                    <UserForm 
                        user={selectedUser} 
                        onSuccess={() => setIsDialogOpen(false)} 
                    />
                </DialogContent>
            </Dialog>
        </div>
    );
}

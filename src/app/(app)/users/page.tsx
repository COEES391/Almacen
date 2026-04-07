
'use client';
import { useState, useMemo } from 'react';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { UsersTable } from "@/components/users/users-table";
import { UserForm } from "@/components/users/user-form";
import type { User } from "@/lib/definitions";
import { PlusCircle, Loader2 } from "lucide-react";
import { useRole } from "@/lib/role-context";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { useCollection, useFirestore, useMemoFirebase } from '@/firebase';
import { collection } from 'firebase/firestore';

export default function UsersPage() {
    const { role } = useRole();
    const db = useFirestore();
    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const [selectedUser, setSelectedUser] = useState<User | null>(null);

    const usersQuery = useMemoFirebase(() => {
        if (!db) return null;
        return collection(db, 'user_profiles');
    }, [db]);

    const { data: userList, isLoading } = useCollection<User>(usersQuery);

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

    if (role !== 'Admin') {
        return (
            <div className="flex items-center justify-center h-64">
                <p className="text-muted-foreground font-medium">No tienes permisos para ver esta sección.</p>
            </div>
        );
    }

    return (
        <div className="flex flex-col gap-6">
            <Card>
                <CardHeader className="flex flex-row items-center justify-between">
                    <div>
                        <CardTitle>Usuarios</CardTitle>
                        <CardDescription>Administre los usuarios y sus privilegios en la nube.</CardDescription>
                    </div>
                    <Button onClick={handleAddUser}>
                        <PlusCircle className="mr-2 h-4 w-4" />
                        Agregar Usuario
                    </Button>
                </CardHeader>
                <CardContent>
                    {isLoading ? (
                        <div className="flex justify-center py-8">
                            <Loader2 className="h-8 w-8 animate-spin text-primary" />
                        </div>
                    ) : (
                        <UsersTable users={userList || []} onEdit={handleEditUser} />
                    )}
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

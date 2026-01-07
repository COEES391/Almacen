
'use client';

import { useFormState, useFormStatus } from 'react-dom';
import Link from 'next/link';
import { signup } from '@/lib/actions';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Logo } from '@/components/icons';

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" className="w-full bg-accent text-accent-foreground hover:bg-accent/90" disabled={pending}>
      {pending ? 'Creating Account...' : 'Create Account'}
    </Button>
  );
}

export function SignupForm() {
  const initialState = { message: '', errors: {} };
  const [state, dispatch] = useFormState(signup, initialState);

  return (
    <Card className="w-full max-w-sm">
      <form action={dispatch}>
        <CardHeader className="text-center">
            <div className="mx-auto mb-4">
                <Logo className="h-12 w-12 text-primary"/>
            </div>
            <CardTitle className="text-2xl font-headline">Create an Account</CardTitle>
            <CardDescription>Enter your details to get started.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4">
            <div className="grid gap-2">
                <Label htmlFor="name">Name</Label>
                <Input id="name" name="name" placeholder="John Doe" required aria-describedby="name-error" />
                {state.errors?.name && <p id="name-error" className="text-sm font-medium text-destructive">{state.errors.name}</p>}
            </div>
            <div className="grid gap-2">
                <Label htmlFor="email">Email</Label>
                <Input id="email" name="email" type="email" placeholder="m@example.com" required aria-describedby="email-error" />
                {state.errors?.email && <p id="email-error" className="text-sm font-medium text-destructive">{state.errors.email}</p>}
            </div>
            <div className="grid gap-2">
                <Label htmlFor="password">Password</Label>
                <Input id="password" name="password" type="password" required aria-describedby="password-error" />
                {state.errors?.password && <p id="password-error" className="text-sm font-medium text-destructive">{state.errors.password}</p>}
            </div>
            {state.message && <p className="text-sm font-medium text-destructive">{state.message}</p>}
        </CardContent>
        <CardFooter className="flex flex-col gap-4">
            <SubmitButton />
            <div className="text-center text-sm">
            Already have an account?{' '}
            <Link href="/login" className="underline text-primary hover:text-primary/80">
              Sign in
            </Link>
          </div>
        </CardFooter>
      </form>
    </Card>
  );
}

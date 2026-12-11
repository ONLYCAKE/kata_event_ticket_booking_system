import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { Button } from '../../../components/ui/Button';
import { Card } from '../../../components/ui/Card';
import { Input } from '../../../components/ui/Input';
import { useAuth } from '../../../context/auth-context';
import { useToast } from '../../../context/toast-context';
import { extractApiError } from '../../../services/api-client';
import { registerFormSchema, RegisterFormValues } from '../schemas/auth.schemas';

export function RegisterPage() {
  const { user, register: registerAccount } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [apiError, setApiError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerFormSchema),
  });

  if (user) {
    return <Navigate to="/events" replace />;
  }

  const onSubmit = async (values: RegisterFormValues) => {
    setApiError(null);
    try {
      await registerAccount({
        name: values.name,
        email: values.email,
        password: values.password,
      });
      showToast({
        title: 'Account created',
        description: 'Registration successful. Please sign in to continue.',
        variant: 'success',
      });
      navigate('/login');
    } catch (err) {
      const parsed = extractApiError(err);
      setApiError(parsed.message);
    }
  };

  return (
    <section className="mx-auto max-w-md py-8">
      <Card className="p-6 sm:p-8">
        <h1 className="text-2xl font-bold text-[#F8F8FC]">Create a customer account</h1>
        <p className="mt-1.5 text-sm text-[#F8F8FC]/70">
          Register to discover and book tickets for upcoming events.
        </p>

        {apiError && (
          <div
            role="alert"
            className="mt-4 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-300"
          >
            {apiError}
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-6 space-y-4">
          <Input
            label="Full name"
            type="text"
            autoComplete="name"
            placeholder="Jane Doe"
            error={errors.name?.message}
            {...register('name')}
          />

          <Input
            label="Email address"
            type="email"
            autoComplete="email"
            placeholder="jane@example.com"
            error={errors.email?.message}
            {...register('email')}
          />

          <Input
            label="Password"
            type="password"
            autoComplete="new-password"
            placeholder="At least 8 chars, upper, lower & number"
            error={errors.password?.message}
            {...register('password')}
          />

          <Input
            label="Confirm password"
            type="password"
            autoComplete="new-password"
            placeholder="Re-enter your password"
            error={errors.confirmPassword?.message}
            {...register('confirmPassword')}
          />

          <Button type="submit" variant="primary" className="w-full" isLoading={isSubmitting}>
            Create Account
          </Button>
        </form>

        <p className="mt-5 text-center text-sm text-[#F8F8FC]/70">
          Already have an account?{' '}
          <Link to="/login" className="font-medium text-[#FF8A5B] hover:underline">
            Sign in
          </Link>
        </p>
      </Card>
    </section>
  );
}

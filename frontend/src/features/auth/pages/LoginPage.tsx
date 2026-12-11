import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Button } from '../../../components/ui/Button';
import { Card } from '../../../components/ui/Card';
import { Input } from '../../../components/ui/Input';
import { useAuth } from '../../../context/auth-context';
import { useToast } from '../../../context/toast-context';
import { extractApiError } from '../../../services/api-client';
import { loginFormSchema, LoginFormValues } from '../schemas/auth.schemas';

export function LoginPage() {
  const { user, login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [apiError, setApiError] = useState<string | null>(null);

  const from = (location.state as { from?: string } | null)?.from ?? '/events';

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginFormSchema),
  });

  if (user) {
    return <Navigate to={from} replace />;
  }

  const onSubmit = async (values: LoginFormValues) => {
    setApiError(null);
    try {
      await login(values);
      showToast({
        title: 'Welcome back',
        description: 'You are now signed in.',
        variant: 'success',
      });
      navigate(from, { replace: true });
    } catch (err) {
      const parsed = extractApiError(err);
      setApiError(parsed.message);
    }
  };

  return (
    <section className="mx-auto max-w-md py-8">
      <Card className="p-6 sm:p-8">
        <h1 className="text-2xl font-bold text-[#F8F8FC]">Sign in to your account</h1>
        <p className="mt-1.5 text-sm text-[#F8F8FC]/70">
          Book tickets and manage your upcoming reservations.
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
            label="Email address"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            error={errors.email?.message}
            {...register('email')}
          />

          <Input
            label="Password"
            type="password"
            autoComplete="current-password"
            placeholder="Enter your password"
            error={errors.password?.message}
            {...register('password')}
          />

          <Button type="submit" variant="primary" className="w-full" isLoading={isSubmitting}>
            Sign In
          </Button>
        </form>

        <p className="mt-5 text-center text-sm text-[#F8F8FC]/70">
          Don&apos;t have an account?{' '}
          <Link to="/register" className="font-medium text-[#FF8A5B] hover:underline">
            Create one
          </Link>
        </p>
      </Card>
    </section>
  );
}

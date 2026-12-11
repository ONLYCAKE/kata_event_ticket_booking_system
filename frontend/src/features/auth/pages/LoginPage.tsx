import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { Eye, EyeOff } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Button } from '../../../components/ui/Button';
import { Card } from '../../../components/ui/Card';
import { Input } from '../../../components/ui/Input';
import { useAuth } from '../../../context/auth-context';
import { useToast } from '../../../context/toast-context';
import { extractApiError } from '../../../services/api-client';
import { resendVerification } from '../api/auth-api';
import { loginFormSchema, LoginFormValues } from '../schemas/auth.schemas';

const ADMIN_PERMISSIONS = ['events:create', 'events:update', 'events:delete', 'events:add_seats'];

function getDefaultDestination(permissions: string[]): string {
  return permissions.some((p) => ADMIN_PERMISSIONS.includes(p)) ? '/admin' : '/events';
}

export function LoginPage() {
  const { user, login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [apiError, setApiError] = useState<string | null>(null);
  const [unverifiedEmail, setUnverifiedEmail] = useState<string | null>(null);
  const [isResending, setIsResending] = useState(false);
  const [resendMessage, setResendMessage] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);

  const explicitFrom = (location.state as { from?: string } | null)?.from;

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginFormSchema),
  });

  if (user) {
    return <Navigate to={explicitFrom ?? getDefaultDestination(user.permissions)} replace />;
  }

  const onSubmit = async (values: LoginFormValues) => {
    setApiError(null);
    setUnverifiedEmail(null);
    setResendMessage(null);
    try {
      const loggedInUser = await login(values);
      showToast({
        title: 'Welcome back',
        description: 'You are now signed in.',
        variant: 'success',
      });
      navigate(explicitFrom ?? getDefaultDestination(loggedInUser.permissions), {
        replace: true,
      });
    } catch (err) {
      const parsed = extractApiError(err);
      setApiError(parsed.message);
      if (parsed.code === 'EMAIL_NOT_VERIFIED') {
        setUnverifiedEmail(values.email);
      }
    }
  };

  const handleResend = async () => {
    if (!unverifiedEmail) return;
    setIsResending(true);
    setResendMessage(null);
    try {
      const res = await resendVerification(unverifiedEmail);
      setResendMessage(res.message);
    } catch (err) {
      setResendMessage(extractApiError(err).message);
    } finally {
      setIsResending(false);
    }
  };

  return (
    <section className="mx-auto max-w-md py-10">
      <Card className="p-6 sm:p-8">
        <h1 className="text-2xl font-bold text-primary-dark">Sign in to your account</h1>
        <p className="mt-1.5 text-sm text-text-secondary">
          Book tickets and manage your upcoming reservations.
        </p>

        {apiError && (
          <div
            role="alert"
            className="mt-4 space-y-2 rounded-lg border border-error/30 bg-error/10 px-4 py-3 text-sm text-error"
          >
            <p>{apiError}</p>
            {unverifiedEmail && (
              <div className="pt-1">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  isLoading={isResending}
                  onClick={handleResend}
                >
                  Resend Verification Email
                </Button>
                {resendMessage && (
                  <p className="mt-2 text-xs text-primary-dark" role="status">
                    {resendMessage}
                  </p>
                )}
              </div>
            )}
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

          <div className="relative">
            <Input
              label="Password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              placeholder="Enter your password"
              className="pr-10"
              error={errors.password?.message}
              {...register('password')}
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label="Toggle visibility"
              aria-pressed={showPassword}
              className="absolute right-2.5 top-[34px] rounded p-1 text-text-secondary transition-colors hover:text-primary-dark"
            >
              {showPassword ? (
                <EyeOff className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Eye className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>

          <Button type="submit" variant="primary" className="w-full" isLoading={isSubmitting}>
            Sign In
          </Button>
        </form>

        <p className="mt-5 text-center text-sm text-text-secondary">
          Don&apos;t have an account?{' '}
          <Link to="/register" className="font-semibold text-primary hover:underline">
            Create one
          </Link>
        </p>
      </Card>
    </section>
  );
}

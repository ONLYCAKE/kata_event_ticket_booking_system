import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { Eye, EyeOff } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { Link, Navigate } from 'react-router-dom';
import { Button } from '../../../components/ui/Button';
import { Card } from '../../../components/ui/Card';
import { Input } from '../../../components/ui/Input';
import { useAuth } from '../../../context/auth-context';
import { useToast } from '../../../context/toast-context';
import { extractApiError } from '../../../services/api-client';
import { resendVerification } from '../api/auth-api';
import { registerFormSchema, RegisterFormValues } from '../schemas/auth.schemas';

export function RegisterPage() {
  const { user, register: registerAccount } = useAuth();
  const { showToast } = useToast();
  const [apiError, setApiError] = useState<string | null>(null);
  const [registeredEmail, setRegisteredEmail] = useState<string | null>(null);
  const [isResending, setIsResending] = useState(false);
  const [resendMessage, setResendMessage] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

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
      setRegisteredEmail(values.email);
      showToast({
        title: 'Verification email sent',
        description: 'Please check your inbox to verify your account before signing in.',
        variant: 'success',
      });
    } catch (err) {
      const parsed = extractApiError(err);
      setApiError(parsed.message);
    }
  };

  const handleResend = async () => {
    if (!registeredEmail) return;
    setIsResending(true);
    setResendMessage(null);
    try {
      const res = await resendVerification(registeredEmail);
      setResendMessage(res.message);
    } catch (err) {
      setResendMessage(extractApiError(err).message);
    } finally {
      setIsResending(false);
    }
  };

  if (registeredEmail) {
    return (
      <section className="mx-auto max-w-md py-10">
        <Card className="space-y-4 p-6 text-center sm:p-8">
          <h1 className="text-2xl font-bold text-primary-dark">Verify your email</h1>
          <p className="text-sm text-text-secondary">
            We sent a verification link to <strong className="text-primary-dark">{registeredEmail}</strong>.
            Please verify your email address before signing in.
          </p>
          {resendMessage && (
            <p className="rounded-lg bg-primary-light/40 p-3 text-xs text-primary-dark" role="status">
              {resendMessage}
            </p>
          )}
          <div className="space-y-2 pt-2">
            <Button type="button" variant="outline" className="w-full" isLoading={isResending} onClick={handleResend}>
              Resend Verification Email
            </Button>
            <Link to="/login" className="block">
              <Button type="button" className="w-full">
                Go to Sign In
              </Button>
            </Link>
          </div>
        </Card>
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-md py-10">
      <Card className="p-6 sm:p-8">
        <h1 className="text-2xl font-bold text-primary-dark">Create a customer account</h1>
        <p className="mt-1.5 text-sm text-text-secondary">
          Register to discover and book tickets for upcoming events.
        </p>

        {apiError && (
          <div
            role="alert"
            className="mt-4 rounded-lg border border-error/30 bg-error/10 px-4 py-3 text-sm text-error"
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

          <div className="relative">
            <Input
              label="Password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              placeholder="At least 8 chars, upper, lower & number"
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

          <div className="relative">
            <Input
              label="Confirm password"
              type={showConfirmPassword ? 'text' : 'password'}
              autoComplete="new-password"
              placeholder="Re-enter your password"
              className="pr-10"
              error={errors.confirmPassword?.message}
              {...register('confirmPassword')}
            />
            <button
              type="button"
              onClick={() => setShowConfirmPassword((prev) => !prev)}
              aria-label="Toggle confirmation visibility"
              aria-pressed={showConfirmPassword}
              className="absolute right-2.5 top-[34px] rounded p-1 text-text-secondary transition-colors hover:text-primary-dark"
            >
              {showConfirmPassword ? (
                <EyeOff className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Eye className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>

          <Button type="submit" variant="primary" className="w-full" isLoading={isSubmitting}>
            Create Account
          </Button>
        </form>

        <p className="mt-5 text-center text-sm text-text-secondary">
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-primary hover:underline">
            Sign in
          </Link>
        </p>
      </Card>
    </section>
  );
}

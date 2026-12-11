import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { Eye, EyeOff, ShieldCheck, UserCircle2 } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { Card } from '../../../components/ui/Card';
import { Input } from '../../../components/ui/Input';
import { useAuth } from '../../../context/auth-context';
import { useToast } from '../../../context/toast-context';
import { extractApiError } from '../../../services/api-client';
import { profileFormSchema, ProfileFormValues } from '../schemas/auth.schemas';

export function ProfilePage() {
  const { user, updateProfile } = useAuth();
  const { showToast } = useToast();
  const [apiError, setApiError] = useState<string | null>(null);
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ProfileFormValues>({
    resolver: zodResolver(profileFormSchema),
    defaultValues: {
      name: user?.name ?? '',
      email: user?.email ?? '',
      currentPassword: '',
      newPassword: '',
      confirmNewPassword: '',
    },
  });

  if (!user) {
    return null;
  }

  const onSubmit = async (values: ProfileFormValues) => {
    setApiError(null);
    try {
      const updated = await updateProfile({
        name: values.name,
        email: values.email,
        ...(values.newPassword
          ? {
              currentPassword: values.currentPassword,
              newPassword: values.newPassword,
            }
          : {}),
      });
      reset({
        name: updated.name,
        email: updated.email,
        currentPassword: '',
        newPassword: '',
        confirmNewPassword: '',
      });
      showToast({
        title: 'Profile updated',
        description: 'Your account details have been saved.',
        variant: 'success',
      });
    } catch (err) {
      setApiError(extractApiError(err).message);
    }
  };

  return (
    <section className="mx-auto max-w-2xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-4">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary-light text-primary-dark">
            <UserCircle2 className="h-7 w-7" aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-3xl font-bold text-primary-dark">My Profile</h1>
            <p className="text-sm text-text-secondary">
              Update your personal details or change your password.
            </p>
          </div>
        </div>
        <Badge variant="emerald" className="gap-1.5 px-3 py-1">
          <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
          {user.role}
        </Badge>
      </div>

      <Card className="p-6 sm:p-8">
        {apiError && (
          <div
            role="alert"
            className="mb-5 rounded-lg border border-error/30 bg-error/10 px-4 py-3 text-sm text-error"
          >
            {apiError}
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-6">
          <div className="space-y-4">
            <h2 className="text-base font-semibold text-primary-dark">Account Details</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Full name"
                type="text"
                autoComplete="name"
                error={errors.name?.message}
                {...register('name')}
              />
              <Input
                label="Email address"
                type="email"
                autoComplete="email"
                error={errors.email?.message}
                {...register('email')}
              />
            </div>
          </div>

          <div className="space-y-4 border-t border-border pt-5">
            <div>
              <h2 className="text-base font-semibold text-primary-dark">Change Password</h2>
              <p className="text-xs text-text-secondary">
                Leave blank if you want to keep your current password.
              </p>
            </div>

            <div className="relative">
              <Input
                label="Current password"
                type={showCurrentPassword ? 'text' : 'password'}
                autoComplete="current-password"
                placeholder="Enter current password"
                className="pr-10"
                error={errors.currentPassword?.message}
                {...register('currentPassword')}
              />
              <button
                type="button"
                onClick={() => setShowCurrentPassword((prev) => !prev)}
                aria-label="Toggle current visibility"
                aria-pressed={showCurrentPassword}
                className="absolute right-2.5 top-[34px] rounded p-1 text-text-secondary transition-colors hover:text-primary-dark"
              >
                {showCurrentPassword ? (
                  <EyeOff className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Eye className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="relative">
                <Input
                  label="New password"
                  type={showNewPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  placeholder="8+ chars, upper, lower & number"
                  className="pr-10"
                  error={errors.newPassword?.message}
                  {...register('newPassword')}
                />
                <button
                  type="button"
                  onClick={() => setShowNewPassword((prev) => !prev)}
                  aria-label="Toggle new visibility"
                  aria-pressed={showNewPassword}
                  className="absolute right-2.5 top-[34px] rounded p-1 text-text-secondary transition-colors hover:text-primary-dark"
                >
                  {showNewPassword ? (
                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Eye className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </div>

              <Input
                label="Confirm new password"
                type={showNewPassword ? 'text' : 'password'}
                autoComplete="new-password"
                placeholder="Re-enter new password"
                error={errors.confirmNewPassword?.message}
                {...register('confirmNewPassword')}
              />
            </div>
          </div>

          <div className="flex justify-end border-t border-border pt-4">
            <Button type="submit" variant="primary" isLoading={isSubmitting}>
              Save Changes
            </Button>
          </div>
        </form>
      </Card>
    </section>
  );
}


import { useEffect, useRef, useState } from 'react';
import { CheckCircle2, MailWarning, RefreshCw } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { Button } from '../../../components/ui/Button';
import { Card } from '../../../components/ui/Card';
import { Input } from '../../../components/ui/Input';
import { extractApiError } from '../../../services/api-client';
import { resendVerification, verifyEmail } from '../api/auth-api';

type VerificationState = 'verifying' | 'success' | 'error';

export function VerifyEmailPage() {
  const [searchParams] = useSearchParams();
  const initialToken = searchParams.get('token') ?? '';
  const hasAttemptedRef = useRef(false);

  const [state, setState] = useState<VerificationState>(initialToken ? 'verifying' : 'error');
  const [message, setMessage] = useState<string>(
    initialToken
      ? 'Verifying your email address...'
      : 'Verification token is missing. Please check your email link.'
  );
  const [errorCode, setErrorCode] = useState<string>(initialToken ? '' : 'INVALID_TOKEN');

  const [resendEmail, setResendEmail] = useState('');
  const [resendStatus, setResendStatus] = useState<string | null>(null);
  const [resendError, setResendError] = useState<string | null>(null);
  const [isResending, setIsResending] = useState(false);

  useEffect(() => {
    if (!initialToken || hasAttemptedRef.current) {
      return;
    }
    hasAttemptedRef.current = true;

    // Remove raw token from browser URL after safely capturing it
    if (typeof window !== 'undefined' && window.history?.replaceState) {
      window.history.replaceState({}, document.title, '/verify-email');
    }

    verifyEmail(initialToken)
      .then((res) => {
        setState('success');
        setMessage(res.message);
      })
      .catch((err) => {
        const parsed = extractApiError(err);
        setState('error');
        setErrorCode(parsed.code);
        setMessage(parsed.message);
      });
  }, [initialToken]);

  const handleResend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resendEmail.trim()) return;
    setIsResending(true);
    setResendStatus(null);
    setResendError(null);
    try {
      const res = await resendVerification(resendEmail.trim());
      setResendStatus(res.message);
    } catch (err) {
      setResendError(extractApiError(err).message);
    } finally {
      setIsResending(false);
    }
  };

  return (
    <div className="mx-auto max-w-md py-8">
      <Card className="p-8 text-center">
        {state === 'verifying' && (
          <div className="space-y-4">
            <RefreshCw className="mx-auto h-10 w-10 animate-spin text-primary" aria-hidden="true" />
            <h1 className="text-2xl font-bold text-primary-dark">Verifying Email</h1>
            <p className="text-sm text-text-secondary">{message}</p>
          </div>
        )}

        {state === 'success' && (
          <div className="space-y-4">
            <CheckCircle2 className="mx-auto h-12 w-12 text-success" aria-hidden="true" />
            <h1 className="text-2xl font-bold text-primary-dark">Email Verified</h1>
            <p className="text-sm text-text-secondary">{message}</p>
            <div className="pt-2">
              <Link to="/login">
                <Button className="w-full">Sign In</Button>
              </Link>
            </div>
          </div>
        )}

        {state === 'error' && (
          <div className="space-y-4 text-left">
            <div className="text-center">
              <MailWarning className="mx-auto h-12 w-12 text-error" aria-hidden="true" />
              <h1 className="mt-3 text-2xl font-bold text-primary-dark">
                {errorCode === 'TOKEN_EXPIRED'
                  ? 'Verification Link Expired'
                  : errorCode === 'TOKEN_ALREADY_USED'
                    ? 'Link Already Used'
                    : 'Verification Failed'}
              </h1>
              <p className="mt-2 text-sm text-text-secondary">{message}</p>
            </div>

            <form onSubmit={handleResend} className="space-y-3 border-t border-border pt-4">
              <p className="text-xs font-medium text-text-secondary">
                Need a new verification link? Enter your email address:
              </p>
              <Input
                label="Email address"
                type="email"
                placeholder="you@example.com"
                value={resendEmail}
                onChange={(e) => setResendEmail(e.target.value)}
                required
              />
              {resendStatus && (
                <p className="rounded-lg bg-success/10 p-2.5 text-xs text-success" role="status">
                  {resendStatus}
                </p>
              )}
              {resendError && (
                <p className="rounded-lg bg-error/10 p-2.5 text-xs text-error" role="alert">
                  {resendError}
                </p>
              )}
              <Button type="submit" variant="outline" className="w-full" isLoading={isResending}>
                Resend Verification Email
              </Button>
            </form>

            <div className="text-center text-sm">
              <Link to="/login" className="font-medium text-primary hover:underline">
                Back to Sign In
              </Link>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}

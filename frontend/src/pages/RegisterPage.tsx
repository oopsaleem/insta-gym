import { FormEvent, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../auth/AuthContext';
import { ApiError } from '../api/client';
import { Button } from '@/styles/base-nova/ui-rtl/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/styles/base-nova/ui-rtl/card';
import { Field, FieldGroup, FieldLabel } from '@/styles/base-nova/ui-rtl/field';
import { Input } from '@/styles/base-nova/ui-rtl/input';
import { Alert, AlertTitle } from '@/styles/base-nova/ui-rtl/alert';

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const { t } = useTranslation();
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [password2, setPassword2] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    if (password !== password2) {
      setError(t('auth.passwordsMismatch'));
      return;
    }
    setSubmitting(true);
    try {
      await register(username, email, password, password2);
      navigate('/');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : t('common.genericError'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex flex-1 items-center justify-center py-10">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle>
            Insta<span className="text-primary dark:text-chart-3">Gym</span>
          </CardTitle>
          <CardDescription>{t('auth.createSubtitle')}</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit}>
            <FieldGroup>
              {error && (
                <Alert variant="destructive">
                  <AlertTitle>{error}</AlertTitle>
                </Alert>
              )}

              <Field>
                <FieldLabel htmlFor="username">{t('auth.username')}</FieldLabel>
                <Input
                  id="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  minLength={3}
                  maxLength={60}
                  required
                  autoFocus
                />
              </Field>

              <Field>
                <FieldLabel htmlFor="email">{t('auth.email')}</FieldLabel>
                <Input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </Field>

              <Field>
                <FieldLabel htmlFor="password">{t('auth.password')}</FieldLabel>
                <Input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  minLength={8}
                  required
                />
              </Field>

              <Field>
                <FieldLabel htmlFor="password2">{t('auth.confirmPassword')}</FieldLabel>
                <Input
                  id="password2"
                  type="password"
                  value={password2}
                  onChange={(e) => setPassword2(e.target.value)}
                  required
                />
              </Field>

              <Button type="submit" disabled={submitting} className="w-full">
                {submitting ? t('auth.creatingAccount') : t('auth.createAccount')}
              </Button>

              <p className="auth-footer">
                {t('auth.haveAccount')}{' '}
                <Button variant="link" render={<Link to="/login" />}>
                  {t('auth.signInLink')}
                </Button>
              </p>
            </FieldGroup>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

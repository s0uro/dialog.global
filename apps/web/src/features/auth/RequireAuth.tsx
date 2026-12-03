import { Navigate, Outlet, useLocation, useSearchParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Alert, Button, Spinner } from '../../components/ui/index.ts';
import { authErrorMessage } from './errors.ts';
import { safeReturnTo, useCurrentUser } from './session.ts';

/** Renders child routes only for a signed-in user; otherwise redirects to sign-in. */
export function RequireAuth() {
  const { t } = useTranslation();
  const location = useLocation();
  const session = useCurrentUser();

  if (session.isPending) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <Spinner label={t('states.loading')} />
      </div>
    );
  }
  if (session.isError) {
    return (
      <div className="mx-auto max-w-md p-6">
        <Alert
          tone="critical"
          title={authErrorMessage(t, session.error)}
          action={
            <Button variant="secondary" onClick={() => void session.refetch()}>
              {t('actions.retry')}
            </Button>
          }
        />
      </div>
    );
  }
  if (!session.data) {
    const returnTo = encodeURIComponent(location.pathname + location.search);
    return <Navigate to={`/login?returnTo=${returnTo}`} replace />;
  }
  return <Outlet />;
}

/** Sends signed-in users away from sign-in/registration pages. */
export function RedirectIfSignedIn() {
  const session = useCurrentUser();
  const [params] = useSearchParams();
  if (session.data) {
    return <Navigate to={safeReturnTo(params.get('returnTo'))} replace />;
  }
  return <Outlet />;
}

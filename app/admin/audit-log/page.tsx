import { redirect } from 'next/navigation';
import Link from 'next/link';

import { getAdminAuth } from '@/lib/admin/auth';

import AdminShell from '../AdminShell';
import LogoutButton from '../LogoutButton';
import AdminAuditLogOverview from '../AdminAuditLogOverview';

export const dynamic = 'force-dynamic';

export default async function AdminAuditLogPage() {
  const auth = await getAdminAuth();

  if (!auth.authorized) {
    if (auth.reason === 'unauthenticated') {
      redirect('/admin/login');
    }

    const verificationFailed =
      auth.reason === 'verification_failed';

    return (
      <main
        style={{
          minHeight: '70vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '24px',
          background: '#030712',
          color: '#ffffff'
        }}
      >
        <section
          style={{
            width: '100%',
            maxWidth: '520px',
            background: '#111827',
            border: '1px solid #374151',
            borderRadius: '16px',
            padding: '32px',
            textAlign: 'center'
          }}
        >
          <div
            style={{
              color: '#d4af37',
              fontSize: '12px',
              fontWeight: 800,
              letterSpacing: '2px',
              marginBottom: '18px'
            }}
          >
            XII-L ADMIN CENTER
          </div>

          <h1
            style={{
              color: '#f87171',
              fontSize: '26px',
              marginBottom: '16px'
            }}
          >
            {verificationFailed
              ? 'Verification Unavailable'
              : 'Access Denied'}
          </h1>

          <p
            style={{
              color: '#9ca3af',
              fontSize: '14px',
              lineHeight: 1.8
            }}
          >
            {verificationFailed
              ? 'Administrator permissions could not be verified. Please try again later.'
              : 'You do not have the required administrator permissions to access the XII-L Audit Log.'}
          </p>

          <div
            style={{
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '14px',
              marginTop: '24px'
            }}
          >
            <Link
              href="/"
              style={{
                color: '#d4af37',
                textDecoration: 'none',
                border: '1px solid #4b5563',
                borderRadius: '8px',
                padding: '10px 16px',
                fontSize: '13px'
              }}
            >
              Return to Stats Portal
            </Link>

            <LogoutButton />
          </div>
        </section>
      </main>
    );
  }

  return (
    <AdminShell
      admin={auth.admin}
      title="Audit Log"
      description="Monitor and review administrative changes across the XII-L."
    >
      <AdminAuditLogOverview />
    </AdminShell>
  );
}

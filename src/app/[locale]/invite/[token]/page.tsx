'use client';
import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { AuthFrame } from '@/components/auth/AuthFrame';
import { InviteStatus, type InviteState } from '@/components/auth/InviteStatus';

export default function InvitePage() {
  const { token } = useParams<{ token: string }>();
  const router = useRouter();
  const [status, setStatus] = useState<InviteState>('loading');
  const [detail, setDetail] = useState<string | undefined>();

  useEffect(() => {
    const run = async () => {
      // Check if logged in first
      const authCheck = await fetch('/api/accounts', { credentials: 'include' });
      if (authCheck.status === 401) {
        router.push('/login?redirect=/invite/' + token);
        return;
      }

      // Logged in — redeem invite
      const res = await fetch('/api/invite/' + token, { method: 'POST', credentials: 'include' });
      const data = await res.json();

      if (data.accountId) {
        setStatus('success');
        setDetail(data.accountName);
        setTimeout(() => router.push('/dashboard'), 2000);
      } else {
        setStatus('error');
        setDetail(data.error);
      }
    };

    run().catch(() => {
      setStatus('failed');
    });
  }, [token]);

  return (
    <AuthFrame>
      <InviteStatus status={status} detail={detail} />
    </AuthFrame>
  );
}

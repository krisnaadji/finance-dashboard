'use client';
import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { Key } from '@/ui/Key';
import { Sheet } from '@/ui/Sheet';

interface Props {
  accountId: string;
  accountName: string;
}

interface BodyProps {
  code: string;
  expiry: string;
  loading: boolean;
  error: boolean;
  onGenerate: () => void;
  onClose: () => void;
}

export function LinkCodeBody({ code, expiry, loading, error, onGenerate, onClose }: BodyProps) {
  const t = useTranslations('accounts');
  return (
    <div className="space-y-4">
      {code ? (
        <div className="rounded-control bg-well p-4">
          <p className="mb-1 text-sm text-muted">{t('codeInstruction')}</p>
          <code className="mb-2 block break-all font-mono text-lg font-semibold">/setup {code}</code>
          <p className="text-xs text-muted">{t('codeExpiry')} ({expiry})</p>
        </div>
      ) : (
        <p className="text-sm text-muted">{t('linkHelp')}</p>
      )}
      {error && <p role="alert" className="text-sm text-accent-text">{t('codeFailed')}</p>}
      <div className="flex gap-2">
        <Key variant="ink" className="flex-1" onClick={onGenerate} disabled={loading}>{loading ? t('generating') : t('generateCode')}</Key>
        <Key className="flex-1" onClick={onClose}>{t('close')}</Key>
      </div>
    </div>
  );
}

export function LinkCodeModal({ accountId, accountName }: Props) {
  const t = useTranslations('accounts');
  const [open, setOpen] = useState(false);
  const [code, setCode] = useState('');
  const [expiry, setExpiry] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);

  async function generate() {
    setLoading(true);
    setError(false);
    try {
      const res = await fetch('/api/accounts/' + accountId + '/link-code', { method: 'POST' });
      const data = await res.json();
      if (!res.ok || typeof data.code !== 'string') {
        setError(true);
        return;
      }
      setCode(data.code);
      setExpiry(new Date(data.expiresAt).toLocaleTimeString());
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }

  const title = `${t('linkBot')} — ${accountName}`;
  return (
    <>
      <Key onClick={() => setOpen(true)} aria-label={title}>{t('linkBot')}</Key>
      <Sheet open={open} onOpenChange={setOpen} title={title}>
        <LinkCodeBody code={code} expiry={expiry} loading={loading} error={error} onGenerate={generate} onClose={() => setOpen(false)} />
      </Sheet>
    </>
  );
}

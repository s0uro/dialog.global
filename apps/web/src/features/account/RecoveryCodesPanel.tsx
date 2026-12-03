import { Check, Copy, Download } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, Button } from '../../components/ui/index.ts';

/** Shows freshly generated recovery codes once, with copy and download. */
export function RecoveryCodesPanel({ codes, onDone }: { codes: string[]; onDone: () => void }) {
  const { t } = useTranslation('account');
  const [copied, setCopied] = useState(false);
  const text = codes.join('\n');

  const copy = async () => {
    await navigator.clipboard.writeText(text);
    setCopied(true);
  };

  const download = () => {
    const url = URL.createObjectURL(
      new Blob([`GlucoTrack recovery codes\n\n${text}\n`], { type: 'text/plain' }),
    );
    const link = document.createElement('a');
    link.href = url;
    link.download = 'glucotrack-recovery-codes.txt';
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="mt-4 flex flex-col gap-4">
      <Alert tone="warning" title={t('settings.mfa.recoveryTitle')}>
        {t('settings.mfa.recoveryBody')}
      </Alert>
      <ul
        aria-label={t('settings.mfa.recoveryTitle')}
        className="grid grid-cols-2 gap-2 rounded-md border border-border bg-background p-4 font-mono text-base sm:grid-cols-5"
      >
        {codes.map((code) => (
          <li key={code} className="numeric">
            {code}
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap gap-2">
        <Button variant="secondary" onClick={() => void copy()}>
          {copied ? <Check aria-hidden="true" size={18} /> : <Copy aria-hidden="true" size={18} />}
          {copied ? t('settings.mfa.copied') : t('settings.mfa.copy')}
        </Button>
        <Button variant="secondary" onClick={download}>
          <Download aria-hidden="true" size={18} />
          {t('settings.mfa.download')}
        </Button>
        <Button onClick={onDone}>{t('settings.mfa.done')}</Button>
      </div>
    </div>
  );
}

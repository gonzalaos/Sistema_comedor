import React, { useState } from 'react';
import { Check, Copy, Key } from '@phosphor-icons/react';
import { CreateStaffResponse } from '../api/types';
import { AlertBanner } from '../components/ui/AlertBanner';
import { PrimaryButton } from '../components/ui/PrimaryButton';
import { SecondaryButton } from '../components/ui/SecondaryButton';
import { SurfaceCard } from '../components/ui/SurfaceCard';

interface OneTimeCredentialsPanelProps {
  credentials: CreateStaffResponse;
  onDismiss: () => void;
}

export const OneTimeCredentialsPanel: React.FC<OneTimeCredentialsPanelProps> = ({
  credentials,
  onDismiss,
}) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    if (copied) {
      return;
    }
    const text = `Email corporativo: ${credentials.staff.corporateEmail}\nContraseña temporal: ${credentials.temporaryPassword}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  return (
    <SurfaceCard className="p-6 space-y-5 border-[#BFDBFE]">
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 rounded-xl bg-[#EFF6FF] border border-[#BFDBFE] flex items-center justify-center shrink-0">
          <Key size={20} weight="duotone" className="text-[#2563EB]" aria-hidden="true" />
        </div>
        <div className="min-w-0">
          <h2 className="text-base font-bold text-[#0F172A]">Credenciales de acceso generadas</h2>
          <p className="mt-1 text-sm text-[#475569]">
            Se muestra una sola vez. Compártela con {credentials.staff.firstName} de forma segura.
          </p>
        </div>
      </div>

      {credentials.emailWarning && (
        <AlertBanner variant="warning" message={credentials.emailWarning} />
      )}

      <dl className="grid grid-cols-1 gap-3 text-sm">
        <div className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] px-4 py-3">
          <dt className="text-xs font-semibold text-[#475569]">Email corporativo</dt>
          <dd className="mt-1 font-mono tabular-nums text-[#0F172A] break-all">
            {credentials.staff.corporateEmail}
          </dd>
        </div>
        <div className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] px-4 py-3">
          <dt className="text-xs font-semibold text-[#475569]">Contraseña temporal</dt>
          <dd className="mt-1 font-mono tabular-nums text-[#0F172A] break-all">
            {credentials.temporaryPassword}
          </dd>
        </div>
      </dl>

      <div className="flex flex-wrap items-center justify-end gap-3">
        <SecondaryButton type="button" onClick={handleCopy} disabled={copied}>
          {copied ? <Check size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />}
          <span>{copied ? 'Credenciales copiadas' : 'Copiar credenciales'}</span>
        </SecondaryButton>
        <PrimaryButton type="button" fullWidth={false} onClick={onDismiss} className="px-5">
          Entendido
        </PrimaryButton>
      </div>
    </SurfaceCard>
  );
};

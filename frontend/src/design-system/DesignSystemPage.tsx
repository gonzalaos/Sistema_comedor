import React, { useState } from 'react';
import { ArrowClockwise, ArrowRight, IdentificationCard, SignOut } from '@phosphor-icons/react';
import { AlertBanner } from '../components/ui/AlertBanner';
import { FormInput } from '../components/ui/FormInput';
import { PasswordInput } from '../components/ui/PasswordInput';
import { PrimaryButton } from '../components/ui/PrimaryButton';
import { SecondaryButton } from '../components/ui/SecondaryButton';
import { StatusBadge } from '../components/ui/StatusBadge';
import { SurfaceCard } from '../components/ui/SurfaceCard';

export const DesignSystemPage: React.FC = () => {
  const [sampleEmail, setSampleEmail] = useState('');
  const [samplePassword, setSamplePassword] = useState('');

  return (
    <div className="min-h-[100dvh] bg-[#F7F8FA] text-[#0F172A]">
      <header className="h-16 bg-[#16325B] text-white border-b-[3px] border-[#2563EB] px-6 md:px-10 flex items-center justify-between">
        <div className="flex items-center gap-3.5">
          <IdentificationCard size={22} weight="bold" className="text-[#93C5FD]" aria-hidden="true" />
          <span className="font-bold tracking-tight text-base">SISTEMA COMEDOR</span>
          <span className="hidden sm:inline-flex items-center gap-2 px-3 py-1 rounded-md bg-white/10 border border-white/20 text-xs">
            <span className="font-mono font-semibold tabular-nums">COM-01</span>
            <span>Comedor Central Campus</span>
            <span className="px-2 py-0.5 rounded-full bg-[#059669] text-white text-[10px] font-semibold uppercase tracking-wide">
              Abierto
            </span>
          </span>
        </div>
        <StatusBadge variant="accent">Solo desarrollo</StatusBadge>
      </header>

      <div className="max-w-5xl mx-auto px-6 py-10 space-y-10">
        <div className="space-y-2 border-b border-[#E2E8F0] pb-6">
          <h1 className="text-3xl font-bold tracking-tight text-[#0F172A]">
            Sistema de Diseño — Credencial de Comedor
          </h1>
          <p className="text-sm text-[#475569] max-w-2xl">
            Catálogo vivo de tokens, tipografía (<span className="font-mono">IBM Plex Sans</span> e{' '}
            <span className="font-mono">IBM Plex Mono</span>), botones, iconografía y primitivas compartidas en{' '}
            <code className="px-1.5 py-0.5 rounded bg-[#E2E8F0] font-mono text-xs text-[#0F172A]">
              frontend/src/components/ui/
            </code>
            .
          </p>
        </div>

        <section className="space-y-4">
          <h2 className="text-xl font-bold text-[#0F172A]">Tokens de Color y Superficies</h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <SurfaceCard className="p-4 space-y-2">
              <div className="h-12 rounded-lg bg-[#F7F8FA] border border-[#E2E8F0]" />
              <p className="text-xs font-semibold text-[#0F172A]">Superficie Mineral</p>
              <p className="text-xs font-mono text-[#475569] tabular-nums">#F7F8FA</p>
            </SurfaceCard>
            <SurfaceCard className="p-4 space-y-2">
              <div className="h-12 rounded-lg bg-[#16325B]" />
              <p className="text-xs font-semibold text-[#0F172A]">Cobalt Ink (Shell)</p>
              <p className="text-xs font-mono text-[#475569] tabular-nums">#16325B</p>
            </SurfaceCard>
            <SurfaceCard className="p-4 space-y-2">
              <div className="h-12 rounded-lg bg-[#2563EB]" />
              <p className="text-xs font-semibold text-[#0F172A]">Acción Primaria</p>
              <p className="text-xs font-mono text-[#475569] tabular-nums">#2563EB</p>
            </SurfaceCard>
            <SurfaceCard className="p-4 space-y-2">
              <div className="h-12 rounded-lg bg-[#0F172A]" />
              <p className="text-xs font-semibold text-[#0F172A]">Texto Principal</p>
              <p className="text-xs font-mono text-[#475569] tabular-nums">#0F172A</p>
            </SurfaceCard>
          </div>
        </section>

        <section className="space-y-4">
          <h2 className="text-xl font-bold text-[#0F172A]">Botones e Iconografía</h2>
          <SurfaceCard className="p-6 flex flex-wrap items-center gap-4">
            <div className="w-48">
              <PrimaryButton type="button" className="gap-2">
                <span>Ingresar</span>
                <ArrowRight size={16} weight="bold" />
              </PrimaryButton>
            </div>
            <SecondaryButton type="button">
              <ArrowClockwise size={16} />
              <span>Reintentar</span>
            </SecondaryButton>
            <SecondaryButton type="button">
              <SignOut size={16} />
              <span>Cerrar sesión</span>
            </SecondaryButton>
            <SecondaryButton type="button">Cancelar</SecondaryButton>
          </SurfaceCard>
        </section>

        <section className="space-y-4">
          <h2 className="text-xl font-bold text-[#0F172A]">Inputs, Alertas y Estados</h2>
          <SurfaceCard className="p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <FormInput
                id="ds-email"
                type="email"
                label="Correo electrónico"
                value={sampleEmail}
                onChange={(e) => setSampleEmail(e.target.value)}
                placeholder="usuario@institucion.edu"
              />
              <PasswordInput
                id="ds-password"
                label="Contraseña"
                value={samplePassword}
                onChange={(e) => setSamplePassword(e.target.value)}
                placeholder="Ingresa tu contraseña"
                error="Ejemplo de mensaje de error."
              />
            </div>
            <div className="space-y-4">
              <AlertBanner variant="warning" message="Tu sesión expiró. Inicia sesión nuevamente." />
              <AlertBanner variant="error" message="Credenciales inválidas." />
              <div className="flex flex-wrap gap-2 pt-2">
                <StatusBadge variant="accent">Actual</StatusBadge>
                <StatusBadge variant="success">Abierto</StatusBadge>
                <StatusBadge variant="neutral">Cerrado</StatusBadge>
                <StatusBadge variant="warning">Demora</StatusBadge>
              </div>
            </div>
          </SurfaceCard>
        </section>
      </div>
    </div>
  );
};

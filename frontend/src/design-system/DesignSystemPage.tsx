import React, { useState } from 'react';
import { ArrowClockwise, ArrowRight, SignOut } from '@phosphor-icons/react';
import { AlertBanner } from '../components/ui/AlertBanner';
import { FormInput } from '../components/ui/FormInput';
import { PasswordInput } from '../components/ui/PasswordInput';
import { PrimaryButton } from '../components/ui/PrimaryButton';
import { SearchInput } from '../components/ui/SearchInput';
import { SecondaryButton } from '../components/ui/SecondaryButton';
import { StatusBadge } from '../components/ui/StatusBadge';
import { SurfaceCard } from '../components/ui/SurfaceCard';
import { TopBar } from '../components/ui/TopBar';

export const DesignSystemPage: React.FC = () => {
  const [sampleEmail, setSampleEmail] = useState('');
  const [samplePassword, setSamplePassword] = useState('');
  const [sampleSearch, setSampleSearch] = useState('');

  return (
    <div className="min-h-[100dvh] bg-[#F8FAFC] text-[#0F172A] flex flex-col">
      <TopBar
        leftExtra={
          <span className="hidden sm:inline-flex items-center gap-2 text-xs text-[#CBD5E1]">
            <span>· Comedor Central</span>
            <StatusBadge variant="success" dot>Abierto</StatusBadge>
          </span>
        }
        rightContent={<StatusBadge variant="accent">Solo desarrollo</StatusBadge>}
      />

      <main className="flex-1 w-full max-w-5xl mx-auto px-6 py-10 space-y-10">
        <div className="space-y-2 border-b border-[#E2E8F0] pb-6">
          <h1 className="text-3xl font-bold tracking-tight text-[#0F172A]">
            Sistema de Diseño — Porcelana & Azul Real
          </h1>
          <p className="text-sm text-[#475569] max-w-2xl">
            Catálogo vivo de tokens, tipografía (<span className="font-semibold">DM Sans</span> e{' '}
            <span className="font-mono">IBM Plex Mono</span>), botones, iconografía y primitivas compartidas en{' '}
            <code className="px-1.5 py-0.5 rounded bg-[#E2E8F0] font-mono text-xs text-[#0F172A]">
              frontend/src/components/ui/
            </code>
            .
          </p>
        </div>

        <section className="space-y-4">
          <h2 className="text-xl font-bold text-[#0F172A]">Tokens de Color y Semántica</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
            <SurfaceCard className="p-4 space-y-2">
              <div className="h-12 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]" />
              <p className="text-xs font-semibold text-[#0F172A]">Porcelana</p>
              <p className="text-xs font-mono text-[#475569] tabular-nums">#F8FAFC</p>
            </SurfaceCard>
            <SurfaceCard className="p-4 space-y-2">
              <div className="h-12 rounded-xl bg-[#0F172A]" />
              <p className="text-xs font-semibold text-[#0F172A]">Pizarra</p>
              <p className="text-xs font-mono text-[#475569] tabular-nums">#0F172A</p>
            </SurfaceCard>
            <SurfaceCard className="p-4 space-y-2">
              <div className="h-12 rounded-xl bg-[#2563EB]" />
              <p className="text-xs font-semibold text-[#0F172A]">Azul Real</p>
              <p className="text-xs font-mono text-[#475569] tabular-nums">#2563EB</p>
            </SurfaceCard>
            <SurfaceCard className="p-4 space-y-2">
              <div className="h-12 rounded-xl bg-[#166534]" />
              <p className="text-xs font-semibold text-[#0F172A]">Éxito (AA)</p>
              <p className="text-xs font-mono text-[#475569] tabular-nums">#166534</p>
            </SurfaceCard>
            <SurfaceCard className="p-4 space-y-2">
              <div className="h-12 rounded-xl bg-[#92400E]" />
              <p className="text-xs font-semibold text-[#0F172A]">Demora (AA)</p>
              <p className="text-xs font-mono text-[#475569] tabular-nums">#92400E</p>
            </SurfaceCard>
            <SurfaceCard className="p-4 space-y-2">
              <div className="h-12 rounded-xl bg-[#DC2626]" />
              <p className="text-xs font-semibold text-[#0F172A]">Error</p>
              <p className="text-xs font-mono text-[#475569] tabular-nums">#DC2626</p>
            </SurfaceCard>
          </div>
        </section>

        <section className="space-y-4">
          <h2 className="text-xl font-bold text-[#0F172A]">Tipografía y Datos Tabulares</h2>
          <SurfaceCard className="p-6 grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
            <div className="space-y-2">
              <p className="text-2xl font-bold tracking-tight text-[#0F172A]">DM Sans — Titulares y UI</p>
              <p className="text-sm text-[#475569]">
                Copy operativo claro en español para comensales, cocina y mostrador.
              </p>
            </div>
            <div className="p-4 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] flex items-center justify-between font-mono text-sm tabular-nums">
              <span className="font-semibold text-[#0F172A]">Orden #1042</span>
              <span className="text-[#475569]">04:15</span>
              <span className="font-semibold text-[#2563EB]">$4.500</span>
            </div>
          </SurfaceCard>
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
            <div className="w-44">
              <PrimaryButton type="button" isLoading className="gap-2">
                <span>Ingresando...</span>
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
              <SearchInput
                aria-label="Buscar ejemplo"
                value={sampleSearch}
                onChange={(e) => setSampleSearch(e.target.value)}
                onClear={() => setSampleSearch('')}
                shortcutHint="/"
                placeholder="Buscar por nombre..."
              />
              <FormInput
                id="ds-email"
                type="email"
                label="Correo electrónico"
                value={sampleEmail}
                onChange={(e) => setSampleEmail(e.target.value)}
                hint="Usa tu correo personal o institucional."
                placeholder="tu.nombre@correo.com"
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
                <StatusBadge variant="success" dot>Abierto</StatusBadge>
                <StatusBadge variant="neutral" dot>Cerrado</StatusBadge>
                <StatusBadge variant="warning" dot>Demora</StatusBadge>
              </div>
            </div>
          </SurfaceCard>
        </section>
      </main>
    </div>
  );
};

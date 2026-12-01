import React, { useState } from 'react';
import { ArrowClockwise, ArrowRight, SignOut } from '@phosphor-icons/react';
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
    <div className="min-h-[100dvh] bg-[#FAF9F6] text-[#18181B] px-6 py-10 md:px-12">
      <div className="max-w-5xl mx-auto space-y-10">
        <header className="space-y-2 border-b border-stone-200 pb-6">
          <StatusBadge variant="accent">Solo desarrollo</StatusBadge>
          <h1 className="font-serif text-3xl md:text-4xl font-semibold tracking-tight text-stone-900">
            Sistema de Diseño — Sistema Comedor
          </h1>
          <p className="text-sm text-stone-600 max-w-2xl">
            Catálogo vivo de tokens, tipografía, botones, iconografía y primitivas compartidas en{' '}
            <code className="px-1.5 py-0.5 rounded bg-stone-200/70 text-xs">frontend/src/components/ui/</code>.
          </p>
        </header>

        <section className="space-y-4">
          <h2 className="font-serif text-xl font-semibold text-stone-900">1. Tokens de Color y Tipografía</h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <SurfaceCard className="p-4 space-y-2">
              <div className="h-12 rounded-xl bg-[#FAF9F6] border border-stone-300" />
              <p className="text-xs font-semibold">Superficie Base</p>
              <p className="text-xs text-stone-500">#FAF9F6</p>
            </SurfaceCard>
            <SurfaceCard className="p-4 space-y-2">
              <div className="h-12 rounded-xl bg-[#18181B]" />
              <p className="text-xs font-semibold">Texto Principal</p>
              <p className="text-xs text-stone-500">#18181B</p>
            </SurfaceCard>
            <SurfaceCard className="p-4 space-y-2">
              <div className="h-12 rounded-xl bg-[#B45309]" />
              <p className="text-xs font-semibold">Acento Terracota</p>
              <p className="text-xs text-stone-500">#B45309</p>
            </SurfaceCard>
            <SurfaceCard className="p-4 space-y-2">
              <div className="h-12 rounded-xl bg-white border border-stone-200" />
              <p className="text-xs font-semibold">Tarjeta / Tabla</p>
              <p className="text-xs text-stone-500">#FFFFFF · rounded-[2rem]</p>
            </SurfaceCard>
          </div>
        </section>

        <section className="space-y-4">
          <h2 className="font-serif text-xl font-semibold text-stone-900">2. Botones e Iconografía</h2>
          <SurfaceCard className="p-6 flex flex-wrap items-center gap-4">
            <div className="w-48">
              <PrimaryButton type="button">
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
          <h2 className="font-serif text-xl font-semibold text-stone-900">3. Inputs y Alertas</h2>
          <SurfaceCard className="p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <FormInput
                id="ds-email"
                type="email"
                label="Correo electrónico"
                value={sampleEmail}
                onChange={(e) => setSampleEmail(e.target.value)}
                placeholder="nombre@comedor.local"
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
                <StatusBadge variant="warning">Pendiente</StatusBadge>
              </div>
            </div>
          </SurfaceCard>
        </section>
      </div>
    </div>
  );
};

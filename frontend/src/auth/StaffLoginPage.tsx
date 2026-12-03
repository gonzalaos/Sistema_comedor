import React, { useState, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, ShieldCheck } from '@phosphor-icons/react';
import { apiClient, ApiError } from '../api/apiClient';
import { StaffAuthResponse } from '../api/types';
import { getHomeRouteForUser, useAuth } from './AuthContext';
import { AlertBanner } from '../components/ui/AlertBanner';
import { FormInput } from '../components/ui/FormInput';
import { PasswordInput } from '../components/ui/PasswordInput';
import { PrimaryButton } from '../components/ui/PrimaryButton';
import { SurfaceCard } from '../components/ui/SurfaceCard';
import { TopBar } from '../components/ui/TopBar';

export const StaffLoginPage: React.FC = () => {
  const navigate = useNavigate();
  const { login, expiredNotice, clearExpiredNotice } = useAuth();

  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<{ email?: string; password?: string }>({});
  const [bannerError, setBannerError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const validate = (): boolean => {
    const errors: { email?: string; password?: string } = {};
    const trimmedEmail = email.trim();

    if (!trimmedEmail) {
      errors.email = 'El correo electrónico es obligatorio.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail) || trimmedEmail.length > 254) {
      errors.email = 'Ingresa un correo electrónico válido.';
    }

    if (!password) {
      errors.password = 'La contraseña es obligatoria.';
    }

    setFieldErrors(errors);

    if (errors.email) {
      emailRef.current?.focus();
    } else if (errors.password) {
      passwordRef.current?.focus();
    }

    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBannerError(null);
    if (expiredNotice) {
      clearExpiredNotice();
    }

    if (!validate()) {
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await apiClient.post<StaffAuthResponse>('/staff/auth/login', {
        email: email.trim(),
        password,
      });
      login(response.accessToken, response.staff);
      navigate(getHomeRouteForUser(response.staff), { replace: true });
    } catch (error) {
      if (error instanceof ApiError) {
        if (error.fieldErrors) {
          setFieldErrors(error.fieldErrors);
        } else {
          setBannerError(error.message);
        }
      } else {
        setBannerError('No pudimos completar la solicitud. Intenta nuevamente.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-[100dvh] bg-[#F8FAFC] text-[#0F172A] flex flex-col">
      <TopBar
        rightContent={
          <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-400/25 bg-white/10 px-3 py-1 text-xs font-semibold text-[#E2E8F0]">
            <ShieldCheck size={16} weight="duotone" className="text-[#60A5FA]" aria-hidden="true" />
            <span>Personal</span>
          </span>
        }
      />

      <main className="flex-1 flex flex-col justify-center py-10 px-4 sm:px-6 lg:px-8">
        <div className="sm:mx-auto sm:w-full sm:max-w-md text-center space-y-2">
          <h1 className="text-3xl font-bold tracking-tight text-[#0F172A]">
            Acceso operativo
          </h1>
          <p className="text-sm text-[#475569]">
            Ingresa con tus credenciales de administrador, chef o encargado de mostrador.
          </p>
        </div>

        <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
          <SurfaceCard className="py-8 px-6 sm:px-8">
            {expiredNotice && (
              <AlertBanner message={expiredNotice} variant="warning" role="alert" className="mb-5" />
            )}

            {bannerError && (
              <AlertBanner message={bannerError} variant="error" role="alert" className="mb-5" />
            )}

            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              <FormInput
                ref={emailRef}
                id="staff-email"
                label="Correo electrónico"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (fieldErrors.email) {
                    setFieldErrors((prev) => ({ ...prev, email: undefined }));
                  }
                }}
                error={fieldErrors.email}
                placeholder="nombre@comedor.local"
              />

              <PasswordInput
                ref={passwordRef}
                id="staff-password"
                label="Contraseña"
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (fieldErrors.password) {
                    setFieldErrors((prev) => ({ ...prev, password: undefined }));
                  }
                }}
                error={fieldErrors.password}
                placeholder="Ingresa tu contraseña"
              />

              <PrimaryButton type="submit" isLoading={isSubmitting} className="mt-2 gap-2">
                <span>{isSubmitting ? 'Ingresando...' : 'Ingresar'}</span>
                {!isSubmitting && <ArrowRight size={16} weight="bold" aria-hidden="true" />}
              </PrimaryButton>
            </form>

            <div className="mt-6 pt-5 border-t border-[#E2E8F0] text-center space-y-2">
              <p className="text-xs text-[#64748B]">
                Si olvidaste tu acceso o necesitas una cuenta nueva, solicita el alta al administrador de tu comedor.
              </p>
              <Link
                to="/login"
                onClick={() => {
                  setBannerError(null);
                  if (expiredNotice) clearExpiredNotice();
                }}
                className="inline-flex items-center min-h-[44px] px-2 text-xs font-medium text-[#475569] hover:text-[#2563EB] transition-colors underline underline-offset-4"
              >
                ¿Eres comensal? Volver al portal de comensales
              </Link>
            </div>
          </SurfaceCard>
        </div>
      </main>
    </div>
  );
};

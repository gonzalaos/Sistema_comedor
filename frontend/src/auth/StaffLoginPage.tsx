import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, ShieldCheck } from '@phosphor-icons/react';
import { apiClient, ApiError } from '../api/apiClient';
import { StaffAuthResponse } from '../api/types';
import { getHomeRouteForUser, useAuth } from './AuthContext';
import { AlertBanner } from '../components/ui/AlertBanner';
import { FormInput } from '../components/ui/FormInput';
import { PasswordInput } from '../components/ui/PasswordInput';
import { PrimaryButton } from '../components/ui/PrimaryButton';

export const StaffLoginPage: React.FC = () => {
  const navigate = useNavigate();
  const { login, expiredNotice, clearExpiredNotice } = useAuth();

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
    <div className="min-h-[100dvh] bg-[#FAF9F6] flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <div className="flex items-center justify-center gap-2 text-[#B45309] mb-4">
          <ShieldCheck size={28} weight="duotone" aria-hidden="true" />
          <span className="text-xs font-semibold uppercase tracking-[0.14em]">
            Portal de Personal
          </span>
        </div>
        <h1 className="font-['Outfit'] text-3xl font-semibold tracking-tight text-[#18181B] text-center">
          Acceso operativo
        </h1>
        <p className="mt-2 text-sm text-[#52525B] text-center">
          Ingresa con tus credenciales de administrador, chef o encargado de mostrador.
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white py-8 px-6 border border-stone-200 rounded-2xl shadow-sm sm:px-8">
          {expiredNotice && (
            <AlertBanner message={expiredNotice} variant="warning" role="alert" className="mb-5" />
          )}

          {bannerError && (
            <AlertBanner message={bannerError} variant="error" role="alert" className="mb-5" />
          )}

          <form onSubmit={handleSubmit} noValidate className="space-y-5">
            <FormInput
              id="staff-email"
              label="Correo electrónico"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              error={fieldErrors.email}
              placeholder="nombre@comedor.local"
            />

            <PasswordInput
              id="staff-password"
              label="Contraseña"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              error={fieldErrors.password}
              placeholder="Ingresa tu contraseña"
            />

            <PrimaryButton type="submit" disabled={isSubmitting}>
              <span>{isSubmitting ? 'Ingresando...' : 'Ingresar'}</span>
              <ArrowRight size={16} weight="bold" />
            </PrimaryButton>
          </form>

          <div className="mt-6 pt-5 border-t border-stone-200 text-center">
            <Link
              to="/login"
              onClick={() => {
                setBannerError(null);
                if (expiredNotice) clearExpiredNotice();
              }}
              className="text-xs font-medium text-[#52525B] hover:text-[#B45309] transition-colors underline underline-offset-4"
            >
              ¿Eres comensal? Volver al portal de comensales
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeSlash, ShieldCheck, WarningCircle } from '@phosphor-icons/react';
import { apiClient, ApiError } from '../api/apiClient';
import { StaffAuthResponse } from '../api/types';
import { getHomeRouteForUser, useAuth } from './AuthContext';

export const StaffLoginPage: React.FC = () => {
  const navigate = useNavigate();
  const { login, expiredNotice, clearExpiredNotice } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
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
            <div
              role="alert"
              className="mb-5 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-sm text-amber-900"
            >
              <WarningCircle size={20} weight="fill" className="shrink-0 mt-0.5 text-[#B45309]" aria-hidden="true" />
              <span>{expiredNotice}</span>
            </div>
          )}

          {bannerError && (
            <div
              role="alert"
              className="mb-5 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-900"
            >
              <WarningCircle size={20} weight="fill" className="shrink-0 mt-0.5 text-red-600" aria-hidden="true" />
              <span>{bannerError}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="space-y-5">
            <div>
              <label htmlFor="staff-email" className="block text-xs font-semibold uppercase tracking-wider text-stone-700 mb-1.5">
                Correo electrónico
              </label>
              <input
                id="staff-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                aria-invalid={Boolean(fieldErrors.email)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 bg-[#FAF9F6]/50 text-stone-900 placeholder-stone-400 text-sm focus:outline-none focus:ring-2 focus:ring-[#B45309] focus:border-transparent transition-all"
                placeholder="nombre@comedor.local"
              />
              {fieldErrors.email && (
                <p className="mt-1.5 text-xs text-red-600">{fieldErrors.email}</p>
              )}
            </div>

            <div>
              <label htmlFor="staff-password" className="block text-xs font-semibold uppercase tracking-wider text-stone-700 mb-1.5">
                Contraseña
              </label>
              <div className="relative">
                <input
                  id="staff-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  aria-invalid={Boolean(fieldErrors.password)}
                  className="w-full px-3.5 py-2.5 pr-11 rounded-xl border border-stone-300 bg-[#FAF9F6]/50 text-stone-900 placeholder-stone-400 text-sm focus:outline-none focus:ring-2 focus:ring-[#B45309] focus:border-transparent transition-all"
                  placeholder="Ingresa tu contraseña"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                  className="absolute inset-y-0 right-0 flex items-center px-3 text-stone-500 hover:text-[#18181B]"
                >
                  {showPassword ? <EyeSlash size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
                </button>
              </div>
              {fieldErrors.password && (
                <p className="mt-1.5 text-xs text-red-600">{fieldErrors.password}</p>
              )}
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full flex justify-center items-center rounded-xl bg-[#B45309] px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-[#92400E] focus:outline-none focus:ring-2 focus:ring-[#B45309] focus:ring-offset-2 disabled:opacity-60 active:scale-[0.99]"
            >
              {isSubmitting ? 'Ingresando...' : 'Ingresar'}
            </button>
          </form>

          <div className="mt-6 pt-5 border-t border-stone-200 text-center">
            <Link
              to="/login"
              onClick={() => {
                setBannerError(null);
                if (expiredNotice) clearExpiredNotice();
              }}
              className="text-xs font-medium text-[#52525B] hover:text-[#B45309] transition-colors"
            >
              ¿Eres comensal? Volver al portal de comensales
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

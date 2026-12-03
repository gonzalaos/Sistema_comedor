import React, { useState, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { ArrowRight, CheckCircle } from '@phosphor-icons/react';
import { apiClient } from '../api/apiClient';
import { AuthResponse, ApiErrorPayload } from '../api/types';
import { useAuth } from './AuthContext';
import { AlertBanner } from '../components/ui/AlertBanner';
import { FormInput } from '../components/ui/FormInput';
import { PasswordInput } from '../components/ui/PasswordInput';
import { PrimaryButton } from '../components/ui/PrimaryButton';
import { SurfaceCard } from '../components/ui/SurfaceCard';
import { TopBar } from '../components/ui/TopBar';

export const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const { login, expiredNotice, clearExpiredNotice } = useAuth();

  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [generalError, setGeneralError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const validateForm = (): boolean => {
    const errors: Record<string, string> = {};

    if (!email.trim()) {
      errors.email = 'El correo electrónico es obligatorio.';
    } else {
      const emailPattern = /^[A-Za-z0-9+_.-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;
      if (email.trim().length > 254 || !emailPattern.test(email.trim())) {
        errors.email = 'Ingresa un correo electrónico válido.';
      }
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
    setGeneralError(null);
    clearExpiredNotice();

    if (!validateForm()) {
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await apiClient.post<AuthResponse>('/diner/auth/login', {
        email: email.trim(),
        password,
      });

      login(response.accessToken, response.diner);

      if (response.diner.activeEstablishment) {
        navigate('/');
      } else {
        navigate('/establishments');
      }
    } catch (err: unknown) {
      const apiErr = err as ApiErrorPayload;
      if (apiErr?.code === 'INVALID_CREDENTIALS') {
        setGeneralError('Credenciales inválidas.');
      } else if (apiErr?.code === 'VALIDATION_ERROR' && apiErr?.fieldErrors) {
        setFieldErrors(apiErr.fieldErrors);
      } else {
        setGeneralError('No pudimos completar la solicitud. Intenta nuevamente.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-[100dvh] flex flex-col bg-[#F8FAFC] text-[#0F172A]">
      <TopBar />

      <main className="flex-1 w-full max-w-5xl mx-auto px-4 sm:px-8 py-8 md:py-16 grid grid-cols-1 md:grid-cols-12 gap-8 md:gap-12 items-center">
        <section aria-labelledby="login-hero-heading" className="hidden md:block md:order-1 md:col-span-6 space-y-6">
          <h1 id="login-hero-heading" className="text-3xl sm:text-4xl font-bold tracking-tight text-[#0F172A] leading-tight">
            ¿Dónde almorzamos hoy?
          </h1>
          <p className="text-base text-[#475569] leading-relaxed max-w-md">
            Ingresa con tu cuenta para elegir tu comedor, ver el menú del día y retirar tu pedido listo sin hacer fila.
          </p>
          <ul className="space-y-3 pt-2 text-sm text-[#334155]">
            <li className="flex items-center gap-2.5">
              <CheckCircle size={18} weight="fill" className="text-[#2563EB] shrink-0" aria-hidden="true" />
              <span>Platos disponibles actualizados en el momento</span>
            </li>
            <li className="flex items-center gap-2.5">
              <CheckCircle size={18} weight="fill" className="text-[#2563EB] shrink-0" aria-hidden="true" />
              <span>Pago simple y seguimiento de tu pedido en vivo</span>
            </li>
            <li className="flex items-center gap-2.5">
              <CheckCircle size={18} weight="fill" className="text-[#2563EB] shrink-0" aria-hidden="true" />
              <span>Retiro rápido apenas esté listo en mostrador</span>
            </li>
          </ul>
        </section>

        <section aria-labelledby="login-form-heading" className="order-1 md:order-2 md:col-span-6">
          <SurfaceCard className="p-6 sm:p-8 space-y-6">
            <div>
              <h2 id="login-form-heading" className="text-2xl font-bold tracking-tight text-[#0F172A]">
                Iniciar sesión
              </h2>
              <p className="mt-1.5 text-sm text-[#475569]">
                ¿No tienes una cuenta aún?{' '}
                <Link
                  to="/register"
                  className="font-semibold text-[#2563EB] hover:text-[#1D4ED8] transition-colors underline underline-offset-4"
                >
                  Regístrate aquí
                </Link>
              </p>
            </div>

            {expiredNotice && <AlertBanner variant="warning" message={expiredNotice} />}

            {generalError && <AlertBanner variant="error" message={generalError} />}

            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              <FormInput
                ref={emailRef}
                id="email"
                type="email"
                label="Correo electrónico"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (fieldErrors.email) {
                    setFieldErrors((prev) => ({ ...prev, email: '' }));
                  }
                }}
                error={fieldErrors.email}
                placeholder="tu.nombre@correo.com"
              />

              <PasswordInput
                ref={passwordRef}
                id="password"
                label="Contraseña"
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (fieldErrors.password) {
                    setFieldErrors((prev) => ({ ...prev, password: '' }));
                  }
                }}
                error={fieldErrors.password}
                hint="¿Olvidaste tu contraseña? Solicita asistencia en el mostrador o administración de tu comedor."
                placeholder="Ingresa tu contraseña"
              />

              <PrimaryButton type="submit" isLoading={isSubmitting} className="mt-2 gap-2">
                <span>{isSubmitting ? 'Ingresando...' : 'Ingresar'}</span>
                {!isSubmitting && <ArrowRight size={16} weight="bold" aria-hidden="true" />}
              </PrimaryButton>
            </form>

            <div className="pt-4 border-t border-[#E2E8F0] text-center">
              <Link
                to="/staff/login"
                className="inline-flex items-center min-h-[44px] px-2 text-xs font-medium text-[#475569] hover:text-[#2563EB] transition-colors underline underline-offset-4"
              >
                ¿Eres personal del comedor? Ingresa aquí
              </Link>
            </div>
          </SurfaceCard>
        </section>
      </main>
    </div>
  );
};

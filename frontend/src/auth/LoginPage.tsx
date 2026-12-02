import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { ArrowRight, IdentificationCard, CheckCircle } from '@phosphor-icons/react';
import { apiClient } from '../api/apiClient';
import { AuthResponse, ApiErrorPayload } from '../api/types';
import { useAuth } from './AuthContext';
import { AlertBanner } from '../components/ui/AlertBanner';
import { FormInput } from '../components/ui/FormInput';
import { PasswordInput } from '../components/ui/PasswordInput';
import { PrimaryButton } from '../components/ui/PrimaryButton';
import { SurfaceCard } from '../components/ui/SurfaceCard';

export const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const { login, expiredNotice, clearExpiredNotice } = useAuth();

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
    <div className="min-h-[100dvh] flex flex-col bg-[#F7F8FA] text-[#0F172A]">
      <header className="h-16 bg-[#16325B] text-white border-b-[3px] border-[#2563EB] px-4 sm:px-8 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <IdentificationCard size={22} weight="bold" className="text-[#93C5FD]" aria-hidden="true" />
          <span className="font-bold tracking-tight text-base">SISTEMA COMEDOR</span>
          <span className="hidden sm:inline-flex items-center px-2.5 py-0.5 rounded bg-white/10 border border-white/20 text-xs font-mono text-[#E2E8F0]">
            PORTAL COMENSAL
          </span>
        </div>
        <Link
          to="/staff/login"
          className="text-xs font-medium text-[#CBD5E1] hover:text-white transition-colors underline underline-offset-4"
        >
          Acceso personal
        </Link>
      </header>

      <div className="flex-1 w-full max-w-5xl mx-auto px-4 sm:px-8 py-10 md:py-16 grid grid-cols-1 md:grid-cols-12 gap-8 md:gap-12 items-center">
        <section className="md:col-span-6 space-y-6">
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#0F172A] leading-tight">
            Tu credencial institucional para ordenar sin filas.
          </h1>
          <p className="text-base text-[#475569] leading-relaxed max-w-md">
            Ingresa con tu cuenta para seleccionar tu comedor habilitado, consultar el menú del turno y seguir tu pedido en tiempo real.
          </p>
          <ul className="space-y-3 pt-2 text-sm text-[#334155]">
            <li className="flex items-center gap-2.5">
              <CheckCircle size={18} weight="fill" className="text-[#059669] shrink-0" aria-hidden="true" />
              <span>Selección directa por sede y estado de turno</span>
            </li>
            <li className="flex items-center gap-2.5">
              <CheckCircle size={18} weight="fill" className="text-[#059669] shrink-0" aria-hidden="true" />
              <span>Stock actualizado en tiempo real por establecimiento</span>
            </li>
            <li className="flex items-center gap-2.5">
              <CheckCircle size={18} weight="fill" className="text-[#059669] shrink-0" aria-hidden="true" />
              <span>Retiro ágil en mostrador con número de orden</span>
            </li>
          </ul>
        </section>

        <section className="md:col-span-6">
          <SurfaceCard className="p-6 sm:p-8 space-y-6">
            <div>
              <h2 className="text-2xl font-bold tracking-tight text-[#0F172A]">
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
                id="email"
                type="email"
                label="Correo electrónico"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                error={fieldErrors.email}
                placeholder="tu.nombre@institucion.com"
              />

              <PasswordInput
                id="password"
                label="Contraseña"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                error={fieldErrors.password}
                placeholder="Ingresa tu contraseña"
              />

              <PrimaryButton type="submit" disabled={isSubmitting} className="mt-2 gap-2">
                <span>{isSubmitting ? 'Ingresando...' : 'Ingresar'}</span>
                <ArrowRight size={16} weight="bold" aria-hidden="true" />
              </PrimaryButton>
            </form>

            <div className="pt-2 border-t border-[#E2E8F0] text-center text-xs text-[#64748B]">
              <Link
                to="/staff/login"
                className="hover:text-[#16325B] transition-colors underline underline-offset-4"
              >
                ¿Eres personal del comedor? Ingresá aquí
              </Link>
            </div>
          </SurfaceCard>
        </section>
      </div>
    </div>
  );
};

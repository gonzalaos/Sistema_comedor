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

export const RegisterPage: React.FC = () => {
  const navigate = useNavigate();
  const { login } = useAuth();

  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);
  const confirmPasswordRef = useRef<HTMLInputElement>(null);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [generalError, setGeneralError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const hasMinLength = password.length >= 8 && new TextEncoder().encode(password).length <= 72;
  const hasLetter = /\p{L}/u.test(password);
  const hasDigit = /\p{N}/u.test(password);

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
    } else {
      const byteLength = new TextEncoder().encode(password).length;

      if (byteLength > 72) {
        errors.password = 'La contraseña no puede superar los 72 caracteres.';
      } else if (password.length < 8 || !hasLetter || !hasDigit) {
        errors.password = 'La contraseña debe tener al menos 8 caracteres, una letra y un número.';
      }
    }

    if (!confirmPassword) {
      errors.confirmPassword = 'Confirma tu contraseña.';
    } else if (password && password !== confirmPassword) {
      errors.confirmPassword = 'Las contraseñas no coinciden.';
    }

    setFieldErrors(errors);

    if (errors.email) {
      emailRef.current?.focus();
    } else if (errors.password) {
      passwordRef.current?.focus();
    } else if (errors.confirmPassword) {
      confirmPasswordRef.current?.focus();
    }

    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setGeneralError(null);

    if (!validateForm()) {
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await apiClient.post<AuthResponse>('/diner/auth/register', {
        email: email.trim(),
        password,
        confirmPassword,
      });

      login(response.accessToken, response.diner);
      navigate('/establishments');
    } catch (err: unknown) {
      const apiErr = err as ApiErrorPayload;
      if (apiErr?.code === 'EMAIL_ALREADY_EXISTS') {
        setGeneralError('Este correo electrónico ya está registrado.');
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
        <section aria-labelledby="register-hero-heading" className="hidden md:block md:order-1 md:col-span-6 space-y-6">
          <h1 id="register-hero-heading" className="text-3xl sm:text-4xl font-bold tracking-tight text-[#0F172A] leading-tight">
            Crea tu cuenta y ordena en minutos.
          </h1>
          <p className="text-base text-[#475569] leading-relaxed max-w-md">
            Regístrate para elegir tu comedor, consultar los platos disponibles del día y retirar tu pedido sin demoras.
          </p>
          <ul className="space-y-3 pt-2 text-sm text-[#334155]">
            <li className="flex items-center gap-2.5">
              <CheckCircle size={18} weight="fill" className="text-[#2563EB] shrink-0" aria-hidden="true" />
              <span>Acceso a todos los comedores habilitados</span>
            </li>
            <li className="flex items-center gap-2.5">
              <CheckCircle size={18} weight="fill" className="text-[#2563EB] shrink-0" aria-hidden="true" />
              <span>Menú del turno actualizado en tiempo real</span>
            </li>
            <li className="flex items-center gap-2.5">
              <CheckCircle size={18} weight="fill" className="text-[#2563EB] shrink-0" aria-hidden="true" />
              <span>Aviso inmediato cuando tu pedido esté listo</span>
            </li>
          </ul>
        </section>

        <section aria-labelledby="register-form-heading" className="order-1 md:order-2 md:col-span-6">
          <SurfaceCard className="p-6 sm:p-8 space-y-6">
            <div>
              <h2 id="register-form-heading" className="text-2xl font-bold tracking-tight text-[#0F172A]">
                Crear cuenta
              </h2>
              <p className="mt-1.5 text-sm text-[#475569]">
                ¿Ya tienes una cuenta registrada?{' '}
                <Link
                  to="/login"
                  className="font-semibold text-[#2563EB] hover:text-[#1D4ED8] transition-colors underline underline-offset-4"
                >
                  Inicia sesión aquí
                </Link>
              </p>
            </div>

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

              <div>
                <PasswordInput
                  ref={passwordRef}
                  id="password"
                  label="Contraseña"
                  autoComplete="new-password"
                  required
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (fieldErrors.password) {
                      setFieldErrors((prev) => ({ ...prev, password: '' }));
                    }
                  }}
                  error={fieldErrors.password}
                  hint="Debe tener entre 8 y 72 caracteres, al menos una letra y un número."
                  placeholder="Mínimo 8 caracteres, letra y número"
                />
                {password.length > 0 && (
                  <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs" aria-live="polite">
                    <li className={hasMinLength ? 'text-[#166534] font-medium' : 'text-[#64748B]'}>
                      {hasMinLength ? '✓ 8-72 caracteres' : '• 8-72 caracteres'}
                    </li>
                    <li className={hasLetter ? 'text-[#166534] font-medium' : 'text-[#64748B]'}>
                      {hasLetter ? '✓ 1 letra' : '• 1 letra'}
                    </li>
                    <li className={hasDigit ? 'text-[#166534] font-medium' : 'text-[#64748B]'}>
                      {hasDigit ? '✓ 1 número' : '• 1 número'}
                    </li>
                  </ul>
                )}
              </div>

              <PasswordInput
                ref={confirmPasswordRef}
                id="confirmPassword"
                label="Confirmar contraseña"
                autoComplete="new-password"
                required
                value={confirmPassword}
                onChange={(e) => {
                  setConfirmPassword(e.target.value);
                  if (fieldErrors.confirmPassword) {
                    setFieldErrors((prev) => ({ ...prev, confirmPassword: '' }));
                  }
                }}
                error={fieldErrors.confirmPassword}
                showLabel="Mostrar confirmación"
                hideLabel="Ocultar confirmación"
                placeholder="Repite tu contraseña exactamente"
              />

              <PrimaryButton type="submit" isLoading={isSubmitting} className="mt-2 gap-2">
                <span>{isSubmitting ? 'Creando cuenta...' : 'Crear cuenta'}</span>
                {!isSubmitting && <ArrowRight size={16} weight="bold" aria-hidden="true" />}
              </PrimaryButton>
            </form>
          </SurfaceCard>
        </section>
      </main>
    </div>
  );
};

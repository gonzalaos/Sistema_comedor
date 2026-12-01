import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { ArrowRight } from '@phosphor-icons/react';
import { apiClient } from '../api/apiClient';
import { AuthResponse, ApiErrorPayload } from '../api/types';
import { useAuth } from './AuthContext';
import { AlertBanner } from '../components/ui/AlertBanner';
import { FormInput } from '../components/ui/FormInput';
import { PasswordInput } from '../components/ui/PasswordInput';
import { PrimaryButton } from '../components/ui/PrimaryButton';

export const RegisterPage: React.FC = () => {
  const navigate = useNavigate();
  const { login } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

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
    } else {
      const hasLetter = /\p{L}/u.test(password);
      const hasDigit = /\p{N}/u.test(password);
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
    <div className="min-h-[100dvh] flex flex-col md:flex-row bg-[#FAF9F6] text-[#18181B] selection:bg-[#B45309]/20 selection:text-[#B45309]">
      <div className="hidden md:flex md:w-1/2 bg-stone-900 text-stone-100 flex-col justify-between p-12 lg:p-16 border-r border-stone-800 relative overflow-hidden">
        <div className="absolute inset-0 bg-radial from-amber-500/5 via-transparent to-transparent pointer-events-none" />
        <div className="relative z-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-stone-800/80 border border-stone-700/60 text-xs uppercase tracking-widest text-amber-500 font-semibold backdrop-blur-sm">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
            Sistema Comedor
          </div>
          <h1 className="mt-8 font-serif text-4xl lg:text-5xl font-medium tracking-tight text-stone-100 leading-tight">
            Acceso a comedores institucionales y selección ágil.
          </h1>
          <p className="mt-4 text-stone-400 text-base max-w-md font-sans leading-relaxed">
            Regístrate para consultar el estado en tiempo real de los establecimientos y acceder a tu servicio gastronómico institucional.
          </p>
        </div>
        <div className="relative z-10 text-xs text-stone-500 font-sans tracking-wide">
          © 2026 Sistema Comedor. Calidad y transparencia en cada servicio.
        </div>
      </div>

      <div className="w-full md:w-1/2 flex items-center justify-center p-6 sm:p-10 lg:p-16">
        <div className="w-full max-w-md space-y-8 bg-white p-8 sm:p-10 rounded-[2rem] border border-stone-200/80 shadow-[0_20px_40px_-15px_rgba(0,0,0,0.05)]">
          <div>
            <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-stone-900">
              Crear cuenta
            </h2>
            <p className="mt-2 text-sm text-stone-600">
              ¿Ya tienes una cuenta registrada?{' '}
              <Link to="/login" className="font-medium text-[#B45309] hover:text-[#92400e] transition-colors underline underline-offset-4">
                Inicia sesión aquí
              </Link>
            </p>
          </div>

          {generalError && <AlertBanner variant="error" message={generalError} />}

          <form onSubmit={handleSubmit} noValidate className="space-y-5">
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
              placeholder="Mínimo 8 caracteres, letra y número"
            />

            <PasswordInput
              id="confirmPassword"
              label="Confirmar contraseña"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              error={fieldErrors.confirmPassword}
              showLabel="Mostrar confirmación"
              hideLabel="Ocultar confirmación"
              placeholder="Repite tu contraseña exactamente"
            />

            <PrimaryButton type="submit" disabled={isSubmitting} className="mt-4">
              <span>{isSubmitting ? 'Creando cuenta...' : 'Crear cuenta'}</span>
              <ArrowRight size={16} weight="bold" />
            </PrimaryButton>
          </form>
        </div>
      </div>
    </div>
  );
};

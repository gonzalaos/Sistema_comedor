import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Eye, EyeSlash, WarningCircle, ArrowRight } from '@phosphor-icons/react';
import { apiClient } from '../api/apiClient';
import { AuthResponse, ApiErrorPayload } from '../api/types';
import { useAuth } from './AuthContext';

export const RegisterPage: React.FC = () => {
  const navigate = useNavigate();
  const { login } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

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
      {/* Visual Editorial Left Panel */}
      <div className="hidden md:flex md:w-1/2 bg-stone-900 text-stone-100 flex-col justify-between p-12 lg:p-16 border-r border-stone-800 relative overflow-hidden">
        {/* Subtle physical edge refraction border and inner diffusion glow */}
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

      {/* Form Right Panel */}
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

          {generalError && (
            <div
              role="alert"
              className="flex items-start gap-3 p-4 rounded-xl bg-amber-50 border border-amber-200/70 text-amber-900 text-sm shadow-sm"
            >
              <WarningCircle size={20} className="shrink-0 text-[#B45309] mt-0.5" weight="fill" />
              <span>{generalError}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="space-y-5">
            <div>
              <label htmlFor="email" className="block text-xs font-semibold uppercase tracking-wider text-stone-700 mb-1.5">
                Correo electrónico
              </label>
              <input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                aria-invalid={!!fieldErrors.email}
                aria-describedby={fieldErrors.email ? 'email-error' : undefined}
                className="w-full px-3.5 py-2.5 rounded-xl border border-stone-300 bg-[#FAF9F6]/50 text-stone-900 placeholder-stone-400 text-sm focus:outline-none focus:ring-2 focus:ring-[#B45309] focus:border-transparent transition-all"
                placeholder="tu.nombre@institucion.com"
              />
              {fieldErrors.email && (
                <p id="email-error" className="mt-1.5 text-xs text-red-600 font-medium">
                  {fieldErrors.email}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="password" className="block text-xs font-semibold uppercase tracking-wider text-stone-700 mb-1.5">
                Contraseña
              </label>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  aria-invalid={!!fieldErrors.password}
                  aria-describedby={fieldErrors.password ? 'password-error' : undefined}
                  className="w-full pl-3.5 pr-11 py-2.5 rounded-xl border border-stone-300 bg-[#FAF9F6]/50 text-stone-900 placeholder-stone-400 text-sm focus:outline-none focus:ring-2 focus:ring-[#B45309] focus:border-transparent transition-all"
                  placeholder="Mínimo 8 caracteres, letra y número"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-stone-500 hover:text-stone-700 p-1.5 rounded-lg hover:bg-stone-100 transition-colors"
                >
                  {showPassword ? <EyeSlash size={18} /> : <Eye size={18} />}
                </button>
              </div>
              {fieldErrors.password && (
                <p id="password-error" className="mt-1.5 text-xs text-red-600 font-medium">
                  {fieldErrors.password}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="confirmPassword" className="block text-xs font-semibold uppercase tracking-wider text-stone-700 mb-1.5">
                Confirmar contraseña
              </label>
              <div className="relative">
                <input
                  id="confirmPassword"
                  type={showConfirmPassword ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  aria-invalid={!!fieldErrors.confirmPassword}
                  aria-describedby={fieldErrors.confirmPassword ? 'confirm-password-error' : undefined}
                  className="w-full pl-3.5 pr-11 py-2.5 rounded-xl border border-stone-300 bg-[#FAF9F6]/50 text-stone-900 placeholder-stone-400 text-sm focus:outline-none focus:ring-2 focus:ring-[#B45309] focus:border-transparent transition-all"
                  placeholder="Repite tu contraseña exactamente"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  aria-label={showConfirmPassword ? 'Ocultar confirmación' : 'Mostrar confirmación'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-stone-500 hover:text-stone-700 p-1.5 rounded-lg hover:bg-stone-100 transition-colors"
                >
                  {showConfirmPassword ? <EyeSlash size={18} /> : <Eye size={18} />}
                </button>
              </div>
              {fieldErrors.confirmPassword && (
                <p id="confirm-password-error" className="mt-1.5 text-xs text-red-600 font-medium">
                  {fieldErrors.confirmPassword}
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full mt-4 flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-[#B45309] hover:bg-[#92400e] text-white font-medium text-sm transition-all shadow-sm hover:shadow active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none cursor-pointer"
            >
              <span>{isSubmitting ? 'Creando cuenta...' : 'Crear cuenta'}</span>
              <ArrowRight size={16} weight="bold" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useNavigate, Navigate } from "react-router-dom";
import { loginSchema, type LoginInput } from "shared-types";
import { useAuth, ROLE_LANDING } from "../hooks/useAuth";

export function Login() {
  const { login, isLoading, user } = useAuth();
  const navigate = useNavigate();

  const {
    register,
    handleSubmit,
    formState: { errors, isValid },
    setError,
  } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    mode: "onChange",
  });

  if (user) {
    return <Navigate to={ROLE_LANDING[user.role]} replace />;
  }

  const onSubmit = async (data: LoginInput) => {
    try {
      const loggedInUser = await login(data.email, data.password);
      if (loggedInUser) {
        navigate(ROLE_LANDING[loggedInUser.role]);
      }
    } catch {
      setError("root", { message: "Invalid email or password" });
    }
  };

  return (
    <div className="min-h-screen flex">
      <div className="hidden lg:flex lg:w-1/2 bg-granite relative overflow-hidden items-center justify-center">
        <div className="absolute inset-0 bg-hieroglyph-drift" />

        <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-primary-500/30 to-transparent" />
        <div className="absolute bottom-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-primary-500/30 to-transparent" />
        <div className="absolute top-0 bottom-0 right-0 w-px bg-gradient-to-b from-transparent via-primary-500/20 to-transparent" />

        <div className="relative z-10 text-center px-12 animate-reveal-up">
          <svg className="h-20 w-auto mx-auto animate-pulse-gold" viewBox="0 0 80 60" fill="none" stroke="currentColor" strokeWidth="1">
            <g className="text-primary-500">
              <path d="M5 25c12-18 58-18 70 0" stroke="currentColor" strokeLinecap="round" strokeWidth="1.2"/>
              <path d="M12 28c10-10 46-10 56 0c-10 10-46 10-56 0z" stroke="currentColor" strokeWidth="1"/>
              <circle cx="40" cy="28" r="6" fill="currentColor" stroke="none" opacity="0.8"/>
              <circle cx="40" cy="28" r="9" stroke="currentColor" strokeWidth="0.5" opacity="0.4"/>
              <path d="M40 38v10c0 3-5 3-5 0" stroke="currentColor" strokeLinecap="round" strokeWidth="0.8"/>
              <path d="M40 38v8c0 3 5 3 5 0" stroke="currentColor" strokeLinecap="round" strokeWidth="0.8" opacity="0.6"/>
            </g>
          </svg>

          <h2 className="text-primary-200 font-serif text-3xl font-bold mt-8 tracking-wide">
            Temple of<br />Administration
          </h2>
          <div className="h-px w-16 bg-primary-500/40 mx-auto mt-6" />
          <p className="text-primary-500/50 text-xs uppercase tracking-[0.3em] mt-4">
            Restaurant Management System
          </p>
        </div>

        <div className="absolute bottom-0 left-0 right-0 bg-lotus-frieze h-8 opacity-30" />
      </div>

      <div className="flex-1 flex items-center justify-center bg-limestone bg-temple-floor p-6">
        <div className="w-full max-w-sm">
          <div className="lg:hidden text-center mb-10 animate-reveal-up">
            <svg className="h-12 w-auto text-primary-500 mx-auto" viewBox="0 0 80 60" fill="none" stroke="currentColor" strokeWidth="1">
              <path d="M5 25c12-18 58-18 70 0" strokeLinecap="round" strokeWidth="1.2"/>
              <path d="M12 28c10-10 46-10 56 0c-10 10-46 10-56 0z" strokeWidth="1"/>
              <circle cx="40" cy="28" r="6" fill="currentColor" stroke="none" opacity="0.8"/>
              <path d="M40 38v10c0 3-5 3-5 0" strokeLinecap="round" strokeWidth="0.8"/>
            </svg>
            <h1 className="text-xl font-serif font-bold text-secondary-900 mt-3">
              Temple of Administration
            </h1>
          </div>

          <div className="animate-reveal-up delay-100">
            <div className="border-l-2 border-primary-500 pl-6 mb-8">
              <h1 className="text-2xl font-serif font-bold text-secondary-900 hidden lg:block">
                Sign In
              </h1>
              <h1 className="text-2xl font-serif font-bold text-secondary-900 lg:hidden">
                Sign In
              </h1>
              <p className="text-sm text-secondary-400 mt-1">
                Enter your credentials to continue
              </p>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
              {errors.root && (
                <div className="border-l-2 border-crimson bg-red-50/50 p-3 text-xs text-crimson font-medium animate-reveal-up" role="alert">
                  {errors.root.message}
                </div>
              )}

              <div className="animate-reveal-up delay-200">
                <label
                  htmlFor="email"
                  className="block text-xs font-semibold text-secondary-500 uppercase tracking-wider mb-2"
                >
                  Email Address
                </label>
                <input
                  id="email"
                  type="email"
                  {...register("email")}
                  className="w-full"
                  autoComplete="email"
                  aria-invalid={!!errors.email}
                  aria-describedby={errors.email ? "email-error" : undefined}
                />
                {errors.email && (
                  <p id="email-error" className="mt-1.5 text-xs text-crimson">{errors.email.message}</p>
                )}
              </div>

              <div className="animate-reveal-up delay-300">
                <label
                  htmlFor="password"
                  className="block text-xs font-semibold text-secondary-500 uppercase tracking-wider mb-2"
                >
                  Password
                </label>
                <input
                  id="password"
                  type="password"
                  {...register("password")}
                  className="w-full"
                  autoComplete="current-password"
                  aria-invalid={!!errors.password}
                  aria-describedby={errors.password ? "password-error" : undefined}
                />
                {errors.password && (
                  <p id="password-error" className="mt-1.5 text-xs text-crimson">{errors.password.message}</p>
                )}
              </div>

              <div className="animate-reveal-up delay-400 pt-2">
                <button
                  type="submit"
                  disabled={!isValid || isLoading}
                  className="btn-granite w-full py-3 text-sm tracking-wider cursor-pointer"
                >
                  {isLoading ? "Signing in..." : "Enter the Temple"}
                </button>
              </div>
            </form>

            <div className="section-divider mt-10">
              <div className="section-divider-diamond" />
            </div>
            <p className="text-center text-xs text-secondary-300 mt-3 tracking-wider">
              Secured by the Eye of Horus
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

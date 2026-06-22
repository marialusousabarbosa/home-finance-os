// REMINDER: DO NOT HARDCODE THE URL, OR ADD ANY FALLBACKS OR REDIRECT URLS, THIS BREAKS THE AUTH
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import { Wallet, Loader2 } from "lucide-react";

export default function Login() {
  const navigate = useNavigate();
  const { loginWithCredentials, signup } = useAuth();
  const [loading, setLoading] = useState(false);

  const handleGoogle = () => {
    const redirectUrl = window.location.origin + "/dashboard";
    window.location.href = `https://auth.emergentagent.com/?redirect=${encodeURIComponent(redirectUrl)}`;
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    setLoading(true);
    try {
      await loginWithCredentials(fd.get("email"), fd.get("password"));
      toast.success("Bem-vindo de volta!");
      navigate("/dashboard");
    } catch (err) {
      toast.error(err?.response?.data?.detail || "Erro ao entrar");
    } finally {
      setLoading(false);
    }
  };

  const handleSignup = async (e) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    setLoading(true);
    try {
      await signup(fd.get("name"), fd.get("email"), fd.get("password"));
      toast.success("Conta criada! Vamos começar.");
      navigate("/dashboard");
    } catch (err) {
      toast.error(err?.response?.data?.detail || "Erro ao criar conta");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F5F0] flex flex-col items-center justify-center px-5 py-12 relative overflow-hidden">
      <div
        aria-hidden
        className="absolute inset-0 opacity-[0.15] pointer-events-none"
        style={{
          backgroundImage:
            "url(https://images.pexels.com/photos/4712036/pexels-photo-4712036.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940)",
          backgroundSize: "cover",
          backgroundPosition: "center",
        }}
      />
      <div className="relative z-10 w-full max-w-md">
        <div className="flex flex-col items-center mb-10">
          <div className="w-14 h-14 rounded-2xl bg-[#1C1917] flex items-center justify-center mb-4">
            <Wallet className="text-[#F7F5F0]" size={26} />
          </div>
          <h1 className="font-heading text-4xl font-semibold tracking-tight text-stone-900">
            Kontas
          </h1>
          <p className="text-stone-500 mt-2 text-sm">
            Suas finanças, pessoais e compartilhadas.
          </p>
        </div>

        <div className="bg-white rounded-3xl p-6 shadow-sm border border-stone-100">
          <Tabs defaultValue="login" className="w-full">
            <TabsList className="grid grid-cols-2 mb-6 bg-stone-100 rounded-full p-1">
              <TabsTrigger
                value="login"
                className="rounded-full data-[state=active]:bg-white data-[state=active]:shadow-sm"
                data-testid="tab-login"
              >
                Entrar
              </TabsTrigger>
              <TabsTrigger
                value="signup"
                className="rounded-full data-[state=active]:bg-white data-[state=active]:shadow-sm"
                data-testid="tab-signup"
              >
                Criar conta
              </TabsTrigger>
            </TabsList>

            <TabsContent value="login">
              <form onSubmit={handleLogin} className="space-y-4">
                <div>
                  <Label htmlFor="email" className="text-stone-600">E-mail</Label>
                  <Input
                    id="email"
                    name="email"
                    type="email"
                    required
                    placeholder="seu@email.com"
                    className="mt-1.5 rounded-xl border-stone-200 h-11"
                    data-testid="login-email-input"
                  />
                </div>
                <div>
                  <Label htmlFor="password" className="text-stone-600">Senha</Label>
                  <Input
                    id="password"
                    name="password"
                    type="password"
                    required
                    minLength={6}
                    className="mt-1.5 rounded-xl border-stone-200 h-11"
                    data-testid="login-password-input"
                  />
                </div>
                <Button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-[#1C1917] hover:bg-[#292524] rounded-full h-11 font-medium"
                  data-testid="login-submit-button"
                >
                  {loading ? <Loader2 className="animate-spin" /> : "Entrar"}
                </Button>
              </form>
            </TabsContent>

            <TabsContent value="signup">
              <form onSubmit={handleSignup} className="space-y-4">
                <div>
                  <Label htmlFor="s-name" className="text-stone-600">Nome</Label>
                  <Input
                    id="s-name"
                    name="name"
                    required
                    placeholder="Seu nome"
                    className="mt-1.5 rounded-xl border-stone-200 h-11"
                    data-testid="signup-name-input"
                  />
                </div>
                <div>
                  <Label htmlFor="s-email" className="text-stone-600">E-mail</Label>
                  <Input
                    id="s-email"
                    name="email"
                    type="email"
                    required
                    className="mt-1.5 rounded-xl border-stone-200 h-11"
                    data-testid="signup-email-input"
                  />
                </div>
                <div>
                  <Label htmlFor="s-password" className="text-stone-600">Senha</Label>
                  <Input
                    id="s-password"
                    name="password"
                    type="password"
                    required
                    minLength={6}
                    className="mt-1.5 rounded-xl border-stone-200 h-11"
                    data-testid="signup-password-input"
                  />
                </div>
                <Button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-[#1C1917] hover:bg-[#292524] rounded-full h-11 font-medium"
                  data-testid="signup-submit-button"
                >
                  {loading ? <Loader2 className="animate-spin" /> : "Criar conta"}
                </Button>
              </form>
            </TabsContent>
          </Tabs>

          <div className="my-6 flex items-center gap-3 text-stone-400 text-xs">
            <div className="h-px flex-1 bg-stone-200" />
            ou continue com
            <div className="h-px flex-1 bg-stone-200" />
          </div>

          <Button
            onClick={handleGoogle}
            variant="outline"
            className="w-full rounded-full h-11 border-stone-200 hover:bg-stone-50"
            data-testid="google-login-button"
          >
            <svg className="w-4 h-4 mr-2" viewBox="0 0 24 24">
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
            </svg>
            Continuar com Google
          </Button>
        </div>
      </div>
    </div>
  );
}

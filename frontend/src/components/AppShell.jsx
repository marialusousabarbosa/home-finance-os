import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { Home, ArrowLeftRight, FolderTree, Building2, LogOut, Wallet, CreditCard } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";

const navItems = [
  { to: "/dashboard", label: "Início", icon: Home, testid: "nav-dashboard" },
  { to: "/transactions", label: "Transações", icon: ArrowLeftRight, testid: "nav-transactions" },
  { to: "/categories", label: "Categorias", icon: FolderTree, testid: "nav-categories" },
  { to: "/institutions", label: "Instituições", icon: Building2, testid: "nav-institutions" },
  { to: "/cards", label: "Cartões", icon: CreditCard, testid: "nav-cards" },
];

export default function AppShell() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate("/login", { replace: true });
  };

  return (
    <div className="min-h-screen bg-[#F7F5F0] text-[#1C1917] pb-24 md:pb-0">
      {/* Side Nav (desktop) */}
      <aside className="hidden md:flex md:flex-col w-64 bg-white h-screen border-r border-stone-200 fixed left-0 top-0 px-5 py-7">
        <div className="flex items-center gap-2 mb-10">
          <div className="w-9 h-9 rounded-xl bg-[#1C1917] flex items-center justify-center">
            <Wallet className="text-[#F7F5F0]" size={18} />
          </div>
          <span className="font-heading text-xl font-semibold">Kontas</span>
        </div>
        <nav className="flex flex-col gap-1 flex-1">
          {navItems.map(({ to, label, icon: Icon, testid }) => (
            <NavLink
              key={to}
              to={to}
              data-testid={testid}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-xl transition-colors ${
                  isActive
                    ? "bg-stone-100 text-stone-900 font-medium"
                    : "text-stone-600 hover:bg-stone-50"
                }`
              }
            >
              <Icon size={18} strokeWidth={1.8} />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="border-t border-stone-200 pt-4">
          <div className="flex items-center gap-3 px-2 py-2 mb-2">
            {user?.picture ? (
              <img src={user.picture} alt="" className="w-9 h-9 rounded-full object-cover" />
            ) : (
              <div className="w-9 h-9 rounded-full bg-stone-200 flex items-center justify-center font-medium text-stone-700">
                {user?.name?.[0]?.toUpperCase() || "?"}
              </div>
            )}
            <div className="flex-1 overflow-hidden">
              <div className="text-sm font-medium truncate" data-testid="user-name">{user?.name}</div>
              <div className="text-xs text-stone-500 truncate">{user?.email}</div>
            </div>
          </div>
          <Button
            variant="ghost"
            onClick={handleLogout}
            className="w-full justify-start text-stone-600 hover:bg-stone-50 rounded-xl"
            data-testid="logout-button"
          >
            <LogOut size={16} className="mr-2" /> Sair
          </Button>
        </div>
      </aside>

      {/* Top bar (mobile) */}
      <header className="md:hidden sticky top-0 z-30 bg-[#F7F5F0]/90 backdrop-blur-md px-5 pt-5 pb-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-9 h-9 rounded-xl bg-[#1C1917] flex items-center justify-center">
            <Wallet className="text-[#F7F5F0]" size={18} />
          </div>
          <span className="font-heading text-lg font-semibold">Kontas</span>
        </div>
        <button
          onClick={handleLogout}
          className="p-2.5 rounded-full bg-white border border-stone-200 text-stone-600"
          aria-label="Sair"
          data-testid="logout-button-mobile"
        >
          <LogOut size={16} />
        </button>
      </header>

      {/* Main content */}
      <main className="w-full max-w-md mx-auto md:max-w-none md:ml-64 px-5 md:px-10 py-4 md:py-8">
        <Outlet />
      </main>

      {/* Bottom Nav (mobile) */}
      <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-stone-200 flex justify-around items-center h-16 z-40 md:hidden">
        {navItems.map(({ to, label, icon: Icon, testid }) => (
          <NavLink
            key={to}
            to={to}
            data-testid={`${testid}-mobile`}
            className={({ isActive }) =>
              `flex flex-col items-center justify-center text-[10px] gap-1 flex-1 h-full ${
                isActive ? "text-stone-900" : "text-stone-400"
              }`
            }
          >
            <Icon size={20} strokeWidth={1.8} />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  );
}

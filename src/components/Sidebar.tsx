import { AnimatePresence, motion } from "framer-motion";
import {
  BookOpen,
  Building2,
  CalendarDays,
  FolderKanban,
  Gauge,
  GraduationCap,
  LayoutDashboard,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  Sun,
  Table2,
  Users,
} from "lucide-react";
import { cn } from "../lib/cn";

export type TabId =
  | "dashboard"
  | "matriz"
  | "grade"
  | "disciplina"
  | "disciplinas"
  | "professores"
  | "projetos"
  | "unidades"
  | "config"
  | "notas"
  | "cockpit";

interface TabDef {
  id: TabId;
  label: string;
  icon: typeof LayoutDashboard;
}

/** Menu agrupado por categoria (RQ-06). */
const GRUPOS: { titulo: string; itens: TabDef[] }[] = [
  {
    titulo: "Estudo",
    itens: [
      { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
      { id: "matriz", label: "Simulador de rematrícula", icon: Table2 },
      { id: "grade", label: "Grade", icon: CalendarDays },
      { id: "notas", label: "Notas", icon: GraduationCap },
    ],
  },
  {
    titulo: "Análise",
    itens: [{ id: "cockpit", label: "Cockpit", icon: Gauge }],
  },
  {
    titulo: "Portal",
    itens: [
      { id: "disciplinas", label: "Disciplinas", icon: BookOpen },
      { id: "professores", label: "Professores", icon: Users },
      { id: "projetos", label: "Projetos", icon: FolderKanban },
      { id: "unidades", label: "Unidades", icon: Building2 },
    ],
  },
];

interface Props {
  active: TabId;
  onChange: (t: TabId) => void;
  collapsed: boolean;
  onToggle: () => void;
  theme: "light" | "dark";
  onToggleTheme: () => void;
}

export function Sidebar({ active, onChange, collapsed, onToggle, theme, onToggleTheme }: Props) {
  return (
    <motion.aside
      animate={{ width: collapsed ? 72 : 240 }}
      transition={{ type: "spring", stiffness: 260, damping: 30 }}
      className="flex h-full shrink-0 flex-col overflow-hidden border-r border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
    >
      <div className="flex items-center px-3 py-3">
        <button
          onClick={onToggle}
          className="rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-100 active:scale-[0.97] dark:hover:bg-slate-800"
          aria-label={collapsed ? "Expandir barra" : "Retrair barra"}
        >
          {collapsed ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}
        </button>
      </div>

      <nav className="flex flex-1 flex-col gap-1 overflow-y-auto px-2 pb-2">
        {GRUPOS.map((grupo) => (
          <div key={grupo.titulo} className="space-y-1">
            {collapsed ? (
              <div className="mx-2 my-1 border-t border-slate-200 dark:border-slate-800" />
            ) : (
              <p className="px-3 pt-2 text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                {grupo.titulo}
              </p>
            )}
            {grupo.itens.map((t) => {
              const Icon = t.icon;
              const on = active === t.id;
              return (
                <button
                  key={t.id}
                  onClick={() => onChange(t.id)}
                  className={cn(
                    "flex items-center gap-3 overflow-hidden whitespace-nowrap rounded-xl px-3 py-2 text-sm font-medium transition active:scale-[0.98]",
                    collapsed && "justify-center px-0",
                    on
                      ? "bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-200"
                      : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800",
                  )}
                  title={collapsed ? t.label : undefined}
                >
                  <Icon size={18} className="shrink-0" />
                  <AnimatePresence initial={false}>
                    {!collapsed && (
                      <motion.span
                        initial={{ opacity: 0, x: -6 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: -6 }}
                        transition={{ duration: 0.15 }}
                        className="truncate"
                      >
                        {t.label}
                      </motion.span>
                    )}
                  </AnimatePresence>
                </button>
              );
            })}
          </div>
        ))}
      </nav>

      <div className="space-y-1 border-t border-slate-200 p-2 dark:border-slate-800">
        <button
          onClick={() => onChange("config")}
          aria-label="Configurações"
          title="Configurações"
          className={cn(
            "flex w-full items-center gap-3 overflow-hidden whitespace-nowrap rounded-xl px-3 py-2 text-sm font-medium transition active:scale-[0.98]",
            collapsed && "justify-center px-0",
            active === "config"
              ? "bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-200"
              : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800",
          )}
        >
          <Settings size={18} className="shrink-0" />
          {!collapsed && <span className="truncate">Configurações</span>}
        </button>

        <button
          type="button"
          role="switch"
          aria-checked={theme === "dark"}
          aria-label="Tema"
          title={theme === "dark" ? "Tema escuro" : "Tema claro"}
          onClick={onToggleTheme}
          className={cn(
            "flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm text-slate-600 transition hover:bg-slate-100 active:scale-[0.98] dark:text-slate-300 dark:hover:bg-slate-800",
            collapsed && "justify-center px-0",
          )}
        >
          {theme === "dark" ? (
            <Moon size={18} className="shrink-0" />
          ) : (
            <Sun size={18} className="shrink-0" />
          )}
          {!collapsed && <span className="truncate">Tema</span>}
          <span
            aria-hidden="true"
            className={cn(
              "relative ml-auto h-5 w-9 shrink-0 rounded-full transition-colors",
              theme === "dark" ? "bg-[#00408f]" : "bg-slate-300 dark:bg-slate-700",
              collapsed && "ml-0",
            )}
          >
            <span
              className={cn(
                "absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-transform duration-200 ease-out",
                theme === "dark" ? "translate-x-[18px]" : "translate-x-0.5",
              )}
            />
          </span>
        </button>
      </div>
    </motion.aside>
  );
}

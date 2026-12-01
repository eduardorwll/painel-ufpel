import { useQuery } from "@tanstack/react-query";
import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useState } from "react";
import { Sidebar, type TabId } from "./components/Sidebar";
import { TopBar } from "./components/TopBar";
import { Calendar } from "./features/Calendar";
import { Cockpit } from "./features/Cockpit";
import { Dashboard } from "./features/Dashboard";
import { Disciplina } from "./features/Disciplina";
import { Ecosystem } from "./features/Ecosystem";
import { Grades } from "./features/Grades";
import { Matriz } from "./features/Matriz";
import { Configuracoes } from "./features/Configuracoes";
import { loadCalendar, loadCourse } from "./lib/data";
import { usePersistence } from "./hooks/usePersistence";
import { sampleCalendar } from "./lib/sample-data";
import { useAppStore } from "./store/app-store";

export default function App() {
  const { theme, toggleTheme } = useAppStore();
  const [tab, setTab] = useState<TabId>("dashboard");
  const [collapsed, setCollapsed] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);

  usePersistence();

  const { data: course, isLoading } = useQuery({ queryKey: ["course"], queryFn: loadCourse });
  const { data: calendar } = useQuery({ queryKey: ["calendar"], queryFn: () => loadCalendar() });

  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
  }, [theme]);

  useEffect(() => {
    if (typeof window !== "undefined" && window.innerWidth < 900) setCollapsed(true);
  }, []);

  function openDisciplina(codigo: string) {
    setSelected(codigo);
    setTab("disciplina");
  }

  if (isLoading || !course) {
    return (
      <div className="flex h-full items-center justify-center text-sm text-slate-500">
        Carregando dados…
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col">
      <TopBar />
      <div className="flex min-h-0 flex-1">
        <Sidebar
          active={tab}
          onChange={setTab}
          collapsed={collapsed}
          onToggle={() => setCollapsed((c) => !c)}
          theme={theme}
          onToggleTheme={toggleTheme}
        />
        <main className="min-w-0 flex-1 overflow-y-auto p-4 sm:p-6">
          <AnimatePresence mode="wait">
            <motion.div
              key={tab}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.18, ease: [0.23, 1, 0.32, 1] }}
            >
              {tab === "dashboard" && <Dashboard course={course} onNavigate={setTab} />}
              {tab === "matriz" && <Matriz course={course} onOpen={openDisciplina} />}
              {tab === "grade" && (
                <Calendar course={course} calendar={calendar ?? sampleCalendar} />
              )}
              {tab === "disciplina" && (
                <Disciplina course={course} codigo={selected} onBack={() => setTab("matriz")} />
              )}
              {tab === "config" && <Configuracoes course={course} />}
              {tab === "notas" && <Grades course={course} />}
              {tab === "cockpit" && <Cockpit course={course} />}
              {tab === "ecossistema" && <Ecosystem />}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
}

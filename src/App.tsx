import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Sidebar, type TabId } from "./components/Sidebar";
import { Calendar } from "./features/Calendar";
import { Cockpit } from "./features/Cockpit";
import { Dashboard } from "./features/Dashboard";
import { Disciplina } from "./features/Disciplina";
import { Grades } from "./features/Grades";
import { Matriz } from "./features/Matriz";
import { Profile } from "./features/Profile";
import { loadCourse } from "./lib/data";
import { useAppStore } from "./store/app-store";

export default function App() {
  const { theme, toggleTheme } = useAppStore();
  const [tab, setTab] = useState<TabId>("dashboard");
  const [collapsed, setCollapsed] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);

  const { data: course, isLoading } = useQuery({ queryKey: ["course"], queryFn: loadCourse });

  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
  }, [theme]);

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
    <div className="flex h-full">
      <Sidebar
        active={tab}
        onChange={setTab}
        collapsed={collapsed}
        onToggle={() => setCollapsed((c) => !c)}
        theme={theme}
        onToggleTheme={toggleTheme}
      />
      <main className="min-w-0 flex-1 overflow-y-auto p-4 sm:p-6">
        {tab === "dashboard" && <Dashboard course={course} onNavigate={setTab} />}
        {tab === "matriz" && <Matriz course={course} onOpen={openDisciplina} />}
        {tab === "grade" && <Calendar course={course} />}
        {tab === "disciplina" && (
          <Disciplina course={course} codigo={selected} onBack={() => setTab("matriz")} />
        )}
        {tab === "perfil" && <Profile />}
        {tab === "notas" && <Grades course={course} />}
        {tab === "cockpit" && <Cockpit course={course} />}
      </main>
    </div>
  );
}

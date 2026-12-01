import { useQuery } from "@tanstack/react-query";
import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { Sidebar, type TabId } from "./components/Sidebar";
import { TopBar } from "./components/TopBar";
import { DevDataToggle } from "./components/DevDataToggle";
import { Chat } from "./features/Chat";
import { Calendar } from "./features/Calendar";
import { Cockpit } from "./features/Cockpit";
import { Configuracoes } from "./features/Configuracoes";
import { Dashboard } from "./features/Dashboard";
import { Disciplina } from "./features/Disciplina";
import { Disciplinas } from "./features/Disciplinas";
import { Professores } from "./features/Professores";
import { Projetos } from "./features/Projetos";
import { Unidades } from "./features/Unidades";
import { Ecosystem } from "./features/Ecosystem";
import { Grades } from "./features/Grades";
import { Historico } from "./features/Historico";
import { Onboarding } from "./features/Onboarding";
import { Matriz } from "./features/Matriz";
import { usePersistence } from "./hooks/usePersistence";
import { loadCalendar, loadCourse, saveGradeOficial } from "./lib/data";
import { deveAvancar, proximoSemestre } from "./lib/semestre";
import { sampleCalendar } from "./lib/sample-data";
import { useAppStore } from "./store/app-store";

export default function App() {
  const { theme, toggleTheme, onboarded, semestreAtual, selecionadas, notas, setPerfil, clearGrade } =
    useAppStore();
  const [tab, setTab] = useState<TabId>("dashboard");
  const [collapsed, setCollapsed] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const advanced = useRef(false);

  usePersistence();

  const { data: course, isLoading } = useQuery({ queryKey: ["course"], queryFn: loadCourse });
  const { data: calendar } = useQuery({ queryKey: ["calendar"], queryFn: () => loadCalendar() });

  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
  }, [theme]);

  useEffect(() => {
    if (typeof window !== "undefined" && window.innerWidth < 900) setCollapsed(true);
  }, []);

  // Auto-avanço: ao passar do último dia letivo, arquiva a grade e avança o semestre.
  useEffect(() => {
    if (advanced.current || !calendar || !course) return;
    const total = course.semestres.length || 8;
    if (deveAvancar(calendar.fim) && semestreAtual < total) {
      advanced.current = true;
      (async () => {
        const itens = selecionadas.map((s) => ({
          disciplinaCodigo: s.disciplinaCodigo,
          turmaId: s.turmaId,
        }));
        const notasReg = notas.map((n) => ({
          disciplinaCodigo: n.disciplinaCodigo,
          periodo: n.periodo,
          nota: n.nota,
          exame: n.exame,
        }));
        if (itens.length > 0) {
          await saveGradeOficial(semestreAtual, itens, notasReg);
        }
        setPerfil({ semestreAtual: proximoSemestre(semestreAtual, total) });
        clearGrade();
      })();
    }
  }, [calendar, course, semestreAtual, selecionadas, notas, setPerfil, clearGrade]);

  function openDisciplina(codigo: string) {
    setSelected(codigo);
    setTab("disciplina");
  }

  if (!onboarded) {
    return <Onboarding />;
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
      <DevDataToggle />
      <Chat course={course} />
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
              {tab === "disciplinas" && <Disciplinas />}
              {tab === "professores" && <Professores />}
              {tab === "projetos" && <Projetos />}
              {tab === "unidades" && <Unidades />}
              {tab === "config" && <Configuracoes course={course} />}
              {tab === "notas" && <Grades course={course} />}
              {tab === "historico" && <Historico onOpenGrade={() => setTab("grade")} />}
              {tab === "cockpit" && <Cockpit course={course} />}
              {tab === "ecossistema" && <Ecosystem />}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
}

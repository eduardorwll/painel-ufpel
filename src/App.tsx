import { useState } from "react";
import "./App.css";

const MODULES = [
  "Dashboard",
  "Matriz Curricular",
  "Calendário Semanal",
  "Disciplinas",
  "Perfil",
  "Notas",
  "Cockpit",
  "Configurações",
] as const;

function App() {
  const [active, setActive] = useState<string>(MODULES[0]);

  return (
    <main className="container">
      <h1>Painel UFPel</h1>
      <p>Central de controle do estudante de Ciência da Computação (scaffold).</p>

      <nav className="row" aria-label="Módulos">
        {MODULES.map((m) => (
          <button
            key={m}
            onClick={() => setActive(m)}
            className={m === active ? "active" : ""}
          >
            {m}
          </button>
        ))}
      </nav>

      <section>
        <h2>{active}</h2>
        <p>
          Em construção — consulte <code>plan.md</code> e <code>todo.md</code>.
        </p>
      </section>
    </main>
  );
}

export default App;

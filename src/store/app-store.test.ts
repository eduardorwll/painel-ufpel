import { beforeEach, describe, expect, test } from "bun:test";

// bun test não tem localStorage: stub mínimo para o persist do zustand.
const mem = new Map<string, string>();
(globalThis as unknown as { localStorage: Storage }).localStorage = {
  getItem: (k: string) => mem.get(k) ?? null,
  setItem: (k: string, v: string) => void mem.set(k, v),
  removeItem: (k: string) => void mem.delete(k),
  clear: () => mem.clear(),
  key: (i: number) => [...mem.keys()][i] ?? null,
  get length() {
    return mem.size;
  },
} as Storage;

const { useAppStore } = await import("./app-store");

const estado = () => useAppStore.getState();

beforeEach(() => {
  useAppStore.setState({
    selecionadas: [],
    editandoSemestre: null,
    semestreAtual: 5,
  });
});

describe("editandoSemestre", () => {
  test("começa nulo (grade do semestre atual)", () => {
    expect(estado().editandoSemestre).toBeNull();
  });

  test("abrir um semestre passado marca a edição sem trocar o semestre atual", () => {
    estado().setEditandoSemestre(3);
    expect(estado().editandoSemestre).toBe(3);
    expect(estado().semestreAtual).toBe(5);
  });

  test("sair da edição zera a marca", () => {
    estado().setEditandoSemestre(3);
    estado().setEditandoSemestre(null);
    expect(estado().editandoSemestre).toBeNull();
  });

  test("clearGrade limpa a seleção e sai da edição", () => {
    useAppStore.setState({
      selecionadas: [{ disciplinaCodigo: "22000294", turmaId: "t1" }],
      editandoSemestre: 2,
    });
    estado().clearGrade();
    expect(estado().selecionadas).toHaveLength(0);
    expect(estado().editandoSemestre).toBeNull();
  });
});

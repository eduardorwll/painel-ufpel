use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Course {
    pub codigo: String,
    pub nome: String,
    pub semestres: Vec<Semester>,
    pub optativas: Vec<Discipline>,
    pub complementares: Vec<Discipline>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Semester {
    pub numero: i32,
    pub disciplinas: Vec<Discipline>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Discipline {
    pub codigo: String,
    /// Alias secundário (id numérico do portal); PK continua sendo `codigo`.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub id: Option<String>,
    pub nome: String,
    pub carater: String,
    pub creditos: i32,
    pub horas: i32,
    pub semestre: Option<i32>,
    pub prerequisitos: Vec<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub ementa: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub objetivos: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub conteudo: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub bibliografia_basica: Option<Vec<String>>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub bibliografia_complementar: Option<Vec<String>>,
    pub turmas: Vec<Turma>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Turma {
    pub id: String,
    pub disciplina_codigo: String,
    pub identificador: String,
    pub periodo: String,
    pub vagas: i32,
    pub matriculados: i32,
    pub cursos: Vec<String>,
    pub professores: Vec<Professor>,
    pub horarios: Vec<TimeBlock>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Professor {
    pub nome: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub papel: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct TimeBlock {
    pub dia: String,
    pub inicio: String,
    pub fim: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AcademicCalendar {
    pub ano: i32,
    pub inicio: String,
    pub fim: String,
    pub recessos: Vec<String>,
    #[serde(default)]
    pub exames: Vec<String>,
    #[serde(default)]
    pub facultativos: Vec<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Selecao {
    pub disciplina_codigo: String,
    pub turma_id: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct NotaRegistro {
    pub disciplina_codigo: String,
    pub periodo: String,
    pub nota: Option<f64>,
    pub exame: Option<f64>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct GradeOficial {
    pub semestre: i32,
    pub itens: Vec<Selecao>,
    pub notas: Vec<NotaRegistro>,
    pub salva_em: String,
}

/// Projeto (ensino, extensão ou pesquisa) vinculado a um servidor da UFPel.
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct ProjetoResumo {
    pub id: String,
    pub titulo: String,
    /// "ENSINO" | "EXTENSAO" | "PESQUISA"
    pub tipo: String,
    pub inicio: String,
    pub fim: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub ch: Option<i32>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub coordenador: Option<String>,
}

/// Disciplina ofertada por um professor em um período letivo.
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct DisciplinaMin {
    pub codigo: String,
    pub nome: String,
    pub periodo: String,
}

/// Perfil público de um servidor, montado a partir das abas da página
/// institucional (dados cadastrais, Lattes, projetos e disciplinas).
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct ProfessorPerfil {
    pub id: String,
    pub nome: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub formacao: Option<String>,
    pub areas: Vec<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub lattes_url: Option<String>,
    pub projetos: Vec<ProjetoResumo>,
    pub disciplinas: Vec<DisciplinaMin>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CursoResumo {
    pub codigo: String,
    pub nome: String,
    pub nivel: String,
    pub grau: String,
    pub turno: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CursoDetalhe {
    pub codigo: String,
    pub nome: String,
    pub nivel: Option<String>,
    pub grau: Option<String>,
    pub modalidade: Option<String>,
    pub turno: Option<String>,
    pub unidade: Option<String>,
    pub coordenador: Option<String>,
    /// Nº de semestres da matriz curricular (base da meta de formatura).
    pub semestres: i32,
    pub disciplinas: i32,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DisciplinaResumo {
    /// Chave primária (código UFPel).
    pub codigo: String,
    /// Alias secundário (id numérico do portal).
    pub id: String,
    pub nome: String,
    pub creditos: i32,
    pub modalidade: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ServidorResumo {
    pub id: String,
    pub nome: String,
    pub cargo: String,
    pub unidade: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ServidorDetalhe {
    pub id: String,
    pub nome: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub siape: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub categoria: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub cargo: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub classe: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub titulacao: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub lotacao: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub regime: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub situacao: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub lattes_url: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub formacao: Option<String>,
    pub areas: Vec<String>,
    pub disciplinas: Vec<DisciplinaMin>,
    pub projetos: Vec<ProjetoResumo>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ProjetoListado {
    pub id: String,
    pub titulo: String,
    pub categoria: String,
    pub unidade: String,
    pub inicio: String,
    pub fim: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ProjetoEquipe {
    pub nome: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub ch_semanal: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub inicio: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub fim: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct FonteFinanciadora {
    pub sigla: String,
    pub valor: String,
    pub administrador: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DespesaFinanceira {
    pub descricao: String,
    pub valor: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ProjetoFinanceiro {
    pub fontes: Vec<FonteFinanciadora>,
    pub plano: Vec<DespesaFinanceira>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ProjetoDetalhe {
    pub id: String,
    pub titulo: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub enfase: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub inicio: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub fim: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub unidade: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub coordenador: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub area_cnpq: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub resumo: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub objetivo_geral: Option<String>,
    pub equipe: Vec<ProjetoEquipe>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub financeiro: Option<ProjetoFinanceiro>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct UnidadeResumo {
    pub id: String,
    pub nome: String,
    pub tipo: String,
    pub unidade_superior: String,
    pub sigla: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct UnidadeDetalhe {
    pub id: String,
    pub nome: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub sigla: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub siorg: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub descricao: Option<String>,
    /// Hierarquia: unidade imediatamente superior (se houver).
    #[serde(skip_serializing_if = "Option::is_none")]
    pub unidade_superior: Option<String>,
    /// Ficha completa (Diretor/Chefe/Coordenador etc. variam por tipo de unidade).
    pub ficha: std::collections::HashMap<String, String>,
}

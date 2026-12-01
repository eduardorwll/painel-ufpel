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
}

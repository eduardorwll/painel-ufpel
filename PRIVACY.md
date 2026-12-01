# Política de Privacidade — Painel UFPel

**Última atualização:** 01 de dezembro de 2026

O **Painel UFPel** ("app", "nós") é um aplicativo **desktop** de código aberto que ajuda estudantes de Ciência da Computação da UFPel a organizar a grade, notas e o semestre. Esta política explica quais dados o app trata, onde ficam e com quem são compartilhados.

> ⚠️ **Projeto não oficial.** O Painel UFPel não é afiliado, endossado ou mantido pela Universidade Federal de Pelotas (UFPel). Ele apenas lê **páginas públicas** do portal institucional.

---

## 1. Resumo

- **Sem servidor central.** O app não envia seus dados para nós.
- **Sem telemetria ou analytics.**
- Seus dados (perfil, notas, grade) ficam **no seu computador**.
- Integrações opcionais (Google Calendar, IA) só ocorrem **com sua autorização**.
- Segredos são guardados no **keyring do sistema operacional**.

---

## 2. Dados que o app trata

### 2.1 Dados locais (armazenados no seu dispositivo)
| Dado | Finalidade | Onde fica |
|---|---|---|
| Perfil (semestre atual, meta, preferências) | Personalizar o app | SQLite local |
| Notas e situação das disciplinas | Cálculo de média/CRA | SQLite local |
| Grade simulada / cenários | Planejamento do semestre | SQLite local |
| Autopercepção (confiança, dificuldade, horas, estresse) | Cockpit | SQLite local |

Esses dados **nunca saem do dispositivo**, exceto quando você usa uma integração abaixo.

### 2.2 Dados públicos importados
O app varre **páginas públicas** do Portal Institucional da UFPel (matriz curricular, turmas, disciplinas, professores, projetos, unidades) e o calendário acadêmico da CRA. Esses dados são públicos e não incluem informações pessoais suas.

### 2.3 Integrações opcionais

**Google Calendar (OAuth)**
- Ao autorizar, o app recebe um token e cria eventos no seu Google Calendar (horários das aulas, recorrentes até o fim do semestre).
- Os dados enviados ao Google limitam-se aos eventos que você exporta.
- Escopo solicitado: `https://www.googleapis.com/auth/calendar.events`.
- Você pode revogar o acesso a qualquer momento em https://myaccount.google.com/permissions.
- Uso dos dados segue a [Google API Services User Data Policy](https://developers.google.com/terms/api-services-user-data-policy), incluindo os requisitos de *Limited Use*.

**Provedores de IA (opcional)**
- Se você ativar os insights com IA, o app envia um **resumo do seu contexto acadêmico** (ex.: disciplinas, conflitos, métricas) ao provedor escolhido:
  - **opencode go** (API compatível com OpenAI), ou
  - **Google Gemini API**.
- O envio só acontece quando a IA está **ligada** e você solicita os insights.
- Cada provedor tem sua própria política de privacidade; recomendamos lê-la.
- Com a IA **desligada**, o app gera insights **determinísticos localmente**, sem enviar nada.

---

## 3. Segredos e credenciais
- Chaves de API e tokens (Google) são armazenados no **keyring do sistema operacional** (Secret Service/libsecret no Linux, Keychain no macOS, Credential Manager no Windows).
- O arquivo `secrets/oauth.local.md` é **local**, está no `.gitignore` e **não** é publicado.

---

## 4. Compartilhamento com terceiros
Não vendemos, alugamos nem compartilhamos seus dados. O compartilhamento ocorre apenas quando você ativa uma integração:

| Terceiro | Quando | Dado |
|---|---|---|
| Google (Calendar API) | Você autoriza o export | Eventos da grade |
| opencode go / Google Gemini | Você ativa insights com IA | Resumo do contexto acadêmico |
| GitHub | Hospedagem do código-fonte | Nenhum dado pessoal seu |

---

## 5. Retenção e exclusão
- Os dados locais permanecem até você removê-los (limpar dados no app, desinstalar ou apagar o banco SQLite).
- Tokens podem ser removidos revogando o acesso no Google e/ou limpando o keyring.
- O app oferece **backup/restore** (exportar/importar JSON) para você controlar seus dados.

---

## 6. Seus direitos (LGPD)
Nos termos da Lei Geral de Proteção de Dados (Lei nº 13.709/2018), você tem direito a:
- **Acesso** aos seus dados (visíveis no próprio app);
- **Correção** (editar perfil/notas);
- **Exclusão** (limpar dados/desinstalar);
- **Portabilidade** (backup em JSON);
- **Revogação de consentimento** (desligar integrações).

Como o app é local, você exerce esses direitos diretamente no dispositivo.

---

## 7. Segurança
- Dados em repouso no SQLite local; segredos no keyring do SO.
- Comunicações com Google/IA via HTTPS.
- O código é aberto e auditável.

Nenhum sistema é 100% seguro; proteja o acesso ao seu dispositivo e ao keyring.

---

## 8. Menores
O app é destinado a estudantes universitários. Não coleta dados de menores de forma consciente.

---

## 9. Alterações nesta política
Podemos atualizar esta política. A data no topo indica a última revisão. Mudanças relevantes serão comunicadas no repositório.

---

## 10. Contato
Dúvidas sobre privacidade: abra uma issue em https://github.com/eduardorwll/painel-ufpel ou contate o mantenedor.

---

> Este documento é um modelo informativo e **não constitui aconselhamento jurídico**. Para publicação na Google Play/verificação OAuth, uma URL pública desta política é necessária.

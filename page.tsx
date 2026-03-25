"use client";

import { useEffect, useMemo, useState } from "react";
import jsPDF from "jspdf";
import { NORMATIVE_PARAMS, STORAGE_KEYS } from "@/lib/reserva/params";
import { applyBusinessRules, formatDateBR, formatMonths, validateForm } from "@/lib/reserva/engine";
import { INITIAL_FORM, FormState, SavedSimulation } from "@/lib/reserva/types";

function ResultBadge({ confidence }: { confidence: "seguro" | "estimativo" | "conferencia" }) {
  if (confidence === "seguro") return <span className="badge safe">Cálculo seguro</span>;
  if (confidence === "estimativo") return <span className="badge estimate">Cálculo estimativo</span>;
  return <span className="badge review">Exige conferência</span>;
}

function FieldNumber({
  label,
  value,
  onChange,
  min = 0,
}: {
  label: string;
  value: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  min?: number;
}) {
  return (
    <div>
      <label>{label}</label>
      <input type="number" min={min} value={value} onChange={onChange} />
    </div>
  );
}

function serializeResult(result: ReturnType<typeof applyBusinessRules>) {
  return {
    ...result,
    dataElegibilidade: result.dataElegibilidade ? result.dataElegibilidade.toISOString() : null,
    dataIdadeLimite: result.dataIdadeLimite ? result.dataIdadeLimite.toISOString() : null,
  };
}

function deserializeSavedSimulation(saved: SavedSimulation) {
  return {
    ...saved.result,
    dataElegibilidade: saved.result.dataElegibilidade ? new Date(saved.result.dataElegibilidade) : null,
    dataIdadeLimite: saved.result.dataIdadeLimite ? new Date(saved.result.dataIdadeLimite) : null,
  };
}

function generatePdf(form: FormState, result: ReturnType<typeof applyBusinessRules>) {
  const doc = new jsPDF();
  let y = 15;

  const writeLine = (text: string, gap = 7) => {
    const lines = doc.splitTextToSize(text, 180);
    doc.text(lines, 15, y);
    y += lines.length * gap;
    if (y > 270) {
      doc.addPage();
      y = 15;
    }
  };

  doc.setFontSize(16);
  writeLine("Relatório de Simulação - Reserva PM/RS", 8);
  doc.setFontSize(11);
  writeLine(`Versão normativa: ${result.versaoNormativa}`);
  writeLine(`Gerado em: ${new Date().toLocaleString("pt-BR")}`);
  writeLine(`Nome da simulação: ${form.nomeSimulacao || "Sem nome"}`);
  y += 4;

  writeLine(`Regra aplicada: ${result.regraAplicada}`);
  writeLine(`Nível de confiabilidade: ${result.confidence}`);
  writeLine(`Data estimada de elegibilidade: ${formatDateBR(result.dataElegibilidade)}`);
  if (result.dataIdadeLimite) writeLine(`Data de idade-limite: ${formatDateBR(result.dataIdadeLimite)}`);

  y += 4;
  writeLine("Resumo dos tempos:");
  writeLine(`- Tempo total em 31/12/2019: ${formatMonths(result.tempoTotal2019)}`);
  writeLine(`- Tempo militar em 31/12/2019: ${formatMonths(result.tempoMilitar2019)}`);
  writeLine(`- Tempo total atual consolidado: ${formatMonths(result.tempoTotalAtual)}`);
  writeLine(`- Tempo militar atual consolidado: ${formatMonths(result.tempoMilitarAtual)}`);
  writeLine(`- Faltante base em 31/12/2019: ${formatMonths(result.faltanteBase2019)}`);
  writeLine(`- Pedágio: ${formatMonths(result.pedagioMeses)}`);
  writeLine(`- Faltante atual (total): ${formatMonths(result.faltanteHojeMeses)}`);
  writeLine(`- Faltante atual (militar): ${formatMonths(result.faltanteMilitarHojeMeses)}`);

  y += 4;
  writeLine("Memória detalhada do cálculo:");
  result.memory.forEach((item, index) => {
    writeLine(`${index + 1}. ${item.title}: ${item.detail}${item.value ? ` | ${item.value}` : ""}`);
  });

  y += 4;
  writeLine("Alertas:");
  result.alerts.forEach((alert, index) => writeLine(`- ${index + 1}. ${alert}`));
  y += 4;
  writeLine(`Observação final: ${NORMATIVE_PARAMS.disclaimer}`);

  doc.save(`simulacao-reserva-pmrs-${new Date().toISOString().slice(0, 10)}.pdf`);
}

export default function Page() {
  const [form, setForm] = useState<FormState>(INITIAL_FORM);
  const [submitted, setSubmitted] = useState(false);
  const [savedSimulations, setSavedSimulations] = useState<SavedSimulation[]>([]);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const draft = localStorage.getItem(STORAGE_KEYS.draft);
    const saved = localStorage.getItem(STORAGE_KEYS.simulations);

    if (draft) {
      try {
        setForm(JSON.parse(draft));
      } catch {}
    }

    if (saved) {
      try {
        setSavedSimulations(JSON.parse(saved));
      } catch {}
    }
  }, []);

  useEffect(() => {
    if (typeof window !== "undefined") {
      localStorage.setItem(STORAGE_KEYS.draft, JSON.stringify(form));
    }
  }, [form]);

  const errors = useMemo(() => validateForm(form), [form]);
  const result = useMemo(() => {
    if (!submitted || errors.length > 0) return null;
    return applyBusinessRules(form);
  }, [submitted, errors, form]);

  const setField = (name: keyof FormState, value: string) => {
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const saveSimulation = () => {
    if (!result) return;

    const item: SavedSimulation = {
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
      form,
      result: serializeResult(result),
    };

    const next = [item, ...savedSimulations].slice(0, 20);
    setSavedSimulations(next);
    localStorage.setItem(STORAGE_KEYS.simulations, JSON.stringify(next));
  };

  const loadSimulation = (item: SavedSimulation) => {
    setForm(item.form);
    setSubmitted(true);
  };

  const clearAll = () => {
    setForm(INITIAL_FORM);
    setSubmitted(false);
    localStorage.removeItem(STORAGE_KEYS.draft);
  };

  return (
    <main className="container">
      <section className="hero">
        <div className="hero-grid">
          <div className="brand-mark">BMRS</div>
          <div>
            <h1>Reserva BM/RS</h1>
            <p>
              Simulador institucional para estimativa de reserva de policiais militares do Rio Grande do Sul,
              com memória de cálculo, alertas jurídicos e estrutura preparada para atualização legislativa.
            </p>
          </div>
          <div className="hero-tag">Versão normativa {NORMATIVE_PARAMS.version}</div>
        </div>
      </section>

      <div className="grid grid-3">
        <section className="card">
          <h1>Calculadora de Reserva PM/RS</h1>
          <p className="muted">
            Base pronta para Next.js, com motor de regras separado, memória de cálculo, PDF e persistência local.
          </p>

          <div className="alert warn small">
            Esta calculadora é orientativa. Casos com averbação, licença especial, decisão judicial ou processo
            administrativo devem ser conferidos com cautela.
          </div>

          <hr className="separator" />

          <div className="section-title">1. Dados básicos</div>
          <div className="field-grid cols-2">
            <div style={{ gridColumn: "1 / -1" }}>
              <label>Nome da simulação</label>
              <input
                value={form.nomeSimulacao}
                onChange={(e) => setField("nomeSimulacao", e.target.value)}
                placeholder="Ex.: Simulação março/2026"
              />
            </div>

            <div>
              <label>Corporação</label>
              <select value={form.corporacao} onChange={(e) => setField("corporacao", e.target.value)}>
                <option value="BM">Brigada Militar</option>
                <option value="CBMRS">CBMRS</option>
              </select>
            </div>

            <div>
              <label>Categoria funcional</label>
              <select value={form.postoCategoria} onChange={(e) => setField("postoCategoria", e.target.value)}>
                <option value="praca">Praça</option>
                <option value="oficial">Oficial</option>
                <option value="coronel">Coronel</option>
              </select>
            </div>

            <div>
              <label>Sexo</label>
              <select value={form.sexo} onChange={(e) => setField("sexo", e.target.value)}>
                <option value="male">Masculino</option>
                <option value="female">Feminino</option>
              </select>
            </div>

            <div>
              <label>Data de nascimento</label>
              <input type="date" value={form.dataNascimento} onChange={(e) => setField("dataNascimento", e.target.value)} />
            </div>

            <div>
              <label>Data de ingresso</label>
              <input type="date" value={form.dataIngresso} onChange={(e) => setField("dataIngresso", e.target.value)} />
            </div>
          </div>

          <hr className="separator" />

          <div className="section-title">2. Foto jurídica em 31/12/2019</div>
          <div className="field-grid cols-2">
            <FieldNumber label="Tempo total em 31/12/2019 — anos" value={form.tempoTotal2019Anos} onChange={(e) => setField("tempoTotal2019Anos", e.target.value)} />
            <FieldNumber label="Tempo total em 31/12/2019 — meses" value={form.tempoTotal2019Meses} onChange={(e) => setField("tempoTotal2019Meses", e.target.value)} />
            <FieldNumber label="Tempo militar em 31/12/2019 — anos" value={form.tempoMilitar2019Anos} onChange={(e) => setField("tempoMilitar2019Anos", e.target.value)} />
            <FieldNumber label="Tempo militar em 31/12/2019 — meses" value={form.tempoMilitar2019Meses} onChange={(e) => setField("tempoMilitar2019Meses", e.target.value)} />
          </div>

          <hr className="separator" />

          <div className="section-title">3. Complementos</div>
          <div className="field-grid cols-2">
            <div>
              <label>Possui averbação reconhecida?</label>
              <select value={form.possuiAverbacaoReconhecida} onChange={(e) => setField("possuiAverbacaoReconhecida", e.target.value)}>
                <option value="nao">Não</option>
                <option value="sim">Sim</option>
              </select>
            </div>

            {form.possuiAverbacaoReconhecida === "sim" && (
              <>
                <FieldNumber label="Averbação — anos" value={form.averbacaoTotalAnos} onChange={(e) => setField("averbacaoTotalAnos", e.target.value)} />
                <FieldNumber label="Averbação — meses" value={form.averbacaoTotalMeses} onChange={(e) => setField("averbacaoTotalMeses", e.target.value)} />
                <div style={{ gridColumn: "1 / -1" }}>
                  <label>A averbação conta como tempo militar?</label>
                  <select value={form.averbacaoContaComoMilitar} onChange={(e) => setField("averbacaoContaComoMilitar", e.target.value)}>
                    <option value="nao">Não</option>
                    <option value="sim">Sim</option>
                  </select>
                </div>
              </>
            )}

            <div>
              <label>Possui licença reconhecida para contagem?</label>
              <select value={form.possuiLicencaReconhecida} onChange={(e) => setField("possuiLicencaReconhecida", e.target.value)}>
                <option value="nao">Não</option>
                <option value="sim">Sim</option>
              </select>
            </div>

            {form.possuiLicencaReconhecida === "sim" && (
              <FieldNumber label="Licença reconhecida — meses" value={form.licencaMeses} onChange={(e) => setField("licencaMeses", e.target.value)} />
            )}

            <div>
              <label>Possui períodos não computáveis?</label>
              <select value={form.possuiPeriodosNaoComputaveis} onChange={(e) => setField("possuiPeriodosNaoComputaveis", e.target.value)}>
                <option value="nao">Não</option>
                <option value="sim">Sim</option>
              </select>
            </div>

            {form.possuiPeriodosNaoComputaveis === "sim" && (
              <>
                <FieldNumber label="Meses não computáveis no total" value={form.naoComputavelTotalMeses} onChange={(e) => setField("naoComputavelTotalMeses", e.target.value)} />
                <FieldNumber label="Meses não computáveis no militar" value={form.naoComputavelMilitarMeses} onChange={(e) => setField("naoComputavelMilitarMeses", e.target.value)} />
              </>
            )}

            <div>
              <label>Existe decisão judicial relevante?</label>
              <select value={form.existeDecisaoJudicial} onChange={(e) => setField("existeDecisaoJudicial", e.target.value)}>
                <option value="nao">Não</option>
                <option value="sim">Sim</option>
              </select>
            </div>

            <div>
              <label>Existe processo administrativo relevante?</label>
              <select value={form.existeProcessoAdministrativo} onChange={(e) => setField("existeProcessoAdministrativo", e.target.value)}>
                <option value="nao">Não</option>
                <option value="sim">Sim</option>
              </select>
            </div>

            <div>
              <label>Comparar com idade-limite?</label>
              <select value={form.compararIdadeLimite} onChange={(e) => setField("compararIdadeLimite", e.target.value)}>
                <option value="sim">Sim</option>
                <option value="nao">Não</option>
              </select>
            </div>
          </div>

          {errors.length > 0 && (
            <div className="alert danger">
              <strong>Revise os dados</strong>
              <ul>
                {errors.map((err) => (
                  <li key={err}>{err}</li>
                ))}
              </ul>
            </div>
          )}

          <div className="row" style={{ marginTop: 16 }}>
            <button className="primary" onClick={() => setSubmitted(true)}>Calcular</button>
            <button className="secondary" onClick={saveSimulation} disabled={!result}>Salvar simulação</button>
            <button className="secondary" onClick={() => result && generatePdf(form, result)} disabled={!result}>Gerar PDF</button>
            <button className="secondary" onClick={clearAll}>Limpar</button>
          </div>
        </section>

        <section className="grid" style={{ gap: 24 }}>
          <div className="card">
            <div className="inline-title">
              <div>
                <h2>Resultado</h2>
                <p className="muted">Regra aplicada, tempos e data estimada.</p>
              </div>
              {result && <ResultBadge confidence={result.confidence} />}
            </div>

            {!result ? (
              <p className="muted">Preencha os campos e clique em calcular.</p>
            ) : (
              <>
                <p><strong>Regra aplicada:</strong> {result.regraAplicada}</p>

                <div className="kpi-grid">
                  <div className="kpi"><div className="muted small">Tempo total em 31/12/2019</div><div><strong>{formatMonths(result.tempoTotal2019)}</strong></div></div>
                  <div className="kpi"><div className="muted small">Tempo militar em 31/12/2019</div><div><strong>{formatMonths(result.tempoMilitar2019)}</strong></div></div>
                  <div className="kpi"><div className="muted small">Faltante base em 31/12/2019</div><div><strong>{formatMonths(result.faltanteBase2019)}</strong></div></div>
                  <div className="kpi"><div className="muted small">Pedágio</div><div><strong>{formatMonths(result.pedagioMeses)}</strong></div></div>
                  <div className="kpi"><div className="muted small">Faltante atual (tempo total)</div><div><strong>{formatMonths(result.faltanteHojeMeses)}</strong></div></div>
                  <div className="kpi"><div className="muted small">Faltante atual (tempo militar)</div><div><strong>{formatMonths(result.faltanteMilitarHojeMeses)}</strong></div></div>
                </div>

                <hr className="separator" />

                <p className="muted small">Data estimada de elegibilidade</p>
                <p style={{ fontSize: 28, fontWeight: 700 }}>{formatDateBR(result.dataElegibilidade)}</p>

                {result.dataIdadeLimite && (
                  <>
                    <p className="muted small">Idade-limite estimada ({result.idadeLimiteAnos} anos)</p>
                    <p><strong>{formatDateBR(result.dataIdadeLimite)}</strong></p>
                  </>
                )}

                <div className="alert warn small">
                  <strong>Memória resumida</strong><br />
                  Versão normativa: {result.versaoNormativa}<br />
                  Última atualização parametrizada: {NORMATIVE_PARAMS.generatedAtLabel}
                </div>
              </>
            )}
          </div>

          {result && (
            <div className="card">
              <h2>Alertas jurídicos</h2>
              <div className="grid">
                {result.alerts.map((alert) => (
                  <div className="alert warn" key={alert}>{alert}</div>
                ))}
              </div>
            </div>
          )}
        </section>

        <section className="grid" style={{ gap: 24 }}>
          <div className="card">
            <h2>Memória detalhada do cálculo</h2>
            {!result ? (
              <p className="muted">A memória detalhada aparecerá após a simulação.</p>
            ) : (
              <div className="scroll">
                {result.memory.map((item, index) => (
                  <div className="memory-item" key={`${item.title}-${index}`}>
                    <div><strong>{index + 1}. {item.title}</strong></div>
                    <div className="muted small">{item.detail}</div>
                    {item.value && <div className="small"><strong>{item.value}</strong></div>}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="card">
            <h2>Simulações salvas</h2>
            {savedSimulations.length === 0 ? (
              <p className="muted">Nenhuma simulação salva ainda.</p>
            ) : (
              <div className="scroll">
                {savedSimulations.map((item) => {
                  const savedResult = deserializeSavedSimulation(item);
                  return (
                    <div className="saved-item" key={item.id}>
                      <div><strong>{item.form.nomeSimulacao || "Simulação sem nome"}</strong></div>
                      <div className="muted small">{new Date(item.createdAt).toLocaleString("pt-BR")}</div>
                      <div className="small">{savedResult.regraAplicada}</div>
                      <div className="small"><strong>{formatDateBR(savedResult.dataElegibilidade)}</strong></div>
                      <div style={{ marginTop: 8 }}>
                        <button className="secondary" style={{ width: "100%" }} onClick={() => loadSimulation(item)}>
                          Carregar
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      </div>
            <div className="footer-note">
          Identidade visual inspirada em padrão institucional. O círculo “BMRS” é um marcador gráfico provisório:
          substitua por arte oficial própria, caso deseje usar brasão institucional no projeto publicado.
        </div>
      </div>
    </main>
  );
}

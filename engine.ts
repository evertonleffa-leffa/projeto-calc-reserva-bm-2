import { NORMATIVE_PARAMS } from "@/lib/reserva/params";
import type { CalculationResult, Confidence, FormState } from "@/lib/reserva/types";

export function toNumber(value: string, fallback = 0) {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

export function monthsFromYearsAndMonths(years: number, months: number) {
  return years * 12 + months;
}

export function formatMonths(totalMonths: number) {
  const safe = Math.max(0, Math.round(totalMonths));
  const years = Math.floor(safe / 12);
  const months = safe % 12;
  return `${years} ano(s) e ${months} mes(es)`;
}

export function formatDateBR(date: Date | null) {
  if (!date) return "Não foi possível estimar";
  return new Intl.DateTimeFormat("pt-BR").format(date);
}

export function addMonthsToDate(dateString: string, monthsToAdd: number) {
  if (!dateString) return null;
  const date = new Date(dateString + "T00:00:00");
  if (Number.isNaN(date.getTime())) return null;
  const next = new Date(date);
  next.setMonth(next.getMonth() + Math.max(0, Math.round(monthsToAdd)));
  return next;
}

export function addYearsToDate(dateString: string, yearsToAdd: number) {
  if (!dateString) return null;
  const date = new Date(dateString + "T00:00:00");
  if (Number.isNaN(date.getTime())) return null;
  const next = new Date(date);
  next.setFullYear(next.getFullYear() + yearsToAdd);
  return next;
}

export function maxDate(a: Date | null, b: Date | null) {
  if (!a) return b;
  if (!b) return a;
  return a > b ? a : b;
}

export function getAgeLimitByCategory(category: FormState["postoCategoria"]) {
  if (category === "coronel") return NORMATIVE_PARAMS.ageLimitYears.coronel;
  if (category === "oficial") return NORMATIVE_PARAMS.ageLimitYears.oficial;
  return NORMATIVE_PARAMS.ageLimitYears.praca;
}

export function calculateProgressiveMilitaryRequirementMonths() {
  // PONTO DE ATUALIZAÇÃO LEGISLATIVA:
  // A interpretação administrativa da progressividade pode mudar.
  // Centralize qualquer ajuste nesta função.
  const base = NORMATIVE_PARAMS.militaryBaseYears * 12;
  const maxIncrement = NORMATIVE_PARAMS.militaryIncrementMaxYears * 12;
  return base + maxIncrement;
}

export function validateForm(form: FormState) {
  const errors: string[] = [];

  if (!form.dataNascimento) errors.push("Informe a data de nascimento.");
  if (!form.dataIngresso) errors.push("Informe a data de ingresso.");
  if (form.tempoTotal2019Anos === "") errors.push("Informe o tempo total em 31/12/2019.");
  if (form.tempoMilitar2019Anos === "") errors.push("Informe o tempo militar em 31/12/2019.");

  const total2019 = monthsFromYearsAndMonths(
    toNumber(form.tempoTotal2019Anos),
    toNumber(form.tempoTotal2019Meses)
  );
  const militar2019 = monthsFromYearsAndMonths(
    toNumber(form.tempoMilitar2019Anos),
    toNumber(form.tempoMilitar2019Meses)
  );

  if (militar2019 > total2019) {
    errors.push("O tempo militar em 31/12/2019 não pode ser maior que o tempo total.");
  }

  const birth = form.dataNascimento ? new Date(form.dataNascimento + "T00:00:00") : null;
  const ingresso = form.dataIngresso ? new Date(form.dataIngresso + "T00:00:00") : null;

  if (birth && ingresso && ingresso <= birth) {
    errors.push("A data de ingresso deve ser posterior à data de nascimento.");
  }

  return errors;
}

export function applyBusinessRules(form: FormState): CalculationResult {
  const alerts: string[] = [];
  const memory: CalculationResult["memory"] = [];

  const oldRuleYears =
    form.sexo === "female"
      ? NORMATIVE_PARAMS.oldRuleRequirementYears.female
      : NORMATIVE_PARAMS.oldRuleRequirementYears.male;

  const oldRuleMonths = oldRuleYears * 12;

  const tempoTotal2019 = monthsFromYearsAndMonths(
    toNumber(form.tempoTotal2019Anos),
    toNumber(form.tempoTotal2019Meses)
  );
  const tempoMilitar2019 = monthsFromYearsAndMonths(
    toNumber(form.tempoMilitar2019Anos),
    toNumber(form.tempoMilitar2019Meses)
  );

  let tempoTotalAtual = tempoTotal2019;
  let tempoMilitarAtual = tempoMilitar2019;

  let averbacaoMesesAplicada = 0;
  let licencaMesesAplicada = 0;
  let naoComputavelTotalMesesAplicado = 0;
  let naoComputavelMilitarMesesAplicado = 0;

  memory.push({
    title: "Regra-base anterior",
    detail: `Requisito considerado para o caso conforme sexo informado: ${oldRuleYears} anos.`,
    value: formatMonths(oldRuleMonths),
  });

  memory.push({
    title: "Foto jurídica em 31/12/2019",
    detail: "Tempo informado pelo usuário para o marco temporal da transição.",
    value: `Total: ${formatMonths(tempoTotal2019)} | Militar: ${formatMonths(tempoMilitar2019)}`,
  });

  if (form.possuiAverbacaoReconhecida === "sim") {
    averbacaoMesesAplicada = monthsFromYearsAndMonths(
      toNumber(form.averbacaoTotalAnos),
      toNumber(form.averbacaoTotalMeses)
    );
    tempoTotalAtual += averbacaoMesesAplicada;

    memory.push({
      title: "Averbação reconhecida",
      detail: "A averbação foi somada ao tempo total.",
      value: formatMonths(averbacaoMesesAplicada),
    });

    if (form.averbacaoContaComoMilitar === "sim") {
      tempoMilitarAtual += averbacaoMesesAplicada;
      memory.push({
        title: "Reflexo da averbação no tempo militar",
        detail: "O usuário marcou que a averbação também conta como atividade militar.",
        value: formatMonths(averbacaoMesesAplicada),
      });
    } else {
      alerts.push("A averbação foi considerada apenas no tempo total, não no tempo militar.");
    }
  }

  if (form.possuiLicencaReconhecida === "sim") {
    // PONTO DE ATUALIZAÇÃO LEGISLATIVA:
    // Se a licença reconhecida passar a ter outro tratamento, altere este bloco.
    licencaMesesAplicada = toNumber(form.licencaMeses);
    tempoTotalAtual += licencaMesesAplicada;
    memory.push({
      title: "Licença reconhecida",
      detail: "Neste MVP, licença reconhecida é somada ao tempo total conforme parametrização atual.",
      value: formatMonths(licencaMesesAplicada),
    });
  }

  if (form.possuiPeriodosNaoComputaveis === "sim") {
    naoComputavelTotalMesesAplicado = toNumber(form.naoComputavelTotalMeses);
    naoComputavelMilitarMesesAplicado = toNumber(form.naoComputavelMilitarMeses);
    tempoTotalAtual -= naoComputavelTotalMesesAplicado;
    tempoMilitarAtual -= naoComputavelMilitarMesesAplicado;

    alerts.push("Foram abatidos períodos não computáveis conforme informado pelo usuário.");
    memory.push({
      title: "Períodos não computáveis",
      detail: "Os abatimentos foram aplicados conforme os campos preenchidos.",
      value: `Total: ${formatMonths(naoComputavelTotalMesesAplicado)} | Militar: ${formatMonths(
        naoComputavelMilitarMesesAplicado
      )}`,
    });
  }

  tempoTotalAtual = Math.max(0, tempoTotalAtual);
  tempoMilitarAtual = Math.max(0, tempoMilitarAtual);

  let confidence: Confidence = "seguro";

  if (form.possuiAverbacaoReconhecida === "sim" || form.possuiLicencaReconhecida === "sim") {
    confidence = "estimativo";
  }

  if (form.existeDecisaoJudicial === "sim" || form.existeProcessoAdministrativo === "sim") {
    confidence = "conferencia";
    alerts.push(
      "Há informação de decisão judicial ou processo administrativo relevante. O cálculo exige conferência específica."
    );
  }

  const result: CalculationResult = {
    versaoNormativa: NORMATIVE_PARAMS.version,
    regraAplicada: "",
    confidence,
    alerts,
    tempoTotal2019,
    tempoMilitar2019,
    tempoTotalAtual,
    tempoMilitarAtual,
    averbacaoMesesAplicada,
    licencaMesesAplicada,
    naoComputavelTotalMesesAplicado,
    naoComputavelMilitarMesesAplicado,
    faltanteBase2019: 0,
    pedagioMeses: 0,
    requisitoTotalTransicaoMeses: 0,
    requisitoMilitarMeses: 0,
    faltanteHojeMeses: 0,
    faltanteMilitarHojeMeses: 0,
    dataElegibilidade: null,
    dataIdadeLimite: null,
    idadeLimiteAnos: null,
    memory,
  };

  if (tempoTotal2019 >= oldRuleMonths) {
    result.regraAplicada = "Direito adquirido até 31/12/2019";
    result.dataElegibilidade = new Date(NORMATIVE_PARAMS.rightAcquiredCutoff + "T00:00:00");
    alerts.push("O sistema identificou, em tese, implementação dos requisitos até 31/12/2019.");

    memory.push({
      title: "Enquadramento final",
      detail: "O tempo total em 31/12/2019 atingiu o requisito da regra anterior.",
      value: `Necessário: ${formatMonths(oldRuleMonths)} | Apurado: ${formatMonths(tempoTotal2019)}`,
    });
  } else {
    result.regraAplicada = "Regra de transição";

    const faltanteBase2019 = Math.max(0, oldRuleMonths - tempoTotal2019);
    const pedagioMeses = Math.ceil(faltanteBase2019 * NORMATIVE_PARAMS.transitionPedagioRate);
    const requisitoTotalTransicao = oldRuleMonths + pedagioMeses;
    const requisitoMilitarMeses = calculateProgressiveMilitaryRequirementMonths();
    const faltanteHojeMeses = Math.max(0, requisitoTotalTransicao - tempoTotalAtual);
    const faltanteMilitarHojeMeses = Math.max(0, requisitoMilitarMeses - tempoMilitarAtual);

    result.faltanteBase2019 = faltanteBase2019;
    result.pedagioMeses = pedagioMeses;
    result.requisitoTotalTransicaoMeses = requisitoTotalTransicao;
    result.requisitoMilitarMeses = requisitoMilitarMeses;
    result.faltanteHojeMeses = faltanteHojeMeses;
    result.faltanteMilitarHojeMeses = faltanteMilitarHojeMeses;

    const todayIso = new Date().toISOString().slice(0, 10);
    const dataPorTempoTotal = addMonthsToDate(todayIso, faltanteHojeMeses);
    const dataPorTempoMilitar = addMonthsToDate(todayIso, faltanteMilitarHojeMeses);
    result.dataElegibilidade = maxDate(dataPorTempoTotal, dataPorTempoMilitar);

    memory.push({
      title: "Faltante em 31/12/2019",
      detail: "Base usada para o cálculo do pedágio.",
      value: formatMonths(faltanteBase2019),
    });
    memory.push({
      title: "Pedágio",
      detail: `Aplicado à razão de ${(NORMATIVE_PARAMS.transitionPedagioRate * 100).toFixed(0)}%.`,
      value: formatMonths(pedagioMeses),
    });
    memory.push({
      title: "Requisito total na transição",
      detail: "Requisito antigo somado ao pedágio.",
      value: formatMonths(requisitoTotalTransicao),
    });
    memory.push({
      title: "Requisito militar parametrizado",
      detail: "Regra progressiva aplicada conforme parametrização atual do motor.",
      value: formatMonths(requisitoMilitarMeses),
    });
    memory.push({
      title: "Faltante atual",
      detail: "Comparação entre o requisito da transição e os tempos consolidados no sistema.",
      value: `Total: ${formatMonths(faltanteHojeMeses)} | Militar: ${formatMonths(
        faltanteMilitarHojeMeses
      )}`,
    });

    alerts.push(
      "A regra de transição foi calculada de forma estimativa. Confirme com a orientação administrativa vigente."
    );
  }

  if (form.compararIdadeLimite === "sim") {
    const idadeLimite = getAgeLimitByCategory(form.postoCategoria);
    const dataIdadeLimite = addYearsToDate(form.dataNascimento, idadeLimite);
    result.idadeLimiteAnos = idadeLimite;
    result.dataIdadeLimite = dataIdadeLimite;

    memory.push({
      title: "Idade-limite",
      detail: `Categoria funcional informada: ${form.postoCategoria}.`,
      value: `${idadeLimite} anos | Data estimada: ${formatDateBR(dataIdadeLimite)}`,
    });

    if (dataIdadeLimite && result.dataElegibilidade && dataIdadeLimite < result.dataElegibilidade) {
      alerts.push("A idade-limite estimada pode ocorrer antes da data estimada da reserva a pedido.");
      if (result.confidence === "seguro") result.confidence = "estimativo";
    }
  }

  memory.push({
    title: "Resultado consolidado",
    detail: "Síntese final do enquadramento e da elegibilidade estimada.",
    value: `${result.regraAplicada} | Elegibilidade: ${formatDateBR(result.dataElegibilidade)}`,
  });

  alerts.push(NORMATIVE_PARAMS.disclaimer);
  return result;
}

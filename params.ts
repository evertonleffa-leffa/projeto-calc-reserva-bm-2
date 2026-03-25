export const NORMATIVE_PARAMS = {
  version: "2026.03",
  generatedAtLabel: "20/03/2026",
  rightAcquiredCutoff: "2019-12-31",
  oldRuleRequirementYears: {
    male: 30,
    female: 25,
  },
  transitionPedagioRate: 0.17,
  militaryBaseYears: 25,
  militaryIncrementMonthsPerYearFrom2022: 4,
  militaryIncrementMaxYears: 5,
  ageLimitYears: {
    praca: 60,
    oficial: 65,
    coronel: 67,
  },
  disclaimer:
    "Simulação orientativa. O resultado não substitui análise administrativa oficial nem parecer jurídico individual.",
};

// PONTO DE ATUALIZAÇÃO LEGISLATIVA:
// Atualize este objeto quando houver mudança de percentual, requisito,
// idade-limite, data de corte ou outra regra parametrizável.

export const STORAGE_KEYS = {
  draft: "reserva-pmrs-draft-v1",
  simulations: "reserva-pmrs-simulations-v1",
};

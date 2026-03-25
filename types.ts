export type Corporacao = "BM" | "CBMRS";
export type PostoCategoria = "praca" | "oficial" | "coronel";
export type Sexo = "male" | "female";
export type SimNao = "sim" | "nao";
export type Confidence = "seguro" | "estimativo" | "conferencia";

export type FormState = {
  corporacao: Corporacao;
  postoCategoria: PostoCategoria;
  sexo: Sexo;
  dataNascimento: string;
  dataIngresso: string;
  tempoTotal2019Anos: string;
  tempoTotal2019Meses: string;
  tempoMilitar2019Anos: string;
  tempoMilitar2019Meses: string;
  possuiAverbacaoReconhecida: SimNao;
  averbacaoTotalAnos: string;
  averbacaoTotalMeses: string;
  averbacaoContaComoMilitar: SimNao;
  possuiLicencaReconhecida: SimNao;
  licencaMeses: string;
  possuiPeriodosNaoComputaveis: SimNao;
  naoComputavelTotalMeses: string;
  naoComputavelMilitarMeses: string;
  existeDecisaoJudicial: SimNao;
  existeProcessoAdministrativo: SimNao;
  compararIdadeLimite: SimNao;
  nomeSimulacao: string;
};

export type CalculationMemoryItem = {
  title: string;
  detail: string;
  value?: string;
};

export type CalculationResult = {
  versaoNormativa: string;
  regraAplicada: string;
  confidence: Confidence;
  alerts: string[];
  tempoTotal2019: number;
  tempoMilitar2019: number;
  tempoTotalAtual: number;
  tempoMilitarAtual: number;
  averbacaoMesesAplicada: number;
  licencaMesesAplicada: number;
  naoComputavelTotalMesesAplicado: number;
  naoComputavelMilitarMesesAplicado: number;
  faltanteBase2019: number;
  pedagioMeses: number;
  requisitoTotalTransicaoMeses: number;
  requisitoMilitarMeses: number;
  faltanteHojeMeses: number;
  faltanteMilitarHojeMeses: number;
  dataElegibilidade: Date | null;
  dataIdadeLimite: Date | null;
  idadeLimiteAnos: number | null;
  memory: CalculationMemoryItem[];
};

export type SavedSimulation = {
  id: string;
  createdAt: string;
  form: FormState;
  result: Omit<CalculationResult, "dataElegibilidade" | "dataIdadeLimite"> & {
    dataElegibilidade: string | null;
    dataIdadeLimite: string | null;
  };
};

export const INITIAL_FORM: FormState = {
  corporacao: "BM",
  postoCategoria: "praca",
  sexo: "male",
  dataNascimento: "",
  dataIngresso: "",
  tempoTotal2019Anos: "",
  tempoTotal2019Meses: "0",
  tempoMilitar2019Anos: "",
  tempoMilitar2019Meses: "0",
  possuiAverbacaoReconhecida: "nao",
  averbacaoTotalAnos: "0",
  averbacaoTotalMeses: "0",
  averbacaoContaComoMilitar: "nao",
  possuiLicencaReconhecida: "nao",
  licencaMeses: "0",
  possuiPeriodosNaoComputaveis: "nao",
  naoComputavelTotalMeses: "0",
  naoComputavelMilitarMeses: "0",
  existeDecisaoJudicial: "nao",
  existeProcessoAdministrativo: "nao",
  compararIdadeLimite: "sim",
  nomeSimulacao: "",
};

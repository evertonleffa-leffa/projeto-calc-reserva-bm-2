# Reserva PM/RS - pronto para deploy na Vercel

Projeto em Next.js com:

- interface limpa;
- motor de cálculo separado da interface;
- memória detalhada de cálculo;
- geração de PDF;
- persistência local com `localStorage`;
- estrutura pronta para atualização legislativa.

## Estrutura

- `app/page.tsx` → interface da calculadora
- `app/layout.tsx` → layout base
- `app/globals.css` → estilos globais
- `lib/reserva/params.ts` → parâmetros normativos
- `lib/reserva/types.ts` → tipos TypeScript
- `lib/reserva/engine.ts` → regras de validação e cálculo

## Rodar localmente

```bash
npm install
npm run dev
```

Depois abra:

```bash
http://localhost:3000
```

## Deploy na Vercel — passo a passo objetivo

### Opção 1: pela interface da Vercel
1. Crie uma conta na Vercel.
2. Envie este projeto para um repositório no GitHub.
3. Na Vercel, clique em **Add New... > Project**.
4. Escolha o repositório.
5. A Vercel vai detectar automaticamente que é um projeto **Next.js**.
6. Clique em **Deploy**.
7. Ao final, a Vercel vai gerar um link público do app.

### Opção 2: pelo CLI da Vercel
No terminal, dentro da pasta do projeto:

```bash
npm install
npm i -g vercel
vercel
```

Na primeira execução:
- confirme login;
- confirme a pasta do projeto;
- aceite as configurações padrão detectadas.

Para publicar produção depois:

```bash
vercel --prod
```

## Configuração esperada na Vercel

- Framework Preset: **Next.js**
- Build Command: `next build`
- Output Directory: deixar em branco
- Install Command: `npm install`

## Onde atualizar a legislação

### 1. Parâmetros simples
Atualize `lib/reserva/params.ts` quando mudar:
- data de corte;
- percentual de pedágio;
- requisito por sexo;
- idade-limite;
- versão normativa.

### 2. Regra progressiva / transição
Atualize `calculateProgressiveMilitaryRequirementMonths()` em:
- `lib/reserva/engine.ts`

### 3. Tratamento de averbação e licença
Atualize os blocos correspondentes em:
- `applyBusinessRules()` em `lib/reserva/engine.ts`

## Observação

Esta base é um MVP funcional e não substitui revisão jurídica especializada.


## Visual institucional

Esta versão recebeu:
- cabeçalho institucional em azul e dourado;
- marca gráfica textual `BMRS` como placeholder;
- layout mais próximo de uma apresentação institucional.

Se quiser usar o brasão oficial, substitua o bloco visual em `app/page.tsx` e, de preferência,
utilize um arquivo de imagem autorizado por você.

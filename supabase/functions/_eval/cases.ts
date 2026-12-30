import type { EvalCase } from './compare.ts';

export const CASES: EvalCase[] = [
  // Frases reais, tiradas da app
  {
    text: '2 ovos',
    expected: [{ names: ['ovo'], grams: [90, 140], estimated: true, kcal: [120, 220] }],
  },
  {
    text: '2 ovos mexidos e uma torrada com manteiga',
    expected: [
      { names: ['ovo'], grams: [90, 150], estimated: true, kcal: [120, 220] },
      { names: ['torrada', 'pão torrado', 'pão'], grams: [20, 80], estimated: true, kcal: [220, 420] },
      { names: ['manteiga'], grams: [5, 20], estimated: true, kcal: [650, 780] },
    ],
  },
  {
    text: '2 ovos cozidos e uma torrada',
    expected: [
      { names: ['ovo cozido'], grams: [90, 140], estimated: true, kcal: [120, 220] },
      { names: ['torrada', 'pão torrado', 'pão'], grams: [20, 80], estimated: true, kcal: [220, 420] },
    ],
  },

  // Gramas ditas: têm de ser copiadas tal e qual
  {
    text: '150g de peito de frango grelhado com 200g de arroz',
    expected: [
      { names: ['frango'], grams: [150, 150], estimated: false, kcal: [100, 220] },
      { names: ['arroz'], grams: [200, 200], estimated: false, kcal: [100, 190] },
    ],
  },
  {
    text: '200g de salmão grelhado com brócolos',
    expected: [
      { names: ['salmão'], grams: [200, 200], estimated: false, kcal: [160, 320] },
      { names: ['brócolos'], grams: [80, 250], estimated: true, kcal: [15, 60] },
    ],
  },
  {
    text: 'um iogurte grego com 30g de granola',
    expected: [
      { names: ['iogurte'], grams: [100, 200], estimated: true, kcal: [35, 170] },
      { names: ['granola', 'muesli'], grams: [30, 30], estimated: false, kcal: [350, 520] },
    ],
  },
  {
    text: '40g de aveia com leite e uma banana',
    expected: [
      { names: ['aveia'], grams: [40, 40], estimated: false, kcal: [330, 420] },
      { names: ['leite'], grams: [100, 300], estimated: true, kcal: [30, 70] },
      { names: ['banana'], grams: [80, 150], estimated: true, kcal: [80, 120] },
    ],
  },
  {
    text: 'uma lata de atum com 150g de grão',
    expected: [
      { names: ['atum'], grams: [60, 160], estimated: true, kcal: [100, 220] },
      { names: ['grão'], grams: [150, 150], estimated: false, kcal: [100, 180] },
    ],
  },

  // Pratos: têm de ser decompostos
  {
    text: 'um bitoque',
    expected: [
      { names: ['bife', 'vaca'], grams: [100, 220], estimated: true, kcal: [110, 280] },
      { names: ['ovo'], grams: [45, 75], estimated: true, kcal: [120, 220] },
      { names: ['batata'], grams: [80, 250], estimated: true, kcal: [150, 350] },
      { names: ['arroz'], grams: [60, 200], estimated: true, kcal: [100, 190], optional: true },
      { names: ['alface', 'salada'], grams: [10, 100], estimated: true, kcal: [8, 100], optional: true },
    ],
  },
  {
    text: 'um prato de bacalhau à brás',
    expected: [
      { names: ['bacalhau'], grams: [80, 200], estimated: true, kcal: [70, 180] },
      { names: ['batata'], grams: [60, 200], estimated: true, kcal: [150, 560] },
      { names: ['ovo'], grams: [40, 130], estimated: true, kcal: [120, 220] },
      { names: ['cebola'], grams: [10, 80], estimated: true, kcal: [15, 150], optional: true },
      { names: ['azeite', 'óleo'], grams: [5, 30], estimated: true, kcal: [800, 910], optional: true },
      { names: ['azeitona'], grams: [5, 30], estimated: true, kcal: [80, 300], optional: true },
      { names: ['salsa'], grams: [1, 15], estimated: true, kcal: [15, 60], optional: true },
    ],
  },
  {
    text: 'um prato de massa com atum',
    expected: [
      { names: ['massa', 'esparguete'], grams: [150, 350], estimated: true, kcal: [90, 180] },
      { names: ['atum'], grams: [50, 160], estimated: true, kcal: [100, 220] },
      { names: ['azeite'], grams: [5, 20], estimated: true, kcal: [800, 910], optional: true },
    ],
  },
  {
    text: 'uma sandes de queijo e fiambre',
    expected: [
      { names: ['pão'], grams: [40, 120], estimated: true, kcal: [220, 420] },
      { names: ['queijo'], grams: [15, 60], estimated: true, kcal: [200, 420] },
      { names: ['fiambre'], grams: [15, 60], estimated: true, kcal: [80, 220] },
      { names: ['manteiga'], grams: [5, 15], estimated: true, kcal: [650, 780], optional: true },
    ],
  },

  // Unidades e medidas vagas
  {
    text: '2 costeletas de porco grelhadas com batata cozida',
    expected: [
      { names: ['costeleta'], grams: [150, 350], estimated: true, kcal: [180, 350] },
      { names: ['batata'], grams: [100, 300], estimated: true, kcal: [55, 100] },
    ],
  },
  {
    text: 'um bife de peru com salada de alface e tomate',
    expected: [
      { names: ['peru'], grams: [90, 200], estimated: true, kcal: [100, 190] },
      { names: ['alface'], grams: [20, 100], estimated: true, kcal: [8, 100] },
      { names: ['tomate'], grams: [30, 150], estimated: true, kcal: [12, 35] },
    ],
  },
  {
    text: 'uma banana',
    expected: [{ names: ['banana'], grams: [80, 150], estimated: true, kcal: [80, 120] }],
  },
  {
    text: 'uma maçã e um iogurte natural',
    expected: [
      { names: ['maçã'], grams: [120, 220], estimated: true, kcal: [45, 75] },
      { names: ['iogurte'], grams: [100, 200], estimated: true, kcal: [35, 170] },
    ],
  },
  {
    text: 'um café e um pastel de nata',
    expected: [
      { names: ['café'], grams: [25, 80], estimated: true, kcal: [0, 15] },
      { names: ['pastel de nata'], grams: [50, 90], estimated: true, kcal: [250, 380] },
    ],
  },
  {
    text: 'uma taça de cereais com leite',
    expected: [
      { names: ['cereais', 'flocos'], grams: [25, 80], estimated: true, kcal: [330, 420] },
      { names: ['leite'], grams: [100, 300], estimated: true, kcal: [30, 70] },
    ],
  },
  {
    text: 'um copo de leite e 4 bolachas maria',
    expected: [
      { names: ['leite'], grams: [150, 300], estimated: true, kcal: [30, 70] },
      { names: ['bolacha'], grams: [20, 40], estimated: true, kcal: [400, 500] },
    ],
  },
  {
    text: 'uma mão cheia de amêndoas',
    expected: [{ names: ['amêndoa'], grams: [20, 45], estimated: true, kcal: [560, 650] }],
  },

  // Escrita à pressa
  {
    text: 'comi 1 iogurte e dps um pao c queijo',
    expected: [
      { names: ['iogurte'], grams: [100, 200], estimated: true, kcal: [35, 170] },
      { names: ['pão'], grams: [40, 100], estimated: true, kcal: [220, 420] },
      { names: ['queijo'], grams: [15, 60], estimated: true, kcal: [200, 420] },
    ],
  },
];

import { interpretWithRetry } from '../supabase/functions/_shared/interpretWithRetry.ts';

const valid = JSON.stringify({
  items: [{ namePt: 'ovo cozido', nameEn: 'egg, whole, boiled', quantity: '2 ovos', grams: 100, estimated: true }],
});
const noItems = JSON.stringify({ items: [] });

function fakeGenerate(...answers: (string | Error)[]) {
  return jest.fn(async () => {
    const answer = answers.shift();
    if (answer instanceof Error) throw answer;
    return answer;
  });
}

describe('interpretWithRetry', () => {
  it('devolve logo a interpretação quando a 1.ª resposta é válida', async () => {
    const generate = fakeGenerate(valid);
    const result = await interpretWithRetry(generate);
    expect(result.items[0].namePt).toBe('ovo cozido');
    expect(generate).toHaveBeenCalledTimes(1);
  });

  it('tenta outra vez quando a 1.ª resposta não é JSON', async () => {
    const generate = fakeGenerate('isto não é json', valid);
    const result = await interpretWithRetry(generate);
    expect(result.items[0].namePt).toBe('ovo cozido');
    expect(generate).toHaveBeenCalledTimes(2);
  });

  it('tenta outra vez quando o pedido falha ou passa o tempo', async () => {
    const generate = fakeGenerate(new Error('The operation was aborted due to timeout'), valid);
    const result = await interpretWithRetry(generate);
    expect(result.items[0].namePt).toBe('ovo cozido');
    expect(generate).toHaveBeenCalledTimes(2);
  });

  it('desiste ao fim de 2 respostas inválidas e diz porquê', async () => {
    const generate = fakeGenerate(noItems, noItems, valid);
    await expect(interpretWithRetry(generate)).rejects.toThrow('Interpretação inválida: A resposta não tem itens.');
    expect(generate).toHaveBeenCalledTimes(2);
  });
});
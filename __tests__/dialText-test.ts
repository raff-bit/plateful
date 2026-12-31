import { dialText } from '../src/lib/dialText';

describe('dialText', () => {
  it('diz quanto falta, quanto fica e quanto passou', () => {
    expect(dialText('kcal', 1000, 2200, false)).toEqual({ value: 1200, label: 'kcal por comer' });
    expect(dialText('kcal', 1500, 2200, true)).toEqual({ value: 700, label: 'kcal ficam por comer' });
    expect(dialText('kcal', 2300, 2200, true)).toEqual({ value: 100, label: 'kcal acima do objetivo' });
    expect(dialText('protein', 130, 120, false)).toEqual({ value: 10, label: 'g de proteína a mais' });
  });

  it('arredonda o total antes de subtrair, para as contas baterem certo no ecrã', () => {
    expect(dialText('fat', 40.4, 70, false).value).toBe(30);
    expect(dialText('fat', 40.6, 70, false).value).toBe(29);
  });
});

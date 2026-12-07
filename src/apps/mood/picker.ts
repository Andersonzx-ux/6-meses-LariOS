/**
 * Sorteia mensagens sem repetir a mesma duas vezes seguidas e só repete uma
 * depois de ter mostrado todas ("saquinho embaralhado"). Fica só na memória.
 */
export interface Picker {
  next(): string;
}

export function createPicker(pool: readonly string[], random: () => number = Math.random): Picker {
  let bag: string[] = [];
  let last: string | null = null;

  const refill = (): void => {
    bag = [...pool];
    // Fisher-Yates
    for (let i = bag.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [bag[i], bag[j]] = [bag[j]!, bag[i]!];
    }
    // A primeira da nova rodada não pode ser igual à última da anterior.
    if (bag.length > 1 && bag[bag.length - 1] === last) {
      [bag[0], bag[bag.length - 1]] = [bag[bag.length - 1]!, bag[0]!];
    }
  };

  return {
    next() {
      if (pool.length === 0) return '';
      if (bag.length === 0) refill();
      const picked = bag.pop() ?? '';
      last = picked;
      return picked;
    },
  };
}

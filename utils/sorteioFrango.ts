// Sorteio do frango: sorteia a quantidade informada entre os presentes do dia, sem repetir ninguém.
// Função pura: não lê nem grava nada. Quem marca "recebeu frango" é a frequência.

// Embaralha uma cópia (Fisher-Yates) e pega os primeiros `quantidade`.
export function sortearFrango(presentes: string[], quantidade: number, aleatorio: () => number = Math.random): string[] {
  const copia = [...presentes];
  for (let i = copia.length - 1; i > 0; i--) {
    const j = Math.floor(aleatorio() * (i + 1));
    [copia[i], copia[j]] = [copia[j], copia[i]];
  }
  return copia.slice(0, Math.max(0, quantidade));
}

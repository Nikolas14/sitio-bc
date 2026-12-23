import type { ITransaction } from '@/types';

// Filtra as entradas pela busca (referência ou cupom). Busca vazia não filtra.
export function filtrarEntradas(entradas: ITransaction[], busca: string): ITransaction[] {
  const termo = busca.trim().toLowerCase();
  if (!termo) return entradas;

  return entradas.filter((t) =>
    t.customer_vendor?.toLowerCase().includes(termo) ||
    String(t.serial_number ?? '').includes(termo)
  );
}

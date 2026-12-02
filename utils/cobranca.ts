import { ITransaction } from '@/types';

// Mesma fórmula do resumo da cobrança: (bruto - desconto) + frete + imposto.
export const getNetTotal = (t: ITransaction) => {
  const gross = Number(t.total_price || 0);
  return gross - gross * ((t.discount_percent || 0) / 100) + (t.shipping_cost ?? 0) + (t.tax_amount ?? 0);
};

// Quanto falta receber: líquido - pago (nunca negativo).
export const getBalance = (t: ITransaction) => Math.max(0, getNetTotal(t) - Number(t.paid_amount || 0));

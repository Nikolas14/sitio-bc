'use client';

import { useState, useEffect, useMemo } from 'react';
import { supabase } from '@/api/supabase';
import * as htmlToImage from 'html-to-image';
import { ITransaction } from '@/types';
import { useCobranca } from './useCobranca';
import { useConfiguracoes } from '@/hooks/useConfiguracoes';
import { useAeroportos } from '@/hooks/useAeroportos';
import { taxaDoAeroporto } from '@/utils/aeroportos';

export function useCobrancaManager(id: string) {
  // Hook de busca de dados (Master-Detail)
  const { trans, items, loading, error, refresh } = useCobranca(id);
  const { config } = useConfiguracoes();
  const { aeroportos } = useAeroportos();
  const acrescimoFreteKg = config?.acrescimoFreteKg;
  const taxaAeroporto = taxaDoAeroporto(aeroportos, trans?.ESTOQUE_customer?.airport);

  const [shipping, setShipping] = useState(0);
  const [latamKg, setLatamKg] = useState(0);
  const [shippingRate, setShippingRate] = useState(0);
  const [tax, setTax] = useState(0);
  const [discount, setDiscount] = useState(0);
  const [newPayment, setNewPayment] = useState(0);
  const [isProcessing, setIsProcessing] = useState(false);

  // Sincroniza valores do banco com o estado local ao carregar
  useEffect(() => {
    if (trans) {
      setShipping(Number(trans.shipping_cost) || 0);
      setTax(Number(trans.tax_amount) || 0);
    }
  }, [trans]);

  // Enquanto a cobrança está pendente, a taxa por kg vem do cadastro do aeroporto do cliente. Trocar o valor à mão continua possível.
  useEffect(() => {
    if (trans?.status === 'PENDENTE' && taxaAeroporto !== null) setShippingRate(taxaAeroporto);
  }, [trans?.id, trans?.status, taxaAeroporto]);

  // Enquanto a cobrança está pendente, o kg começa com o peso total da nota, e o frete já sai calculado. Pode ser corrigido à mão.
  useEffect(() => {
    if (trans?.status === 'PENDENTE') setLatamKg(Number(trans.total_kg) || 0);
  }, [trans?.id, trans?.status]);

  useEffect(() => {
    // Só calcula depois que a configuração carregou; senão o frete sairia sem o acréscimo.
    if (trans?.status === 'PENDENTE' && acrescimoFreteKg !== undefined) {
      // Arredonda em 2 casas decimais para não gerar dízimas no frete
      setShipping(Math.round(Number(latamKg) * (Number(shippingRate) + acrescimoFreteKg) * 100) / 100);
    }
  }, [latamKg, shippingRate, trans?.status, acrescimoFreteKg]);

  // Trava de segurança: impede edição se o status não for PENDENTE ou ENVIADO
  const isLocked = useMemo(() => {
    if (!trans) return true;
    return ['ENVIADO', 'COBRADO', 'CONCLUIDO'].includes(trans.status);
  }, [trans]);

  // Cálculos financeiros centralizados
  // Base é o total_price gravado (mesmo valor do resumo e da listagem); a soma dos itens é só fallback
  const financial = useMemo(() => {
    if (!trans || !items) return { sub: 0, discountValue: 0, final: 0, paid: 0, remaining: 0 };

    const subItens = items.reduce((acc, item) => {
      const price = Number(item.unit_price ?? item.ESTOQUE_product?.price ?? 0);
      return acc + (Number(item.quant) * price);
    }, 0);

    const sub = trans.total_price != null ? Number(trans.total_price) : subItens;
    const discountValue = sub * (Number(trans.discount_percent || 0) / 100);
    const final = Math.round(((sub - discountValue) + Number(tax) + Number(shipping)) * 100) / 100;
    const paid = Number(trans.paid_amount || 0);

    return {
      sub,
      discountValue,
      final,
      paid,
      remaining: Math.max(0, final - paid)
    };
  }, [trans, items, tax, shipping]);

  useEffect(() => {
    setDiscount(financial.discountValue);
  }, [financial.discountValue]);

  // Atualiza status e taxas (Força refresh para travar a tela se necessário)
  const updateStatus = async (newStatus: ITransaction['status']) => {
    setIsProcessing(true);
    const { error: upError } = await supabase
      .from('ESTOQUE_transaction')
      .update({ 
        status: newStatus, 
        shipping_cost: shipping, 
        tax_amount: tax 
      })
      .eq('id', id);

    if (!upError) await refresh();
    setIsProcessing(false);
  };

  const registrarPagamento = async (): Promise<boolean> => {
    if (newPayment <= 0 || !trans) return false;
    setIsProcessing(true);

    const totalPago = Math.round(((Number(trans.paid_amount) || 0) + newPayment) * 100) / 100;
    const status = totalPago >= financial.final ? 'CONCLUIDO' : 'COBRADO';

    const { error: payError } = await supabase
      .from('ESTOQUE_transaction')
      .update({ paid_amount: totalPago, status })
      .eq('id', id);

    if (!payError) {
      setNewPayment(0);
      await refresh();
      setIsProcessing(false);
      return true;
    }
    setIsProcessing(false);
    return false;
  };

  // Geração de Imagem (Recebe o elemento HTML puro para evitar erro de RefObject)
  const gerarImagem = async (element: HTMLDivElement | null): Promise<boolean> => {
    if (!element || !trans) return false;

    try {
      setIsProcessing(true);
      const dataUrl = await htmlToImage.toPng(element, {
        backgroundColor: '#ffffff',
        pixelRatio: 3
      });

      const link = document.createElement('a');
      link.download = `RECIBO-${trans.customer_vendor}-${trans.serial_number || id.slice(0,5)}`.toUpperCase() + '.png';
      link.href = dataUrl;
      link.click();

      // Transição automática de status após gerar o recibo
      if (trans.status === 'ENVIADO') {
        await updateStatus('COBRADO');
      }
      return true;
    } catch {
      return false;
    } finally {
      setIsProcessing(false);
    }
  };

  return {
    trans,
    items,
    loading: loading || isProcessing,
    error,
    financial,
    isLocked,
    shipping,
    latamKg,
    setLatamKg,
    shippingRate,
    setShippingRate,
    discount,
    setShipping,
    tax,
    setTax,
    newPayment,
    setNewPayment,
    updateStatus,
    registrarPagamento,
    gerarImagem
  };
}

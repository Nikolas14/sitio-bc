import { useState, useEffect, useMemo } from 'react';
import { supabase } from '@/api/supabase';
import { IProduct } from '@/types';
import { useUsuario } from '@/hooks/useUsuario';

// Valor do filtro para produtos sem grupo (group vazio)
export const SEM_GRUPO = '__SEM_GRUPO__';

export function useProductManager() {
    const { podeExcluir } = useUsuario();
    const [products, setProducts] = useState<IProduct[]>([]);
    const [selectedId, setSelectedId] = useState<number | 'new' | null>(null);
    const [loading, setLoading] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const [groupFilter, setGroupFilter] = useState(''); // '' = todos os grupos
    const [error, setError] = useState<string | null>(null);

    const [formData, setFormData] = useState({
        id: '',
        name: '',
        type: '',
        price: '',
        weightAlt: '',
        group: '',
        onList: true,
        ativo: true
    });

    const fetchProducts = async () => {
        const { data, error } = await supabase
            .from('ESTOQUE_product')
            .select('*')
            .order('name', { ascending: true });

        if (data) setProducts(data as unknown as IProduct[]);
        if (error) setError(error.message);
    };

    useEffect(() => {
        if (!podeExcluir) return;
        supabase
            .from('ESTOQUE_product')
            .select('*')
            .order('name', { ascending: true })
            .then(({ data, error }) => {
                if (data) setProducts(data as unknown as IProduct[]);
                if (error) setError(error.message);
            });
    }, [podeExcluir]);

    const handleSelect = (prod: IProduct | 'new') => {
        if (prod === 'new') {
            setSelectedId('new');
            setFormData({ id: '', name: '', type: '', price: '', weightAlt: '', group: '', onList: true, ativo: true });
        } else {
            setSelectedId(prod.id);
            setFormData({
                id: prod.id.toString(),
                name: prod.name,
                type: prod.type || '',
                price: prod.price?.toString() || '',
                weightAlt: prod.weightAlt?.toString() || '',
                group: prod.group || '',
                onList: prod.onList ?? true,
                ativo: prod.ativo ?? true
            });
        }
    };

    const handleSave = async (e: React.FormEvent): Promise<boolean> => {
        e.preventDefault();
        setLoading(true);

        interface ProductPayload {
            name: string;
            type: string;
            price: number;
            weightAlt: number;
            group: string;
            onList: boolean;
            ativo: boolean;
            id?: number;
        }

        const payload: ProductPayload = {
            name: formData.name.toUpperCase().trim(),
            type: formData.type,
            price: parseFloat(formData.price) || 0,
            weightAlt: parseFloat(formData.weightAlt) || 0,
            group: formData.group.toUpperCase().trim(),
            onList: formData.onList,
            ativo: formData.ativo,
        };

        let error;
        if (selectedId === 'new') {
            if (formData.id) payload.id = parseInt(formData.id);
            const { error: insError } = await supabase.from('ESTOQUE_product').insert([payload]);
            error = insError;
        } else {
            const { error: updError } = await supabase.from('ESTOQUE_product').update(payload).eq('id', selectedId);
            error = updError;
        }

        if (error) {
            setError(error.message);
            setLoading(false);
            return false;
        } else {
            setError(null);
            await fetchProducts();
            setSelectedId(null);
        }
        setLoading(false);
        return true;
    };

    const handleDelete = async (): Promise<boolean> => {
        if (selectedId === 'new' || !selectedId) return false;
        if (confirm(`Excluir permanentemente o produto "${formData.name.toUpperCase()}"?`)) {
            setLoading(true);
            const { error } = await supabase.from('ESTOQUE_product').delete().eq('id', selectedId);
            if (error) {
                setError("Não é possível excluir: o produto já tem movimentações ou projeções. Desmarque 'Ativo' para tirá-lo das telas de estoque, conferência e relatórios.");
                setLoading(false);
                return false;
            }
            else {
                setError(null);
                await fetchProducts();
                setSelectedId(null);
            }
            setLoading(false);
            return true;
        }
        return false;
    };

    const groups = useMemo(() => {
        return Array.from(new Set(products.map(p => p.group).filter((g): g is string => !!g))).sort();
    }, [products]);

    const filteredProducts = useMemo(() => {
        return products.filter(p => {
            const matchBusca = p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                p.id.toString().includes(searchTerm);
            const matchGrupo = groupFilter === ''
                ? true
                : groupFilter === SEM_GRUPO
                    ? !p.group
                    : p.group === groupFilter;
            return matchBusca && matchGrupo;
        });
    }, [products, searchTerm, groupFilter]);

    return {
        podeExcluir,
        loading,
        error,
        searchTerm,
        setSearchTerm,
        groupFilter,
        setGroupFilter,
        groups,
        filteredProducts,
        selectedId,
        setSelectedId,
        formData,
        setFormData,
        handleSelect,
        handleSave,
        handleDelete
    };
}
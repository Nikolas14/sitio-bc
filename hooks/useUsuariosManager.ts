import { useEffect, useMemo, useState } from 'react';
import { TELAS } from '@/utils/telas';
import type { TelaChave, Usuario } from '@/types';

export interface FormUsuario {
    nome: string;
    login: string;
    senha: string;
    ativo: boolean;
    pode_excluir: boolean;
    telas: TelaChave[];
}

const formVazio: FormUsuario = {
    nome: '',
    login: '',
    senha: '',
    ativo: true,
    pode_excluir: false,
    telas: [],
};

async function lerErro(resposta: Response, padrao: string): Promise<string> {
    const dados = await resposta.json().catch(() => null);
    return (dados && typeof dados.erro === 'string') ? dados.erro : padrao;
}

export function useUsuariosManager() {
    const [usuarios, setUsuarios] = useState<Usuario[]>([]);
    const [selectedId, setSelectedId] = useState<string | 'new' | null>(null);
    const [form, setForm] = useState<FormUsuario>(formVazio);
    const [searchTerm, setSearchTerm] = useState('');
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const fetchUsuarios = async () => {
        setLoading(true);
        const resposta = await fetch('/api/usuarios');
        if (!resposta.ok) {
            setError(await lerErro(resposta, 'Erro ao carregar usuários.'));
        } else {
            setError(null);
            setUsuarios((await resposta.json()) as Usuario[]);
        }
        setLoading(false);
    };

    useEffect(() => {
        const timeoutId = window.setTimeout(() => {
            void fetchUsuarios();
        }, 0);

        return () => window.clearTimeout(timeoutId);
    }, []);

    const selecionar = (usuario: Usuario | 'new') => {
        if (usuario === 'new') {
            setSelectedId('new');
            setForm({ ...formVazio, telas: [] });
            return;
        }

        setSelectedId(usuario.id);
        setForm({
            nome: usuario.nome,
            login: usuario.login,
            senha: '',
            ativo: usuario.ativo,
            pode_excluir: usuario.pode_excluir,
            telas: usuario.telas,
        });
    };

    const toggleTela = (chave: TelaChave) => {
        setForm((atual) => ({
            ...atual,
            telas: atual.telas.includes(chave)
                ? atual.telas.filter((tela) => tela !== chave)
                : [...atual.telas, chave],
        }));
    };

    // Marca ou desmarca todas as telas de uma seção (ex.: Estoque).
    const toggleSecao = (secao: string, marcar: boolean) => {
        const chaves = TELAS.filter((tela) => tela.secao === secao).map((tela) => tela.chave);
        setForm((atual) => {
            const semSecao = atual.telas.filter((tela) => !chaves.includes(tela));
            return { ...atual, telas: marcar ? [...semSecao, ...chaves] : semSecao };
        });
    };

    const usuarioSelecionado = useMemo(
        () => usuarios.find((usuario) => usuario.id === selectedId) ?? null,
        [usuarios, selectedId],
    );

    // Retorna a mensagem de erro, ou null se deu certo.
    const salvar = async (): Promise<string | null> => {
        setLoading(true);
        const novo = selectedId === 'new';
        // O master só tem a senha editável: nada além disso vai no corpo.
        const corpo = novo
            ? { login: form.login, nome: form.nome, senha: form.senha, telas: form.telas, pode_excluir: form.pode_excluir }
            : usuarioSelecionado?.is_master
                ? { senha: form.senha }
                : {
                    nome: form.nome,
                    telas: form.telas,
                    pode_excluir: form.pode_excluir,
                    ativo: form.ativo,
                    ...(form.senha ? { senha: form.senha } : {}),
                };

        const resposta = await fetch(novo ? '/api/usuarios' : `/api/usuarios/${selectedId}`, {
            method: novo ? 'POST' : 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(corpo),
        });

        if (!resposta.ok) {
            setLoading(false);
            return lerErro(resposta, 'Não foi possível salvar.');
        }

        const salvo = (await resposta.json()) as Usuario;
        setSelectedId(salvo.id);
        setForm((atual) => ({ ...atual, senha: '' }));
        await fetchUsuarios();
        return null;
    };

    const filteredUsuarios = useMemo(() => {
        const termo = searchTerm.trim().toLowerCase();
        if (!termo) return usuarios;
        return usuarios.filter((usuario) =>
            usuario.nome.toLowerCase().includes(termo) || usuario.login.toLowerCase().includes(termo),
        );
    }, [usuarios, searchTerm]);

    return {
        usuarios,
        filteredUsuarios,
        usuarioSelecionado,
        selectedId,
        setSelectedId,
        form,
        setForm,
        searchTerm,
        setSearchTerm,
        loading,
        error,
        selecionar,
        toggleTela,
        toggleSecao,
        salvar,
    };
}

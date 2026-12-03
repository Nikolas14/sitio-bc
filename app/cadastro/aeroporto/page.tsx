'use client';

import { useMemo, useState } from 'react';
import HeaderInput from '@/components/HeaderInput/HeaderInput';
import { PageLayout, Sidebar, Main } from '@/components/PageLayout/PageLayout';
import ModalConfirmacao from '@/components/ModalConfirmacao/ModalConfirmacao';
import { useToast } from '@/components/Toast/Toast';
import { useAeroportos } from '@/hooks/useAeroportos';
import { useUsuario } from '@/hooks/useUsuario';
import { montarNomeAeroporto, separarNomeAeroporto, type Aeroporto } from '@/utils/aeroportos';
import { formatReais, parseValor } from '@/utils/diarias';
import styles from './page.module.css';

interface Rascunho {
    nome: string;
    codigo: string;
    taxa: string;
}

const RASCUNHO_VAZIO: Rascunho = { nome: '', codigo: '', taxa: '' };

const formatarNumero = (numero: number) => numero.toFixed(2).replace('.', ',');

const textoClientes = (quantidade: number) => `${quantidade} ${quantidade === 1 ? 'cliente' : 'clientes'}`;

export default function CadastroAeroportos() {
    const { aeroportos, contagens, loading, error, salvar, excluir } = useAeroportos();
    const toast = useToast();
    const [searchTerm, setSearchTerm] = useState('');
    // null = nada aberto; 'new' = cadastro novo; senão, id do aeroporto em edição
    const [selectedId, setSelectedId] = useState<string | 'new' | null>(null);
    const [nomeAnterior, setNomeAnterior] = useState<string | null>(null);
    const [rascunho, setRascunho] = useState<Rascunho>(RASCUNHO_VAZIO);
    const [confirmandoExclusao, setConfirmandoExclusao] = useState(false);
    const [salvando, setSalvando] = useState(false);
    const { podeExcluir } = useUsuario();

    const filtrados = useMemo(() => {
        const termo = searchTerm.trim().toLowerCase();
        return aeroportos.filter((aeroporto) => aeroporto.nome.toLowerCase().includes(termo));
    }, [aeroportos, searchTerm]);

    const abrir = (aeroporto: Aeroporto | 'new') => {
        if (aeroporto === 'new') {
            setSelectedId('new');
            setNomeAnterior(null);
            setRascunho(RASCUNHO_VAZIO);
            return;
        }
        const { nome, codigo } = separarNomeAeroporto(aeroporto.nome);
        setSelectedId(aeroporto.id);
        setNomeAnterior(aeroporto.nome);
        setRascunho({ nome, codigo, taxa: formatarNumero(aeroporto.taxa_kg) });
    };

    const atualizar = (campo: Partial<Rascunho>) => setRascunho((atual) => ({ ...atual, ...campo }));

    const requestSave = async (event: React.FormEvent) => {
        event.preventDefault();
        if (!podeExcluir) return;
        const nome = rascunho.nome.trim();
        const codigo = rascunho.codigo.trim();
        if (!nome) {
            toast.error('Informe o nome do aeroporto.');
            return;
        }
        if (!/^[A-Za-z]{3}$/.test(codigo)) {
            toast.error('O código tem 3 letras, como GRU.');
            return;
        }
        const taxa = parseValor(rascunho.taxa);
        if (typeof taxa !== 'number') {
            toast.error('Taxa por kg inválida.');
            return;
        }
        setSalvando(true);
        const erro = await salvar({ nome: montarNomeAeroporto(nome, codigo), taxa }, selectedId === 'new' ? null : selectedId, nomeAnterior);
        setSalvando(false);
        if (erro === null) {
            toast.success('Aeroporto salvo com sucesso!');
            setSelectedId(null);
        } else {
            toast.error(`Erro ao salvar aeroporto: ${erro}`);
        }
    };

    const confirmDelete = async () => {
        setConfirmandoExclusao(false);
        if (!selectedId || selectedId === 'new' || !nomeAnterior) return;
        setSalvando(true);
        const erro = await excluir(selectedId, nomeAnterior);
        setSalvando(false);
        if (erro === null) {
            toast.success('Aeroporto excluído.');
            setSelectedId(null);
        } else {
            toast.error(erro);
        }
    };

    const nomePreview = montarNomeAeroporto(rascunho.nome, rascunho.codigo);

    return (
        <PageLayout>
            <Sidebar>
                <div className={styles.sidebarTop}>
                    <HeaderInput
                        titulo="Aeroportos"
                        setValor={setSearchTerm}
                        valor={searchTerm}
                        labelDescricao="Pesquise por nome ou código:"
                        placeholder="Digite para buscar..."
                    />
                </div>

                <nav className={styles.customerList}>
                    {loading ? (
                        <p className={styles.listMessage}>Carregando aeroportos...</p>
                    ) : error ? (
                        <p className={styles.listMessage}>Erro: {error}</p>
                    ) : filtrados.length === 0 ? (
                        <p className={styles.listMessage}>Nenhum aeroporto encontrado.</p>
                    ) : filtrados.map((aeroporto) => (
                        <button
                            type="button"
                            key={aeroporto.id}
                            className={`${styles.customerItem} ${selectedId === aeroporto.id ? styles.active : ''}`}
                            onClick={() => abrir(aeroporto)}
                        >
                            <span className={styles.itemName}>{aeroporto.nome}</span>
                            <span className={styles.itemDetails}>
                                Taxa: {formatReais(aeroporto.taxa_kg)}/kg · {textoClientes(contagens[aeroporto.nome] ?? 0)}
                            </span>
                        </button>
                    ))}
                </nav>

                <div className={styles.sidebarBottom}>
                    {podeExcluir && (
                    <button type="button" className={styles.btnAdd} onClick={() => abrir('new')}>
                        + Novo Aeroporto
                    </button>
                    )}
                </div>
            </Sidebar>

            <Main className={styles.formArea}>
                {selectedId ? (
                    <form onSubmit={requestSave} className={styles.formCard}>
                        <div className={styles.formHeader}>
                            <div>
                                <span className={styles.eyebrow}>CADASTRO DE AEROPORTOS</span>
                                <h2>{selectedId === 'new' ? 'Novo aeroporto' : 'Editar aeroporto'}</h2>
                                <p>O nome aparece no dropdown do cadastro de clientes e define a taxa por kg na cobrança.</p>
                            </div>
                            <div className={styles.headerCanto}>
                                {selectedId !== 'new' && nomeAnterior && (
                                    <span className={styles.contagem}>{textoClientes(contagens[nomeAnterior] ?? 0)}</span>
                                )}
                                <button type="button" className={styles.closeButton} onClick={() => setSelectedId(null)} aria-label="Fechar">×</button>
                            </div>
                        </div>

                        {/* Sem permissão, os campos ficam só para leitura (fieldset desabilitado). */}
                        <fieldset disabled={!podeExcluir} style={{ display: 'contents', border: 0, padding: 0, margin: 0, minWidth: 0 }}>
                        <div className={styles.formGrid}>
                            <div>
                                <label className={styles.label} htmlFor="aeroporto-nome">NOME</label>
                                <input
                                    id="aeroporto-nome"
                                    className={styles.input}
                                    value={rascunho.nome}
                                    onChange={(event) => atualizar({ nome: event.target.value })}
                                    placeholder="Ex.: GUARULHOS"
                                    required
                                />
                            </div>
                            <div>
                                <label className={styles.label} htmlFor="aeroporto-codigo">CÓDIGO</label>
                                <input
                                    id="aeroporto-codigo"
                                    className={styles.input}
                                    value={rascunho.codigo}
                                    onChange={(event) => atualizar({ codigo: event.target.value.slice(0, 3) })}
                                    placeholder="Ex.: GRU"
                                    required
                                />
                            </div>
                            <div>
                                <label className={styles.label} htmlFor="aeroporto-taxa">TAXA POR KG (R$)</label>
                                <input
                                    id="aeroporto-taxa"
                                    className={styles.input}
                                    inputMode="decimal"
                                    value={rascunho.taxa}
                                    onChange={(event) => atualizar({ taxa: event.target.value })}
                                    placeholder="Ex.: 4,43"
                                />
                            </div>
                            <p className={`${styles.full} ${styles.preview}`}>
                                Nome no cadastro de clientes: <strong>{nomePreview}</strong>
                            </p>
                        </div>
                        </fieldset>

                        <div className={styles.formActions}>
                            {selectedId !== 'new' && podeExcluir && (
                                <button type="button" className={styles.btnDelete} onClick={() => setConfirmandoExclusao(true)} disabled={salvando}>
                                    Excluir aeroporto
                                </button>
                            )}
                            <div className={styles.rightActions}>
                                <button type="button" className={styles.btnCancel} onClick={() => setSelectedId(null)}>{podeExcluir ? 'Cancelar' : 'Fechar'}</button>
                                {podeExcluir && (
                                    <button type="submit" className={styles.btnSave} disabled={salvando}>
                                        {salvando ? 'Salvando...' : 'Salvar aeroporto'}
                                    </button>
                                )}
                            </div>
                        </div>
                    </form>
                ) : (
                    <div className={styles.emptyState}>
                        <div className={styles.emptyIcon}>✈</div>
                        <h2>Cadastro de aeroportos</h2>
                        <p>Selecione um aeroporto na lista ou cadastre um novo.</p>
                        {podeExcluir && <button type="button" className={styles.btnSave} onClick={() => abrir('new')}>Novo aeroporto</button>}
                    </div>
                )}
            </Main>

            <ModalConfirmacao
                isOpen={confirmandoExclusao}
                onClose={() => setConfirmandoExclusao(false)}
                onConfirm={confirmDelete}
                titulo="Tem certeza?"
                mensagem={`O aeroporto ${nomeAnterior ?? ''} será excluído. Essa ação não pode ser desfeita.`}
                loading={salvando}
            />
        </PageLayout>
    );
}

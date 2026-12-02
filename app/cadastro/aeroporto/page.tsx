'use client';

import { useMemo, useState } from 'react';
import HeaderInput from '@/components/HeaderInput/HeaderInput';
import { PageLayout, Sidebar, Main } from '@/components/PageLayout/PageLayout';
import AdminPasswordModal from '@/components/AdminPasswordModal/AdminPasswordModal';
import { useToast } from '@/components/Toast/Toast';
import { useAeroportos, type DadosAeroporto } from '@/hooks/useAeroportos';
import { verifyAdminPassword } from '@/utils/adminAuth';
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
    const [pendente, setPendente] = useState<DadosAeroporto | null>(null);
    const [pendingAction, setPendingAction] = useState<'save' | 'delete' | null>(null);
    const [password, setPassword] = useState('');
    const [showModal, setShowModal] = useState(false);
    const [salvando, setSalvando] = useState(false);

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

    // Valida antes de pedir a senha, para não incomodar o admin com um cadastro que seria recusado.
    const requestSave = (event: React.FormEvent) => {
        event.preventDefault();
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
        setPendente({ nome: montarNomeAeroporto(nome, codigo), taxa });
        setPendingAction('save');
        setShowModal(true);
    };

    const requestDelete = () => {
        setPendingAction('delete');
        setShowModal(true);
    };

    const cancelModal = () => {
        setShowModal(false);
        setPassword('');
        setPendingAction(null);
    };

    const confirmModal = async () => {
        const ok = await verifyAdminPassword(password);
        if (!ok) {
            toast.error('Senha de administrador incorreta!');
            return;
        }
        setShowModal(false);
        setPassword('');

        if (pendingAction === 'save' && pendente) {
            setSalvando(true);
            const erro = await salvar(pendente, selectedId === 'new' ? null : selectedId, nomeAnterior);
            setSalvando(false);
            if (erro === null) {
                toast.success('Aeroporto salvo com sucesso!');
                setSelectedId(null);
            } else {
                toast.error(`Erro ao salvar aeroporto: ${erro}`);
            }
        } else if (pendingAction === 'delete' && selectedId && selectedId !== 'new' && nomeAnterior) {
            setSalvando(true);
            const erro = await excluir(selectedId, nomeAnterior);
            setSalvando(false);
            if (erro === null) {
                toast.success('Aeroporto excluído.');
                setSelectedId(null);
            } else {
                toast.error(erro);
            }
        }
        setPendingAction(null);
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
                    <button type="button" className={styles.btnAdd} onClick={() => abrir('new')}>
                        + Novo Aeroporto
                    </button>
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

                        <div className={styles.formActions}>
                            {selectedId !== 'new' && (
                                <button type="button" className={styles.btnDelete} onClick={requestDelete} disabled={salvando}>
                                    Excluir aeroporto
                                </button>
                            )}
                            <div className={styles.rightActions}>
                                <button type="button" className={styles.btnCancel} onClick={() => setSelectedId(null)}>Cancelar</button>
                                <button type="submit" className={styles.btnSave} disabled={salvando}>
                                    {salvando ? 'Salvando...' : 'Salvar aeroporto'}
                                </button>
                            </div>
                        </div>
                    </form>
                ) : (
                    <div className={styles.emptyState}>
                        <div className={styles.emptyIcon}>✈</div>
                        <h2>Cadastro de aeroportos</h2>
                        <p>Selecione um aeroporto na lista ou cadastre um novo.</p>
                        <button type="button" className={styles.btnSave} onClick={() => abrir('new')}>Novo aeroporto</button>
                    </div>
                )}
            </Main>

            {showModal && (
                <AdminPasswordModal
                    password={password}
                    setPassword={setPassword}
                    subtitle={pendingAction === 'delete' ? 'Confirme a senha para excluir o aeroporto' : 'Confirme a senha para salvar o aeroporto'}
                    onConfirm={confirmModal}
                    onCancel={cancelModal}
                />
            )}
        </PageLayout>
    );
}

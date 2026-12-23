'use client';

import { useRouter } from 'next/navigation';
import styles from './page.module.css';
import HeaderInput from '@/components/HeaderInput/HeaderInput';
import { useProductManager, SEM_GRUPO } from '@/hooks/useProductManager';
import { PageLayout, Sidebar, Main } from '@/components/PageLayout/PageLayout';
import { useToast } from '@/components/Toast/Toast';

export default function GerenciadorProdutos() {
    const router = useRouter();
    const toast = useToast();
    const {
        podeExcluir,
        loading, error, searchTerm, setSearchTerm, filteredProducts,
        groupFilter, setGroupFilter, groups,
        selectedId, setSelectedId, formData, setFormData,
        handleSelect, handleSave, handleDelete
    } = useProductManager();

    const onSave = async (e: React.FormEvent) => {
        const ok = await handleSave(e);
        if (ok) toast.success('Produto salvo com sucesso!');
        else toast.error(`Erro ao salvar: ${error ?? 'tente novamente.'}`);
    };

    const onDelete = async () => {
        const ok = await handleDelete();
        if (ok) toast.success('Produto excluído.');
        else toast.error(`Erro ao excluir: ${error ?? 'produto pode estar vinculado a movimentações.'}`);    };

    if (!podeExcluir) {
        return (
            <div className={styles.emptyState}>
                <p>Seu usuário não pode cadastrar nem editar produtos. Fale com o administrador.</p>
                <button type="button" className={styles.btnCancel} onClick={() => router.back()}>Voltar</button>
            </div>
        );
    }

    return (
        <PageLayout>
            <Sidebar>
                <div className={styles.sidebarTop}>
                    <HeaderInput
                        titulo='Produtos'
                        setValor={setSearchTerm}
                        valor={searchTerm}
                        labelDescricao='Pesquise um produto:'
                        placeholder='Digite um Id ou nome.'
                    />
                    <select
                        className={`${styles.select} ${styles.groupFilter}`}
                        value={groupFilter}
                        onChange={(e) => setGroupFilter(e.target.value)}
                        aria-label='Filtrar por grupo'
                    >
                        <option value="">Todos os grupos</option>
                        <option value={SEM_GRUPO}>Sem grupo</option>
                        {groups.map(g => (
                            <option key={g} value={g}>{g}</option>
                        ))}
                    </select>
                </div>

                <nav className={styles.productList}>
                    {filteredProducts.map(p => (
                        <div
                            key={p.id}
                            className={`${styles.productItem} ${selectedId === p.id ? styles.active : ''}`}
                            onClick={() => handleSelect(p)}
                        >
                            <div className={styles.itemHeader}>
                                <span className={styles.itemType}>{p.type || 'S/ CAT'}</span>
                                <span className={styles.itemId}>#{p.id}</span>
                            </div>
                            <span className={styles.itemName}>
                                {p.name}
                                {p.ativo === false && <span className={styles.badgeInativo}>INATIVO</span>}
                            </span>
                        </div>
                    ))}
                </nav>

                <div className={styles.sidebarBottom}>
                    <button className={styles.btnAdd} onClick={() => handleSelect('new')}>
                        + Novo Produto
                    </button>
                </div>
            </Sidebar>

            <Main className={styles.formArea}>
                {selectedId ? (
                    <form onSubmit={onSave} className={styles.formCard}>
                        <div className={styles.formHeader}>
                            <h2>{selectedId === 'new' ? 'Novo Cadastro' : 'Editar Produto'}</h2>
                            <p>{selectedId === 'new' ? 'Preencha os campos para criar o item.' : `Editando ID #${selectedId}`}</p>
                        </div>

                        <div className={styles.formGrid}>
                            <div className={`${styles.idField} ${selectedId !== 'new' ? styles.locked : ''}`}>
                                <label className={styles.label}>ID DO PRODUTO (MANUAL)</label>
                                <input
                                    type="number"
                                    value={formData.id}
                                    onChange={(e) => setFormData({ ...formData, id: e.target.value })}
                                    disabled={selectedId !== 'new'}
                                    className={styles.input}
                                    placeholder="Vazio para automático"
                                />
                                {selectedId !== 'new' && <small>O ID não pode ser editado.</small>}
                            </div>

                            <div className={styles.checks}>
                                <label>
                                    <input type="checkbox" checked={formData.onList} onChange={(e) => setFormData({ ...formData, onList: e.target.checked })} />
                                    Na lista de venda
                                </label>
                                <label>
                                    <input type="checkbox" checked={formData.ativo} onChange={(e) => setFormData({ ...formData, ativo: e.target.checked })} />
                                    Ativo (aparece em estoque, conferência e relatórios)
                                </label>
                            </div>

                            <div className={styles.full}>
                                <label className={styles.label}>NOME DO PRODUTO</label>
                                <input required className={styles.input} value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} />
                            </div>

                            <div>
                                <label className={styles.label}>CATEGORIA</label>
                                <select required className={styles.select} value={formData.type} onChange={(e) => setFormData({ ...formData, type: e.target.value })}>
                                    <option value="">Selecione...</option>
                                    <option value="FRANGO">FRANGO</option>
                                    <option value="CARNE">CARNE</option>
                                    <option value="ESPECIAL">ESPECIAL</option>
                                    <option value="EMBUTIDOS">EMBUTIDOS</option>
                                    <option value="EXTRA">EXTRA</option>
                                    <option value="INTERNO">INTERNO</option>
                                    <option value="ISOPOR">ISOPOR</option>
                                    <option value="PEIXE">PEIXE</option>
                                    <option value="SORVETE">SORVETE</option>
                                </select>
                            </div>

                            <div>
                                <label className={styles.label}>PREÇO (R$)</label>
                                <input type="number" step="0.01" className={styles.input} value={formData.price} onChange={(e) => setFormData({ ...formData, price: e.target.value })} />
                            </div>

                            <div>
                                <label className={styles.label}>GRUPO</label>
                                <input className={styles.input} placeholder="Vazio = sem grupo" value={formData.group} onChange={(e) => setFormData({ ...formData, group: e.target.value })} />
                            </div>

                            <div>
                                <label className={styles.label}>PESO MÉDIO / REF (KG)</label>
                                <input type="number" step="0.001" className={styles.input} value={formData.weightAlt} onChange={(e) => setFormData({ ...formData, weightAlt: e.target.value })} />
                            </div>
                        </div>

                        <div className={styles.formActions}>
                            {selectedId !== 'new' && (
                                <button type="button" className={styles.btnDelete} onClick={onDelete} disabled={loading}>
                                    Excluir Produto
                                </button>
                            )}

                            <div className={styles.rightActions}>
                                <button type="button" className={styles.btnCancel} onClick={() => setSelectedId(null)}>Cancelar</button>
                                <button type="submit" className={styles.btnSave} disabled={loading}>
                                    {loading ? 'Salvando...' : 'Salvar Alterações'}
                                </button>
                            </div>
                        </div>
                    </form>
                ) : (
                    <div className={styles.emptyState}>
                        <div className={styles.emptyIcon}>📦</div>
                        <p>Selecione um produto na lista lateral para gerenciar.</p>
                    </div>
                )}
            </Main>
        </PageLayout>
    );
}
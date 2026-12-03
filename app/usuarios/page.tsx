'use client';

import HeaderInput from '@/components/HeaderInput/HeaderInput';
import { PageLayout, Sidebar, Main } from '@/components/PageLayout/PageLayout';
import { useToast } from '@/components/Toast/Toast';
import { useUsuariosManager } from '@/hooks/useUsuariosManager';
import { TELAS } from '@/utils/telas';
import styles from './page.module.css';

// Seções na ordem de TELAS (que segue a página inicial).
const SECOES = Array.from(new Set(TELAS.map((tela) => tela.secao)));

export default function GerenciadorUsuarios() {
    const manager = useUsuariosManager();
    const toast = useToast();
    const { form, setForm, usuarioSelecionado } = manager;

    const isNew = manager.selectedId === 'new';
    const isMaster = Boolean(usuarioSelecionado?.is_master);
    const mostrarFicha = manager.selectedId !== null;

    const salvar = async (e: React.FormEvent) => {
        e.preventDefault();
        const erro = await manager.salvar();
        if (erro === null) {
            toast.success(isNew ? 'Usuário criado.' : 'Usuário salvo.');
        } else {
            toast.error(erro);
        }
    };

    const cancelar = () => {
        if (isNew) {
            manager.setSelectedId(null);
            return;
        }
        if (usuarioSelecionado) manager.selecionar(usuarioSelecionado);
    };

    return (
        <PageLayout>
            <Sidebar>
                <div className={styles.sidebarTop}>
                    <HeaderInput
                        titulo="Usuários"
                        setValor={manager.setSearchTerm}
                        valor={manager.searchTerm}
                        labelDescricao="Pesquise por nome ou login:"
                        placeholder="Digite para buscar..."
                    />
                </div>

                <nav className={styles.lista}>
                    {manager.loading && manager.usuarios.length === 0 ? (
                        <p className={styles.listMessage}>Carregando usuários...</p>
                    ) : manager.error ? (
                        <p className={styles.listMessage}>{manager.error}</p>
                    ) : manager.filteredUsuarios.length === 0 ? (
                        <p className={styles.listMessage}>Nenhum usuário encontrado.</p>
                    ) : manager.filteredUsuarios.map((usuario) => (
                        <button
                            type="button"
                            key={usuario.id}
                            className={`${styles.itemLista} ${manager.selectedId === usuario.id ? styles.ativo : ''}`}
                            onClick={() => manager.selecionar(usuario)}
                        >
                            <span className={styles.itemNome}>
                                {usuario.nome}
                                {usuario.is_master && <span className={styles.etiqueta}>Master</span>}
                                {!usuario.ativo && <span className={styles.etiquetaInativa}>Inativo</span>}
                            </span>
                            <span className={styles.itemDetalhe}>{usuario.login}</span>
                        </button>
                    ))}
                </nav>

                <div className={styles.sidebarBottom}>
                    <button type="button" className={styles.btnNovo} onClick={() => manager.selecionar('new')}>
                        + Novo usuário
                    </button>
                </div>
            </Sidebar>

            <Main className={styles.areaFicha}>
                {mostrarFicha ? (
                    <form onSubmit={salvar} className={styles.card}>
                        <div className={styles.cabecalho}>
                            <div>
                                <span className={styles.eyebrow}>USUÁRIOS E PERMISSÕES</span>
                                <h2>{isNew ? 'Novo usuário' : form.nome || 'Usuário'}</h2>
                                <p>
                                    {isMaster
                                        ? 'Master: as permissões são fixas. Aqui você só pode trocar a senha.'
                                        : isNew
                                            ? 'Defina o login, a senha e as telas que ele pode usar.'
                                            : 'Altere o nome, as telas e as permissões. Senha em branco mantém a atual.'}
                                </p>
                            </div>
                            <button type="button" className={styles.fechar} onClick={() => manager.setSelectedId(null)} aria-label="Fechar">×</button>
                        </div>

                        {isMaster ? (
                            <div className={styles.grid}>
                                <div className={styles.full}>
                                    <label className={styles.rotulo} htmlFor="senha">Nova senha</label>
                                    <input
                                        id="senha"
                                        type="password"
                                        className={styles.input}
                                        value={form.senha}
                                        onChange={(e) => setForm({ ...form, senha: e.target.value })}
                                        placeholder="Deixe em branco para manter a atual"
                                        autoComplete="new-password"
                                    />
                                </div>
                            </div>
                        ) : (
                            <>
                                <div className={styles.grid}>
                                    <div className={styles.full}>
                                        <label className={styles.rotulo} htmlFor="nome">Nome</label>
                                        <input
                                            id="nome"
                                            className={styles.input}
                                            value={form.nome}
                                            onChange={(e) => setForm({ ...form, nome: e.target.value })}
                                            required
                                        />
                                    </div>

                                    <div>
                                        <label className={styles.rotulo} htmlFor="login">Login</label>
                                        {isNew ? (
                                            <input
                                                id="login"
                                                className={styles.input}
                                                value={form.login}
                                                onChange={(e) => setForm({ ...form, login: e.target.value })}
                                                autoCapitalize="none"
                                                spellCheck={false}
                                                placeholder="ex.: maria"
                                                required
                                            />
                                        ) : (
                                            <p className={styles.valor}>{form.login}</p>
                                        )}
                                    </div>

                                    <div>
                                        <label className={styles.rotulo} htmlFor="senha">{isNew ? 'Senha' : 'Nova senha'}</label>
                                        <input
                                            id="senha"
                                            type="password"
                                            className={styles.input}
                                            value={form.senha}
                                            onChange={(e) => setForm({ ...form, senha: e.target.value })}
                                            placeholder={isNew ? 'Mínimo de 6 caracteres' : 'Deixe em branco para manter a atual'}
                                            autoComplete="new-password"
                                            required={isNew}
                                        />
                                    </div>
                                </div>

                                <div className={styles.opcoes}>
                                    <label className={styles.opcao}>
                                        <input
                                            type="checkbox"
                                            checked={form.ativo}
                                            onChange={(e) => setForm({ ...form, ativo: e.target.checked })}
                                        />
                                        Ativo
                                    </label>
                                    <label className={styles.opcao}>
                                        <input
                                            type="checkbox"
                                            checked={form.pode_excluir}
                                            onChange={(e) => setForm({ ...form, pode_excluir: e.target.checked })}
                                        />
                                        Pode excluir/editar
                                    </label>
                                </div>

                                <div className={styles.telas}>
                                    <span className={styles.rotulo}>Telas liberadas</span>
                                    {SECOES.map((secao) => {
                                        const chaves = TELAS.filter((tela) => tela.secao === secao);
                                        const todas = chaves.every((tela) => form.telas.includes(tela.chave));
                                        return (
                                            <div key={secao} className={styles.secao}>
                                                <div className={styles.secaoCabecalho}>
                                                    <span className={styles.secaoTitulo}>{secao}</span>
                                                    <button
                                                        type="button"
                                                        className={styles.marcarTodas}
                                                        onClick={() => manager.toggleSecao(secao, !todas)}
                                                    >
                                                        {todas ? 'Desmarcar todas' : 'Marcar todas'}
                                                    </button>
                                                </div>
                                                <div className={styles.telasGrade}>
                                                    {chaves.map((tela) => (
                                                        <label key={tela.chave} className={styles.opcao}>
                                                            <input
                                                                type="checkbox"
                                                                checked={form.telas.includes(tela.chave)}
                                                                onChange={() => manager.toggleTela(tela.chave)}
                                                            />
                                                            {tela.titulo}
                                                        </label>
                                                    ))}
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            </>
                        )}

                        <div className={styles.acoes}>
                            <button type="button" className={styles.btnCancelar} onClick={cancelar}>Cancelar</button>
                            <button type="submit" className={styles.btnSalvar} disabled={manager.loading}>
                                {manager.loading ? 'Salvando...' : 'Salvar'}
                            </button>
                        </div>
                    </form>
                ) : (
                    <div className={styles.vazio}>
                        <h2>Usuários</h2>
                        <p>Selecione um usuário na lista ou cadastre um novo.</p>
                        <button type="button" className={styles.btnSalvar} onClick={() => manager.selecionar('new')}>
                            Novo usuário
                        </button>
                    </div>
                )}
            </Main>
        </PageLayout>
    );
}

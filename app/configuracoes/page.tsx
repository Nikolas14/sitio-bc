'use client';

import { useState, type KeyboardEvent } from 'react';
import HeaderPadrao from '@/components/HeaderPadrao/HeaderPadrao';
import { PageLayout, Sidebar, Main, PageHeader, PageState } from '@/components/PageLayout/PageLayout';
import { useToast } from '@/components/Toast/Toast';
import { useConfiguracoes } from '@/hooks/useConfiguracoes';
import { useUsuario } from '@/hooks/useUsuario';
import type { Configuracoes } from '@/utils/configuracoes';
import { parseValor } from '@/utils/diarias';
import styles from './page.module.css';

type Aba = 'sistema' | 'empresa';

const ABAS: { id: Aba; rotulo: string }[] = [
    { id: 'sistema', rotulo: 'Sistema' },
    { id: 'empresa', rotulo: 'Empresa' },
];

interface Rascunho {
    empresas: string[];
    bancos: string[];
    tiposEntrada: string[];
    dias: string;
    diariaFrango: string;
    diariaBoi: string;
    desconto: string;
    acrescimo: string;
    empresaNome: string;
    empresaCnpj: string;
    empresaCabecalho: string;
    empresaCidade: string;
}

const formatarNumero = (numero: number) => String(numero).replace('.', ',');

// Converte o que está nos campos em configurações. Devolve a mensagem de erro se algum campo estiver inválido.
function rascunhoParaConfig(rascunho: Rascunho): Configuracoes | string {
    if (!/^\d+$/.test(rascunho.dias.trim())) return 'Dias de "vence em breve" deve ser um número inteiro.';

    const diariaFrango = parseValor(rascunho.diariaFrango);
    if (typeof diariaFrango !== 'number') return 'Diária do frango inválida.';

    const diariaBoi = parseValor(rascunho.diariaBoi);
    if (typeof diariaBoi !== 'number') return 'Diária do boi inválida.';

    const desconto = parseValor(rascunho.desconto);
    if (typeof desconto !== 'number') return 'Desconto do frango inválido.';

    const acrescimo = parseValor(rascunho.acrescimo);
    if (typeof acrescimo !== 'number') return 'Acréscimo por kg inválido.';

    const nomeEmpresa = rascunho.empresaNome.trim();
    if (!nomeEmpresa) return 'Informe o nome da empresa.';

    const cnpj = rascunho.empresaCnpj.trim();
    if (!cnpj) return 'Informe o CNPJ da empresa.';

    return {
        empresas: rascunho.empresas,
        bancos: rascunho.bancos,
        tiposEntrada: rascunho.tiposEntrada,
        diasVenceEmBreve: Number(rascunho.dias.trim()),
        diariaFrango,
        diariaBoi,
        descontoFrango: desconto,
        acrescimoFreteKg: acrescimo,
        empresa: {
            nome: nomeEmpresa,
            cnpj,
            cabecalho: rascunho.empresaCabecalho.trim(),
            cidade: rascunho.empresaCidade.trim(),
        },
    };
}

interface EditorListaProps {
    titulo: string;
    placeholder: string;
    itens: string[];
    onChange: (itens: string[]) => void;
}

// Lista de textos com campo para adicionar e botão para remover. Nomes sempre em maiúsculas, sem repetir.
function EditorLista({ titulo, placeholder, itens, onChange }: EditorListaProps) {
    const [texto, setTexto] = useState('');

    const adicionar = () => {
        const nome = texto.trim().toUpperCase();
        if (!nome || itens.includes(nome)) return;
        onChange([...itens, nome]);
        setTexto('');
    };

    const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
        if (event.key === 'Enter') {
            event.preventDefault();
            adicionar();
        }
    };

    return (
        <div className={styles.campo}>
            <span className={styles.label}>{titulo.toUpperCase()}</span>
            <div className={styles.addRow}>
                <input
                    className={styles.input}
                    value={texto}
                    onChange={(event) => setTexto(event.target.value)}
                    onKeyDown={onKeyDown}
                    placeholder={placeholder}
                />
                <button type="button" className={styles.btnAdd} onClick={adicionar}>Adicionar</button>
            </div>
            {itens.length === 0 ? (
                <p className={styles.vazio}>Nenhum item cadastrado.</p>
            ) : (
                <ul className={styles.chipList}>
                    {itens.map((item) => (
                        <li key={item} className={styles.chip}>
                            <span>{item}</span>
                            <button
                                type="button"
                                className={styles.chipRemove}
                                onClick={() => onChange(itens.filter((atual) => atual !== item))}
                                aria-label={`Remover ${item}`}
                            >
                                ×
                            </button>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
}

// Só monta o formulário quando a configuração já carregou, então o rascunho começa com os valores do banco.
function FormConfiguracoes({ config, aba }: { config: Configuracoes; aba: Aba }) {
    const { salvar } = useConfiguracoes();
    const toast = useToast();
    const [rascunho, setRascunho] = useState<Rascunho>({
        empresas: config.empresas,
        bancos: config.bancos,
        tiposEntrada: config.tiposEntrada,
        dias: String(config.diasVenceEmBreve),
        diariaFrango: formatarNumero(config.diariaFrango),
        diariaBoi: formatarNumero(config.diariaBoi),
        desconto: formatarNumero(config.descontoFrango),
        acrescimo: formatarNumero(config.acrescimoFreteKg),
        empresaNome: config.empresa.nome,
        empresaCnpj: config.empresa.cnpj,
        empresaCabecalho: config.empresa.cabecalho,
        empresaCidade: config.empresa.cidade,
    });
    const [salvando, setSalvando] = useState(false);
    const { podeExcluir } = useUsuario();

    const atualizar = (campo: Partial<Rascunho>) => setRascunho((atual) => ({ ...atual, ...campo }));

    const requestSave = async (event: React.FormEvent) => {
        event.preventDefault();
        if (!podeExcluir) return;
        const novo = rascunhoParaConfig(rascunho);
        if (typeof novo === 'string') {
            toast.error(novo);
            return;
        }

        setSalvando(true);
        const erro = await salvar(novo);
        setSalvando(false);
        if (erro === null) {
            toast.success('Configurações salvas.');
        } else {
            toast.error(`Erro ao salvar configurações: ${erro}`);
        }
    };

    return (
        <>
            <form onSubmit={requestSave} className={styles.card}>
                {/* Sem permissão, os campos ficam só para leitura (fieldset desabilitado). */}
                <fieldset disabled={!podeExcluir} style={{ display: 'contents', border: 0, padding: 0, margin: 0, minWidth: 0 }}>
                {aba === 'sistema' ? (
                    <>
                        <section className={styles.secao}>
                            <h2>Entradas</h2>
                            <p>Tipos que aparecem no campo de tipo da tela de entrada. O tipo escolhido vai no nome da entrada, depois da referência.</p>
                            <EditorLista
                                titulo="Tipos de entrada"
                                placeholder="Ex: ABATE, COMPRA"
                                itens={rascunho.tiposEntrada}
                                onChange={(tiposEntrada) => atualizar({ tiposEntrada })}
                            />
                        </section>

                        <section className={styles.secao}>
                            <h2>Boletos</h2>
                            <p>Listas que aparecem nos campos de empresa e de banco do pagamento.</p>
                            <EditorLista
                                titulo="Empresas"
                                placeholder="Nome da empresa"
                                itens={rascunho.empresas}
                                onChange={(empresas) => atualizar({ empresas })}
                            />
                            <EditorLista
                                titulo="Bancos do pagamento"
                                placeholder="Nome do banco"
                                itens={rascunho.bancos}
                                onChange={(bancos) => atualizar({ bancos })}
                            />
                            <div className={styles.campo}>
                                <label className={styles.label} htmlFor="dias-vence-em-breve">DIAS PARA VENCE EM BREVE</label>
                                <input
                                    id="dias-vence-em-breve"
                                    className={styles.input}
                                    inputMode="numeric"
                                    value={rascunho.dias}
                                    onChange={(event) => atualizar({ dias: event.target.value })}
                                />
                                <p className={styles.dica}>Boleto que vence de hoje até esse número de dias aparece como &ldquo;Vence em breve&rdquo;.</p>
                            </div>
                        </section>

                        <section className={styles.secao}>
                            <h2>Funcionários</h2>
                            <div className={styles.campo}>
                                <label className={styles.label} htmlFor="diaria-frango">DIÁRIA DO FRANGO (R$)</label>
                                <input
                                    id="diaria-frango"
                                    className={styles.input}
                                    inputMode="decimal"
                                    value={rascunho.diariaFrango}
                                    onChange={(event) => atualizar({ diariaFrango: event.target.value })}
                                />
                                <p className={styles.dica}>Valor pago a quem está presente no abate de frango.</p>
                            </div>
                            <div className={styles.campo}>
                                <label className={styles.label} htmlFor="diaria-boi">DIÁRIA DO BOI (R$)</label>
                                <input
                                    id="diaria-boi"
                                    className={styles.input}
                                    inputMode="decimal"
                                    value={rascunho.diariaBoi}
                                    onChange={(event) => atualizar({ diariaBoi: event.target.value })}
                                />
                                <p className={styles.dica}>Valor pago a quem está presente no abate de boi.</p>
                            </div>
                            <div className={styles.campo}>
                                <label className={styles.label} htmlFor="desconto-frango">DESCONTO DE QUEM RECEBEU FRANGO (R$)</label>
                                <input
                                    id="desconto-frango"
                                    className={styles.input}
                                    inputMode="decimal"
                                    value={rascunho.desconto}
                                    onChange={(event) => atualizar({ desconto: event.target.value })}
                                />
                                <p className={styles.dica}>Descontado do total do dia de quem está presente e recebeu frango.</p>
                            </div>
                        </section>

                        <section className={styles.secao}>
                            <h2>Cobrança</h2>
                            <div className={styles.campo}>
                                <label className={styles.label} htmlFor="acrescimo-frete">ACRÉSCIMO POR KG NO FRETE (R$)</label>
                                <input
                                    id="acrescimo-frete"
                                    className={styles.input}
                                    inputMode="decimal"
                                    value={rascunho.acrescimo}
                                    onChange={(event) => atualizar({ acrescimo: event.target.value })}
                                />
                                <p className={styles.dica}>Frete = kg da LATAM × (taxa por kg + acréscimo).</p>
                            </div>
                        </section>
                    </>
                ) : (
                    <section className={styles.secao}>
                        <h2>Dados da empresa</h2>
                        <p>Aparecem no cabeçalho e no pagamento dos recibos.</p>
                        <div className={styles.campo}>
                            <label className={styles.label} htmlFor="empresa-nome">NOME</label>
                            <input
                                id="empresa-nome"
                                className={styles.input}
                                value={rascunho.empresaNome}
                                onChange={(event) => atualizar({ empresaNome: event.target.value })}
                            />
                        </div>
                        <div className={styles.campo}>
                            <label className={styles.label} htmlFor="empresa-cnpj">CNPJ</label>
                            <input
                                id="empresa-cnpj"
                                className={styles.input}
                                inputMode="numeric"
                                value={rascunho.empresaCnpj}
                                onChange={(event) => atualizar({ empresaCnpj: event.target.value })}
                            />
                            <p className={styles.dica}>Aparece como CNPJ da chave PIX no recibo.</p>
                        </div>
                        <div className={styles.campo}>
                            <label className={styles.label} htmlFor="empresa-cabecalho">CABEÇALHO DO DOCUMENTO</label>
                            <textarea
                                id="empresa-cabecalho"
                                className={styles.input}
                                rows={4}
                                value={rascunho.empresaCabecalho}
                                onChange={(event) => atualizar({ empresaCabecalho: event.target.value })}
                            />
                            <p className={styles.dica}>Uma linha por linha do timbre, como B&quot;H, nome e endereço. Usado nos documentos.</p>
                        </div>
                        <div className={styles.campo}>
                            <label className={styles.label} htmlFor="empresa-cidade">CIDADE</label>
                            <input
                                id="empresa-cidade"
                                className={styles.input}
                                value={rascunho.empresaCidade}
                                onChange={(event) => atualizar({ empresaCidade: event.target.value })}
                            />
                            <p className={styles.dica}>Aparece na data por extenso do documento.</p>
                        </div>
                    </section>
                )}

                </fieldset>

                {podeExcluir && (
                    <div className={styles.acoes}>
                        <button type="submit" className={styles.btnSave} disabled={salvando}>
                            {salvando ? 'Salvando...' : 'Salvar configurações'}
                        </button>
                    </div>
                )}
            </form>
        </>
    );
}

export default function Configuracoes() {
    const { podeExcluir } = useUsuario();
    const { config, error } = useConfiguracoes();
    const [aba, setAba] = useState<Aba>('sistema');

    return (
        <PageLayout>
            <Sidebar>
                <HeaderPadrao titulo="Configurações" />
                <nav className={styles.nav} role="tablist" aria-orientation="vertical">
                    {ABAS.map((item) => (
                        <button
                            key={item.id}
                            type="button"
                            role="tab"
                            aria-selected={aba === item.id}
                            className={`${styles.navItem} ${aba === item.id ? styles.navItemAtivo : ''}`}
                            onClick={() => setAba(item.id)}
                        >
                            {item.rotulo}
                        </button>
                    ))}
                </nav>
            </Sidebar>

            <Main>
                <PageHeader
                    title="Configurações do sistema"
                    subtitle={podeExcluir
                        ? 'Listas e valores usados nos cálculos e nos campos do sistema.'
                        : 'Listas e valores usados nos cálculos e nos campos do sistema. Você pode ver, mas não alterar.'}
                />
                <div className={styles.conteudo}>
                    {config ? (
                        <FormConfiguracoes config={config} aba={aba} />
                    ) : (
                        <PageState kind={error ? 'error' : 'loading'} message={error ?? 'Carregando configurações...'} />
                    )}
                </div>
            </Main>
        </PageLayout>
    );
}

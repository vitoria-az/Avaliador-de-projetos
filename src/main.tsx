import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import catalogo from './catalogo.json';
import { filtrarProjetos, validarCatalogo } from './domain';
import type { Modalidade, Projeto } from './types';
import './style.css';

const projetos = validarCatalogo(catalogo);
const appsScriptUrl = (import.meta.env.VITE_APPS_SCRIPT_URL as string | undefined)?.trim() ?? '';

type Aba = 'projetos' | 'avaliar' | 'ranking';

function linkAppsScript(page: 'avaliar' | 'ranking', id?: string): string | null {
  if (!appsScriptUrl) return null;
  try {
    const url = new URL(appsScriptUrl);
    url.searchParams.set('page', page);
    if (id) url.searchParams.set('id', id);
    else url.searchParams.delete('id');
    url.searchParams.set('authuser', '0');
    return url.toString();
  } catch {
    return null;
  }
}

function lerRota(): { aba: Aba; id: string | null } {
  const rota = window.location.hash.replace(/^#/, '').split('/');
  const aba = (['projetos', 'avaliar', 'ranking'].includes(rota[0]) ? rota[0] : 'projetos') as Aba;
  return { aba, id: rota[1] || null };
}

function dataPt(data: string): string {
  const [ano, mes, dia] = data.split('-').map(Number);
  return new Intl.DateTimeFormat('pt-BR', { dateStyle: 'long' }).format(new Date(ano, mes - 1, dia));
}

function App() {
  const rotaInicial = lerRota();
  const [aba, setAba] = useState<Aba>(rotaInicial.aba);
  const [selecionado, setSelecionado] = useState<Projeto | null>(() => projetos.find((p) => p.id === rotaInicial.id) ?? null);
  const [busca, setBusca] = useState('');
  const [modalidade, setModalidade] = useState<Modalidade>('Mostra Nacional');
  const [area, setArea] = useState('');
  const [data, setData] = useState('');
  const primeiraRender = useRef(true);

  useEffect(() => {
    const sincronizarRota = () => {
      const rota = lerRota();
      setAba(rota.aba);
      setSelecionado(projetos.find((p) => p.id === rota.id) ?? null);
    };
    window.addEventListener('hashchange', sincronizarRota);
    return () => window.removeEventListener('hashchange', sincronizarRota);
  }, []);

  useEffect(() => {
    if (primeiraRender.current) {
      primeiraRender.current = false;
      return;
    }
    const tituloId = aba === 'projetos' ? 'titulo-projetos' : aba === 'avaliar' ? 'titulo-avaliar' : 'titulo-ranking';
    document.getElementById(tituloId)?.focus();
  }, [aba, selecionado?.id]);

  const filtrados = useMemo(
    () => filtrarProjetos(projetos, { busca, modalidade, area, data }),
    [busca, modalidade, area, data]
  );
  const areas = useMemo(() => [...new Set(projetos.map((p) => p.area_tematica))].sort((a, b) => a.localeCompare(b, 'pt-BR')), []);
  const datas = useMemo(() => [...new Set(projetos.map((p) => p.data))].sort(), []);
  const urlAvaliacao = selecionado ? linkAppsScript('avaliar', selecionado.id) : null;
  const urlRanking = linkAppsScript('ranking');

  // A rota interna de avaliação é apenas um atalho: encaminha direto ao formulário do Apps Script.
  useEffect(() => {
    if (aba === 'avaliar' && selecionado && urlAvaliacao) {
      window.location.replace(urlAvaliacao);
    }
  }, [aba, selecionado?.id, urlAvaliacao]);

  function navegar(proxima: Aba, projeto?: Projeto) {
    setAba(proxima);
    setSelecionado(projeto ?? null);
    const hash = projeto ? `${proxima}/${projeto.id}` : proxima;
    if (window.location.hash.replace(/^#/, '') !== hash) window.location.hash = hash;
  }

  const botoesNavegacao = (classe: string) => (
    <nav className={classe} aria-label="Navegação principal">
      <button type="button" className={aba === 'projetos' ? 'on' : ''} aria-current={aba === 'projetos' ? 'page' : undefined} onClick={() => navegar('projetos')}>Projetos</button>
      <button type="button" className={aba === 'avaliar' ? 'on' : ''} aria-current={aba === 'avaliar' ? 'page' : undefined} onClick={() => navegar('avaliar', selecionado ?? undefined)}>Avaliar</button>
      <button type="button" className={aba === 'ranking' ? 'on' : ''} aria-current={aba === 'ranking' ? 'page' : undefined} onClick={() => navegar('ranking')}>Ranking</button>
    </nav>
  );

  return (
    <div className="app">
      <a className="skip-link" href="#conteudo-principal">Pular para o conteúdo principal</a>
      <header className="site-header">
        <a className="brand" href="#projetos" onClick={() => navegar('projetos')} aria-label="Universo IF Avalia — página inicial">
          <b aria-hidden="true">IF</b>
          <span><strong>Universo IF <em>Avalia</em></strong><small>Mostra acadêmica · IFMA</small></span>
        </a>
        <div className="header-navigation">{botoesNavegacao('header-nav')}</div>
        <span className="tag"><span aria-hidden="true" className="tag-dot"></span> Mostra 2026.2</span>
      </header>

      <main id="conteudo-principal" tabIndex={-1}>
        <section className="hero" aria-labelledby="titulo-principal">
          <small>IFMA · WEB MOBILE · 2026.2</small>
          <h1 id="titulo-principal">Conheça. Avalie.<br /><i>Participe.</i></h1>
          <p>Explore os projetos da Mostra Nacional e da Mostra de Extensão. Escolha uma apresentação e avalie com facilidade, no computador ou no celular.</p>
          <div className="hero-actions">
            <button type="button" className="hero-primary" onClick={() => { navegar('projetos'); requestAnimationFrame(() => document.getElementById('catalogo-projetos')?.scrollIntoView({ behavior: 'smooth', block: 'start' })); }}>
              Acessar projetos <span aria-hidden="true">→</span>
            </button>
            <span className="hero-action-hint">Projetos, avaliações e ranking em um só lugar</span>
          </div>
          <aside>Protótipo acadêmico de participação educativa. Não é votação nem ranking oficial do Universo IF.</aside>
        </section>

        <section className="hero-stats" aria-label="Resumo da mostra">
          <div><strong>46</strong><span>projetos</span></div>
          <div><strong>02</strong><span>modalidades</span></div>
          <div><strong>IFMA</strong><span>Mostra 2026.2</span></div>
        </section>

                {aba === 'projetos' && (
          <section id="catalogo-projetos" className="content-section" aria-labelledby="titulo-projetos">
            <div className="section-heading">
              <div><small className="eyebrow">CATÁLOGO OFICIAL DA PROGRAMAÇÃO</small><h2 id="titulo-projetos" tabIndex={-1}>{selecionado ? 'Detalhes do projeto' : 'Projetos'}</h2></div>
              <span className="count" role="status" aria-live="polite" aria-atomic="true">{selecionado ? '46 projetos no catálogo' : `${filtrados.length} de 46 projetos`}</span>
            </div>
            {selecionado ? (
              <article className="panel detail" aria-labelledby="titulo-detalhe">
                <button type="button" className="link" onClick={() => navegar('projetos')}>← Voltar ao catálogo</button>
                <small className="pill">{selecionado.modalidade}</small>
                <h3 id="titulo-detalhe">{selecionado.titulo}</h3>
                <p className="muted">{selecionado.area_tematica}</p>
                <dl>
                  <dt>Data</dt><dd>{dataPt(selecionado.data)}</dd>
                  <dt>Horário</dt><dd>{selecionado.inicio} às {selecionado.fim}</dd>
                  <dt>Formato</dt><dd>{selecionado.formato || 'Informação não disponibilizada na programação'}</dd>
                  <dt>Local</dt><dd>{selecionado.local || 'Informação não disponibilizada na programação'}</dd>
                </dl>
                {urlAvaliacao
                  ? <a className="primary-link" href={urlAvaliacao} aria-label="Acessar formulário de avaliação deste projeto">Acessar avaliação <span aria-hidden="true">↗</span></a>
                  : <p className="empty" role="status">O formulário de avaliação ainda não está conectado.</p>}
              </article>
            ) : (
              <>
                <div className="filters" aria-label="Filtros de projetos">
                  <div className="filter-search">
                    <label htmlFor="busca">Buscar por título</label>
                    <input id="busca" type="search" placeholder="Ex.: sustentabilidade" autoComplete="off" value={busca} onChange={(e) => setBusca(e.target.value)} aria-controls="lista-projetos" />
                  </div>
                  <div>
                    <label htmlFor="modalidade">Modalidade</label>
                    <select id="modalidade" value={modalidade} onChange={(e) => setModalidade(e.target.value as Modalidade)}>
                      <option>Mostra Nacional</option><option>Mostra de Extensão</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="area">Área temática</label>
                    <select id="area" value={area} onChange={(e) => setArea(e.target.value)}>
                      <option value="">Todas as áreas</option>{areas.map((item) => <option key={item} value={item}>{item}</option>)}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="data">Dia</label>
                    <select id="data" value={data} onChange={(e) => setData(e.target.value)}>
                      <option value="">Todas as datas</option>{datas.map((item) => <option key={item} value={item}>{dataPt(item)}</option>)}
                    </select>
                  </div>
                </div>
                {filtrados.length === 0 ? (
                  <div className="empty" role="status"><b>Nenhum projeto encontrado</b><p>Altere os filtros ou tente outra palavra. A busca ignora acentos.</p><button type="button" className="secondary" onClick={() => { setBusca(''); setModalidade('Mostra Nacional'); setArea(''); setData(''); }}>Limpar filtros</button></div>
                ) : (
                  <div className="cards" id="lista-projetos" aria-label="Resultados dos projetos">
                    {filtrados.map((p, index) => (
                      <article className="project-card" key={p.id} style={{ animationDelay: `${Math.min(index * 35, 280)}ms` }}>
                        <small className="pill">{p.modalidade}</small>
                        <h3>{p.titulo}</h3>
                        <p className="project-area">{p.area_tematica}</p>
                        <p className="project-meta">{dataPt(p.data)} · {p.inicio}–{p.fim}</p>
                        <p className="project-meta">{p.local}</p>
                        <button type="button" className="project-action" onClick={() => navegar('projetos', p)} aria-label={`Ver detalhes do projeto: ${p.titulo}`}>Ver detalhes <span aria-hidden="true">↗</span></button>
                      </article>
                    ))}
                  </div>
                )}
              </>
            )}
          </section>
        )}

        {aba === 'avaliar' && (
          <section className="content-section" aria-labelledby="titulo-avaliar">
            <small className="eyebrow">AVALIAÇÃO EDUCATIVA</small>
            <h2 id="titulo-avaliar" tabIndex={-1}>Avaliar apresentação</h2>
            {selecionado ? (
              <article className="panel evaluation-panel" aria-labelledby="titulo-projeto-avaliar">
                <small className="pill">{selecionado.modalidade}</small>
                <h3 id="titulo-projeto-avaliar">{selecionado.titulo}</h3>
                <p className="muted">{dataPt(selecionado.data)} · {selecionado.inicio}–{selecionado.fim} · {selecionado.local}</p>
                <p>O formulário de avaliação abre em uma tela segura do Google Apps Script. Não é necessário criar conta nem fazer login: basta informar o código de participação entregue pela organização.</p>
                {urlAvaliacao ? <a className="primary-link" href={urlAvaliacao} target="_blank" rel="noopener noreferrer" aria-label="Acessar avaliação em nova guia">Acessar avaliação <span aria-hidden="true">↗</span></a> : <div className="empty" role="status">A conexão com a avaliação ainda não foi configurada. Depois de implantar o Apps Script, cadastre a variável pública <code>VITE_APPS_SCRIPT_URL</code> nas variáveis do repositório e execute novamente o build.</div>}
                <p className="hint">Cada código pode avaliar vários projetos, mas apenas uma vez cada projeto. O código é um token de participação, não uma conta pessoal.</p>
              </article>
            ) : (
              <div className="empty"><b>Escolha um projeto primeiro.</b><p>Abra a aba Projetos, selecione uma apresentação e toque em “Avaliar este projeto”.</p><button type="button" className="secondary" onClick={() => navegar('projetos')}>Ver projetos</button></div>
            )}
          </section>
        )}

        {aba === 'ranking' && (
          <section className="content-section" aria-labelledby="titulo-ranking">
            <small className="eyebrow">RESULTADOS AGREGADOS</small>
            <h2 id="titulo-ranking" tabIndex={-1}>Ranking da participação</h2>
            <article className="panel">
              <p>O ranking é público e não exibe códigos de participação nem avaliações individuais. Cada modalidade é classificada separadamente pela média aritmética das quatro notas (todas têm o mesmo peso).</p>
              <ul className="rules">
                <li>Mínimo de cinco avaliações válidas para receber posição.</li>
                <li>Projetos abaixo da amostra mínima continuam visíveis, identificados como “Aguardando amostra mínima”.</li>
                <li>Empates são ordenados pelo título em ordem alfabética (pt-BR) e, persistindo, pelo ID.</li>
              </ul>
              {urlRanking ? <a className="primary-link" href={urlRanking} target="_blank" rel="noopener noreferrer" aria-label="Abrir ranking atualizado em nova guia">Abrir ranking atualizado ↗</a> : <div className="empty" role="status">O ranking será habilitado depois da implantação do Google Apps Script. Cadastre <code>VITE_APPS_SCRIPT_URL</code> nas variáveis do repositório e execute novamente o build.</div>}
              <p className="hint">A classificação é indicativa, não é inferência estatística, premiação ou avaliação científica oficial.</p>
            </article>
          </section>
        )}
      </main>

      <footer><span>Universo IF Avalia · IFMA 2026.2</span><span>Protótipo acadêmico independente</span></footer>
      {botoesNavegacao('mobile')}
    </div>
  );
}

createRoot(document.getElementById('root')!).render(<React.StrictMode><App /></React.StrictMode>);

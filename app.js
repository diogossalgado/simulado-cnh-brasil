const tela = document.getElementById('tela'), relogio = document.getElementById('relogio');
const CHAVE = 'historico-cnh';
let banco, s, timer;

const ler = () => { try { return JSON.parse(localStorage.getItem(CHAVE)) || []; } catch { return []; } };
const gravar = h => { try { localStorage.setItem(CHAVE, JSON.stringify(h)); } catch {} };
const misturar = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
function el(tag, props = {}, ...filhos) {
  const n = Object.assign(document.createElement(tag), props);
  n.append(...filhos);
  return n;
}
const botao = (texto, onclick, className = '') => el('button', { textContent: texto, onclick, className });

const radio = (nome, valor, marcado, titulo, detalhe) =>
  el('label', { className: 'opcao' }, el('input', { type: 'radio', name: nome, value: valor, checked: marcado }),
    el('span', {}, el('strong', { textContent: titulo }), ...(detalhe ? [el('small', { textContent: detalhe })] : [])));
const grupo = (titulo, classe, ...itens) => el('fieldset', { className: classe }, el('legend', { textContent: titulo }), ...itens);
let escolha = { area: '', tempo: '1', imediata: false };

function inicio() {
  clearInterval(timer); relogio.textContent = '';
  const h = ler(), iniciar = botao('', () => comecar(escolha.tempo === '1', escolha.area, escolha.imediata), 'principal grande');
  const naHora = el('input', { type: 'checkbox', role: 'switch', checked: escolha.imediata });
  const menu = el('div', { className: 'cartao' },
    grupo('O que você quer estudar?', 'areas', ...[['', 'Prova completa'], ...Object.entries(banco.modulos)]
      .map(([v, t]) => radio('area', v, v === escolha.area, t))),
    grupo('Quer usar cronômetro?', 'tempos',
      radio('tempo', '1', escolha.tempo === '1', 'Com cronômetro', '60 minutos, como no dia da prova'),
      radio('tempo', '0', escolha.tempo === '0', 'Sem cronômetro', 'No seu ritmo')),
    el('label', { className: 'chave' },
      el('span', {}, el('strong', { textContent: 'Mostrar a resposta na hora' }), el('small', { textContent: 'Com explicação logo após responder' })), naHora),
    iniciar);
  const atualizar = () => {
    const marcado = n => menu.querySelector(`[name=${n}]:checked`).value;
    escolha = { area: marcado('area'), tempo: marcado('tempo'), imediata: naHora.checked };
    iniciar.textContent = `Iniciar ${escolha.area ? 'treino' : 'prova'} ${escolha.tempo === '1' ? 'com' : 'sem'} cronômetro`;
  };
  menu.onchange = atualizar;
  atualizar();
  tela.replaceChildren(
    el('h2', { className: 'centro titulo', textContent: 'Simulado CNH do Brasil' }),
    el('p', { className: 'centro contagem', textContent: `${banco.questoes.length.toLocaleString('pt-BR')} questões oficiais` }),
    el('p', { className: 'intro suave' }, 'As questões abaixo são as do ', el('strong', { textContent: 'Banco Nacional de Questões da Senatran' }),
      ' — o mesmo banco de onde todos os Detrans sorteiam a prova teórica desde a Resolução CONTRAN nº 1.020, de 1º de dezembro de 2025.'),
    el('p', { className: 'centro suave', textContent: '30 questões. Para passar, acerte pelo menos 20.' }),
    menu,
    el('p', { className: 'centro suave', textContent: h.length ? 'Últimas provas: ' + h.slice(-8).map(n => n + '/30').join(', ') : 'Nenhuma prova feita ainda.' }));
}

function comecar(prova, area, imediata) {
  const itens = misturar(banco.questoes.filter(q => !area || String(q.m) === area)).slice(0, 30)
    .map(q => ({ q, ops: misturar([q.c, ...q.x]), r: null }));
  s = { prova, area, imediata, itens, i: 0, fim: Date.now() + 60 * 60000 };
  clearInterval(timer);
  if (prova) { timer = setInterval(tique, 1000); tique(); }
  questao();
  scrollTo(0, 0);
}

function tique() {
  const t = Math.max(0, Math.round((s.fim - Date.now()) / 1000));
  relogio.textContent = `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
  if (!t) resultado();
}

function figura(q) {
  return q.g && q.p ? [el('img', { src: `placas/${q.p}.svg`, alt: 'Placa de trânsito da questão' })] : [];
}

function questao() {
  const it = s.itens[s.i], { q } = it, respondida = s.imediata && it.r !== null, total = s.itens.length;
  const ir = i => { s.i = i; questao(); };
  const ops = it.ops.map(o => {
    let c = 'op';
    if (respondida && o === q.c) c += ' certa';
    else if (o === it.r) c += respondida ? ' errada' : ' marcada';
    const b = botao(o, () => { if (!respondida) { it.r = o; questao(); } }, c);
    b.setAttribute('aria-pressed', o === it.r);
    return b;
  });
  const passo = (texto, rotulo, destino, classe) => {
    const b = botao(texto, () => ir(destino), classe);
    b.disabled = destino < 0 || destino >= total;
    if (rotulo) b.ariaLabel = rotulo;
    return b;
  };
  const terminar = () => {
    const faltam = s.itens.filter(i => i.r === null).length;
    if (!faltam || confirm(`Ainda há ${faltam} em branco. Terminar mesmo assim?`)) resultado();
  };
  tela.replaceChildren(
    botao('↩ Voltar ao início', () => { if (confirm('Sair? O progresso desta tentativa será perdido.')) inicio(); }, 'link'),
    el('p', { className: 'centro' }, el('span', { className: 'selo', textContent: banco.modulos[q.m] })),
    el('progress', { max: total, value: s.itens.filter(i => i.r !== null).length, ariaLabel: 'Questões respondidas' }),
    el('div', { className: 'topo-q' }, passo('‹', 'Questão anterior', s.i - 1, 'seta'),
      el('span', { textContent: `Questão ${s.i + 1} de ${total}` }), passo('›', 'Próxima questão', s.i + 1, 'seta')),
    el('div', { className: 'cartao' },
      el('h3', { textContent: q.e }), ...figura(q), ...ops,
      ...(respondida ? [el('p', { className: 'nota', textContent: `${it.r === q.c ? 'Acertou.' : 'Errou.'} ${q.k}` })] : []),
      el('div', { className: 'linha' }, passo('‹ Anterior', '', s.i - 1, ''),
        s.i === total - 1 ? botao('Terminar', terminar, 'principal') : passo('Próxima ›', '', s.i + 1, 'principal'))),
    el('div', { className: 'cartao' },
      el('strong', { textContent: 'Navegação rápida:' }),
      el('div', { className: 'grade' }, ...s.itens.map((x, i) => {
        const b = botao(i + 1, () => ir(i), x.r !== null ? 'feita' : '');
        if (i === s.i) b.ariaCurrent = 'step';
        b.ariaLabel = `Questão ${i + 1}${x.r !== null ? ', respondida' : ''}`;
        return b;
      })),
      botao('Terminar agora', terminar)));
}

function resultado() {
  clearInterval(timer); relogio.textContent = '';
  const certas = s.itens.filter(i => i.r === i.q.c).length;
  if (s.prova && !s.area && !s.imediata) gravar([...ler(), certas]);
  const erros = s.itens.filter(i => i.r !== i.q.c);
  tela.replaceChildren(
    el('h2', { className: 'centro', textContent: `${certas} de ${s.itens.length} acertos` + (s.prova ? (certas >= 20 ? ': passou' : ': não passou desta vez') : '') }),
    botao('Voltar ao início', inicio, 'principal'),
    ...erros.flatMap(({ q, r }) => [el('h3', { textContent: q.e }), ...figura(q),
      el('p', { textContent: 'Sua resposta: ' + (r ?? 'em branco') }),
      el('p', { className: 'nota', textContent: `Certa: ${q.c} ${q.k}` })]));
  scrollTo(0, 0);
}

fetch('banco.json').then(r => r.json()).then(b => { banco = b; inicio(); })
  .catch(() => { tela.textContent = 'Não foi possível carregar o banco. Abra pelo servidor ou pelo GitHub Pages, não direto do arquivo.'; });

const tema = document.getElementById('tema'), raiz = document.documentElement;
const pintar = () => { const escuro = raiz.dataset.tema === 'escuro'; tema.textContent = escuro ? '☀️ Claro' : '🌙 Escuro'; tema.ariaLabel = `Usar tema ${escuro ? 'claro' : 'escuro'}`; };
tema.onclick = () => {
  raiz.dataset.tema = raiz.dataset.tema === 'escuro' ? 'claro' : 'escuro';
  try { localStorage.setItem('tema-cnh', raiz.dataset.tema); } catch {}
  pintar();
};
pintar();

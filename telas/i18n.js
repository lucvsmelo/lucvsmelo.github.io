// Tradução das telas: troca os textos em português pelos do dicionário (#i18n-en) quando o portfólio está em inglês.
// O idioma vem da página que abriga a tela (mesmo site) ou de ?lang=en. O portfólio chama setLang() ao trocar.
(function () {
  var el = document.getElementById('i18n-en');
  var D = el ? JSON.parse(el.textContent) : {};
  var PAT = [
    [/^Gerar PIX de R\$ ([\d.]+),(\d\d)$/, function (m) { return 'Generate a R$ ' + m[1].replace(/\./g, ',') + '.' + m[2] + ' Pix'; }],
    [/^Entrega em menos de 5 min, ao vivo\.$/, function () { return 'Delivered in under 5 min, live.'; }],
    [/^Combo (Aventureiro|Caçador|Veterano|Guild)( −[\d,]+%)?$/, function (m) {
      return ({ Aventureiro: 'Adventurer', 'Caçador': 'Hunter', Veterano: 'Veteran', Guild: 'Guild' })[m[1]] + ' combo' + (m[2] ? m[2].replace(',', '.') : ''); }],
    [/^−([\d]+),(\d)%$/, function (m) { return '−' + m[1] + '.' + m[2] + '%'; }]
  ];
  var ATTRS = ['placeholder', 'value', 'aria-label', 'title', 'alt'];
  var en = false, guard = false;
  var norm = function (t) { return t.replace(/\s+/g, ' ').trim(); };
  function look(t) {
    var k = norm(t);
    if (!k) return null;
    if (Object.prototype.hasOwnProperty.call(D, k)) return D[k];
    for (var i = 0; i < PAT.length; i++) { var m = k.match(PAT[i][0]); if (m) return PAT[i][1](m); }
    return null;
  }
  function doText(n) {
    if (en) {
      if (n.__en !== undefined && n.nodeValue === n.__en) return;
      var v = look(n.nodeValue);
      if (v === null) return;
      var lead = n.nodeValue.match(/^\s*/)[0], trail = n.nodeValue.match(/\s*$/)[0];
      var nv = lead + v + trail; if (nv === n.nodeValue) return; n.__pt = n.nodeValue; n.__en = nv; n.nodeValue = nv;
    } else if (n.__pt !== undefined) { n.nodeValue = n.__pt; delete n.__pt; delete n.__en; }
  }
  function doEl(e) {
    for (var i = 0; i < ATTRS.length; i++) {
      var a = ATTRS[i], key = 'pt' + a.replace('-', '');
      if (!e.hasAttribute || !e.hasAttribute(a)) continue;
      if (en) {
        if (e.dataset[key] !== undefined) continue;
        var v = look(e.getAttribute(a));
        if (v !== null) { e.dataset[key] = e.getAttribute(a); e.setAttribute(a, v); if (a === 'value' && 'value' in e) e.value = v; }
      } else if (e.dataset[key] !== undefined) {
        e.setAttribute(a, e.dataset[key]); if (a === 'value' && 'value' in e) e.value = e.dataset[key]; delete e.dataset[key];
      }
    }
  }
  function walk(root) {
    guard = true;
    if (root.nodeType === 3) { doText(root); guard = false; return; }
    if (root.nodeType !== 1) { guard = false; return; }
    if (root.tagName === 'SCRIPT' || root.tagName === 'STYLE') { guard = false; return; }
    doEl(root);
    root.querySelectorAll('*').forEach(doEl);
    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode: function (n) { var p = n.parentNode && n.parentNode.nodeName; return p === 'SCRIPT' || p === 'STYLE' ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT; }
    });
    var list = [], n; while ((n = w.nextNode())) list.push(n);
    list.forEach(doText);
    guard = false;
  }
  window.setLang = function (isEn) {
    en = !!isEn;
    document.documentElement.lang = en ? 'en' : 'pt-BR';
    mo.disconnect(); walk(document.body); mo.takeRecords(); watch();
  };
  // O observador fica desligado enquanto a própria tradução escreve, para não reagir às suas mudanças.
  var mo = new MutationObserver(function (ms) {
    if (!en) return;
    mo.disconnect();
    ms.forEach(function (m) {
      if (m.type === 'characterData') {
        var t = m.target;
        if (t.__en !== undefined && t.nodeValue === t.__en) return;
        delete t.__pt; doText(t);
      } else m.addedNodes.forEach(walk);
    });
    mo.takeRecords();
    watch();
  });
  function watch() { mo.observe(document.body, { childList: true, subtree: true, characterData: true }); }
  watch();
  var start = /[?&]lang=en\b/.test(location.search);
  try { start = start || /^en/.test(parent.document.documentElement.lang); } catch (e) {}
  if (start) window.setLang(true);
})();

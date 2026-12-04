/* Plan for one specific class (date + time): "what I will do in this class".
   Stored on the allocation as diario['YYYY-MM-DD@HH:MM'] = { tema, atividades }.
   Opened from the Agenda and the Painel; shown in both. */
window.TC = window.TC || {};

(function (TC) {
  'use strict';

  var U = TC.util;
  var esc = U.esc;
  var I = TC.icon;

  function key(iso, inicio) { return iso + '@' + inicio; }

  /** The note saved for a class occurrence (from D.aulasNaSemana), or null. */
  function nota(aula) {
    var a = TC.domain.alocacao(aula.aloc.id) || aula.aloc;
    return (a.diario || {})[key(aula.iso, aula.inicio)] || null;
  }

  /** The lesson-plan stage that covers the week of this class, or null. */
  function etapa(aula) {
    var p = aula.periodo;
    if (!p) return null;
    var n = TC.domain.semanaNoPeriodo(p, aula.iso);
    if (!n) return null;
    return (aula.aloc.plano || []).filter(function (e) { return e.semanaInicio <= n && n <= e.semanaFim; })[0] || null;
  }

  function attr(aula) { return esc(aula.aloc.id + '|' + aula.iso + '|' + aula.inicio); }

  /** Finds the class occurrence that a data-aula attribute points to. */
  function find(profId, value) {
    var parts = String(value).split('|');
    var list = TC.domain.aulasNaSemana(profId, U.startOfWeek(parts[1]));
    return list.filter(function (a) { return a.aloc.id === parts[0] && a.iso === parts[1] && a.inicio === parts[2]; })[0] || null;
  }

  var FIELDS = [
    { name: 'tema', label: 'O que vou fazer nesta aula', required: true, reqMsg: 'Escreva o tema ou a atividade principal da aula.', maxlength: 90, placeholder: 'Ex.: Exercícios de laços de repetição' },
    { name: 'atividades', label: 'Atividades e lembretes', type: 'textarea', rows: 4, maxlength: 500,
      hint: 'Opcional. Ex.: corrigir a lista 2, levar o projetor, avisar sobre a prova.' }
  ];

  function open(aula, onChange) {
    var D = TC.domain;
    var current = nota(aula);
    var et = etapa(aula);
    var week = aula.periodo ? D.semanaNoPeriodo(aula.periodo, aula.iso) : null;
    var when = U.DIAS[aula.dia] + ', ' + U.fmtDayMonth(aula.date) + ' · ' + aula.inicio + '–' + aula.fim;

    var context = '<div class="aula-ctx">' +
      '<p class="aula-when">' + I('calendar') + esc(when) + '</p>' +
      '<p class="aula-where">' + TC.ui.courseChip(aula.curso) + '<span>' + esc(aula.turma.nome) + ' · ' + esc(aula.sala) + '</span></p>' +
      '<div class="aula-etapa">' +
      '<span class="aula-etapa-label">' + I('bookOpen') + 'Plano de aula' + (week ? ' · semana ' + week : '') + '</span>' +
      (et ? '<strong>' + esc(et.tema) + '</strong>' + (et.conteudo ? '<span>' + esc(et.conteudo) + '</span>' : '')
        : '<span>Nenhuma etapa do plano cobre esta semana.</span>') +
      '<a class="linkish" href="#/plano?aloc=' + esc(aula.aloc.id) + '" data-close>Abrir plano completo ' + I('arrowRight') + '</a>' +
      '</div></div>';

    var fields = FIELDS.map(function (f) {
      return f.name === 'tema' && et ? Object.assign({}, f, { placeholder: 'Ex.: ' + et.tema }) : f;
    });

    var dlg = TC.ui.open({
      variant: 'side', wrapForm: true,
      title: current ? 'Planejamento da aula' : 'Planejar aula',
      subtitle: aula.materia.nome,
      headIcon: 'edit',
      body: context + TC.form.render('aul', fields, current || {}),
      footer: (current ? '<button type="button" class="btn btn-danger-ghost" data-remove-note>' + I('trash') + 'Apagar</button><span class="footer-spacer"></span>' : '') +
        '<button type="button" class="btn" data-close>Cancelar</button>' +
        '<button type="submit" class="btn btn-primary">' + I('check') + 'Salvar planejamento</button>',
      initialFocus: 'input'
    });

    function write(value) {
      var a = D.alocacao(aula.aloc.id);
      var diario = Object.assign({}, a.diario || {});
      if (value) diario[key(aula.iso, aula.inicio)] = value; else delete diario[key(aula.iso, aula.inicio)];
      TC.store.update('alocacoes', a.id, { diario: diario });
    }

    TC.form.bind(dlg.dialog, 'aul', fields, function (v) {
      write({ tema: v.tema.trim(), atividades: (v.atividades || '').trim() });
      TC.toast.success('Aula planejada', U.fmtDayMonth(aula.date) + ' · ' + aula.materia.nome + ': “' + v.tema.trim() + '”.');
      dlg.close();
      if (onChange) onChange();
      return [];
    });

    dlg.el.addEventListener('click', function (e) {
      if (!e.target.closest('[data-remove-note]')) return;
      write(null);
      TC.toast.info('Planejamento apagado', 'A aula de ' + U.fmtDayMonth(aula.date) + ' ficou sem anotação.');
      dlg.close();
      if (onChange) onChange();
    });
  }

  TC.aulaDia = { nota: nota, etapa: etapa, attr: attr, find: find, open: open };
})(window.TC);

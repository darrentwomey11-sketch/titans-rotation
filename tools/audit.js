// Rotation audit: runs the real Engine (pulled out of index.html by tools/audit.sh) over every game format, plan,
// start/finish choice and attendance (up to MAX_OUT players missing), plus a player getting hurt at every stretch,
// and reports minute falloffs and broken floor rules. Prints "PASS" when nothing is found.
/* global Engine, MAX_OUT, VERBOSE, MAX_IN */
(function(){
  const ROSTER = [['Ellie','core'],['Greta','core'],['Gwen','core'],['Morgan','core'],['Audrey','core'],['Stella','near'],['Ava','flex'],['Maleia','dev'],['Jordan','dev'],['Scarlet','dev'],['Olivia','dev']];
  const ALL = ROSTER.map(([id, tier], rank) => ({id, tier, rank, plus:id === 'Scarlet'}));
  const PLANS = ['even', 'balanced', 'win', 'mixed', 'growth'];
  const FORMATS = [];
  [5, 6, 7].forEach(q => [1, 2, 3].forEach(n => FORMATS.push({periods:4, qLen:q, subsPerQ:n})));
  [10, 12, 14].forEach(q => [2, 4, 6].forEach(n => FORMATS.push({periods:2, qLen:q, subsPerQ:n})));
  const LVL = {core:0, near:1, flex:2, dev:3};

  // Same rule as promoted() in index.html: near-core players stand in for missing core players (not in Growth).
  const promoted = (players, mode) => {
    if (mode === 'growth') return [];
    const missing = ALL.filter(p => p.tier === 'core').length - players.filter(p => p.tier === 'core').length;
    return missing > 0 ? players.filter(p => p.tier === 'near').slice(0, missing).map(p => p.id) : [];
  };
  const subsets = (arr, k) => k === 0 ? [[]] : arr.flatMap((x, i) => subsets(arr.slice(i + 1), k - 1).map(r => [x, ...r]));

  const found = {};
  let tag = '';
  let nStr = 0;
  const byN = {};
  const add = (kind, key, detail) => { kind = tag + kind; (byN[kind] = byN[kind] || {})[nStr] = ((byN[kind] || {})[nStr] || 0) + 1; (found[kind] = found[kind] || {n:0, ex:[]}).n++; const sig = key.split(' ')[0] + nStr + (key.match(/out\[([^\]]*)\]/) || ['', ''])[1].split(',').filter(Boolean).length; const f = found[kind]; f.sig = f.sig || {}; if (!f.sig[sig] && f.ex.length < 14){ f.sig[sig] = 1; f.ex.push(key + '  ' + detail); } };
  const label = (s, out, extra) => `${s.coreMode} ${s.periods === 2 ? 'H' : 'Q'}${s.periods}x${s.qLen} ${Engine.fmt(s.qLen / s.subsPerQ)} ${s.startStrong ? 'S' : '-'}${s.finishStrong ? 'F' : '-'} out[${out.join(',')}]${extra || ''}`;

  // from: index into segs where the (re-)planned part starts; floor rules are only checked from there.
  function check(segs, players, s, out, extra, from = 0){
    const key = label(s, out, extra);
    nStr = s.periods * s.subsPerQ;
    const promote = promoted(players, s.coreMode);
    const eff = p => promote.includes(p.id) ? 'core' : p.tier;
    const byId = {}; players.forEach(p => byId[p.id] = p);
    const game = segs.filter(g => g.kind === 'game');
    const shift = s.qLen / s.subsPerQ;
    const m = Engine.minutes(segs);
    const g = id => (m[id] || {g:0}).g;
    const growth = s.coreMode === 'growth';
    const coreHere = players.filter(p => eff(p) === 'core').length;

    game.forEach((x, k) => {
      if (segs.indexOf(x) < from) return;
      const ids = x.lineup;
      if (ids.length !== Math.min(5, players.length) || new Set(ids).size !== ids.length) add('BROKEN lineup size', key, `stretch ${k}: ${ids.join(' ')}`);
      if (ids.some(id => !byId[id])) add('BROKEN absent player on floor', key, `stretch ${k}: ${ids.join(' ')}`);
      if (growth) return;
      const lu = ids.map(id => byId[id]).filter(Boolean);
      const nc = lu.filter(p => eff(p) === 'core').length;
      if (nc < Math.min(3, coreHere)) add('BEND under 3 core on floor', key, `stretch ${k}: ${ids.join(' ')}`);
      if (coreHere >= 5 && lu.some(p => p.tier === 'flex') && lu.some(p => p.tier === 'dev')) add('BEND flex beside developing', key, `stretch ${k}: ${ids.join(' ')}`);
    });

    // Most subs at one stop (MAX_IN): stops during a quarter / half that bring in more players than that.
    if (s.maxIn) game.forEach((x, k) => {
      if (!k || segs.indexOf(x) < from || game[k - 1].q !== x.q) return;
      const n = x.lineup.filter(id => !game[k - 1].lineup.includes(id)).length;
      if (n > s.maxIn) add(`OVER ${s.maxIn} subs at a stop`, key, `stop before stretch ${k}: ${n} in`);
    });

    const judged = players;
    judged.forEach(p => { if (g(p.id) < 0.01) add('FALLOFF no real-game minutes', key, `${p.id} (${p.tier})`); });
    if (players.length > 5) judged.forEach(p => { if (game.every(x => x.lineup.includes(p.id))) add('FALLOFF plays the whole game', key, p.id); });

    const mins = judged.map(p => `${p.id.slice(0, 4)} ${+g(p.id).toFixed(1)}`).join(' ');
    if (growth){
      const near = judged.filter(p => p.tier === 'near'), flex = judged.filter(p => p.tier === 'flex');
      near.forEach(a => flex.forEach(b => { if (g(b.id) > g(a.id) + 0.01) add('FALLOFF growth: flex over near core', key, mins); }));
      return;
    }
    // A lower level never out-plays a higher level by more than one stretch (promoted near core counts as core; a
    // "+ time" player gets no extra slack).
    const lv = p => LVL[eff(p)];
    for (const a of judged) for (const b of judged){
      if (lv(b) <= lv(a)) continue;
      const slack = shift + 0.01;
      if (g(b.id) > g(a.id) + slack){ add(`FALLOFF ${eff(b)} out-plays ${eff(a)}`, key, `${b.id} ${+g(b.id).toFixed(1)} > ${a.id} ${+g(a.id).toFixed(1)} | ${mins}`); }
    }
    // Inside a level (developing, or core in Even / Mixed), nobody more than one stretch apart (+ time players too).
    const spread = (lvl, why) => {
      const grp = judged.filter(p => eff(p) === lvl);
      if (grp.length < 2) return;
      const v = grp.map(p => g(p.id)), d = Math.max(...v) - Math.min(...v);
      if (d > shift + 0.01) add(why, key, mins);
    };
    spread('dev', 'FALLOFF developing players uneven');
    // Known and forced: halves with 4 subs, best core starting AND finishing, nobody on more than half a half in a row.
    // The 4 players in the closing five can't also play both stretches before it, so the 5th core player is squeezed
    // (checked by exhaustive search; switching start or finish off evens it out).
    const forced = s.periods === 2 && s.subsPerQ === 4 && s.startStrong && s.finishStrong;
    if (s.coreMode === 'even' || s.coreMode === 'mixed') spread('core', forced ? 'KNOWN core players uneven: halves, 4 subs, start + finish strong' : 'FALLOFF core players uneven (Even / Mixed)');
  }

  let runs = 0;
  for (let k = 0; k <= MAX_OUT; k++) for (const outIds of subsets(ALL.map(p => p.id), k)){
    const players = ALL.filter(p => !outIds.includes(p.id));
    if (players.length < 5) continue;
    for (const f of FORMATS) for (const mode of PLANS) for (const sf of [true, false]){
      const s = {...f, fifth:true, fifthLen:7, fifthSubs:1, coreMode:mode, startStrong:sf, finishStrong:sf, maxIn:MAX_IN};
      const segs = Engine.makeSegments(s);
      Engine.allocate(segs, players, s, {promote:promoted(players, mode)});
      check(segs, players, s, outIds);
      runs++;
    }
  }
  // Hurt mid-game (for information): full squad, any one player out from the next stretch on (start / finish strong
  // on). Stretches already played can't change, so late injuries in short games can leave unavoidable gaps.
  for (const f of FORMATS) for (const mode of PLANS){
    const s = {...f, fifth:true, fifthLen:7, fifthSubs:1, coreMode:mode, startStrong:true, finishStrong:true, maxIn:MAX_IN};
    const base = Engine.makeSegments(s);
    Engine.allocate(base, ALL, s, {promote:[]});
    base.forEach((seg, cur) => {
      if (seg.kind !== 'game' || cur === base.length - 1) return;
      for (const h of ALL){
        if (!seg.lineup.includes(h.id) && cur > 0) continue;
        const segs = base.map(x => ({...x, lineup:x.lineup.slice()}));
        const left = ALL.filter(p => p.id !== h.id);
        Engine.allocate(segs, left, s, {lockedUntil:cur + 1, promote:promoted(left, mode)});
        tag = 'HURT ';
        check(segs, left, s, [], ` hurt ${h.id}@${cur}`, cur + 1);
        tag = '';
        runs++;
      }
    });
  }

  const kinds = Object.keys(found).sort();
  const lines = [`${runs} games checked`];
  const bad = kinds.filter(k => /^(FALLOFF|BROKEN)/.test(k));
  lines.push(bad.length ? `FAIL: ${bad.length} kind(s) of falloff or broken lineup before the game` : 'PASS: no falloffs or broken lineups before the game');
  kinds.forEach(k => { lines.push(`${k}: ${found[k].n}   by stretches/game ${JSON.stringify(byN[k])}`); if (VERBOSE) found[k].ex.forEach(e => lines.push('    ' + e)); });
  return lines.join('\n');
})();

/*
 * 予想家ランキング（DOM非依存）
 *   レース後に公開された予想家の印と結果から、予想家ごとの◎の成績を集計する
 *   race = { race_id, date, name, grade, horses: {馬番: {place, pop, odds, winPay, placePay, name}}, pros: [{id, name, marks: {馬番: '◎'}}] }
 */
(function (root) {
  'use strict';

  function blank() { return { races: 0, n: 0, win: 0, top3: 0, winPay: 0, placePay: 0, anaN: 0, anaTop3: 0, allMarks: 0, allTop3: 0 }; }
  function addPick(g, h) {
    g.n++;
    if (!h) return;
    if (h.place === 1) { g.win++; g.winPay += h.winPay || 0; }
    if (h.place <= 3) { g.top3++; g.placePay += h.placePay || 0; }
    if (h.pop >= 5) { g.anaN++; if (h.place <= 3) g.anaTop3++; }
  }
  function finish(g) {
    return { ...g, winRate: g.n ? g.win / g.n : null, top3Rate: g.n ? g.top3 / g.n : null,
      winRoi: g.n ? g.winPay / (g.n * 100) : null, placeRoi: g.n ? g.placePay / (g.n * 100) : null,
      anaRate: g.anaN ? g.anaTop3 / g.anaN : null, markTop3: g.allMarks ? g.allTop3 / g.allMarks : null };
  }

  /** 予想家の◎が最も多く集まった馬（同数なら人気上位） */
  function consensus(race) {
    const cnt = {};
    race.pros.forEach((p) => Object.entries(p.marks).forEach(([no, m]) => { if (m === '◎') cnt[no] = (cnt[no] || 0) + 1; }));
    const nos = Object.keys(cnt);
    if (!nos.length) return null;
    nos.sort((a, b) => cnt[b] - cnt[a] || ((race.horses[a] || {}).pop || 99) - ((race.horses[b] || {}).pop || 99));
    return { no: Number(nos[0]), count: cnt[nos[0]] };
  }

  /**
   * @param {Object[]} races 集めたレース
   * @param {{grade?: string, mine?: Object}} opt grade='G1' でG1だけ。mine={race_id: 自分の◎の馬番}
   */
  function rank(races, opt = {}) {
    const list = races.filter((r) => r.pros && r.pros.length && r.horses && (!opt.grade || opt.grade === 'all' || r.grade === opt.grade));
    const by = new Map();
    const fav = blank(), cons = blank(), mine = blank();
    list.forEach((r) => {
      const hs = r.horses;
      r.pros.forEach((p) => {
        const key = p.id || p.name;
        if (!by.has(key)) by.set(key, { id: p.id, name: p.name, g: blank() });
        const g = by.get(key).g;
        g.races++;
        Object.entries(p.marks).forEach(([no, m]) => {
          const h = hs[no];
          g.allMarks++; if (h && h.place <= 3) g.allTop3++;
          if (m === '◎') addPick(g, h);
        });
      });
      const favNo = Object.keys(hs).find((no) => hs[no].pop === 1);
      if (favNo) { fav.races++; addPick(fav, hs[favNo]); }
      const c = consensus(r);
      if (c) { cons.races++; addPick(cons, hs[c.no]); }
      const my = opt.mine && opt.mine[r.race_id];
      if (my) { mine.races++; addPick(mine, hs[my]); }
    });
    return {
      races: list.length,
      pros: [...by.values()].map((x) => ({ id: x.id, name: x.name, ...finish(x.g) })),
      fav: finish(fav), consensus: finish(cons), mine: finish(mine),
    };
  }

  const api = { rank, consensus };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.KeibaPros = api;
})(typeof window !== 'undefined' ? window : globalThis);

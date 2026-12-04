/*
 * Shared by tools/fetch-h2h.js and tools/build-h2h.js: which source covers which rivalry.
 */
'use strict';
const fs = require('fs');
const path = require('path');

const dataDir = path.join(__dirname, '..', 'src', 'data');
const datasets = {};
fs.readdirSync(dataDir).filter(f => f.endsWith('.js')).forEach(f => {
  const ds = require(path.join(dataDir, f));
  datasets[ds.key] = ds;
});
const fold = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const clubKey = n => n.club || fold(n.full);            // the same club has the same key in every dataset
const pairKey = (a, b) => [a, b].sort().join('-');
const slug = name => name.toLowerCase().replace(/[^a-z0-9]+/g, '-');   // 11v11.com team address

/* League matches since 1993-94 from football-data.co.uk: team names per competition -> dataset id.
   This is the fallback for a pairing the all-competitions sites do not have. */
const LEAGUES = {
  E0: {
    key: 'epl', name: 'Premier League',
    names: { Arsenal: 'ARS', 'Aston Villa': 'AVL', Bournemouth: 'BOU', Brentford: 'BRE', Brighton: 'BHA', Chelsea: 'CHE', Coventry: 'COV', 'Crystal Palace': 'CRY', Everton: 'EVE', Fulham: 'FUL', Hull: 'HUL', Ipswich: 'IPS', Leeds: 'LEE', Liverpool: 'LIV', 'Man City': 'MCI', 'Man United': 'MUN', Newcastle: 'NEW', "Nott'm Forest": 'NFO', Sunderland: 'SUN', Tottenham: 'TOT' }
  },
  SP1: {
    key: 'laliga', name: 'La Liga',
    names: { 'Ath Bilbao': 'ATH', 'Ath Madrid': 'ATM', Osasuna: 'OSA', Celta: 'CEL', Alaves: 'ALA', Elche: 'ELC', Barcelona: 'BAR', Getafe: 'GET', Levante: 'LEV', Malaga: 'MAL', Santander: 'RAC', Vallecano: 'RAY', 'La Coruna': 'DEP', Espanol: 'ESP', Betis: 'BET', 'Real Madrid': 'RMA', Sociedad: 'RSO', Sevilla: 'SEV', Valencia: 'VAL', Villarreal: 'VIL', Villareal: 'VIL' }
  },
  D1: {
    key: 'bundesliga', name: 'Bundesliga',
    names: { 'Bayern Munich': 'BAY', Dortmund: 'BVB', 'RB Leipzig': 'RBL', Leipzig: 'RBL', Stuttgart: 'VFB', Hoffenheim: 'TSG', Leverkusen: 'B04', Freiburg: 'SCF', 'Ein Frankfurt': 'SGE', Augsburg: 'FCA', Mainz: 'M05', 'Union Berlin': 'FCU', "M'Gladbach": 'BMG', "M'gladbach": 'BMG', Hamburg: 'HSV', 'FC Koln': 'KOE', 'Werder Bremen': 'SVW', 'Schalke 04': 'S04', Elversberg: 'SVE', Paderborn: 'SCP' }
  },
  I1: {
    key: 'seriea', name: 'Serie A',
    names: { Atalanta: 'ATA', Bologna: 'BOL', Cagliari: 'CAG', Como: 'COM', Fiorentina: 'FIO', Frosinone: 'FRO', Genoa: 'GEN', Inter: 'INT', Juventus: 'JUV', Lazio: 'LAZ', Lecce: 'LEC', Milan: 'MIL', Monza: 'MON', Napoli: 'NAP', Parma: 'PAR', Roma: 'ROM', Sassuolo: 'SAS', Torino: 'TOR', Udinese: 'UDI', Venezia: 'VEN' }
  },
  F1: {
    key: 'ligue1', name: 'Ligue 1',
    names: { Angers: 'ANG', Auxerre: 'AUX', Brest: 'BRE', 'Le Havre': 'HAC', 'Le Mans': 'LMA', Lens: 'RCL', Lille: 'LIL', Lorient: 'FCL', Lyon: 'OL', Marseille: 'OM', Monaco: 'ASM', Nice: 'NIC', 'Paris FC': 'PFC', 'Paris SG': 'PSG', Rennes: 'REN', Strasbourg: 'STR', Toulouse: 'TFC', Troyes: 'EST' },
    curtailed: { '1920': 279 }                         // the season was stopped in March 2020
  }
};

/* Every competition, league and cup and Europe, back to the 19th century.
   11v11.com has the English clubs, Transfermarkt the clubs of the other four leagues and the
   pairings between two of the five leagues. Names are the ones the sites use.
   Not used: Transfermarkt's lists for Argentina and Brazil are partial (they start in 1931 and
   1985 and miss cup ties), so they cannot give a first meeting or a full record. */
const ALL_COMPETITIONS = {
  epl: {
    source: '11V', site: '11v11',
    names: { ARS: 'Arsenal', AVL: 'Aston Villa', BOU: 'AFC Bournemouth', BRE: 'Brentford', BHA: 'Brighton and Hove Albion', CHE: 'Chelsea', COV: 'Coventry City', CRY: 'Crystal Palace', EVE: 'Everton', FUL: 'Fulham', HUL: 'Hull City', IPS: 'Ipswich Town', LEE: 'Leeds United', LIV: 'Liverpool', MCI: 'Manchester City', MUN: 'Manchester United', NEW: 'Newcastle United', NFO: 'Nottingham Forest', SUN: 'Sunderland', TOT: 'Tottenham Hotspur' }
  },
  laliga: {
    source: 'TM', site: 'Transfermarkt',
    names: { ATH: 'Athletic Bilbao', ATM: 'Atlético de Madrid', OSA: 'CA Osasuna', CEL: 'Celta de Vigo', ALA: 'Deportivo Alavés', ELC: 'Elche CF', BAR: 'FC Barcelona', GET: 'Getafe CF', LEV: 'Levante UD', MAL: 'Málaga CF', RAC: 'Racing Santander', RAY: 'Rayo Vallecano', DEP: 'Deportivo A Coruña', ESP: 'RCD Espanyol Barcelona', BET: 'Real Betis Balompié', RMA: 'Real Madrid', RSO: 'Real Sociedad', SEV: 'Sevilla FC', VAL: 'Valencia CF', VIL: 'Villarreal CF' }
  },
  ligue1: {
    source: 'TM', site: 'Transfermarkt',
    names: { ANG: 'Angers SCO', AUX: 'AJ Auxerre', BRE: 'Stade Brestois 29', HAC: 'Le Havre AC', LMA: 'Le Mans FC', RCL: 'RC Lens', LIL: 'LOSC Lille', FCL: 'FC Lorient', OL: 'Olympique Lyon', OM: 'Olympique Marseille', ASM: 'AS Monaco', NIC: 'OGC Nice', PFC: 'Paris FC', PSG: 'Paris Saint-Germain', REN: 'Stade Rennais FC', STR: 'RC Strasbourg Alsace', TFC: 'FC Toulouse', EST: 'ESTAC Troyes' }
  },
  bundesliga: {
    source: 'TM', site: 'Transfermarkt',
    names: { BAY: 'FC Bayern Munich', BVB: 'Borussia Dortmund', RBL: 'RB Leipzig', VFB: 'VfB Stuttgart', TSG: 'TSG 1899 Hoffenheim', B04: 'Bayer 04 Leverkusen', SCF: 'SC Freiburg', SGE: 'Eintracht Frankfurt', FCA: 'FC Augsburg', M05: '1.FSV Mainz 05', FCU: '1.FC Union Berlin', BMG: 'Borussia Mönchengladbach', HSV: 'Hamburger SV', KOE: '1.FC Köln', SVW: 'SV Werder Bremen', S04: 'FC Schalke 04', SVE: 'SV 07 Elversberg', SCP: 'SC Paderborn 07' }
  },
  seriea: {
    source: 'TM', site: 'Transfermarkt',
    names: { ATA: 'Atalanta BC', BOL: 'Bologna FC 1909', CAG: 'Cagliari Calcio', COM: 'Como 1907', FIO: 'ACF Fiorentina', FRO: 'Frosinone Calcio', GEN: 'Genoa CFC', INT: 'Inter Milan', JUV: 'Juventus FC', LAZ: 'SS Lazio', LEC: 'US Lecce', MIL: 'AC Milan', MON: 'AC Monza', NAP: 'SSC Napoli', PAR: 'Parma Calcio 1913', ROM: 'AS Roma', SAS: 'US Sassuolo', TOR: 'Torino FC', UDI: 'Udinese Calcio', VEN: 'Venezia FC' }
  },
  // World clubs pairings whose two clubs are in different leagues. Only clubs of the five leagues above
  // are listed: Transfermarkt's match list for the Portuguese clubs starts in 1935, long after they first met.
  world: {
    source: 'TM', site: 'Transfermarkt',
    names: { ARS: 'Arsenal FC', BAY: 'FC Bayern Munich', MCI: 'Manchester City', BAR: 'FC Barcelona', PSG: 'Paris Saint-Germain', LIV: 'Liverpool FC', INT: 'Inter Milan', CHE: 'Chelsea FC', ROM: 'AS Roma', RMA: 'Real Madrid' }
  }
};

// the league dataset a club belongs to, by club key (so that a World clubs pairing is matched to its league)
const EUROPEAN = ['epl', 'laliga', 'ligue1', 'bundesliga', 'seriea'];
const leagueOfClub = {};
EUROPEAN.forEach(key => datasets[key].nodes.forEach(n => { leagueOfClub[clubKey(n)] = key; }));

// every rivalry of every dataset: dataset, the two ids, and the league whose all-competitions source covers it (or null)
const rivalries = [];
Object.keys(datasets).forEach(key => {
  const ds = datasets[key], byId = {};
  ds.nodes.forEach(n => { byId[n.id] = n; });
  ds.links.forEach(l => {
    let league = null;
    if (ds.nation) league = 'nations';
    else if (key !== 'world' && ALL_COMPETITIONS[key]) league = key;
    else if (key === 'world') {
      const la = leagueOfClub[clubKey(byId[l.a])], lb = leagueOfClub[clubKey(byId[l.b])];
      const names = ALL_COMPETITIONS.world.names;
      league = la && la === lb ? la : names[l.a] && names[l.b] ? 'world' : null;
    }
    rivalries.push({ dataset: key, a: l.a, b: l.b, league });
  });
});

// the distinct pairings of each all-competitions source
function pairings(league) {
  const seen = new Set(), out = [];
  rivalries.forEach(r => {
    if (r.league !== league) return;
    const ids = [r.a, r.b].sort(), k = ids.join('-');
    if (seen.has(k)) return;
    seen.add(k);
    out.push({ a: ids[0], b: ids[1], key: k });
  });
  return out;
}

module.exports = { datasets, fold, clubKey, pairKey, slug, LEAGUES, ALL_COMPETITIONS, rivalries, pairings };

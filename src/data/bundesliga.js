/*
 * Bundesliga (Germany) — 2026–27 season
 * color = primary kit colour, ring = secondary colour, lat/lon = stadium.
 * Rivalry intensity (w, 1–10) is an editorial judgement.
 */
module.exports = {
  key: 'bundesliga',
  tab: 'Bundesliga',
  title: 'Bundesliga rivalry graph',
  season: '2026–27 season',
  unit: 'club',
  unitPlural: 'clubs',
  typeLabels: { derby: 'Local derby', historic: 'Historic', modern: 'Modern' },
  source: 'Club list: 2026–27 Bundesliga (Schalke 04, Elversberg and Paderborn promoted). Rivalries compiled from Wikipedia’s survey of German football rivalries and the clubs’ own derby histories.',
  about: [
    'Intensity is an editorial judgement, not a statistic. It weighs how deep the animosity runs, how much the fixture matters to fans and how recently the clubs have met.',
    'Only the 18 clubs in the 2026–27 Bundesliga are shown. Wolfsburg, Heidenheim and St. Pauli were relegated in 2025–26, so the Hamburg derby is missing; Hertha BSC, Kaiserslautern, Nürnberg, Fortuna Düsseldorf and 1860 Munich are also outside the top flight. Pick a club to see who it dislikes outside the league.'
  ],
  nodes: [
    { id:'BAY', name:'Bayern',       full:'FC Bayern München',          color:'#DC052D', ring:'#FFFFFF', ink:'#FFFFFF', club:'bayern-munich', aka:['Bayern Munich','FC Bayern Munich'], lat:48.2188, lon:11.6247, region:'Bavaria (Munich)',                     outside:['1860 Munich','1. FC Nürnberg'] },
    { id:'BVB', name:'Dortmund',     full:'Borussia Dortmund',          color:'#FDE100', ring:'#111111', ink:'#111111', aka:['BVB 09'], lat:51.4926, lon:7.4519,  region:'North Rhine-Westphalia (Ruhr)',      outside:['Bochum','Duisburg'] },
    { id:'RBL', name:'RB Leipzig',   full:'RB Leipzig',                 color:'#FFFFFF', ring:'#DD0741', ink:'#DD0741', aka:['Red Bull Leipzig'], lat:51.3459, lon:12.3483, region:'Saxony (Leipzig)',                     outside:['Dynamo Dresden','Lokomotive Leipzig'] },
    { id:'VFB', name:'Stuttgart',    full:'VfB Stuttgart',              color:'#FFFFFF', ring:'#E32219', ink:'#E32219', lat:48.7923, lon:9.2321,  region:'Baden-Württemberg (Stuttgart)',       outside:['Karlsruher SC','Stuttgarter Kickers'] },
    { id:'TSG', name:'Hoffenheim',   full:'TSG 1899 Hoffenheim',        color:'#1C63B7', ring:'#FFFFFF', ink:'#FFFFFF', aka:['TSG Hoffenheim'], lat:49.2385, lon:8.8875,  region:'Baden-Württemberg (Sinsheim)',        outside:['Karlsruher SC','1. FC Kaiserslautern'] },
    { id:'B04', name:'Leverkusen',   full:'Bayer 04 Leverkusen',        color:'#E32221', ring:'#111111', ink:'#FFFFFF', aka:['Bayer Leverkusen'], lat:51.0382, lon:7.0022,  region:'North Rhine-Westphalia (Rhineland)',  outside:['Fortuna Düsseldorf'] },
    { id:'SCF', name:'Freiburg',     full:'SC Freiburg',                color:'#D4001A', ring:'#111111', ink:'#FFFFFF', lat:48.0211, lon:7.8298,  region:'Baden-Württemberg (Freiburg)',        outside:['Karlsruher SC'] },
    { id:'SGE', name:'Frankfurt',    full:'Eintracht Frankfurt',        color:'#E1000F', ring:'#111111', ink:'#FFFFFF', lat:50.0686, lon:8.6455,  region:'Hesse (Frankfurt)',                   outside:['Kickers Offenbach','1. FC Kaiserslautern'] },
    { id:'FCA', name:'Augsburg',     full:'FC Augsburg',                color:'#FFFFFF', ring:'#BA3733', ink:'#BA3733', lat:48.3231, lon:10.8861, region:'Bavaria (Augsburg)',                   outside:['1860 Munich'] },
    { id:'M05', name:'Mainz 05',     full:'1. FSV Mainz 05',            color:'#C3141E', ring:'#FFFFFF', ink:'#FFFFFF', lat:49.9839, lon:8.2243,  region:'Rhineland-Palatinate (Mainz)',        outside:['1. FC Kaiserslautern'] },
    { id:'FCU', name:'Union Berlin', full:'1. FC Union Berlin',         color:'#D4001A', ring:'#F5D000', ink:'#FFFFFF', lat:52.4571, lon:13.5680, region:'Berlin',                              outside:['Hertha BSC','Dynamo Dresden','Hansa Rostock'] },
    { id:'BMG', name:'Gladbach',     full:'Borussia Mönchengladbach',   color:'#FFFFFF', ring:'#111111', ink:'#111111', aka:['Borussia M\'gladbach'], lat:51.1745, lon:6.3855,  region:'North Rhine-Westphalia (Rhineland)',  outside:['Fortuna Düsseldorf'] },
    { id:'HSV', name:'Hamburger SV', full:'Hamburger SV',               color:'#0A3F86', ring:'#FFFFFF', ink:'#FFFFFF', lat:53.5871, lon:9.8986,  region:'Hamburg',                             outside:['FC St. Pauli'] },
    { id:'KOE', name:'Köln',         full:'1. FC Köln',                 color:'#FFFFFF', ring:'#ED1C24', ink:'#ED1C24', aka:['Cologne'], lat:50.9335, lon:6.8751,  region:'North Rhine-Westphalia (Cologne)',    outside:['Fortuna Düsseldorf'] },
    { id:'SVW', name:'Werder',       full:'SV Werder Bremen',           color:'#1D9053', ring:'#FFFFFF', ink:'#FFFFFF', lat:53.0664, lon:8.8376,  region:'Bremen',                              outside:[] },
    { id:'S04', name:'Schalke 04',   full:'FC Schalke 04',              color:'#004D9D', ring:'#FFFFFF', ink:'#FFFFFF', lat:51.5546, lon:7.0676,  region:'North Rhine-Westphalia (Ruhr)',      outside:['Bochum','Rot-Weiss Essen'] },
    { id:'SVE', name:'Elversberg',   full:'SV Elversberg',              color:'#FFFFFF', ring:'#111111', ink:'#111111', lat:49.3189, lon:7.1219,  region:'Saarland (Spiesen-Elversberg)',       outside:['1. FC Saarbrücken','1. FC Kaiserslautern'] },
    { id:'SCP', name:'Paderborn',    full:'SC Paderborn 07',            color:'#005CA9', ring:'#111111', ink:'#FFFFFF', lat:51.7145, lon:8.7470,  region:'North Rhine-Westphalia (East Westphalia)', outside:['Arminia Bielefeld'] }
  ],
  links: [
    { a:'BAY', b:'BVB', w:10, type:'historic', name:'Der Klassiker', note:'Germany’s biggest fixture: Bayern against the only club that has consistently challenged their dominance, including the 2013 Champions League final.' },
    { a:'BVB', b:'S04', w:10, type:'derby',    name:'Revierderby', note:'The Ruhr derby between the two most successful clubs of Germany’s industrial heartland, first played in 1925. The sides have met more than 150 times, and the fixture has repeatedly been marred by crowd trouble.' },
    { a:'HSV', b:'SVW', w:9,  type:'derby',    name:'Nordderby', note:'The northern derby between Germany’s two most successful Hanseatic clubs, and the most played derby in Bundesliga history.' },
    { a:'KOE', b:'BMG', w:8,  type:'derby',    name:'Rheinderby', note:'The Rhine derby, first played in 1950, between two clubs whose grounds are about 55 km apart.' },
    { a:'BAY', b:'HSV', w:7,  type:'historic', name:'Nord-Süd-Gipfel', note:'The north–south summit: for decades the Bundesliga’s most evocative fixture, pitting the record champions against the north’s only European champions (1983).' },
    { a:'BAY', b:'SVW', w:7,  type:'historic', name:'Nord-Süd Klassiker', note:'The north–south classic between the record champions and the north’s most successful club. It is the most frequently played fixture in Bundesliga history.' },
    { a:'SGE', b:'M05', w:7,  type:'derby',    name:'Rhein-Main-Derby', note:'The Rhine–Main derby between Frankfurt and Mainz, 40 km apart, with two of Germany’s most vocal fan scenes.' },
    { a:'BAY', b:'VFB', w:6,  type:'historic', name:'Südderby', note:'The southern derby between Bavaria and Swabia, and a fixture that has produced some of the Bundesliga’s most dramatic finishes.' },
    { a:'BAY', b:'S04', w:6,  type:'historic', note:'Schalke were minutes from the 2001 title when Patrik Andersson scored the winner for Bayern in Gelsenkirchen. Bayern also beat Schalke 4–0 in the 2020 DFB-Pokal final.' },
    { a:'BVB', b:'BMG', w:6,  type:'derby',    name:'Borussen-Derby', note:'The Borussia derby between two clubs that share a name, and a rivalry that peaked when both were title contenders in the 1970s and 1980s.' },
    { a:'KOE', b:'B04', w:6,  type:'derby',    name:'Rheinderby', note:'The second Rhine derby: Köln against Leverkusen, two clubs from the same region whose fans have no love lost.' },
    { a:'VFB', b:'SCF', w:5,  type:'derby',    name:'Baden-Schwaben-Derby', note:'The Baden–Swabia derby between Stuttgart and Freiburg, the two biggest clubs of Baden-Württemberg.' },
    { a:'B04', b:'BAY', w:5,  type:'modern',   note:'Leverkusen’s unbeaten 2023–24 title win was the first time Bayern had been dethroned in 11 years; Bayern then beat them in the 2025 Supercup.' },
    { a:'VFB', b:'TSG', w:4,  type:'derby',    note:'A Baden-Württemberg derby between Stuttgart and Hoffenheim, 90 km apart, that has become one of the league’s more ill-tempered regional fixtures.' },
    { a:'BMG', b:'B04', w:4,  type:'derby',    name:'Rheinland-Derby', note:'A Rhineland derby between two neighbours 30 km apart.' },
    { a:'FCA', b:'VFB', w:4,  type:'derby',    name:'Schwabenderby', note:'The Swabian derby between Augsburg and Stuttgart, the two biggest clubs of the Swabian-speaking lands.' },
    { a:'RBL', b:'BVB', w:4,  type:'modern',   note:'Dortmund beat Leipzig 2–1 in the 2017 DFB-Pokal final, and the two have repeatedly fought over the top four since Leipzig’s promotion in 2016.' },
    { a:'RBL', b:'BAY', w:4,  type:'modern',   note:'Leipzig won the 2023 DFL Supercup 3–0 against Bayern, and the fixture has become the Bundesliga’s newest competitive rivalry.' },
    { a:'B04', b:'BVB', w:4,  type:'modern',   note:'Leverkusen and Dortmund have been the two most consistent challengers to Bayern in the 2020s, and their meetings have repeatedly gone against the form book.' },
    { a:'SCF', b:'TSG', w:3,  type:'derby',    note:'A Baden derby between two clubs 130 km apart who have often traded places in the table.' },
    { a:'FCA', b:'BAY', w:3,  type:'derby',    note:'A Bavarian derby in name only: Augsburg’s real hatred is reserved for 1860 Munich, who are not in the Bundesliga.' }
  ]
};

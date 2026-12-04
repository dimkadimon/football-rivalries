/*
 * Ligue 1 (France) — 2026–27 season
 * color = primary kit colour, ring = secondary colour, lat/lon = stadium.
 * Rivalry intensity (w, 1–10) is an editorial judgement.
 */
module.exports = {
  key: 'ligue1',
  tab: 'Ligue 1',
  title: 'Ligue 1 rivalry graph',
  season: '2026–27 season',
  unit: 'club',
  unitPlural: 'clubs',
  typeLabels: { derby: 'Local derby', historic: 'Historic', modern: 'Modern' },
  source: 'Club list: 2026–27 Ligue 1 (Troyes and Le Mans promoted). Rivalries compiled from the LFP’s list of French derbies and Wikipedia’s survey of French football rivalries.',
  about: [
    'Intensity is an editorial judgement, not a statistic. It weighs how deep the animosity runs, how much the fixture matters to fans and how recently the clubs have met.',
    'Only the 18 clubs in the 2026–27 Ligue 1 are shown. Metz and Nantes were relegated in 2025–26, so the Derby de la Lorraine and the Breton derby against Nantes are missing; Saint-Étienne, Bordeaux and Montpellier are also outside the top flight. Pick a club to see who it dislikes outside the league.'
  ],
  nodes: [
    { id:'ANG', name:'Angers',      full:'Angers SCO',             color:'#111111', ring:'#FFFFFF', ink:'#FFFFFF', pattern:'stripes', lat:47.4600, lon:-0.5310, region:'Pays de la Loire (Angers)',       outside:['Nantes','Laval','Tours'] },
    { id:'AUX', name:'Auxerre',     full:'AJ Auxerre',             color:'#FFFFFF', ring:'#005CA9', ink:'#005CA9', lat:47.7856, lon:3.5883,  region:'Burgundy (Auxerre)',              outside:['Dijon','Nancy'] },
    { id:'BRE', name:'Brest',       full:'Stade Brestois 29',      color:'#E30613', ring:'#FFFFFF', ink:'#FFFFFF', lat:48.4029, lon:-4.4617, region:'Brittany (Brest)',                outside:['Guingamp','Nantes'] },
    { id:'HAC', name:'Le Havre',    full:'Le Havre AC',            color:'#0B1F4D', ring:'#7EC8E3', ink:'#FFFFFF', pattern:'halves', lat:49.4989, lon:0.1697,  region:'Normandy (Le Havre)',            outside:['Caen','Rouen'] },
    { id:'LMA', name:'Le Mans',     full:'Le Mans FC',             color:'#E30613', ring:'#FFD100', ink:'#FFFFFF', lat:47.9556, lon:0.2075,  region:'Pays de la Loire (Le Mans)',     outside:['Laval','Tours'] },
    { id:'RCL', name:'Lens',        full:'RC Lens',                color:'#EC1C24', ring:'#FFF200', ink:'#FFFFFF', pattern:'stripes', lat:50.4327, lon:2.8148,  region:'Hauts-de-France (Lens)',         outside:['Arras','Valenciennes'] },
    { id:'LIL', name:'Lille',       full:'LOSC Lille',             color:'#E01E13', ring:'#1D2342', ink:'#FFFFFF', lat:50.6120, lon:3.1304,  region:'Hauts-de-France (Lille)',        outside:['Valenciennes','Amiens'] },
    { id:'FCL', name:'Lorient',     full:'FC Lorient',             color:'#F36F21', ring:'#111111', ink:'#FFFFFF', lat:47.7489, lon:-3.3692, region:'Brittany (Lorient)',              outside:['Guingamp','Nantes'] },
    { id:'OL',  name:'Lyon',        full:'Olympique Lyonnais',     color:'#FFFFFF', ring:'#1B3E88', ink:'#1B3E88', lat:45.7653, lon:4.9822,  region:'Auvergne-Rhône-Alpes (Lyon)',   outside:['Saint-Étienne','Grenoble'] },
    { id:'OM',  name:'Marseille',   full:'Olympique de Marseille', color:'#FFFFFF', ring:'#2FAEE0', ink:'#0B2A4A', aka:['Olympique Marseille'], lat:43.2699, lon:5.3959,  region:'Provence (Marseille)',           outside:['Saint-Étienne','Bordeaux'] },
    { id:'ASM', name:'Monaco',      full:'AS Monaco',              color:'#E51B24', ring:'#FFFFFF', ink:'#FFFFFF', pattern:'sash', lat:43.7276, lon:7.4155,  region:'Monaco (Côte d’Azur)',           outside:[] },
    { id:'NIC', name:'Nice',        full:'OGC Nice',               color:'#D4001A', ring:'#111111', ink:'#FFFFFF', pattern:'stripes', lat:43.7046, lon:7.1927,  region:'Côte d’Azur (Nice)',             outside:[] },
    { id:'PFC', name:'Paris FC',    full:'Paris FC',               color:'#0B2A5B', ring:'#FFFFFF', ink:'#FFFFFF', lat:48.8430, lon:2.2527,  region:'Île-de-France (Paris)',          outside:['Red Star','Créteil'] },
    { id:'PSG', name:'Paris SG',    full:'Paris Saint-Germain',    color:'#004170', ring:'#DA291C', ink:'#FFFFFF', pattern:'band', lat:48.8414, lon:2.2530,  region:'Île-de-France (Paris)',          outside:[] },
    { id:'REN', name:'Rennes',      full:'Stade Rennais',          color:'#E30613', ring:'#111111', ink:'#FFFFFF', lat:48.1073, lon:-1.7127, region:'Brittany (Rennes)',              outside:['Nantes','Guingamp'] },
    { id:'STR', name:'Strasbourg',  full:'RC Strasbourg Alsace',   color:'#0072CE', ring:'#FFFFFF', ink:'#FFFFFF', lat:48.5601, lon:7.7551,  region:'Grand Est (Strasbourg)',         outside:['Metz','Nancy','Mulhouse'] },
    { id:'TFC', name:'Toulouse',    full:'Toulouse FC',            color:'#6C3B9E', ring:'#FFFFFF', ink:'#FFFFFF', lat:43.5833, lon:1.4342,  region:'Occitanie (Toulouse)',           outside:['Bordeaux','Montpellier','Nîmes','Saint-Étienne'] },
    { id:'EST', name:'Troyes',      full:'ESTAC Troyes',           color:'#0055A4', ring:'#FFFFFF', ink:'#FFFFFF', lat:48.3073, lon:4.0987,  region:'Grand Est (Troyes)',             outside:['Reims','Nancy','Sedan'] }
  ],
  links: [
    { a:'PSG', b:'OM',  w:10, type:'historic', name:'Le Classique', note:'France’s biggest fixture. It began with PSG’s first competitive game, a 1–1 draw with Marseille in 1971, and grew through the title battles and the 1993 match-fixing scandal that cost Marseille the league.' },
    { a:'OL',  b:'OM',  w:9,  type:'historic', name:'Choc de la Ligue', note:'The “Olympico” between France’s two most decorated provincial clubs, which became a title rivalry in the 2000s when Lyon’s seven straight titles were chased by Marseille.' },
    { a:'RCL', b:'LIL', w:8,  type:'derby',    name:'Derby du Nord', note:'The northern derby between Lens and Lille, barely 30 km apart. It is one of French football’s most volatile fixtures, with repeated crowd trouble.' },
    { a:'PSG', b:'PFC', w:7,  type:'derby',    name:'Derby de Paris', note:'The Paris derby. Paris FC and Paris Saint-Germain were one club until the 1972 split, they last met in the league in 1979, and their grounds are barely 300 metres apart.' },
    { a:'ASM', b:'NIC', w:7,  type:'derby',    name:'Derby de la Côte d’Azur', note:'The Côte d’Azur derby between Monaco and Nice, 20 km apart.' },
    { a:'PSG', b:'OL',  w:6,  type:'historic', note:'The capital against the provinces’ most successful club: Lyon’s seven titles and PSG’s Qatari-era dominance made this the league’s main event of the 2010s.' },
    { a:'OM',  b:'NIC', w:6,  type:'derby',    name:'Derby de la Provence', note:'The Provence derby between Marseille and Nice, the region’s two biggest cities.' },
    { a:'REN', b:'FCL', w:6,  type:'derby',    name:'Derby breton', note:'The Breton derby between Rennes and Lorient, the two clubs that have fought over the region’s bragging rights since Lorient’s rise in the 2000s.' },
    { a:'REN', b:'BRE', w:5,  type:'derby',    name:'Derby breton', note:'The Breton derby between the region’s two biggest clubs.' },
    { a:'ANG', b:'LMA', w:5,  type:'derby',    name:'Derby du Maine', note:'The Maine derby between Angers and Le Mans, 90 km apart, returns to the top flight with Le Mans’ promotion.' },
    { a:'PSG', b:'LIL', w:5,  type:'modern',   note:'Lille pipped PSG to the 2020–21 title by a single point, and their meetings have been among the most competitive of the PSG era.' },
    { a:'OL',  b:'ASM', w:4,  type:'modern',   note:'Lyon and Monaco were the two powers of the early 2000s: Monaco won the 2000 title and Lyon then took seven in a row, with Monaco usually the chasing side.' },
    { a:'FCL', b:'BRE', w:4,  type:'derby',    name:'Derby breton', note:'The Breton derby between two coastal clubs 110 km apart.' },
    { a:'AUX', b:'EST', w:4,  type:'derby',    name:'Derby de Bourgogne', note:'The Burgundy derby between Auxerre and Troyes, 100 km apart. This is their first top-flight meeting since 2016.' },
    { a:'PSG', b:'ASM', w:4,  type:'modern',   note:'Monaco won the 2016–17 title by beating PSG 2–0 at the Parc des Princes, and the fixture has been a regular top-of-the-table meeting since.' },
    { a:'ANG', b:'REN', w:3,  type:'derby',    note:'A derby of the west between Angers and Rennes, two clubs that have often been in the same division.' }
  ]
};

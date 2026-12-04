/*
 * Campeonato Brasileiro Série A (Brazil) — 2026 season
 * color = primary kit colour, ring = secondary colour, lat/lon = stadium.
 * Rivalry intensity (w, 1–10) is an editorial judgement.
 */
module.exports = {
  key: 'brasileirao',
  tab: 'Brazil',
  title: 'Brasileirão Série A rivalry graph',
  season: '2026 season',
  unit: 'club',
  unitPlural: 'clubs',
  typeLabels: { derby: 'Local derby', historic: 'Historic', modern: 'Modern' },
  source: 'Club list: 2026 Série A (champions Flamengo; Botafogo, Internacional, Remo and Chapecoense relegated). Rivalries compiled from the clubs’ classic derby names and Wikipedia’s survey of Brazilian football rivalries.',
  about: [
    'Intensity is an editorial judgement, not a statistic. It weighs how deep the animosity runs, how much the fixture matters to fans and how recently the clubs have met.',
    'Only the 20 clubs in the 2026 Série A are shown. Internacional were relegated in 2025–26, so the Gre-Nal is missing; Botafogo are also down, along with Remo and Chapecoense. Pick a club to see who it dislikes outside the league.'
  ],
  nodes: [
    { id:'CAP', name:'Athletico-PR',  full:'Athletico Paranaense',    color:'#E30613', ring:'#111111', ink:'#FFFFFF', aka:['Athletico PR','Atletico Paranaense'], lat:-25.4482, lon:-49.2769, region:'Paraná (Curitiba)',            outside:['Paraná Clube','Operário Ferroviário'] },
    { id:'CAM', name:'Atlético-MG',   full:'Atlético Mineiro',        color:'#111111', ring:'#FFFFFF', ink:'#FFFFFF', pattern:'stripes', aka:['Atletico MG','Galo'], lat:-19.9297, lon:-44.0142, region:'Minas Gerais (Belo Horizonte)', outside:['América Mineiro','Villa Nova'] },
    { id:'BAH', name:'Bahia',         full:'EC Bahia',                color:'#0055A4', ring:'#E30613', ink:'#FFFFFF', lat:-12.9789, lon:-38.5044, region:'Bahia (Salvador)',             outside:['Juazeirense','Ceará'] },
    { id:'BOT', name:'Botafogo',      full:'Botafogo FR',             color:'#111111', ring:'#FFFFFF', ink:'#FFFFFF', pattern:'stripes', aka:['Fogao'], lat:-22.8917, lon:-43.2306, region:'Rio de Janeiro',               outside:[] },
    { id:'CHA', name:'Chapecoense',   full:'Chapecoense',             color:'#007A3D', ring:'#FFFFFF', ink:'#FFFFFF', lat:-27.2672, lon:-52.6703, region:'Santa Catarina (Chapecó)',      outside:['Avaí','Figueirense','Joinville'] },
    { id:'COR', name:'Corinthians',   full:'SC Corinthians Paulista', color:'#FFFFFF', ring:'#111111', ink:'#111111', aka:['SCCP'], lat:-23.5453, lon:-46.4742, region:'São Paulo (capital)',           outside:['Guarani','Ponte Preta'] },
    { id:'CFC', name:'Coritiba',      full:'Coritiba FBC',            color:'#007A3D', ring:'#FFFFFF', ink:'#FFFFFF', lat:-25.4219, lon:-49.2619, region:'Paraná (Curitiba)',            outside:['Paraná Clube','Operário Ferroviário'] },
    { id:'CRU', name:'Cruzeiro',     full:'Cruzeiro EC',            color:'#0033A0', ring:'#FFFFFF', ink:'#FFFFFF', lat:-19.8659, lon:-43.9711, region:'Minas Gerais (Belo Horizonte)', outside:['América Mineiro'] },
    { id:'FLA', name:'Flamengo',      full:'CR Flamengo',             color:'#C8102E', ring:'#111111', ink:'#FFFFFF', pattern:'hoops', aka:['Mengao'], lat:-22.9121, lon:-43.2302, region:'Rio de Janeiro',               outside:[] },
    { id:'FLU', name:'Fluminense',    full:'Fluminense FC',           color:'#7A1C2E', ring:'#007A3D', ink:'#FFFFFF', pattern:'stripes', lat:-22.9121, lon:-43.2302, region:'Rio de Janeiro',               outside:[] },
    { id:'GRE', name:'Grêmio',        full:'Grêmio FBPA',             color:'#0D80BF', ring:'#111111', ink:'#FFFFFF', pattern:'stripes', lat:-29.9737, lon:-51.1943, region:'Rio Grande do Sul (Porto Alegre)', outside:['Juventude','Caxias'] },
    { id:'SCI', name:'Internacional', full:'SC Internacional',        color:'#E30613', ring:'#FFFFFF', ink:'#FFFFFF', pattern:'hoops', aka:['Inter RS','Internacional RS'], lat:-30.0654, lon:-51.2359, region:'Rio Grande do Sul (Porto Alegre)', outside:['Juventude','Caxias'] },
    { id:'MIR', name:'Mirassol',      full:'Mirassol FC',             color:'#FFD100', ring:'#007A3D', ink:'#0B2A4A', lat:-20.8181, lon:-49.5064, region:'São Paulo (interior)',          outside:['Novorizontino','América-SP'] },
    { id:'PAL', name:'Palmeiras',     full:'SE Palmeiras',            color:'#007A3D', ring:'#FFFFFF', ink:'#FFFFFF', lat:-23.5275, lon:-46.6784, region:'São Paulo (capital)',           outside:['Guarani','Ponte Preta'] },
    { id:'RBB', name:'Bragantino',    full:'Red Bull Bragantino',     color:'#FFFFFF', ring:'#DD0741', ink:'#DD0741', aka:['RB Bragantino'], lat:-22.9654, lon:-46.5425, region:'São Paulo (interior)',          outside:['Guarani','Ponte Preta'] },
    { id:'REM', name:'Remo',          full:'Clube do Remo',           color:'#0B1F4D', ring:'#FFFFFF', ink:'#FFFFFF', lat:-1.4372,  lon:-48.4686, region:'Pará (Belém)',                  outside:['Paysandu','Águia de Marabá'] },
    { id:'SAN', name:'Santos',        full:'Santos FC',               color:'#FFFFFF', ring:'#111111', ink:'#111111', lat:-23.9618, lon:-46.3336, region:'São Paulo (Baixada Santista)',  outside:['Jabaquara','Portuguesa'] },
    { id:'SAO', name:'São Paulo',     full:'São Paulo FC',            color:'#E30613', ring:'#111111', ink:'#FFFFFF', aka:['SPFC'], lat:-23.6001, lon:-46.7203, region:'São Paulo (capital)',           outside:['Guarani','Ponte Preta'] },
    { id:'VAS', name:'Vasco',         full:'CR Vasco da Gama',        color:'#111111', ring:'#FFFFFF', ink:'#FFFFFF', lat:-22.8911, lon:-43.2281, region:'Rio de Janeiro',               outside:[] },
    { id:'VIT', name:'Vitória',       full:'EC Vitória',              color:'#E30613', ring:'#111111', ink:'#FFFFFF', pattern:'hoops', lat:-12.9442, lon:-38.4211, region:'Bahia (Salvador)',             outside:['Juazeirense','Ceará'] }
  ],
  links: [
    { a:'COR', b:'PAL', w:10, type:'derby',    name:'Derby Paulista', note:'The São Paulo derby between the state’s two most popular clubs, and the biggest fixture in Brazilian club football.' },
    { a:'FLA', b:'FLU', w:9,  type:'derby',    name:'Fla-Flu', note:'The “clássico das multidões”, first played in 1912, and the most famous derby in Brazil.' },
    { a:'FLA', b:'VAS', w:9,  type:'derby',    name:'Clássico dos Milhões', note:'The “classic of the millions”, a clash of Rio de Janeiro’s two biggest fan bases.' },
    { a:'BOT', b:'FLA', w:9,  type:'derby',    name:'Clássico da Rivalidade', note:'The “classic of rivalry”: the two clubs that have fought most often for the Rio championship, in one of the most played fixtures in Brazilian football.' },
    { a:'GRE', b:'SCI', w:9,  type:'derby',    name:'Gre-Nal', note:'The Porto Alegre derby, first played in 1909, and the most intense in southern Brazil.' },
    { a:'CAM', b:'CRU', w:9,  type:'derby',    name:'Clássico Mineiro', note:'The Minas Gerais derby between Atlético and Cruzeiro, first played in 1921, the biggest fixture in the state.' },
    { a:'BAH', b:'VIT', w:8,  type:'derby',    name:'Ba-Vi', note:'The Salvador derby between Bahia and Vitória, the two biggest clubs of the north-east.' },
    { a:'CAP', b:'CFC', w:8,  type:'derby',    name:'Atletiba', note:'The Paraná derby between Athletico and Coritiba, the two biggest clubs in the state, whose grounds are a few kilometres apart in Curitiba.' },
    { a:'COR', b:'SAO', w:7,  type:'derby',    name:'Clássico Majestoso', note:'The “majestic classic” between Corinthians and São Paulo, the two clubs with the biggest fan bases in the state capital.' },
    { a:'PAL', b:'SAO', w:7,  type:'derby',    name:'Choque-Rei', note:'The “clash of kings” between Palmeiras and São Paulo, a fixture that has decided state and national titles.' },
    { a:'SAN', b:'COR', w:7,  type:'derby',    name:'Clássico Alvinegro', note:'The “black-and-white classic” between Santos and Corinthians, two of the most decorated clubs in Brazil.' },
    { a:'FLU', b:'VAS', w:7,  type:'derby',    name:'Clássico das Laranjeiras', note:'The Laranjeiras derby, named after Fluminense’s stadium, between two clubs that have shared the Maracanã for decades.' },
    { a:'BOT', b:'VAS', w:7,  type:'derby',    name:'Clássico da Colina', note:'The “classic of the hill”, named after Vasco’s São Januário stadium, between two of Rio’s traditional clubs.' },
    { a:'BOT', b:'FLU', w:6,  type:'derby',    name:'Clássico Vovô', note:'The “grandfather classic”, the oldest derby in Brazil, first played in 1904.' },
    { a:'FLA', b:'PAL', w:6,  type:'modern',   note:'The two clubs that have dominated Brazilian football in the 2020s: Palmeiras beat Flamengo 2–1 in the 2021 Copa Libertadores final in Montevideo.' },
    { a:'FLA', b:'COR', w:5,  type:'historic', note:'Flamengo beat Corinthians in the 1982 Copa Libertadores semi-final on their way to the title, and the two clubs have the two biggest fan bases in Brazil.' },
    { a:'SAN', b:'PAL', w:5,  type:'derby',    name:'Clássico da Saudade', note:'The “classic of longing”, named for the great Santos and Palmeiras sides of the 1950s and 1960s.' },
    { a:'SAN', b:'SAO', w:5,  type:'derby',    name:'Clássico San-São', note:'The derby between Santos and São Paulo, two clubs from the same state with a long history of title fights.' },
    { a:'PAL', b:'VAS', w:4,  type:'historic', note:'Palmeiras beat Vasco in the 1998 Copa do Brasil final, and the clubs have met in several other domestic finals.' },
    { a:'CAM', b:'PAL', w:4,  type:'modern',   note:'Palmeiras beat Atlético Mineiro on penalties in the 2021 Copa Libertadores semi-final after two draws.' },
    { a:'CRU', b:'PAL', w:4,  type:'historic', note:'Cruzeiro beat Palmeiras in the 1996 Copa do Brasil final, the first of several meetings between two of Brazil’s most successful clubs.' },
    { a:'PAL', b:'BOT', w:4,  type:'modern',   note:'Two of the 2020s’ title winners, whose meetings in the Copa Libertadores and the league have turned a fixture of convenience into a genuine grudge.' }
  ]
};

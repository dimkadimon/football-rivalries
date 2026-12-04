/*
 * Serie A (Italy) — 2026–27 season
 * color = primary kit colour, ring = secondary colour, lat/lon = stadium.
 * Rivalry intensity (w, 1–10) is an editorial judgement.
 */
module.exports = {
  key: 'seriea',
  tab: 'Serie A',
  title: 'Serie A rivalry graph',
  season: '2026–27 season',
  unit: 'club',
  unitPlural: 'clubs',
  typeLabels: { derby: 'Local derby', historic: 'Historic', modern: 'Modern' },
  source: 'Club list: 2026–27 Serie A (Venezia, Frosinone and Monza promoted). Rivalries compiled from the Lega Serie A’s list of derbies and Wikipedia’s survey of Italian football rivalries.',
  about: [
    'Intensity is an editorial judgement, not a statistic. It weighs how deep the animosity runs, how much the fixture matters to fans and how recently the clubs have met.',
    'Only the 20 clubs in the 2026–27 Serie A are shown. Cremonese, Hellas Verona and Pisa were relegated in 2025–26, and Sampdoria, Palermo, Bari, Salernitana and Padova are outside the top flight, so the Derby della Lanterna and several southern derbies are missing. Pick a club to see who it dislikes outside the league.'
  ],
  nodes: [
    { id:'ATA', name:'Atalanta',   full:'Atalanta BC',          color:'#1E71B8', ring:'#111111', ink:'#FFFFFF', pattern:'stripes', aka:['Atalanta Bergamo'], lat:45.7089, lon:9.6808,  region:'Lombardy (Bergamo)',               outside:['Brescia'] },
    { id:'BOL', name:'Bologna',    full:'Bologna FC',           color:'#1A2F48', ring:'#A21C26', ink:'#FFFFFF', pattern:'stripes', lat:44.4923, lon:11.3096, region:'Emilia-Romagna (Bologna)',         outside:['Modena','SPAL'] },
    { id:'CAG', name:'Cagliari',   full:'Cagliari Calcio',      color:'#A50021', ring:'#0B1F4D', ink:'#FFFFFF', lat:39.2000, lon:9.1372,  region:'Sardinia (Cagliari)',              outside:['Palermo'] },
    { id:'COM', name:'Como',       full:'Como 1907',            color:'#0054A6', ring:'#FFFFFF', ink:'#FFFFFF', lat:45.8131, lon:9.0761,  region:'Lombardy (Como)',                  outside:['Lecco','Varese'] },
    { id:'FIO', name:'Fiorentina', full:'ACF Fiorentina',       color:'#482E92', ring:'#FFFFFF', ink:'#FFFFFF', aka:['AC Fiorentina'], lat:43.7808, lon:11.2822, region:'Tuscany (Florence)',               outside:['Siena','Empoli','Pisa'] },
    { id:'FRO', name:'Frosinone',  full:'Frosinone Calcio',     color:'#FFD100', ring:'#0054A6', ink:'#0B2A4A', lat:41.6341, lon:13.3218, region:'Lazio (Frosinone)',                outside:['Benevento','Latina'] },
    { id:'GEN', name:'Genoa',      full:'Genoa CFC',            color:'#A6192E', ring:'#0B1F4D', ink:'#FFFFFF', lat:44.4164, lon:8.9526,  region:'Liguria (Genoa)',                  outside:['Sampdoria'] },
    { id:'INT', name:'Inter',      full:'Inter Milan',          color:'#010E80', ring:'#111111', ink:'#FFFFFF', pattern:'stripes', aka:['Internazionale','FC Internazionale Milano','FC Internazionale','Inter Milano'], lat:45.4781, lon:9.1240,  region:'Lombardy (Milan)',                 outside:[] },
    { id:'JUV', name:'Juventus',   full:'Juventus',             color:'#FFFFFF', ring:'#111111', ink:'#111111', pattern:'stripes', aka:['Juventus FC'], lat:45.1096, lon:7.6413,  region:'Piedmont (Turin)',                 outside:[] },
    { id:'LAZ', name:'Lazio',      full:'SS Lazio',             color:'#87D8F7', ring:'#FFFFFF', ink:'#0B2A4A', lat:41.9341, lon:12.4547, region:'Lazio (Rome)',                     outside:[] },
    { id:'LEC', name:'Lecce',      full:'US Lecce',             color:'#FFD400', ring:'#D4001A', ink:'#0B2A4A', pattern:'stripes', lat:40.3652, lon:18.2079, region:'Apulia (Lecce)',                   outside:['Bari','Salernitana','Foggia'] },
    { id:'MIL', name:'Milan',      full:'AC Milan',             color:'#FB090B', ring:'#111111', ink:'#FFFFFF', pattern:'stripes', lat:45.4781, lon:9.1240,  region:'Lombardy (Milan)',                 outside:[] },
    { id:'MON', name:'Monza',      full:'AC Monza',             color:'#E30613', ring:'#FFFFFF', ink:'#FFFFFF', lat:45.5831, lon:9.3081,  region:'Lombardy (Monza)',                 outside:['Lecco'] },
    { id:'NAP', name:'Napoli',     full:'SSC Napoli',           color:'#12A0D7', ring:'#FFFFFF', ink:'#0B2A4A', lat:40.8280, lon:14.1930, region:'Campania (Naples)',                outside:['Salernitana','Avellino'] },
    { id:'PAR', name:'Parma',      full:'Parma Calcio',         color:'#FFFFFF', ring:'#111111', ink:'#111111', lat:44.7949, lon:10.3385, region:'Emilia-Romagna (Parma)',           outside:['Modena','Reggiana'] },
    { id:'ROM', name:'Roma',       full:'AS Roma',              color:'#8E1F2F', ring:'#F0BC42', ink:'#FFFFFF', lat:41.9341, lon:12.4547, region:'Lazio (Rome)',                     outside:[] },
    { id:'SAS', name:'Sassuolo',   full:'US Sassuolo',          color:'#00A650', ring:'#111111', ink:'#FFFFFF', pattern:'stripes', lat:44.7145, lon:10.6491, region:'Emilia-Romagna (Reggio Emilia)',   outside:['Modena','Reggiana'] },
    { id:'TOR', name:'Torino',     full:'Torino FC',            color:'#8A1E03', ring:'#FFFFFF', ink:'#FFFFFF', lat:45.0416, lon:7.6503,  region:'Piedmont (Turin)',                 outside:[] },
    { id:'UDI', name:'Udinese',    full:'Udinese Calcio',       color:'#111111', ring:'#FFFFFF', ink:'#FFFFFF', pattern:'stripes', lat:46.0815, lon:13.2001, region:'Friuli-Venezia Giulia (Udine)',     outside:['Triestina'] },
    { id:'VEN', name:'Venezia',    full:'Venezia FC',           color:'#111111', ring:'#F36F21', ink:'#FFFFFF', pattern:'stripes', aka:['Venice'], lat:45.4370, lon:12.3637, region:'Veneto (Venice)',                  outside:['Padova','Hellas Verona','Treviso'] }
  ],
  links: [
    { a:'INT', b:'MIL', w:10, type:'derby',    name:'Derby della Madonnina', note:'The Milan derby, named after the Madonnina statue atop the Duomo. The two clubs share the San Siro and have won ten European Cups between them.' },
    { a:'ROM', b:'LAZ', w:10, type:'derby',    name:'Derby della Capitale', note:'The Rome derby, the most intense in Italy: the clubs share the Stadio Olimpico and the city is split along political and social lines.' },
    { a:'JUV', b:'TOR', w:9,  type:'derby',    name:'Derby della Mole', note:'The Turin derby, named after the Mole Antonelliana. Torino were Italy’s dominant side before the 1949 Superga air disaster.' },
    { a:'INT', b:'JUV', w:9,  type:'historic', name:'Derby d’Italia', note:'The derby of Italy, first played in 1909, and the country’s biggest non-city rivalry: the two clubs have won more than 50 league titles between them.' },
    { a:'MIL', b:'JUV', w:8,  type:'historic', note:'Italy’s two most decorated clubs. Milan beat Juventus on penalties in the 2003 Champions League final in Manchester.' },
    { a:'NAP', b:'ROM', w:7,  type:'historic', name:'Derby del Sole', note:'The derby of the sun between Naples and Rome. It is the south’s biggest fixture and has produced some of Serie A’s most dramatic finishes.' },
    { a:'NAP', b:'JUV', w:7,  type:'historic', note:'The rivalry that defined the late 1980s, when Maradona’s Napoli beat Juventus to the 1986–87 title, and it has been renewed by the clubs’ recent title fights.' },
    { a:'FIO', b:'JUV', w:6,  type:'historic', note:'A rivalry that runs deeper than geography: the 1990s title fights, the 2006 Calciopoli scandal that relegated Fiorentina, and a string of acrimonious transfers.' },
    { a:'BOL', b:'PAR', w:5,  type:'derby',    name:'Derby dell’Emilia', note:'The Emilia derby between Bologna and Parma, 90 km apart, two of the region’s most historic clubs.' },
    { a:'FIO', b:'BOL', w:5,  type:'historic', name:'Derby dell’Appennino', note:'The Apennine derby between Florence and Bologna, the two cities on either side of the mountain range.' },
    { a:'INT', b:'NAP', w:5,  type:'modern',   note:'The 2017–18 title race, when Napoli’s 91 points were not enough, and a run of bad-tempered meetings in the 2020s.' },
    { a:'MIL', b:'NAP', w:5,  type:'modern',   note:'Milan beat Napoli in the 2022–23 Champions League quarter-finals, and the two have been regular top-four rivals since.' },
    { a:'ATA', b:'BOL', w:4,  type:'modern',   note:'Two of the league’s best-run provincial clubs, whose meetings have decided Champions League places in the 2020s.' },
    { a:'JUV', b:'ROM', w:4,  type:'historic', note:'A rivalry from the 1980s title races, when Juventus pipped Roma to the 1983–84 scudetto by beating them on the final day, and it was renewed in the 2010s.' },
    { a:'JUV', b:'LAZ', w:4,  type:'historic', note:'The 1999–2000 title race was decided on the final day, when Lazio won the scudetto and Juventus lost in the Perugia snow. Lazio also beat Juventus 3–2 in the 2000 Italian Cup final.' },
    { a:'BOL', b:'SAS', w:3,  type:'derby',    note:'A regional derby between Bologna and Sassuolo, two clubs from Emilia-Romagna.' },
    { a:'PAR', b:'SAS', w:3,  type:'derby',    note:'A regional derby between Parma and Sassuolo, 30 km apart.' },
    { a:'COM', b:'MIL', w:3,  type:'derby',    note:'A Lombard derby that has grown since Como’s promotion, with Milan the nearest big-city rival.' },
    { a:'COM', b:'ATA', w:3,  type:'derby',    note:'A Lombard derby between Como and Bergamo, 50 km apart.' },
    { a:'COM', b:'MON', w:3,  type:'derby',    note:'A Lombard derby between two neighbouring provinces.' },
    { a:'MON', b:'MIL', w:3,  type:'derby',    note:'Monza is a Milanese suburb, and the fixture has become a regular Lombard derby since Monza’s 2022 promotion.' },
    { a:'MON', b:'ATA', w:3,  type:'derby',    note:'A Lombard derby between Monza and Bergamo, 40 km apart.' },
    { a:'UDI', b:'VEN', w:3,  type:'derby',    note:'A north-east derby between Udine and Venice, two of the biggest clubs in Italy’s north-east.' }
  ]
};

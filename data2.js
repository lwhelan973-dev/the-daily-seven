/* The Daily Seven — content for the crowd, street, higher-or-lower and connections games */
(function () {
const D = window.D7;

/* Crowd questions. Format: id | category | question | Answer:estimated popularity:alias/alias ; ...
   The popularity numbers are a starting estimate; real player answers take over as people play. */
const RAW = `
g_sam|geo|Name a country in South America|Brazil:30;Argentina:22;Colombia:10;Peru:9;Chile:9;Venezuela:6;Ecuador:4;Bolivia:4;Uruguay:3;Paraguay:2;Guyana:.6;Suriname:.4
g_eucap|geo|Name the capital city of an EU country|Paris:25;Berlin:15;Rome:14;Madrid:12;Amsterdam:6;Brussels:5;Vienna:4;Lisbon:4;Dublin:4;Athens:3;Stockholm:2.5;Copenhagen:2;Warsaw:2;Prague:2;Budapest:1.5;Helsinki:1;Bucharest:.6;Sofia:.4;Zagreb:.4;Luxembourg:.3:luxembourg city;Bratislava:.3;Ljubljana:.3;Tallinn:.3;Riga:.3;Vilnius:.3;Valletta:.2;Nicosia:.2
g_china|geo|Name a country that shares a land border with China|India:20;Russia:20;Mongolia:12;North Korea:10:dprk;Pakistan:8;Vietnam:8:viet nam;Nepal:6;Afghanistan:3;Laos:3;Myanmar:3:burma;Bhutan:2;Kazakhstan:2;Kyrgyzstan:1:kyrgyz republic;Tajikistan:1
g_stan|geo|Name a country whose name ends in “stan”|Afghanistan:30;Pakistan:28;Kazakhstan:14;Uzbekistan:10;Turkmenistan:6;Tajikistan:6;Kyrgyzstan:6
g_mstate|geo|Name a US state beginning with M|Michigan:18;Massachusetts:16;Maine:14;Maryland:12;Minnesota:12;Mississippi:12;Missouri:10;Montana:6
g_euro|geo|Name an EU country that uses the euro|Germany:22;France:20;Spain:12;Italy:12;Netherlands:6:holland;Ireland:5;Belgium:4;Portugal:4;Austria:3;Greece:3;Finland:2;Luxembourg:1;Slovakia:.8;Slovenia:.6;Estonia:.6;Latvia:.5;Lithuania:.5;Croatia:.6;Malta:.5;Cyprus:.5;Bulgaria:.3
g_lakes|geo|Name one of North America's five Great Lakes|Lake Superior:30:superior;Lake Michigan:25:michigan;Lake Ontario:18:ontario;Lake Erie:15:erie;Lake Huron:12:huron
h_pres|hist|Name a US president who served in the 20th century (1901–2000)|John F. Kennedy:18:jfk/kennedy/john kennedy;Franklin D. Roosevelt:12:fdr/franklin roosevelt/roosevelt;Ronald Reagan:12:reagan;Richard Nixon:10:nixon;Bill Clinton:9:clinton;Theodore Roosevelt:6:teddy roosevelt/theodore roosevelt;Dwight D. Eisenhower:6:eisenhower/dwight eisenhower;Jimmy Carter:5:carter;George H. W. Bush:5:bush/george bush/george hw bush;Harry S. Truman:4:truman/harry truman;Lyndon B. Johnson:4:lbj/lyndon johnson;Woodrow Wilson:3:wilson;Gerald Ford:2:ford;Herbert Hoover:1.5:hoover;Calvin Coolidge:1:coolidge;Warren G. Harding:.6:harding/warren harding;William Howard Taft:.6:taft/william taft;William McKinley:.4:mckinley
h_wonder|hist|Name one of the Seven Wonders of the Ancient World|Great Pyramid of Giza:40:pyramids/great pyramid/pyramid of giza/pyramids of giza;Hanging Gardens of Babylon:22:hanging gardens;Colossus of Rhodes:12:colossus;Lighthouse of Alexandria:9:pharos/pharos of alexandria/lighthouse;Statue of Zeus at Olympia:7:statue of zeus;Temple of Artemis at Ephesus:5:temple of artemis;Mausoleum at Halicarnassus:5:mausoleum of halicarnassus/mausoleum
h_rome|hist|Name a Roman emperor who reigned before AD 476 (not Julius Caesar!)|Augustus:20:octavian;Nero:16;Caligula:12;Marcus Aurelius:10;Constantine:8:constantine the great;Hadrian:7;Claudius:6;Tiberius:5;Commodus:4;Trajan:3;Vespasian:2;Titus:1.5;Domitian:1;Diocletian:1;Septimius Severus:.6:severus;Caracalla:.6;Nerva:.4;Antoninus Pius:.4;Galba:.2;Otho:.2;Vitellius:.2;Elagabalus:.3;Aurelian:.3;Valerian:.2;Julian:.2:julian the apostate;Theodosius:.3:theodosius i;Romulus Augustulus:.3;Lucius Verus:.1;Maximian:.1;Galerius:.1;Pertinax:.1;Didius Julianus:.1;Geta:.1;Macrinus:.1;Diadumenian:.05;Severus Alexander:.2:alexander severus;Maximinus Thrax:.1:maximinus;Gordian I:.05;Gordian II:.05;Pupienus:.05;Balbinus:.05;Gordian III:.1:gordian;Philip the Arab:.1:philip;Philip II:.05;Decius:.1:trajan decius;Herennius Etruscus:.05;Hostilian:.05;Trebonianus Gallus:.05;Volusianus:.05;Aemilianus:.05;Gallienus:.1;Saloninus:.05;Claudius Gothicus:.1:claudius ii;Quintillus:.05;Tacitus:.1;Florianus:.05;Probus:.1;Carus:.05;Carinus:.05;Numerian:.05;Constantius I:.1:constantius chlorus;Severus II:.05;Maxentius:.1;Licinius:.1;Maximinus Daza:.05:maximinus ii;Constantine II:.1;Constans:.05;Constantius II:.1;Jovian:.05;Valentinian I:.1:valentinian;Valens:.1;Gratian:.1;Valentinian II:.05;Arcadius:.05;Honorius:.1;Constantius III:.05;Theodosius II:.05;Valentinian III:.05;Marcian:.05;Petronius Maximus:.05;Avitus:.05;Majorian:.05;Libius Severus:.05;Anthemius:.05;Olybrius:.05;Glycerius:.05;Julius Nepos:.05:nepos;Leo I:.05;Leo II:.05;Zeno:.05
h_moon|hist|Name a person who has walked on the Moon|Neil Armstrong:55:armstrong;Buzz Aldrin:30:aldrin/edwin aldrin;Alan Shepard:3:shepard;Eugene Cernan:2:cernan/gene cernan;Pete Conrad:2:conrad/charles conrad;Alan Bean:1.5:bean;John Young:1.5;Charles Duke:1:charlie duke/duke;Edgar Mitchell:1:mitchell;David Scott:1:dave scott;James Irwin:1:jim irwin/irwin;Harrison Schmitt:1:schmitt/jack schmitt
h_ussr|hist|Name a country that was once a republic of the Soviet Union|Russia:28;Ukraine:22;Belarus:8;Kazakhstan:7;Georgia:7;Lithuania:5;Latvia:4;Estonia:4;Armenia:3;Azerbaijan:3;Uzbekistan:3;Moldova:2;Tajikistan:1.5;Kyrgyzstan:1.5;Turkmenistan:1
h_wives|hist|Name one of Henry VIII's six wives (first name and surname)|Anne Boleyn:40:boleyn;Catherine of Aragon:22:aragon/katherine of aragon;Jane Seymour:14:seymour;Anne of Cleves:10:cleves;Catherine Howard:8:howard/kathryn howard;Catherine Parr:6:parr/katherine parr
s_planet|sci|Name a planet in our Solar System|Mars:25;Jupiter:20;Saturn:15;Earth:12;Venus:10;Mercury:8;Neptune:5;Uranus:5
s_noble|sci|Name a noble gas|Helium:35;Neon:25;Argon:20;Krypton:10;Xenon:7;Radon:3;Oganesson:.3
s_oneletter|sci|Name an element whose chemical symbol is a single letter|Hydrogen:22;Oxygen:22;Carbon:18;Nitrogen:10;Sulfur:6:sulphur;Potassium:5;Phosphorus:4;Fluorine:3;Iodine:3;Uranium:3;Boron:2;Tungsten:1;Vanadium:.6;Yttrium:.4
s_rainbow|sci|Name a colour of the rainbow|Red:30;Blue:18;Green:15;Yellow:14;Orange:10;Violet:8:purple;Indigo:5
s_bone|sci|Name a bone in the human body|Femur:28:thigh bone/thighbone;Skull:8:cranium;Tibia:8:shin bone/shinbone;Rib:8:ribs;Humerus:6;Fibula:5;Radius:4;Ulna:4;Clavicle:4:collarbone/collar bone;Patella:4:kneecap/knee cap;Pelvis:3:hip bone/hipbone;Sternum:3:breastbone/breast bone;Scapula:3:shoulder blade;Vertebra:3:vertebrae/spine/backbone/cervical vertebra/thoracic vertebra/lumbar vertebra;Mandible:3:jaw/jawbone/jaw bone;Coccyx:2:tailbone/tail bone;Stapes:1.5:stirrup;Sacrum:1;Maxilla:1;Incus:.6:anvil;Malleus:.6:hammer;Phalanx:1:phalanges/finger bone;Metacarpal:.6:metacarpals;Metatarsal:.6:metatarsals;Carpal:.4:carpals;Tarsal:.4:tarsals;Talus:.3:ankle bone/anklebone;Calcaneus:.3:heel bone/heelbone;Scaphoid:.3;Hyoid:.3;Frontal bone:.2:frontal;Parietal bone:.2:parietal;Occipital bone:.2:occipital;Temporal bone:.2:temporal;Zygomatic bone:.2:zygomatic/cheekbone;Nasal bone:.1:nasal;Sphenoid:.1;Ethmoid:.1;Lacrimal bone:.1:lacrimal;Vomer:.1;Cuboid:.1;Navicular:.1;Hamate:.1;Lunate:.1;Pisiform:.1;Trapezium:.1;Trapezoid:.1;Capitate:.1;Triquetrum:.1;Ilium:.2;Ischium:.1;Pubis:.1:pubic bone;Atlas:.1;Axis:.05;Cuneiform:.05:cuneiforms;Sesamoid:.05:sesamoid bone;Palatine bone:.05:palatine;Inferior nasal concha:.02:nasal concha
s_organ|sci|Name an organ of the human body|Heart:30;Brain:16;Lungs:12:lung;Liver:10;Kidneys:8:kidney;Stomach:6;Skin:4;Intestines:3:intestine/bowel/bowels/small intestine/large intestine/colon;Pancreas:2;Spleen:2;Bladder:1.5:urinary bladder;Gallbladder:1:gall bladder;Appendix:1;Eyes:1:eye;Thyroid:.6:thyroid gland;Tongue:.5;Uterus:.5:womb;Ovaries:.3:ovary;Testes:.3:testicles/testis;Prostate:.3:prostate gland;Oesophagus:.4:esophagus/gullet;Adrenal glands:.2:adrenal gland/adrenals;Thymus:.1;Larynx:.2:voice box;Ears:.5:ear;Nose:.4;Trachea:.3:windpipe;Pituitary gland:.2:pituitary;Pineal gland:.1:pineal;Parathyroid glands:.05:parathyroid/parathyroid gland;Salivary glands:.1:salivary gland;Tonsils:.2:tonsil;Spinal cord:.3;Penis:.1;Vagina:.1;Placenta:.1;Lymph nodes:.1:lymph node/lymph glands;Bone marrow:.1;Pharynx:.05:throat;Rectum:.1;Urethra:.05;Ureters:.05:ureter;Breasts:.1:breast/mammary glands/mammary gland;Diaphragm:.2;Hypothalamus:.05;Mesentery:.02
p_wc|sport|Name a country that won the men's FIFA World Cup between 1930 and 2022|Brazil:28;Germany:18:west germany;Argentina:18;Italy:12;France:12;England:6;Spain:4;Uruguay:2
p_f1|sport|Name a Formula 1 team that raced in the 2025 season|Ferrari:30:scuderia ferrari;Mercedes:22;Red Bull:20:red bull racing;McLaren:12;Aston Martin:6;Alpine:3;Williams:3;Haas:2;Racing Bulls:1:rb/vcarb/visa cash app rb;Sauber:1:kick sauber/stake
p_dec|sport|Name an event in the men's decathlon|100 metres:22:100m/100 m/100 metre/100 meters/100 metre sprint;Long jump:16;High jump:14;Pole vault:12;Javelin:10:javelin throw;Shot put:8:shot;400 metres:5:400m/400 m/400 meters;Discus:5:discus throw;110 metres hurdles:4:110m hurdles/110 m hurdles/hurdles/110 meters hurdles;1500 metres:4:1500m/1500 m/1500 meters
p_chess|sport|Name a chess piece|King:30;Queen:25;Knight:15:horse;Pawn:12;Bishop:10;Rook:8:castle
p_hosts|sport|Name a country that has hosted the Summer Olympics (up to 2024)|United States:16:usa/us/america/united states of america;United Kingdom:12:uk/great britain/britain/england;China:12;Greece:10;France:9;Australia:8;Japan:7;Brazil:6;Spain:4;Germany:4:west germany;Russia:2:soviet union/ussr;Mexico:2;South Korea:2:korea;Canada:2;Italy:2;Sweden:.6;Netherlands:.5:holland;Belgium:.5;Finland:.4
e_beatles|ent|Name a member of The Beatles (any line-up)|John Lennon:35:lennon/john;Paul McCartney:30:mccartney/paul;Ringo Starr:20:ringo/starr;George Harrison:15:harrison/george;Pete Best:.5:best;Stuart Sutcliffe:.3:sutcliffe;Jimmy Nicol:.1:nicol;Chas Newby:.05:newby;Tommy Moore:.05;Norman Chapman:.03
e_friends|ent|Name one of the six main characters in the sitcom Friends|Rachel Green:22:rachel;Ross Geller:20:ross;Joey Tribbiani:18:joey;Chandler Bing:16:chandler;Monica Geller:13:monica;Phoebe Buffay:11:phoebe
e_pixar|ent|Name a Pixar feature film|Toy Story:30;Finding Nemo:14;Up:8;Cars:7;Monsters, Inc.:7:monsters inc;The Incredibles:6:incredibles;Inside Out:6;Coco:5;Ratatouille:4;WALL-E:4:wall e/walle;Toy Story 2:1;Toy Story 3:1.5;Toy Story 4:.8;Brave:1.2;A Bug's Life:1:bugs life;Finding Dory:1;Monsters University:.8;Cars 2:.5;Cars 3:.3;Soul:.8;Luca:.8;Turning Red:.6;Incredibles 2:.6;Inside Out 2:1;Onward:.4;Elemental:.5;Lightyear:.4;The Good Dinosaur:.3:good dinosaur;Elio:.3;Hoppers:.2;Toy Story 5:.4
e_orch|ent|Name an instrument you'd find in a symphony orchestra|Violin:35;Cello:12;Flute:10;Trumpet:8;Double bass:5:bass/contrabass;Clarinet:5;Viola:4;Timpani:4:kettle drum/kettledrums/kettle drums;Trombone:3;French horn:3:horn;Oboe:3;Harp:2;Tuba:2;Bassoon:2;Piccolo:1;Cymbals:1:cymbal;Triangle:.6;Snare drum:.5:snare;Bass drum:.4;Xylophone:.4;Glockenspiel:.3;Cor anglais:.2:english horn;Celesta:.1;Contrabassoon:.1;Piano:.5;Bass clarinet:.2;Saxophone:.2:sax;Harpsichord:.2;Organ:.2:pipe organ;Gong:.2:tam-tam/tam tam;Tubular bells:.1:chimes;Tambourine:.2;Castanets:.1;Wood block:.05:woodblock;Marimba:.1;Vibraphone:.05;Bass trombone:.05;Euphonium:.05;Cornet:.05;Alto flute:.03;Wind machine:.02
e_bond|ent|Name an actor who played James Bond in an official Eon film (1962–2021)|Sean Connery:30:connery;Daniel Craig:28:craig;Roger Moore:18:moore;Pierce Brosnan:16:brosnan;Timothy Dalton:5:dalton;George Lazenby:3:lazenby
`;
D.CROWD = RAW.trim().split('\n').map(l => { const [id, cat, q, a] = l.split('|');
 return {id, cat, q, a: a.split(';').filter(Boolean).map(x => { const [n, w, al] = x.split(':'); return {n, w: +w, al: al ? al.split('/') : []}; })}; });

/* Street scenes. name must match the world map. drive L/R, centre line y/w, edge line y/w,
   plate style, landscape, street sign (language clue), shop price (currency clue) */
D.STREET = [
 ['Brazil','R','y','w','merc','tropical','Rua das Palmeiras','R$ 9,90'],
 ['Portugal','R','w','w','eu','olive','Rua Augusta','1,20 €'],
 ['Mexico','R','y','w','us','cactus','Calle Hidalgo','$35.00'],
 ['United States of America','R','y','w','us','broadleaf','Main St','$4.99'],
 ['Canada','R','y','w','us','conifer','Rue Saint-Jean','3,49 $'],
 ['United Kingdom','L','w','w','uk','broadleaf','High Street','£3.20'],
 ['Ireland','L','w','y','eu','broadleaf','Sráid Mhór · Main St','€2.50'],
 ['France','R','w','w','eu','broadleaf','Rue de la Paix','2,50 €'],
 ['Germany','R','w','w','eu','conifer','Hauptstraße','2,49 €'],
 ['Spain','R','w','w','eu','olive','Calle Mayor','1,95 €'],
 ['Italy','R','w','w','eu','olive','Via Roma','€ 1,80'],
 ['Netherlands','R','w','w','nl','flat','Kerkstraat','€ 2,15'],
 ['Poland','R','w','w','eu','conifer','ulica Długa','7,99 zł'],
 ['Sweden','R','w','w','eu','conifer','Storgatan','39 kr'],
 ['Norway','R','y','w','eu','snow','Storgata','49 kr'],
 ['Russia','R','w','w','ru','conifer','ул. Ленина','99 ₽'],
 ['Greece','R','w','w','eu','olive','Οδός Ερμού','€1,50'],
 ['Turkey','R','w','w','eu','olive','Atatürk Caddesi','45 ₺'],
 ['Japan','L','w','w','jp','broadleaf','中央通り','¥980'],
 ['South Korea','R','y','w','kr','broadleaf','세종대로','₩4,500'],
 ['Thailand','L','w','w','th','tropical','ถนนสุขุมวิท','฿50'],
 ['India','L','w','w','white','savanna','महात्मा गांधी मार्ग','₹120'],
 ['Indonesia','L','w','w','black','tropical','Jalan Merdeka','Rp 15.000'],
 ['Vietnam','R','w','w','white','tropical','Đường Lê Lợi','30.000 ₫'],
 ['Australia','L','w','w','white','savanna','Smith St','$4.50'],
 ['New Zealand','L','w','w','white','fern','Queen St','$4.50'],
 ['South Africa','L','w','y','white','savanna','Voortrekker Rd','R29,99'],
 ['Kenya','L','w','w','yellow','savanna','Moi Avenue','KSh 200'],
 ['Egypt','R','w','w','white','desert','شارع التحرير','25 ج.م'],
 ['Morocco','R','w','w','white','desert','شارع محمد الخامس','25 DH']];

/* Country areas in km² (total area, rounded) */
D.AREAS = [['Russia',17098246],['Canada',9984670],['United States',9833520],['China',9596961],['Brazil',8515767],['Australia',7692024],['India',3287263],['Argentina',2780400],['Kazakhstan',2724900],['Algeria',2381741],['DR Congo',2344858],['Saudi Arabia',2149690],['Mexico',1964375],['Indonesia',1904569],['Sudan',1886068],['Libya',1759540],['Iran',1648195],['Mongolia',1564110],['Peru',1285216],['Chad',1284000],['Niger',1267000],['Angola',1246700],['Mali',1240192],['South Africa',1221037],['Colombia',1141748],['Ethiopia',1104300],['Bolivia',1098581],['Egypt',1002450],['Nigeria',923768],['Pakistan',881913],['Turkey',783562],['Chile',756102],['Ukraine',603550],['Madagascar',587041],['Kenya',580367],['Thailand',513120],['Spain',505990],['Sweden',450295],['Morocco',446550],['Iraq',438317],['Japan',377975],['Germany',357022],['Finland',338424],['Vietnam',331212],['Malaysia',330803],['Poland',312696],['Italy',301340],['Philippines',300000],['New Zealand',268021],['United Kingdom',242495],['Ghana',238533],['Romania',238397],['Belarus',207600],['Senegal',196722],['Syria',185180],['Cambodia',181035],['Uruguay',176215],['Bangladesh',147570],['Nepal',147181],['Greece',131957],['Cuba',109884],['Iceland',103000],['South Korea',100210],['Portugal',92212],['Ireland',70273],['Sri Lanka',65610],['Denmark',43094],['Netherlands',41850],['Switzerland',41285],['Belgium',30528],['Israel',22145],['Jamaica',10991],['Qatar',11586],['Lebanon',10452],['Cyprus',9251],['Luxembourg',2586],['Singapore',735],['Malta',316],['Monaco',2]];

/* Connections grids: four groups of four. Exactly one way to split each grid. */
D.CONNECT = [
 [['Planets','EARTH','JUPITER','NEPTUNE','URANUS'],['___ cake','CUP','PAN','CHEESE','SPONGE'],['Fish','BASS','PIKE','PERCH','SOLE'],['___ ball','FOOT','BASKET','SNOW','EYE']],
 [['Colours','AMBER','CORAL','OLIVE','PLUM'],['Fruits','DATE','FIG','KIWI','PEAR'],['___ tree','FAMILY','PALM','SHOE','GUM'],['Birds','ROBIN','CRANE','SWIFT','EAGLE']],
 [['Chess pieces','KING','QUEEN','BISHOP','KNIGHT'],['Card games','SNAP','POKER','BRIDGE','RUMMY'],['___fish','STAR','SWORD','CAT','JELLY'],['Bodies of water','BAY','GULF','SEA','LAKE']],
 [['Currencies','EURO','YEN','RAND','PESO'],['Greek letters','ALPHA','DELTA','SIGMA','OMEGA'],['Rivers','NILE','AMAZON','GANGES','DANUBE'],['Card suits','HEART','SPADE','CLUB','DIAMOND']],
 [['Shades of blue','NAVY','TEAL','COBALT','AZURE'],['Tools','SAW','DRILL','FILE','LEVEL'],['On a computer screen','MOUSE','CURSOR','WINDOW','TAB'],['Chinese zodiac animals','RAT','OX','TIGER','DRAGON']],
 [['Dances','TANGO','SALSA','WALTZ','SAMBA'],['NATO alphabet','HOTEL','VICTOR','ZULU','OSCAR'],['Sauces','PESTO','GRAVY','AIOLI','MAYO'],['Entertainment awards','EMMY','GRAMMY','TONY','BAFTA']],
 [['Noble gases','NEON','ARGON','XENON','RADON'],['Bones','RADIUS','ULNA','FEMUR','TIBIA'],['Parts of a circle','CHORD','ARC','SECTOR','TANGENT'],['Clouds','CIRRUS','STRATUS','CUMULUS','NIMBUS']],
 [['Capital cities','LIMA','ROME','OSLO','CAIRO'],['Beans','KIDNEY','PINTO','BROAD','BUTTER'],['___fly','DRAGON','FIRE','HORSE','GREEN'],['Organs','LIVER','HEART','LUNG','SPLEEN']]];
})();
/* Landmarks: Wikipedia article title, display name, lat, lon, full-marks radius (km), continent.
   The photo is the article's free-licensed lead image from Wikimedia Commons, loaded in the player's browser. */
window.D7.LANDMARKS = [
 ['Eiffel_Tower','the Eiffel Tower, Paris',48.8584,2.2945,25,'Europe'],
 ['Colosseum','the Colosseum, Rome',41.8902,12.4922,25,'Europe'],
 ['Taj_Mahal','the Taj Mahal, Agra',27.1751,78.0421,25,'Asia'],
 ['Machu_Picchu','Machu Picchu, Peru',-13.1631,-72.5450,25,'South America'],
 ['Christ_the_Redeemer_(statue)','Christ the Redeemer, Rio de Janeiro',-22.9519,-43.2105,25,'South America'],
 ['Great_Wall_of_China','the Great Wall of China',40.4319,116.5704,300,'Asia'],
 ['Sydney_Opera_House','Sydney Opera House',-33.8568,151.2153,25,'Oceania'],
 ['Statue_of_Liberty','the Statue of Liberty, New York',40.6892,-74.0445,25,'North America'],
 ['Petra','Petra, Jordan',30.3285,35.4444,25,'Asia'],
 ['Great_Pyramid_of_Giza','the Great Pyramid of Giza, Egypt',29.9792,31.1342,25,'Africa'],
 ['Angkor_Wat','Angkor Wat, Cambodia',13.4125,103.8670,25,'Asia'],
 ['Stonehenge','Stonehenge, England',51.1789,-1.8262,25,'Europe'],
 ['Sagrada_Família','the Sagrada Família, Barcelona',41.4036,2.1744,25,'Europe'],
 ['Burj_Khalifa','the Burj Khalifa, Dubai',25.1972,55.2744,25,'Asia'],
 ['Mount_Rushmore','Mount Rushmore, South Dakota',43.8791,-103.4591,25,'North America'],
 ['Golden_Gate_Bridge','the Golden Gate Bridge, San Francisco',37.8199,-122.4783,25,'North America'],
 ['Chichen_Itza','Chichén Itzá, Mexico',20.6843,-88.5678,25,'North America'],
 ['Neuschwanstein_Castle','Neuschwanstein Castle, Germany',47.5576,10.7498,25,'Europe'],
 ['Moai','the Moai of Easter Island, Chile',-27.1127,-109.3497,25,'Oceania'],
 ['Mount_Fuji','Mount Fuji, Japan',35.3606,138.7274,25,'Asia'],
 ['Leaning_Tower_of_Pisa','the Leaning Tower of Pisa, Italy',43.7230,10.3966,25,'Europe'],
 ['Acropolis_of_Athens','the Acropolis, Athens',37.9715,23.7257,25,'Europe'],
 ["Saint_Basil's_Cathedral","St Basil's Cathedral, Moscow",55.7525,37.6231,25,'Europe'],
 ['Hagia_Sophia','Hagia Sophia, Istanbul',41.0086,28.9802,25,'Europe'],
 ['Table_Mountain','Table Mountain, Cape Town',-33.9628,18.4098,25,'Africa'],
 ['Victoria_Falls','Victoria Falls, Zambia/Zimbabwe',-17.9243,25.8572,25,'Africa'],
 ['Big_Ben','Big Ben, London',51.5007,-0.1246,25,'Europe'],
 ['Brandenburg_Gate','the Brandenburg Gate, Berlin',52.5163,13.3777,25,'Europe'],
 ['Niagara_Falls','Niagara Falls, Canada/USA',43.0828,-79.0742,25,'North America'],
 ['CN_Tower','the CN Tower, Toronto',43.6426,-79.3871,25,'North America'],
 ['Uluru','Uluru, Australia',-25.3444,131.0369,25,'Oceania'],
 ['Forbidden_City','the Forbidden City, Beijing',39.9163,116.3972,25,'Asia'],
 ['Marina_Bay_Sands','Marina Bay Sands, Singapore',1.2834,103.8607,25,'Asia'],
 ['Iguazu_Falls','Iguazu Falls, Argentina/Brazil',-25.6953,-54.4367,25,'South America'],
 ['Matterhorn','the Matterhorn, Switzerland/Italy',45.9763,7.6586,25,'Europe'],
 ['Cliffs_of_Moher','the Cliffs of Moher, Ireland',52.9715,-9.4309,25,'Europe'],
 ['Borobudur','Borobudur, Indonesia',-7.6079,110.2038,25,'Asia'],
 ['Potala_Palace','the Potala Palace, Lhasa',29.6578,91.1170,25,'Asia'],
 ['Sheikh_Zayed_Grand_Mosque','Sheikh Zayed Grand Mosque, Abu Dhabi',24.4128,54.4750,25,'Asia'],
 ['Tower_Bridge','Tower Bridge, London',51.5055,-0.0754,25,'Europe'],
 ['Mont-Saint-Michel','Mont-Saint-Michel, France',48.6361,-1.5115,25,'Europe'],
 ['Ha_Long_Bay','Ha Long Bay, Vietnam',20.9101,107.1839,40,'Asia'],
 ['Kinkaku-ji','Kinkaku-ji, Kyoto',35.0394,135.7292,25,'Asia'],
 ['Golden_Temple','the Golden Temple, Amritsar',31.6200,74.8765,25,'Asia']];
/* Extra names for the guess-the-person dropdowns, so the list doesn't give the answer away */
window.D7.NAMES = {
 sport: "Lionel Messi|Cristiano Ronaldo|Pelé|Diego Maradona|Zinedine Zidane|Kylian Mbappé|Erling Haaland|Neymar|David Beckham|Thierry Henry|Ronaldinho|Johan Cruyff|Mohamed Salah|Wayne Rooney|Zlatan Ibrahimović|Franz Beckenbauer|Luka Modrić|Harry Kane|Michael Jordan|LeBron James|Kobe Bryant|Stephen Curry|Shaquille O'Neal|Magic Johnson|Kareem Abdul-Jabbar|Serena Williams|Venus Williams|Roger Federer|Rafael Nadal|Novak Djokovic|Andy Murray|Steffi Graf|Martina Navratilova|Billie Jean King|Naomi Osaka|Carlos Alcaraz|Usain Bolt|Carl Lewis|Jesse Owens|Mo Farah|Eliud Kipchoge|Florence Griffith-Joyner|Haile Gebrselassie|Paula Radcliffe|Sebastian Coe|Michael Phelps|Katie Ledecky|Ian Thorpe|Simone Biles|Nadia Comăneci|Muhammad Ali|Mike Tyson|Floyd Mayweather|Manny Pacquiao|Sugar Ray Leonard|Lewis Hamilton|Michael Schumacher|Ayrton Senna|Max Verstappen|Sebastian Vettel|Niki Lauda|Tiger Woods|Jack Nicklaus|Rory McIlroy|Arnold Palmer|Sachin Tendulkar|Virat Kohli|Don Bradman|Shane Warne|MS Dhoni|Brian Lara|Wayne Gretzky|Tom Brady|Babe Ruth|Shohei Ohtani|Jonah Lomu|Richie McCaw|Dan Carter|Lindsey Vonn|Shaun White|Tony Hawk|Conor McGregor|Ronda Rousey|Chris Hoy|Eddy Merckx|Lance Armstrong|Bjorn Borg|Pete Sampras|Andre Agassi|Martina Hingis".split('|'),
 ent: "Taylor Swift|Beyoncé|Rihanna|Michael Jackson|Madonna|Elvis Presley|Freddie Mercury|David Bowie|Elton John|Lady Gaga|Ed Sheeran|Adele|Drake|Eminem|Justin Bieber|Billie Eilish|Ariana Grande|Harry Styles|Bruno Mars|Shakira|Dolly Parton|Bob Marley|Frank Sinatra|Whitney Houston|Prince|John Lennon|Paul McCartney|Mick Jagger|Celine Dion|Mariah Carey|Cher|Tina Turner|Stevie Wonder|Aretha Franklin|Kendrick Lamar|Jay-Z|Bad Bunny|Tom Hanks|Leonardo DiCaprio|Meryl Streep|Brad Pitt|Angelina Jolie|Tom Cruise|Will Smith|Denzel Washington|Morgan Freeman|Johnny Depp|Scarlett Johansson|Jennifer Lawrence|Margot Robbie|Keanu Reeves|Robert Downey Jr.|Dwayne Johnson|Jackie Chan|Bruce Lee|Marilyn Monroe|Audrey Hepburn|Charlie Chaplin|Steven Spielberg|Alfred Hitchcock|Christopher Nolan|Quentin Tarantino|Oprah Winfrey|Emma Watson|Daniel Radcliffe|Zendaya|Timothée Chalamet|Ryan Reynolds|Hugh Jackman|Nicole Kidman|Cate Blanchett|Julia Roberts|Jim Carrey|Robin Williams|Eddie Murphy|Arnold Schwarzenegger|Sylvester Stallone|Harrison Ford|Samuel L. Jackson|Al Pacino|Robert De Niro|Anthony Hopkins|Helen Mirren|Judi Dench|Ian McKellen|Walt Disney|Shah Rukh Khan|Amitabh Bachchan|Priyanka Chopra|Marlon Brando|James Dean|Grace Kelly".split('|'),
 sci: "Albert Einstein|Isaac Newton|Charles Darwin|Marie Curie|Galileo Galilei|Nikola Tesla|Thomas Edison|Stephen Hawking|Ada Lovelace|Leonardo da Vinci|Aristotle|Pythagoras|Euclid|Hippocrates|Johannes Kepler|Tycho Brahe|Michael Faraday|James Clerk Maxwell|Niels Bohr|Max Planck|Werner Heisenberg|Erwin Schrödinger|Richard Feynman|Enrico Fermi|Ernest Rutherford|J. J. Thomson|Dmitri Mendeleev|Gregor Mendel|Rosalind Franklin|James Watson|Francis Crick|Edward Jenner|Florence Nightingale|Joseph Lister|Robert Koch|Jonas Salk|Antoine Lavoisier|Robert Boyle|John Dalton|Alfred Nobel|Benjamin Franklin|Alexander Graham Bell|Guglielmo Marconi|James Watt|Carl Linnaeus|Edwin Hubble|Carl Sagan|Neil deGrasse Tyson|Brian Cox|Bill Nye|Jane Goodall|David Attenborough|Rachel Carson|Katherine Johnson|Mae Jemison|Tim Berners-Lee|Alan Turing|Grace Hopper|J. Robert Oppenheimer|Peter Higgs|Dorothy Hodgkin|Lise Meitner|Emmy Noether|Srinivasa Ramanujan|Nicolaus Copernicus|Archimedes|Louis Pasteur|Alexander Fleming|Sigmund Freud|Ivan Pavlov|Blaise Pascal|René Descartes|Gottfried Leibniz|Leonhard Euler|Carl Friedrich Gauss|Alessandro Volta|André-Marie Ampère|Christiaan Huygens|Henrietta Leavitt|Chien-Shiung Wu|Robert Hooke|Edmond Halley|Wernher von Braun|Yuri Gagarin|Neil Armstrong|Stephen Jay Gould|Richard Dawkins|Linus Pauling|Barbara McClintock|Hedy Lamarr".split('|'),
 hist: "Henry VIII|Charles Dickens|Pablo Picasso|Ludwig van Beethoven|Socrates|Plato|Aristotle|John F. Kennedy|Elvis Presley|Thomas Edison|Vincent van Gogh|Mother Teresa|Simón Bolívar|Catherine the Great|Confucius|Martin Luther|Anne Frank|Karl Marx|Sigmund Freud|Emmeline Pankhurst|Marco Polo|Peter the Great|Louis XIV|Marie Antoinette|Queen Elizabeth II|Charlemagne|Attila the Hun|Hannibal|Augustus|Nero|Ramesses II|Saladin|Suleiman the Magnificent|Akbar the Great|Qin Shi Huang|Kublai Khan|Ferdinand Magellan|Vasco da Gama|James Cook|Roald Amundsen|Ernest Shackleton|Edmund Hillary|Yuri Gagarin|Buzz Aldrin|Franklin D. Roosevelt|Theodore Roosevelt|Thomas Jefferson|Benjamin Franklin|Barack Obama|Margaret Thatcher|Joseph Stalin|Vladimir Lenin|Mao Zedong|Fidel Castro|Che Guevara|Mikhail Gorbachev|Malcolm X|Frederick Douglass|Sojourner Truth|Eleanor Roosevelt|Princess Diana|Michelangelo|Rembrandt|Johann Sebastian Bach|Jane Austen|Mark Twain|Leo Tolstoy|Homer|Muhammad Ali|Walt Disney|Coco Chanel|Bill Gates|Henry Ford|Alexander Graham Bell|Wright brothers|Pocahontas|Montezuma|Atahualpa|Boudica|William the Conqueror|Richard the Lionheart|Robert the Bruce|William Wallace|Oliver Cromwell|Guy Fawkes|Horatio Nelson|Duke of Wellington|Otto von Bismarck|Giuseppe Garibaldi".split('|')
};
/* Body map: [question, points on the front-view outline (viewBox 0 0 200 440; the person's left is on the viewer's right), fact] */
window.D7.BODY = [
 ['Where is the thyroid gland?',[[100,78]],'A butterfly-shaped gland at the front of the neck that controls your metabolism.'],
 ['Where is the hyoid bone?',[[100,66]],'Under the jaw. It is the only bone not joined to any other bone.'],
 ['Where is the larynx (voice box)?',[[100,72]],'It holds your vocal cords. The Adam’s apple is the bump at its front.'],
 ['Where is the clavicle?',[[82,94],[118,94]],'Your collarbone: one of the most commonly broken bones.'],
 ['Where is the sternum?',[[100,122]],'The breastbone, down the middle of the chest. Most ribs attach to it.'],
 ['Where is the xiphoid process?',[[100,150]],'The small pointed tip at the very bottom of the breastbone.'],
 ['Where is the thymus?',[[100,104]],'Behind the top of the breastbone. It trains immune cells and shrinks after puberty.'],
 ['Where is the spleen?',[[130,168]],'Upper left of the abdomen, tucked behind the stomach. It filters out old red blood cells.'],
 ['Where is the liver?',[[80,160]],'Upper right of the abdomen, under the ribs. It’s the largest organ inside the body.'],
 ['Where is the gallbladder?',[[86,172]],'Tucked under the liver on the right. It stores bile for digesting fat.'],
 ['Where is the pancreas?',[[106,182]],'Behind the stomach, across the upper abdomen. It makes insulin.'],
 ['Where is the appendix?',[[80,226]],'Lower right of the abdomen, hanging off the large intestine.'],
 ['Where are the kidneys?',[[84,188],[116,188]],'Either side of the spine just below the ribs, towards the back.'],
 ['Where are the adrenal glands?',[[86,176],[114,176]],'They sit on top of the kidneys and make adrenaline.'],
 ['Where is the bladder?',[[100,242]],'Low in the pelvis, behind the pubic bone. It stores urine.'],
 ['Where is the duodenum?',[[92,184]],'The first part of the small intestine, curling round just after the stomach.'],
 ['Where is the sigmoid colon?',[[120,232]],'The S-shaped last stretch of the large intestine, low on the left.'],
 ['Where is the diaphragm?',[[100,152]],'The dome of muscle under the lungs. It does most of the work when you breathe.'],
 ['Where is the patella?',[[80,330],[120,330]],'Your kneecap.'],
 ['Where is the tibia?',[[81,372],[119,372]],'The shinbone: the bigger of the two lower-leg bones.'],
 ['Where is the fibula?',[[72,372],[128,372]],'The thin bone on the outer side of the lower leg.'],
 ['Where is the Achilles tendon?',[[82,408],[118,408]],'At the back of the ankle, joining the calf muscle to the heel. It’s the body’s strongest tendon.'],
 ['Where is the femur?',[[81,285],[119,285]],'The thigh bone: the longest bone in the body.'],
 ['Where is the humerus?',[[55,134],[145,134]],'The upper arm bone, between shoulder and elbow.'],
 ['Where is the ulna?',[[46,205],[154,205]],'The forearm bone on the little-finger side.'],
 ['Where is the radius?',[[38,205],[162,205]],'The forearm bone on the thumb side.'],
 ['Where are the carpal bones?',[[36,242],[164,242]],'The eight small bones of the wrist.'],
 ['Where is the mastoid process?',[[80,48],[120,48]],'The bony bump just behind and below the ear.'],
 ['Where is the pituitary gland?',[[100,40]],'A pea-sized gland at the base of the brain, behind the eyes. It’s called the master gland.'],
 ['Where are the tonsils?',[[100,57]],'At the back of the throat, one on each side.'],
 ['Where are the carotid arteries?',[[92,76],[108,76]],'Either side of the neck, where you can feel a strong pulse.'],
 ['Where is the femoral artery?',[[86,247],[114,247]],'In the crease of the groin at the top of the thigh.'],
 ['Where is the deltoid muscle?',[[60,104],[140,104]],'The rounded muscle that caps the shoulder.'],
 ['Where is the coccyx?',[[100,250]],'Your tailbone, at the very bottom of the spine.'],
 ['Where are the metatarsals?',[[78,424],[122,424]],'The five long bones in the middle of the foot.']];

/* The Daily Seven — content for the match-up, emoji films, street, higher-or-lower and connections games */
(function () {
const D = window.D7;

/* Inventions and discoveries for the Match-up game: [what, who]. Every person appears once. */
D.INVENTIONS = [
 ['Telephone','Alexander Graham Bell'],['Practical light bulb','Thomas Edison'],['World Wide Web','Tim Berners-Lee'],['Printing press','Johannes Gutenberg'],
 ['Penicillin','Alexander Fleming'],['Television','John Logie Baird'],['Radio','Guglielmo Marconi'],['First powered aeroplane','The Wright brothers'],
 ['Dynamite','Alfred Nobel'],['Improved steam engine','James Watt'],['Smallpox vaccine','Edward Jenner'],['Periodic table','Dmitri Mendeleev'],
 ['Laws of motion','Isaac Newton'],['Theory of evolution','Charles Darwin'],['Discovery of radium','Marie Curie'],['Alternating-current motor','Nikola Tesla'],
 ['Jet engine','Frank Whittle'],['Diesel engine','Rudolf Diesel'],['Mobile phone','Martin Cooper'],['Pasteurisation','Louis Pasteur'],
 ['Morse code','Samuel Morse'],['Braille','Louis Braille'],['Hovercraft','Christopher Cockerell'],['Ballpoint pen','László Bíró'],
 ['Electric battery','Alessandro Volta'],['Lightning rod','Benjamin Franklin'],['Dishwasher','Josephine Cochrane'],['Windscreen wiper','Mary Anderson'],
 ['Petrol-powered car','Karl Benz'],['Polio vaccine','Jonas Salk'],["Rubik's Cube",'Ernő Rubik'],['Microwave oven','Percy Spencer'],
 ['Theory of relativity','Albert Einstein'],['Stethoscope','René Laennec'],['Analytical Engine','Charles Babbage'],['Safety lift','Elisha Otis']];

/* Emoji films: [title, emoji]. Titles must be in D.FILMS or D.FILM_EXTRA. */
D.EMOJI = [
 ['Jurassic Park','🦖🏝️🚙⚡'],['Titanic','🚢🧊💔'],['The Lion King','🦁👑🌅'],['Back to the Future','🚗⚡🕰️'],['The Wizard of Oz','🌪️👠🦁🛣️'],
 ['Jaws','🦈🏖️🚤'],['Toy Story','🤠🚀🧸'],['Finding Nemo','🐠🔍🌊'],['Star Wars','⭐⚔️🌌'],['Home Alone','🏠👦🎄🪤'],['Frozen','❄️👸⛄'],
 ['E.T. the Extra-Terrestrial','👽🚲🌕'],["Harry Potter and the Philosopher's Stone",'🧙‍♂️⚡🦉🚂'],['Shrek','🟢👹🫏🏰'],['Inception','💭🌀🏙️🔝'],
 ['Up','🎈🏠👴'],['Ghostbusters','👻🧪📞'],['Mary Poppins','☂️👜🧹🎶'],['Ratatouille','🐀👨‍🍳🇫🇷'],['Monsters, Inc.','👹🚪😱'],
 ['Coco','💀🎸🌼'],['Paddington','🐻🍊🎩🚉'],['Top Gun','✈️🕶️🏐'],['Rocky','🥊🏃‍♂️🥩'],['Spirited Away','🐉🛁👧'],['WALL-E','🤖🌱🚀'],
 ['Barbie','💖👱‍♀️🏖️'],['Oppenheimer','💣☢️🎩'],['Elf','🧝🎄🍝'],['Interstellar','🚀🕳️⏳🌽'],['Moana','🌊🛶🐓'],['The Dark Knight','🦇🃏🌃'],
 ['Mamma Mia!','💒🇬🇷🎤'],['Pirates of the Caribbean','🏴‍☠️🦜💀🚢'],['The Little Mermaid','🧜‍♀️🦀🐚'],['Cinderella','👠🎃🕛'],
 ['Gravity','🛰️👩‍🚀🌍'],['Kung Fu Panda','🐼🥋🥟'],['Ice Age','🦣🐿️🌰❄️'],['Jumanji','🎲🦏🌴'],['Minions','🍌👓💛'],['Groundhog Day','🐿️⏰🔁'],
 ['Ghost','👻🏺💕'],['Men in Black','🕶️👽🖤'],['Black Panther','🐆👑🌍'],['Madagascar','🦁🦓🦒🦛🚢']];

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

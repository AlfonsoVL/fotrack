// Media de cada futbolista (3 dic 2026), puesta a mano pensando en lo mejor de su carrera, como en los
// juegos de cromos. De ella sale el color del cromo (oro desde 86, plata 81-85, bronce hasta 80; las
// leyendas retiradas del nivel Leyenda llevan siempre marco leyenda) y los atributos se ajustan para que
// la media base sea esta. La dificultad del reto va aparte (sello). Misma tabla en la base de datos:
// columna futrack.futbolistas.media (migración 018, generada de este fichero con tools/medias_sql.mjs).
// Al dar de alta futbolistas nuevos, ponerles media aquí y en la base de datos.
export const MEDIAS = {
  // ── Nivel difícil ──
  'albert-celades': 75, 'albert-luque': 75, 'alfonso-perez': 77, 'bojan-krkic': 74, catanha: 74,
  'christian-karembeu': 78, 'claudio-lopez': 80, 'dani-guiza': 75, 'darko-kovacevic': 78, 'diego-milito': 84,
  'diego-tristan': 80, djalminha: 81, 'ever-banega': 79, 'fernando-caceres': 78, 'fernando-gago': 78,
  forlan: 85, 'frederic-kanoute': 82, 'giovani-dos-santos': 75, 'gustavo-lopez': 77, 'iago-aspas': 80,
  'ismael-urzaiz': 76, 'ivan-de-la-pena': 79, 'javi-moreno': 75, 'jimmy-floyd-hasselbaink': 82, joaquin: 80,
  'jordi-cruyff': 74, 'juan-carlos-valeron': 83, 'juan-pablo-angel': 77, 'kiko-narvaez': 78, 'kily-gonzalez': 79,
  'luis-fabiano': 81, 'marcos-senna': 80, 'mauricio-pochettino': 78, 'mauro-silva': 81, michu: 75,
  mista: 75, 'nihat-kahveci': 78, nolito: 77, 'noureddine-naybet': 80, 'pablo-piatti': 74,
  pirlo: 89, 'rafael-marquez': 83, 'raul-tamudo': 78, 'roberto-ayala': 84, 'roberto-soldado': 78,
  'roy-makaay': 84, 'ruben-baraja': 81, 'salva-ballesta': 74, 'savo-milosevic': 78, seedorf: 87,
  'seydou-keita': 80, 'vicente-rodriguez': 81, 'walter-pandiani': 75, 'walter-samuel': 84,
  // ── Nivel fácil ──
  'alvaro-morata': 80, 'angel-di-maria': 87, 'antoine-griezmann': 88, 'aritz-aduriz': 79, 'arjen-robben': 89,
  casillas: 89, 'cesc-fabregas': 86, 'cristiano-ronaldo': 95, 'dani-alves': 87, 'david-beckham': 86,
  'david-de-gea': 87, 'david-silva': 88, deco: 86, 'diego-costa': 84, 'diego-godin': 85,
  'fernando-llorente': 79, 'fernando-morientes': 82, 'gareth-bale': 87, 'gerard-pique': 86, guti: 81,
  iniesta: 91, isco: 84, 'javier-mascherano': 84, 'jesus-navas': 80, 'jordi-alba': 85,
  'juan-mata': 83, kaka: 90, 'karim-benzema': 90, 'keylor-navas': 85, 'lionel-messi': 96,
  'luis-suarez': 91, 'luka-modric': 90, 'marco-asensio': 80, 'mesut-ozil': 86, 'michael-owen': 86,
  neymar: 91, 'pedro-rodriguez': 81, 'pepe-reina': 82, 'radamel-falcao': 86, 'raul-gonzalez': 89,
  'roberto-carlos': 88, ronaldinho: 92, 'samuel-eto-o': 89, 'santi-cazorla': 82, 'saul-niguez': 81,
  'sergio-aguero': 89, 'sergio-busquets': 87, 'sergio-ramos': 89, 'thiago-alcantara': 85, 'thibaut-courtois': 89,
  torres: 87, 'victor-valdes': 82, 'xabi-alonso': 87, 'xavi-hernandez': 91,
  // ── Nivel normal ──
  'alessandro-del-piero': 89, 'alexis-sanchez': 85, 'andriy-shevchenko': 90, 'arturo-vidal': 85,
  'bastian-schweinsteiger': 87, 'carlos-tevez': 86, 'claude-makelele': 86, 'didier-drogba': 88, 'eden-hazard': 90,
  'edgar-davids': 85, 'edinson-cavani': 86, 'erling-haaland': 91, 'fabio-cannavaro': 89, figo: 90,
  'frank-lampard': 88, 'gianluigi-buffon': 92, 'gonzalo-higuain': 86, 'harry-kane': 90, henry: 92,
  'hernan-crespo': 85, ibrahimovic: 90, 'ivan-rakitic': 84, 'james-rodriguez': 85, 'javier-saviola': 80,
  'javier-zanetti': 87, 'juan-cuadrado': 81, 'juan-roman-riquelme': 87, 'juan-sebastian-veron': 85, 'kevin-de-bruyne': 91,
  'kylian-mbappe': 92, 'lilian-thuram': 88, 'marc-overmars': 84, 'marcel-desailly': 87, 'michael-ballack': 87,
  'miroslav-klose': 85, 'mohamed-salah': 90, 'n-golo-kante': 88, 'pablo-aimar': 83, 'patrick-kluivert': 85,
  'patrick-vieira': 88, 'paul-pogba': 87, 'rafael-van-der-vaart': 82, 'ricardo-quaresma': 79, 'robert-lewandowski': 92,
  'robert-pires': 85, robinho: 82, 'romelu-lukaku': 85, 'rui-costa': 86, 'ruud-van-nistelrooy': 88,
  'sami-khedira': 83, 'steven-gerrard': 89, villa: 87, 'wayne-rooney': 89, 'wesley-sneijder': 87,
  // ── Nivel leyenda (marco leyenda siempre; la media los ordena entre ellos) ──
  'alfredo-di-stefano': 95, 'amancio-amaro': 88, 'andoni-zubizarreta': 86, bebeto: 87, 'bernd-schuster': 87,
  'davor-suker': 87, 'dennis-bergkamp': 90, 'diego-maradona': 97, 'emilio-butragueno': 87, 'enzo-francescoli': 86,
  'eric-cantona': 88, eusebio: 94, 'ferenc-puskas': 94, 'fernando-redondo': 88, 'frank-rijkaard': 90,
  'franz-beckenbauer': 94, 'gabriel-batistuta': 90, 'george-weah': 89, 'gerd-muller': 93, 'gheorghe-hagi': 88,
  hierro: 87, 'hugo-sanchez': 89, 'ivan-zamorano': 86, 'johan-cruyff': 96, juanito: 85,
  'karl-heinz-rummenigge': 89, 'kenny-dalglish': 89, 'kevin-keegan': 87, laudrup: 89, 'lothar-matthaus': 91,
  'luis-enrique': 85, 'luis-suarez-miramontes': 89, 'marco-van-basten': 93, 'mario-kempes': 88, mendieta: 85,
  michel: 86, 'michel-platini': 94, 'paco-gento': 90, pele: 98, 'pep-guardiola': 86,
  'predrag-mijatovic': 86, quini: 84, 'rafael-gordillo': 84, rivaldo: 91, 'roberto-baggio': 92,
  romario: 92, 'ronald-koeman': 88, 'ronaldo-nazario': 96, 'ruud-gullit': 90, santillana: 85,
  socrates: 89, stoichkov: 89, zico: 92, 'zinedine-zidane': 96,
  // ── Lote 2 (5 dic): 12 porteros, 18 defensas, 10 medios y 10 delanteros de los cuatro niveles ──
  'jan-oblak': 90, 'marc-andre-ter-stegen': 88, 'unai-simon': 82, 'carles-puyol': 89, 'dani-carvajal': 85,
  marcelo: 88, pepe: 85, 'raphael-varane': 86, koke: 83, 'toni-kroos': 90,
  rodri: 91, 'vinicius-junior': 91, joselu: 78, 'manuel-neuer': 91, 'petr-cech': 88,
  'santiago-canizares': 83, 'virgil-van-dijk': 90, 'john-terry': 87, 'philipp-lahm': 89, 'thiago-silva': 89,
  'joan-capdevila': 79, 'yaya-toure': 87, 'ander-herrera': 79, 'inaki-williams': 79, 'carlos-bacca': 80,
  'fabien-barthez': 85, 'diego-alves': 80, 'roberto-abbondanzieri': 80, 'gabriel-heinze': 82, 'martin-demichelis': 81,
  maxwell: 80, 'eric-abidal': 82, 'mahamadou-diarra': 81, 'thiago-motta': 83, 'esteban-cambiasso': 85,
  'nwankwo-kanu': 82, 'roque-santa-cruz': 79, 'paco-buyo': 85, 'jose-luis-chilavert': 87, 'peter-schmeichel': 92,
  'daniel-passarella': 90, 'miguel-angel-nadal': 85, 'bixente-lizarazu': 87, 'laurent-blanc': 88, 'gheorghe-popescu': 85,
  'rafael-martin-vazquez': 85, 'jorge-valdano': 86, 'julio-salinas': 84, 'jurgen-klinsmann': 91, 'gary-lineker': 90,
};

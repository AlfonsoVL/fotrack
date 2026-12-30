// Futbolistas que dominan más de un puesto (30 dic, a petición del usuario: «Valverde puede jugar en el centro del campo y
// lateral, Bale de extremo y lateral, Camavinga de lateral»). Solo los puestos de OTRA línea: dentro de la suya (central y
// lateral, pivote y mediapunta…) nadie pierde nada. Los nombres de cada puesto y dónde vale están en posiciones.js
// (DEMARCACIONES). Este archivo solo lo importa servicio.js: lleva nombres del catálogo y no debe ir en el navegador.
// Al dar de alta futbolistas, añadir aquí a quien jugó de verdad (no un partido suelto) en puestos de otra línea.
const LISTA = `
# Defensas
achraf-hakimi interior
adriano-correia interior
aleix-vidal extremo interior
alejandro-grimaldo interior
alphonso-davies extremo interior
andreas-brehme medio
andreas-christensen pivote
carlos-marchena pivote
daley-blind pivote
dani-alves extremo interior
david-alaba medio
david-raum interior
denzel-dumfries interior
djene pivote
destiny-udogie interior
edmilson pivote
eric-garcia pivote
federico-dimarco interior
ferdi-kadioglu interior
franz-beckenbauer medio
gianluca-zambrotta interior
giovanni-van-bronckhorst medio
hans-peter-briegel medio
hierro pivote
hong-myung-bo pivote
ivan-helguera pivote
javier-zanetti medio interior
jeremie-frimpong extremo interior
joao-cancelo medio
john-arne-riise interior
john-stones pivote
jordi-alba interior
juan-bernat interior
juan-cuadrado extremo interior
juan-pablo-sorin interior
juanfran extremo
juliano-belletti interior
junior medio
konrad-laimer medio
laurent-blanc medio
lionel-scaloni interior
lisandro-martinez pivote
manolo-sanchis pivote
marc-cucurella interior
marcel-desailly pivote
marcelo interior
marcos-alonso interior
marquinhos pivote
martin-demichelis pivote
maxime-bossis medio
maximilian-mittelstadt interior
miguel-angel-nadal pivote
morten-olsen pivote
noussair-mazraoui medio
nuno-mendes interior
patrick-dorgu extremo interior
pedro-porro interior
philipp-lahm pivote
rafael-gordillo interior extremo
rafael-marquez pivote
raphael-guerreiro medio interior
rayan-ait-nouri interior
reece-james medio
roberto-carlos interior
ronald-koeman pivote
sergi-roberto medio
sergino-dest extremo
sergio-ramos pivote
sinisa-mihajlovic medio
theo-hernandez interior
trent-alexander-arnold medio
vincent-kompany pivote
# Centrocampistas
abedi-pele extremo delantero
alex-baena extremo
alexander-hleb extremo
alexis-sanchez extremo delantero
andrei-arshavin extremo delantero
andres-guardado lateral
angel-di-maria extremo
arda-guler extremo
arda-turan extremo
aurelien-tchouameni central
axel-witsel central
bastian-schweinsteiger extremo
bernardo-silva extremo
bobby-charlton delantero extremo
cesc-fabregas delantero
christian-karembeu lateral
dani-olmo extremo
daniele-de-rossi central
david-beckham extremo
david-silva extremo
dimitri-payet extremo
dominik-szoboszlai lateral extremo
eberechi-eze extremo
edson-alvarez central
eduardo-camavinga lateral
emre-can central lateral
fabinho lateral central
federico-valverde lateral extremo
felipe-melo central
fermin-lopez extremo
figo extremo
florian-wirtz extremo
franck-ribery extremo
frank-rijkaard central
freddie-ljungberg extremo
frenkie-de-jong central
gareth-bale lateral extremo delantero
gavi extremo
gheorghe-popescu central
giovani-dos-santos extremo delantero
gustavo-lopez extremo
guti delantero
harry-kewell extremo
henrikh-mkhitaryan extremo
iniesta extremo
isco extremo
jamal-musiala extremo
james-rodriguez extremo
javi-garcia central
javier-mascherano central
jesus-navas lateral extremo
joaquin extremo lateral
jose-antonio-reyes extremo delantero
joshua-kimmich lateral
juan-alberto-schiaffino delantero
juan-mata extremo
julian-brandt extremo
julio-baptista delantero
kevin-de-bruyne extremo
kevin-prince-boateng delantero
kily-gonzalez extremo
lassana-diarra lateral
laudrup delantero extremo
lee-kang-in extremo
lothar-matthaus central
luis-garcia extremo delantero
marc-overmars extremo
marco-tardelli lateral
marcos-llorente lateral extremo
mario-gotze extremo delantero
marouane-fellaini delantero
martin-odegaard extremo
mason-mount extremo
matthias-sammer central
maxi-rodriguez extremo
mendieta lateral
mesut-ozil extremo
michael-carrick central
michael-essien lateral
michel extremo
mikel-merino delantero
moises-caicedo lateral
morgan-rogers extremo
nabil-fekir delantero extremo
pablo-fornals extremo
pablo-piatti extremo
papu-gomez extremo delantero
park-ji-sung extremo
paul-breitner lateral
pavel-nedved extremo
phil-foden extremo
philippe-coutinho extremo
phillip-cocu lateral central
pierre-littbarski extremo
raul-garcia delantero
rayan-cherki extremo
pirri central
ricardo-quaresma extremo
robert-pires extremo
roberto-rivellino extremo
robinho extremo delantero
ronaldinho extremo delantero
ruud-gullit delantero central
sandro-mazzola delantero
santi-cazorla extremo
saul-niguez lateral
scott-mctominay central
sergio-busquets central
sofiane-feghouli extremo
steve-mcmanaman extremo
steven-gerrard lateral
takefusa-kubo extremo
teofilo-cubillas delantero
teun-koopmeiners central
thiago-almada extremo
thomas-lemar extremo
thomas-partey lateral
tim-cahill delantero
valeri-karpin extremo
vicente-rodriguez extremo
warren-zaire-emery lateral
wataru-endo central
weston-mckennie lateral
xavi-simons extremo
yaya-toure central
ze-roberto lateral extremo
zico delantero
# Delanteros
alessandro-del-piero mediapunta
alfredo-di-stefano mediapunta medio
allan-simonsen mediapunta
angel-correa mediapunta
antoine-griezmann mediapunta interior
antonio-cassano mediapunta
arjen-robben interior
ayoze-perez mediapunta
brahim-diaz mediapunta
bukayo-saka lateral interior
carlos-tevez mediapunta
carlos-vela mediapunta
christian-pulisic mediapunta interior
claudio-lopez interior
cole-palmer mediapunta
denilson interior
dennis-bergkamp mediapunta
desire-doue mediapunta
diego-maradona mediapunta
dirk-kuyt interior
eden-hazard mediapunta interior
emmanuel-amunike interior
enzo-francescoli mediapunta
eric-cantona mediapunta
ferenc-puskas mediapunta
finidi-george interior
franco-mastantuono mediapunta
george-best interior
gianfranco-zola mediapunta
giuliano-simeone interior
goncalo-guedes interior
grzegorz-lato interior
iago-aspas mediapunta
inaki-williams interior
ivica-olic interior
jack-grealish mediapunta interior
jadon-sancho interior
joao-felix mediapunta
joaquin-correa mediapunta
johan-cruyff mediapunta
jordi-cruyff mediapunta interior
kai-havertz mediapunta medio
kaka mediapunta
kaoru-mitoma interior
kenan-yildiz mediapunta
kenny-dalglish mediapunta
kingsley-coman interior
laszlo-kubala mediapunta
lionel-messi mediapunta
lucas-ocampos interior lateral
lucas-vazquez lateral interior
luis-enrique medio mediapunta lateral
lukas-podolski interior
marco-asensio mediapunta
marco-reus mediapunta interior
mario-kempes mediapunta
mario-mandzukic interior
matheus-cunha mediapunta
memphis-depay mediapunta
michael-olise mediapunta
michu mediapunta
mohammed-kudus mediapunta
neymar mediapunta
omar-sivori mediapunta
paulo-dybala mediapunta
pele mediapunta
raheem-sterling interior
raphinha mediapunta interior
raul-gonzalez mediapunta
raymond-kopa mediapunta
rivaldo mediapunta
roberto-baggio mediapunta
roberto-firmino mediapunta
rodrygo mediapunta
serge-gnabry mediapunta
simao-sabrosa interior
son-heung-min interior
thomas-muller mediapunta
tostao mediapunta
txiki-begiristain interior
wayne-rooney mediapunta medio
yeremy-pino mediapunta interior
zbigniew-boniek mediapunta
`;

/** { id: ['lateral', 'extremo'] } · puestos de otra línea que domina cada futbolista. */
export const POLIVALENTES = Object.fromEntries(LISTA.split('\n').filter((l) => l && !l.startsWith('#')).map((l) => { const [id, ...puestos] = l.split(' '); return [id, puestos]; }));

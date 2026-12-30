// Futbolistas que dominan más de un puesto (30 dic, a petición del usuario: «Valverde puede jugar en el centro del campo y
// lateral, Bale de extremo y lateral, Camavinga de lateral»). Solo los puestos de OTRA línea: dentro de la suya (central y
// lateral, pivote y mediapunta…) nadie pierde nada. Los nombres de cada puesto y dónde vale están en posiciones.js
// (DEMARCACIONES). La lista es la que dejó confirmada el usuario el 30 dic (su CSV). Este archivo solo lo importa servicio.js: lleva nombres del catálogo y no debe ir en el navegador.
// Al dar de alta futbolistas, añadir aquí a quien jugó de verdad (no un partido suelto) en puestos de otra línea.
const LISTA = `
# Defensas
aleix-vidal extremo
alejandro-grimaldo interior
alphonso-davies extremo
andreas-brehme medio
carlos-marchena pivote
daley-blind pivote
dani-alves extremo interior
david-alaba medio
edmilson pivote
eric-garcia pivote
ferdi-kadioglu interior
franz-beckenbauer medio
gianluca-zambrotta interior
giovanni-van-bronckhorst medio
hans-peter-briegel medio
hierro pivote
hong-myung-bo pivote
ivan-helguera pivote
javier-zanetti medio interior
jeremie-frimpong extremo
joao-cancelo medio
john-stones pivote
juan-cuadrado extremo interior
juan-pablo-sorin interior
junior medio
konrad-laimer medio
lionel-scaloni interior
marcel-desailly pivote
marquinhos pivote
maxime-bossis medio
maximilian-mittelstadt interior
miguel-angel-nadal pivote
noussair-mazraoui medio
patrick-dorgu extremo
philipp-lahm pivote
rafael-gordillo interior extremo
rafael-marquez pivote
raphael-guerreiro medio interior
ronald-koeman pivote
sergi-roberto medio
sergino-dest extremo
sinisa-mihajlovic medio
trent-alexander-arnold medio
# Centrocampistas
abedi-pele extremo delantero
alex-baena extremo
alexander-hleb extremo
alexis-sanchez extremo delantero
andrei-arshavin extremo delantero
angel-di-maria extremo
arda-guler extremo
arda-turan extremo
axel-witsel central
bernardo-silva extremo
bobby-charlton delantero extremo
dani-olmo extremo
daniele-de-rossi central
david-beckham extremo
david-silva extremo
dimitri-payet extremo
eberechi-eze extremo
edson-alvarez central
eduardo-camavinga lateral
emre-can central lateral
federico-valverde lateral extremo
fermin-lopez extremo
figo extremo
florian-wirtz extremo
franck-ribery extremo
frank-rijkaard central
freddie-ljungberg extremo
gareth-bale lateral extremo delantero
gheorghe-popescu central
giovani-dos-santos extremo delantero
gustavo-lopez extremo
guti delantero
harry-kewell extremo
henrikh-mkhitaryan extremo
iniesta extremo
jamal-musiala extremo
james-rodriguez extremo
javi-garcia central
javier-mascherano central
jesus-navas lateral extremo
joaquin extremo
jose-antonio-reyes extremo delantero
joshua-kimmich lateral
juan-alberto-schiaffino delantero
juan-mata extremo
julian-brandt extremo
julio-baptista delantero
kevin-de-bruyne extremo
kevin-prince-boateng delantero
kily-gonzalez extremo
laudrup delantero extremo
lee-kang-in extremo
lothar-matthaus central
luis-garcia extremo delantero
marc-overmars extremo
marcos-llorente lateral extremo
mario-gotze extremo delantero
marouane-fellaini delantero
martin-odegaard extremo
mason-mount extremo
matthias-sammer central
maxi-rodriguez extremo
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
sofiane-feghouli extremo
steve-mcmanaman extremo
takefusa-kubo extremo
teofilo-cubillas delantero
teun-koopmeiners central
thiago-almada extremo
thomas-lemar extremo
tim-cahill delantero
valeri-karpin extremo
vicente-rodriguez extremo
wataru-endo central
weston-mckennie lateral
xavi-simons extremo
yaya-toure central
ze-roberto lateral extremo
zico delantero
# Delanteros
alessandro-del-piero mediapunta
alfredo-di-stefano mediapunta medio
angel-correa mediapunta
antoine-griezmann mediapunta interior
antonio-cassano mediapunta
ayoze-perez mediapunta
brahim-diaz mediapunta
carlos-tevez mediapunta
carlos-vela mediapunta
cole-palmer mediapunta
dennis-bergkamp mediapunta
desire-doue mediapunta
diego-maradona mediapunta
dirk-kuyt interior
eden-hazard mediapunta
enzo-francescoli mediapunta
eric-cantona mediapunta
ferenc-puskas mediapunta
franco-mastantuono mediapunta
gianfranco-zola mediapunta
iago-aspas mediapunta
jack-grealish mediapunta
joao-felix mediapunta
joaquin-correa mediapunta
johan-cruyff mediapunta
jordi-cruyff mediapunta
kaka mediapunta
kenan-yildiz mediapunta
kenny-dalglish mediapunta
laszlo-kubala mediapunta
lionel-messi mediapunta
luis-enrique medio mediapunta lateral
marco-asensio mediapunta
marco-reus mediapunta interior
matheus-cunha mediapunta
memphis-depay mediapunta
michael-olise mediapunta
michu mediapunta
mohammed-kudus mediapunta
neymar mediapunta
omar-sivori mediapunta
paulo-dybala mediapunta
pele mediapunta
raul-gonzalez mediapunta
raymond-kopa mediapunta
rivaldo mediapunta
roberto-baggio mediapunta
roberto-firmino mediapunta
rodrygo mediapunta
thomas-muller mediapunta
tostao mediapunta
wayne-rooney mediapunta medio
zbigniew-boniek mediapunta
`;

/** { id: ['lateral', 'extremo'] } · puestos de otra línea que domina cada futbolista. */
export const POLIVALENTES = Object.fromEntries(LISTA.split('\n').filter((l) => l && !l.startsWith('#')).map((l) => { const [id, ...puestos] = l.split(' '); return [id, puestos]; }));

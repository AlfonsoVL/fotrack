# Reequilibra el calendario de Fácil y Leyenda intercambiando días dentro de cada nivel (5 dic 2026).
# Entrada: tools/datos/calendario_<fecha>.json (futbolista por día desde el 30 nov) y ATTRS (país|posición|marco|clubes).
# Salida: cambios.json con los días cambiados; luego se aplica con un UPDATE sobre futrack.retos (ver db/migraciones/038).
# Duras: mismo futbolista entre 34 y 100 días; nunca tres días del mismo país. Congelados los días anteriores al 27 dic
# (ventana de 21 días de la bolsa de sobres). Blandas: tres posiciones seguidas, club en común con ayer, dos
# leyendas de 1-2 clubes seguidas, tres oros seguidos en Fácil y cinco días sin oro en Fácil.

import random, sys, json
from datetime import date, timedelta

ATTRS = """raul-gonzalez|España|Del|oro|al-sadd,new-york-cosmos,real-madrid,schalke-04
alfredo-di-stefano|Argentina|Del|leyenda|atletico-river-plate,millonarios,rcd-espanyol-de-barcelona,real-madrid
alvaro-morata|España|Del|bronce|atletico,chelsea,como-1907,juventus,milan,real-madrid
andoni-zubizarreta|España|Por|leyenda|athletic-club,barcelona,valencia
aritz-aduriz|España|Del|bronce|athletic-club,burgos,cd-aurrera-de-vitoria,rcd-mallorca,valencia,valladolid
bebeto|Brasil|Del|leyenda|al-ittihad,botafogo,cr-vasco-da-gama,cruzeiro-e-c,deportivo-de-a-coruna,e-c-vitoria,flamengo,kashima-antlers,neza-fc,sevilla
bernd-schuster|Alemania|Cen|leyenda|1-fc-koln,atletico,barcelona,bayer-04-leverkusen,pumas-unam,real-madrid
casillas|España|Por|oro|porto,real-madrid
antoine-griezmann|Francia|Del|oro|atletico,barcelona,orlando-city,real-sociedad
cesc-fabregas|España|Cen|oro|arsenal,barcelona,chelsea,como-1907,monaco
cristiano-ronaldo|Portugal|Del|oro|al-nassr,juventus,man-utd,real-madrid,sporting-cp
david-de-gea|España|Por|oro|atletico,fiorentina,man-utd
david-silva|España|Cen|oro|manchester-city,real-sociedad,valencia
davor-suker|Croacia|Del|leyenda|arsenal,gnk-dinamo-zagreb,nk-osijek,real-madrid,sevilla,tsv-1860-munich,west-ham-united
diego-costa|Brasil|Del|plata|atletico,atletico-mineiro,botafogo,chelsea,gremio,s-c-braga,valladolid,wolverhampton-wanderers-f-c
diego-godin|Uruguay|Def|plata|atletico,atletico-mineiro,atletico-velez-sarsfield,c-a-cerro,cagliari,inter,nacional,villarreal
emilio-butragueno|España|Del|leyenda|celaya,real-madrid
enzo-francescoli|Uruguay|Del|leyenda|atletico-river-plate,cagliari,montevideo-wanderers,olympique-de-marsella,racing-club-de-france,torino
eric-cantona|Francia|Del|leyenda|aj-auxerre,leeds-united-f-c,man-utd,nimes-olympique,olympique-de-marsella
eusebio|Portugal|Del|leyenda|boston-minutemen,las-vegas-quicksilvers,maxaquene,monterrey,new-jersey-americans,s-c-beira-mar,s-l-benfica,toronto-blizzard,uniao-de-tomar
ferenc-puskas|Hungría|Del|leyenda|kispest-honved-fc,real-madrid
fernando-llorente|España|Del|bronce|athletic-club,juventus,sd-eibar,sevilla,ssc-napoli,swansea-city-a-f-c,tottenham-hotspur,udinese
fernando-morientes|España|Del|plata|albacete-balompie,liverpool,olympique-de-marsella,real-madrid,valencia,zaragoza
fernando-redondo|Argentina|Cen|leyenda|argentinos-juniors,c-d-tenerife,milan,real-madrid
frank-rijkaard|Países Bajos|Cen|leyenda|ajax,milan
franz-beckenbauer|Alemania|Def|leyenda|fc-bayern-munich,hamburger-sv,new-york-cosmos
gabriel-batistuta|Argentina|Del|leyenda|al-arabi-sc,as-roma,atletico-river-plate,boca-juniors,fiorentina,newell-s-old-boys
gareth-bale|Gales|Cen|oro|los-angeles,real-madrid,southampton,tottenham-hotspur
george-weah|Liberia|Del|leyenda|al-jazira-club,bong-range-united,invincible-eleven,manchester-city,mighty-barrolle,milan,monaco,olympique-de-marsella,psg,tonnerre-yaounde,young-survivors
gerard-pique|España|Def|oro|barcelona,man-utd
gerd-muller|Alemania|Del|leyenda|fc-bayern-munich,fort-lauderdale-strikers,tsv-1861-nordlingen
gheorghe-hagi|Rumania|Cen|leyenda|barcelona,brescia,fc-sportul-studentesc-bucuresti,fcsb,fcv-farul-constanta,galatasaray-s-k,real-madrid
guti|España|Cen|plata|besiktas-j-k,real-madrid
dennis-bergkamp|Países Bajos|Del|leyenda|ajax,arsenal,inter
diego-maradona|Argentina|Del|leyenda|argentinos-juniors,barcelona,boca-juniors,newell-s-old-boys,sevilla,ssc-napoli
hierro|España|Def|leyenda|al-rayyan,bolton,real-madrid,valladolid
hugo-sanchez|México|Del|leyenda|america,atlante,atletico,celaya,fc-dallas,fc-linz,pumas-unam,rayo-vallecano,real-madrid
iniesta|España|Cen|oro|barcelona,emirates,vissel-kobe
isco|España|Cen|plata|betis,malaga,real-madrid,sevilla,valencia
ivan-zamorano|Chile|Del|leyenda|america,cobresal,fc-st-gallen,inter,real-madrid,sevilla,social-y-deportivo-colo-colo
javier-mascherano|Argentina|Cen|plata|atletico-river-plate,barcelona,estudiantes-de-la-plata,hebei-f-c,liverpool,s-c-corinthians-paulista,west-ham-united
amancio-amaro|España|Del|leyenda|deportivo-de-a-coruna,real-madrid
jesus-navas|España|Cen|bronce|manchester-city,sevilla
johan-cruyff|Países Bajos|Del|leyenda|ajax,barcelona,feyenoord-rotterdam,levante-ud,los-angeles-aztecs,washington-diplomats
jordi-alba|España|Def|plata|barcelona,inter-de-miami,valencia
juan-mata|España|Cen|plata|chelsea,galatasaray-s-k,man-utd,melbourne-victory,valencia,vissel-kobe,western-sydney-wanderers-fc
juanito|España|Del|leyenda|burgos,malaga,real-madrid
kaka|Brasil|Del|oro|milan,orlando-city,real-madrid,sao-paulo-fc
karim-benzema|Francia|Del|oro|al-hilal,al-ittihad,olympique-de-lyon,real-madrid
karl-heinz-rummenigge|Alemania|Del|leyenda|fc-bayern-munich,inter,servette-fc
kenny-dalglish|Escocia|Del|leyenda|celtic,liverpool
kevin-keegan|Inglaterra|Del|leyenda|hamburger-sv,liverpool,newcastle-united,scunthorpe-united,southampton
keylor-navas|Costa Rica|Por|plata|albacete-balompie,deportivo-saprissa,levante-ud,newell-s-old-boys,psg,pumas-unam,real-madrid
laudrup|Dinamarca|Cen|leyenda|ajax,barcelona,brondby,juventus,kb-copenhague,real-madrid,vissel-kobe
lionel-messi|Argentina|Del|oro|barcelona,inter-de-miami,psg
lothar-matthaus|Alemania|Cen|leyenda|borussia-monchengladbach,fc-bayern-munich,inter,ny-red-bulls
luis-enrique|España|Del|leyenda|barcelona,real-madrid,sporting-gijon
luis-suarez|Uruguay|Del|oro|ajax,atletico,barcelona,gremio,groningen,inter-de-miami,liverpool,nacional
luis-suarez-miramontes|España|Cen|leyenda|barcelona,deportivo-de-a-coruna,inter,sampdoria
luka-modric|Croacia|Cen|oro|gnk-dinamo-zagreb,milan,real-madrid,tottenham-hotspur
marco-asensio|España|Del|bronce|fenerbahce-istanbul,psg,rcd-mallorca,real-madrid
marco-van-basten|Países Bajos|Del|leyenda|ajax,milan
mario-kempes|Argentina|Del|leyenda|atletico-river-plate,atletico-rosario-central,c-c-d-arturo-fernandez-vial,first-vienna-fc,hercules,instituto-atletico-central-cordoba,kremser-sc,madura-united-fc,skn-st-polten,valencia
mendieta|España|Cen|leyenda|castellon,lazio,middlesbrough,valencia
michel|España|Cen|leyenda|celaya,real-madrid
michel-platini|Francia|Cen|leyenda|a-s-nancy-lorraine,as-saint-etienne,juventus
neymar|Brasil|Del|oro|al-hilal,barcelona,psg,santos-f-c
paco-gento|España|Del|leyenda|racing-de-santander,real-madrid
pedro-rodriguez|España|Del|plata|as-roma,barcelona,chelsea,lazio
pele|Brasil|Del|leyenda|new-york-cosmos,santos-f-c
pep-guardiola|España|Cen|leyenda|al-ahli,as-roma,barcelona,brescia,dorados-de-sinaloa
pepe-reina|España|Por|plata|barcelona,como-1907,fc-bayern-munich,lazio,liverpool,milan,ssc-napoli,villarreal
predrag-mijatovic|Montenegro|Del|leyenda|fiorentina,fk-buducnost-podgorica,fk-partizan,levante-ud,real-madrid,valencia
quini|España|Del|leyenda|barcelona,cd-ensidesa,sporting-gijon
iago-aspas|España|Del|bronce|liverpool,rc-celta-de-vigo
joaquin|España|Cen|bronce|betis,fiorentina,malaga,valencia
kiko-narvaez|España|Del|bronce|atletico,cadiz,extremadura
michu|España|Del|bronce|rayo-vallecano,rc-celta-de-vigo,real-oviedo,swansea-city-a-f-c,union-popular-de-langreo
mista|España|Del|bronce|atletico,c-d-tenerife,deportivo-de-a-coruna,toronto-fc,valencia
alfonso-perez|España|Del|bronce|barcelona,betis,real-madrid
nolito|España|Del|bronce|atletico-sanluqueno,barcelona,ecija-balompie,manchester-city,rc-celta-de-vigo,s-l-benfica,sevilla,ud-ibiza
roberto-soldado|España|Del|bronce|fenerbahce-istanbul,getafe,granada,levante-ud,real-madrid,tottenham-hotspur,valencia,villarreal
salva-ballesta|España|Del|bronce|albacete-balompie,atletico,malaga,racing-de-santander,sevilla,valencia
jan-oblak|Eslovenia|Por|oro|atletico,olimpija-ljubljana,s-l-benfica
marc-andre-ter-stegen|Alemania|Por|oro|barcelona,borussia-monchengladbach
unai-simon|España|Por|plata|athletic-club
carles-puyol|España|Def|oro|barcelona
dani-carvajal|España|Def|plata|bayer-04-leverkusen,getafe,real-madrid
marcelo|Brasil|Def|oro|fluminense,olympiacos,real-madrid
paco-buyo|España|Por|leyenda|deportivo-de-a-coruna,rcd-mallorca,real-madrid,sevilla
jose-luis-chilavert|Paraguay|Por|leyenda|atletico-velez-sarsfield,club-guarani,penarol,rc-estrasburgo,san-lorenzo-de-almagro,sportivo-luqueno,zaragoza
peter-schmeichel|Dinamarca|Por|leyenda|aston-villa,brondby,gladsaxe-hero,hvidovre-if,man-utd,manchester-city,sporting-cp
daniel-passarella|Argentina|Def|leyenda|atletico-river-plate,ca-sarmiento,fiorentina,inter
miguel-angel-nadal|España|Def|leyenda|barcelona,cd-manacor,rcd-mallorca
pepe|Portugal|Def|plata|besiktas-j-k,maritimo,porto,real-madrid
raphael-varane|Francia|Def|oro|como-1907,man-utd,r-c-lens,real-madrid
koke|España|Cen|plata|atletico
toni-kroos|Alemania|Cen|oro|fc-bayern-munich,real-madrid
rodri|España|Cen|oro|atletico,barcelona,manchester-city,villarreal
vinicius-junior|Brasil|Del|oro|flamengo,real-madrid
joselu|España|Del|bronce|al-gharafa,deportivo-alaves,hannover-96,newcastle-united,rc-celta-de-vigo,rcd-espanyol-de-barcelona,real-madrid,stoke-city,tsg-hoffenheim
bixente-lizarazu|Francia|Def|leyenda|athletic-club,fc-bayern-munich,fc-girondins-de-burdeos,olympique-de-marsella
laurent-blanc|Francia|Def|leyenda|aj-auxerre,as-saint-etienne,barcelona,inter,man-utd,montpellier-herault,nimes-olympique,olympique-de-marsella,ssc-napoli
gheorghe-popescu|Rumanía|Cen|leyenda|barcelona,dinamo-bucarest,galatasaray-s-k,hannover-96,psv-eindhoven,tottenham-hotspur,universitatea-craiova,us-lecce
rafael-martin-vazquez|España|Cen|leyenda|celaya,deportivo-de-a-coruna,karlsruher-sc,olympique-de-marsella,real-madrid,torino
jorge-valdano|Argentina|Del|leyenda|deportivo-alaves,newell-s-old-boys,real-madrid,zaragoza
julio-salinas|España|Del|leyenda|athletic-club,atletico,barcelona,deportivo-alaves,deportivo-de-a-coruna,sporting-gijon,yokohama-marinos
jurgen-klinsmann|Alemania|Del|leyenda|fc-bayern-munich,inter,monaco,sampdoria,stuttgarter-kickers,tottenham-hotspur,vfb-stuttgart
gary-lineker|Inglaterra|Del|leyenda|barcelona,everton-f-c,leicester-city,nagoya-grampus,tottenham-hotspur
stoichkov|Bulgaria|Del|leyenda|al-nassr,barcelona,chicago-fire,cska-sofia,dc-united,hebros-harmanli,kashiwa,parma
raul-tamudo|España|Del|bronce|centre-d-esports-sabadell,pachuca,rayo-vallecano,rcd-espanyol-de-barcelona,real-sociedad
rafael-gordillo|España|Def|leyenda|betis,ecija-balompie,real-madrid
rivaldo|Brasil|Del|leyenda|aek-atenas,associacao-desportiva-sao-caetano,barcelona,cruzeiro-e-c,deportivo-de-a-coruna,fc-bunyodkor,kabuscorp-s-c,milan,mogi-mirim-ec,olympiacos,santa-cruz-futebol-clube,sociedade-esportiva-palmeiras
roberto-baggio|Italia|Del|leyenda|bologna-f-c-1909,brescia,fiorentina,inter,juventus,milan,vicenza
romario|Brasil|Del|leyenda|barcelona,cr-vasco-da-gama,flamengo,fluminense,miami-fc,psv-eindhoven,valencia
ronald-koeman|Países Bajos|Def|leyenda|ajax,barcelona,feyenoord-rotterdam,groningen,psv-eindhoven
ronaldinho|Brasil|Cen|oro|atletico-mineiro,barcelona,flamengo,fluminense,gremio,milan,psg,queretaro
ronaldo-nazario|Brasil|Del|leyenda|barcelona,cruzeiro-e-c,inter,milan,psv-eindhoven,real-madrid,s-c-corinthians-paulista
ruud-gullit|Países Bajos|Cen|leyenda|chelsea,feyenoord-rotterdam,hfc-haarlem,milan,psv-eindhoven,sampdoria
santi-cazorla|España|Cen|plata|al-sadd,arsenal,malaga,real-oviedo,recreativo-de-huelva,villarreal
santillana|España|Del|leyenda|racing-de-santander,real-madrid
saul-niguez|España|Cen|plata|atletico,flamengo
sergio-aguero|Argentina|Del|oro|atletico,barcelona,independiente,manchester-city
sergio-busquets|España|Cen|oro|barcelona,inter-de-miami
sergio-ramos|España|Def|oro|monterrey,psg,real-madrid,sevilla
socrates|Brasil|Cen|leyenda|botafogo-futebol-clube,fiorentina,flamengo,s-c-corinthians-paulista,santos-f-c
thiago-alcantara|España|Cen|plata|barcelona,fc-bayern-munich,liverpool
thibaut-courtois|Bélgica|Por|oro|chelsea,krc-genk,real-madrid
torres|España|Del|oro|atletico,chelsea,liverpool,sagan-tosu
victor-valdes|España|Por|plata|barcelona,man-utd,middlesbrough
xabi-alonso|España|Cen|oro|fc-bayern-munich,liverpool,real-madrid,real-sociedad
xavi-hernandez|España|Cen|oro|al-sadd,barcelona
zico|Brasil|Cen|leyenda|flamengo,kashima-antlers,udinese
zinedine-zidane|Francia|Cen|leyenda|as-cannes,fc-girondins-de-burdeos,juventus,real-madrid
kepa-arrizabalaga|España|Por|plata|afc-bournemouth,arsenal,athletic-club,chelsea,real-madrid,sd-ponferradina,valladolid
diego-lopez|España|Por|plata|cd-lugo,milan,rayo-vallecano,rcd-espanyol-de-barcelona,real-madrid,sevilla,villarreal
kiko-casilla|España|Por|bronce|cadiz,elche,fc-cartagena,leeds-united-f-c,rcd-espanyol-de-barcelona,real-madrid
cesar-azpilicueta|España|Def|plata|atletico,atletico-osasuna,chelsea,olympique-de-marsella,sevilla
nacho|España|Def|plata|al-qadsiah,real-madrid
raul-albiol|España|Def|plata|getafe,pisa-sc,real-madrid,ssc-napoli,valencia,villarreal
michel-salgado|España|Def|plata|blackburn-rovers,rc-celta-de-vigo,real-madrid,ud-salamanca
carlos-marchena|España|Def|bronce|deportivo-de-a-coruna,kerala-blasters,s-l-benfica,sevilla,valencia,villarreal
casemiro|Brasil|Cen|oro|inter-de-miami,man-utd,porto,real-madrid,sao-paulo-fc
pedri|España|Cen|oro|barcelona,ud-las-palmas
lamine-yamal|España|Del|oro|barcelona
borja-iglesias|España|Del|bronce|bayer-04-leverkusen,betis,rc-celta-de-vigo,rcd-espanyol-de-barcelona,zaragoza
dino-zoff|Italia|Por|leyenda|juventus,mantova,ssc-napoli,udinese
oliver-kahn|Alemania|Por|leyenda|fc-bayern-munich,karlsruher-sc
luis-arconada|España|Por|leyenda|real-sociedad
paolo-maldini|Italia|Def|leyenda|milan
alessandro-nesta|Italia|Def|leyenda|cf-montreal,chennaiyin,lazio,milan
cafu|Brasil|Def|leyenda|as-roma,esporte-clube-juventude,milan,sao-paulo-fc,sociedade-esportiva-palmeiras,zaragoza
ruud-krol|Países Bajos|Def|leyenda|ajax,as-cannes,ssc-napoli,vancouver-whitecaps-nasl
andoni-goikoetxea|España|Def|leyenda|athletic-club,atletico
roy-keane|Irlanda|Cen|leyenda|celtic,cobh-ramblers,man-utd,nottingham-forest
pavel-nedved|República Checa|Cen|leyenda|dukla-praga,juventus,lazio,sparta-praga
jean-pierre-papin|Francia|Del|leyenda|club-brujas,en-avant-guingamp,fc-bayern-munich,fc-girondins-de-burdeos,milan,olympique-de-marsella,valenciennes
alan-shearer|Inglaterra|Del|leyenda|blackburn-rovers,newcastle-united,southampton
yassine-bounou|Marruecos|Por|plata|al-hilal,girona,sevilla,wydad-casablanca,zaragoza
david-raya|España|Por|plata|arsenal,blackburn-rovers,brentford,southport
juanfran|España|Def|plata|atletico,atletico-osasuna,rcd-espanyol-de-barcelona,real-madrid,sao-paulo-fc
nacho-monreal|España|Def|plata|arsenal,atletico-osasuna,malaga,real-sociedad
inigo-martinez|España|Def|plata|al-nassr,athletic-club,barcelona,real-sociedad
eder-militao|Brasil|Def|oro|porto,real-madrid,sao-paulo-fc
jules-kounde|Francia|Def|oro|barcelona,fc-girondins-de-burdeos,sevilla
filipe-luis|Brasil|Def|oro|atletico,chelsea,deportivo-de-a-coruna,figueirense,flamengo
federico-valverde|Uruguay|Cen|oro|deportivo-de-a-coruna,penarol,real-madrid
marcos-llorente|España|Cen|plata|atletico,deportivo-alaves,real-madrid
jude-bellingham|Inglaterra|Cen|oro|birmingham-city-fc,borussia-dortmund,real-madrid
gerard-moreno|España|Del|plata|rcd-espanyol-de-barcelona,rcd-mallorca,villarreal
mikel-oyarzabal|España|Del|plata|real-sociedad
lev-yashin|Rusia|Por|leyenda|dinamo-moscu
gordon-banks|Inglaterra|Por|leyenda|chesterfield,fort-lauderdale-strikers,leicester-city,stoke-city
sepp-maier|Alemania|Por|leyenda|fc-bayern-munich
peter-shilton|Inglaterra|Por|leyenda|bolton,derby-county,leicester-city,leyton-orient,nottingham-forest,plymouth-argyle,southampton,stoke-city
bobby-moore|Inglaterra|Def|leyenda|fulham,herning-fremad,san-antonio-thunder,seattle-sounders-nasl,west-ham-united
franco-baresi|Italia|Def|leyenda|milan
giacinto-facchetti|Italia|Def|leyenda|inter
jose-antonio-camacho|España|Def|leyenda|real-madrid
bobby-charlton|Inglaterra|Cen|leyenda|man-utd,preston-north-end,waterford
johan-neeskens|Países Bajos|Cen|leyenda|ajax,barcelona,groningen,new-york-cosmos,rch
paul-breitner|Alemania|Cen|leyenda|eintracht-braunschweig,fc-bayern-munich,real-madrid
garrincha|Brasil|Del|leyenda|atletico-junior,botafogo,flamengo,olaria,s-c-corinthians-paulista
raymond-kopa|Francia|Del|leyenda|angers,real-madrid,stade-de-reims
jose-francisco-molina|España|Por|plata|albacete-balompie,atletico,deportivo-de-a-coruna,levante-ud,villarreal
alex-remiro|España|Por|plata|levante-ud,real-sociedad,sd-huesca
aymeric-laporte|Francia|Def|oro|al-nassr,athletic-club,manchester-city
pau-torres|España|Def|plata|aston-villa,malaga,villarreal
alejandro-grimaldo|España|Def|plata|atletico,bayer-04-leverkusen,s-l-benfica
mario-hermoso|España|Def|bronce|as-roma,atletico,bayer-04-leverkusen,rcd-espanyol-de-barcelona,valladolid
martin-zubimendi|España|Cen|oro|arsenal,real-sociedad
mikel-merino|España|Cen|plata|arsenal,atletico-osasuna,borussia-dortmund,newcastle-united,real-sociedad
dani-olmo|España|Cen|oro|barcelona,gnk-dinamo-zagreb,rb-leipzig
nico-williams|España|Del|oro|athletic-club
alvaro-negredo|España|Del|bronce|al-nasr-dubai,besiktas-j-k,cadiz,manchester-city,middlesbrough,rayo-vallecano,sevilla,union-deportiva-almeria,valencia,valladolid
ferran-torres|España|Del|plata|barcelona,manchester-city,psg,valencia
rodrigo-moreno|Brasil|Del|plata|al-gharafa,al-rayyan,bolton,leeds-united-f-c,lusail,s-l-benfica,valencia
ricardo-zamora|España|Por|leyenda|barcelona,ogc-niza,rcd-espanyol-de-barcelona,real-madrid
jose-angel-iribar|España|Por|leyenda|athletic-club
carlos-alberto-torres|Brasil|Def|leyenda|botafogo,california-surf,flamengo,fluminense,new-york-cosmos,santos-f-c
gaetano-scirea|Italia|Def|leyenda|atalanta-bc,juventus
andreas-brehme|Alemania|Def|leyenda|1-fc-kaiserslautern,barmbek-uhlenhorst,fc-bayern-munich,inter,saarbrucken,zaragoza
elias-figueroa|Chile|Def|leyenda|fort-lauderdale-strikers,internacional,palestino,penarol,santiago-wanderers,social-y-deportivo-colo-colo,union-la-calera
migueli|España|Def|leyenda|barcelona,cadiz
didi|Brasil|Cen|leyenda|botafogo,fluminense,madureira,real-madrid,sao-paulo-fc,sporting-cristal,veracruz
josef-masopust|República Checa|Cen|leyenda|crossing-molenbeek,dukla-praga,teplice
gianni-rivera|Italia|Cen|leyenda|alessandria,milan
luis-del-sol|España|Cen|leyenda|as-roma,betis,juventus,real-madrid
paolo-rossi|Italia|Del|leyenda|como-1907,hellas-verona,juventus,milan,perugia,vicenza
sandor-kocsis|Hungría|Del|leyenda|barcelona,ferencvaros,kispest-honved-fc,kobanyai-tc,young-fellows-zurich
giorgi-mamardashvili|Georgia|Por|plata|liverpool,locomotive-tbilisi,rustavi,valencia
robert-sanchez|España|Por|bronce|brighton-hove-albion,chelsea,como-1907,forest-green-rovers,rochdale
marc-bartra|España|Def|bronce|barcelona,betis,borussia-dortmund,trabzonspor
alejandro-balde|España|Def|plata|barcelona
pau-cubarsi|España|Def|plata|barcelona
alberto-moreno|España|Def|bronce|como-1907,liverpool,rcd-mallorca,sevilla,villarreal
ferland-mendy|Francia|Def|plata|le-havre,olympique-de-lyon,real-madrid
dani-ceballos|España|Cen|plata|arsenal,betis,real-madrid
fabian-ruiz|España|Cen|plata|betis,elche,psg,ssc-napoli
gavi|España|Cen|oro|barcelona
brahim-diaz|Marruecos|Del|plata|manchester-city,milan,real-madrid
ayoze-perez|España|Del|bronce|betis,c-d-tenerife,leicester-city,newcastle-united,villarreal
yeremy-pino|España|Del|plata|crystal-palace,villarreal
ubaldo-fillol|Argentina|Por|leyenda|argentinos-juniors,atletico,atletico-river-plate,atletico-velez-sarsfield,flamengo,quilmes,racing-club
rinat-dasayev|Rusia|Por|leyenda|sevilla,spartak-moscu,volgar-astrakhan
thomas-ravelli|Suecia|Por|leyenda|ifk-goteborg,oster,tampa-bay-mutiny
nilton-santos|Brasil|Def|leyenda|botafogo
djalma-santos|Brasil|Def|leyenda|athletico-paranaense,portuguesa,sociedade-esportiva-palmeiras
berti-vogts|Alemania|Def|leyenda|borussia-monchengladbach
antonio-maceda|España|Def|leyenda|real-madrid,sporting-gijon
glenn-hoddle|Inglaterra|Cen|leyenda|chelsea,monaco,swindon-town,tottenham-hotspur
falcao|Brasil|Cen|leyenda|as-roma,internacional,sao-paulo-fc
bryan-robson|Inglaterra|Cen|leyenda|man-utd,middlesbrough,west-bromwich-albion
uwe-seeler|Alemania|Del|leyenda|hamburger-sv
rob-rensenbrink|Países Bajos|Del|leyenda|club-brujas,dws,portland-timbers,r-s-c-anderlecht,toulouse-fc
zbigniew-boniek|Polonia|Del|leyenda|as-roma,juventus,widzew-lodz,zawisza-bydgoszcz
claudio-gentile|Italia|Def|leyenda|fiorentina,juventus,piacenza,varese
grzegorz-lato|Polonia|Del|leyenda|atlante,lokeren,stal-mielec
hans-peter-briegel|Alemania|Def|leyenda|1-fc-kaiserslautern,hellas-verona,sampdoria
jairzinho|Brasil|Del|leyenda|9-de-octubre,botafogo,cruzeiro-e-c,jorge-wilstermann,noroeste,olympique-de-marsella,portuguesa-venezuela
jean-marie-pfaff|Bélgica|Por|leyenda|fc-bayern-munich,kfc-beveren,lierse,trabzonspor
jean-tigana|Francia|Cen|leyenda|fc-girondins-de-burdeos,olympique-de-lyon,olympique-de-marsella,sc-toulon
junior|Brasil|Def|leyenda|flamengo,pescara,torino
just-fontaine|Francia|Del|leyenda|ogc-niza,stade-de-reims,us-marocaine
manolo-sanchis|España|Def|leyenda|real-madrid
marius-tresor|Francia|Def|leyenda|ac-ajaccio,fc-girondins-de-burdeos,olympique-de-marsella
roberto-rivellino|Brasil|Cen|leyenda|al-hilal,fluminense,s-c-corinthians-paulista
walter-zenga|Italia|Por|leyenda|calcio-padova,inter,new-england-revolution,salernitana,sambenedettese,sampdoria,savona
wolfgang-overath|Alemania|Cen|leyenda|1-fc-koln
alex-baena|España|Cen|plata|atletico,girona,villarreal
ansu-fati|España|Del|plata|barcelona,brighton-hove-albion,monaco
dani-vivian|España|Def|plata|athletic-club,cd-mirandes
fermin-lopez|España|Cen|plata|barcelona,linares-deportivo
lucas-vazquez|España|Del|plata|bayer-04-leverkusen,rcd-espanyol-de-barcelona,real-madrid
marcos-alonso|España|Def|plata|barcelona,bolton,chelsea,fiorentina,rc-celta-de-vigo,real-madrid,sunderland
pablo-fornals|España|Cen|bronce|betis,malaga,villarreal,west-ham-united
pau-lopez|España|Por|bronce|as-roma,betis,fc-andorra,girona,olympique-de-marsella,rcd-espanyol-de-barcelona,toluca
pedro-porro|España|Def|plata|girona,sporting-cp,tottenham-hotspur,valladolid
raul-de-tomas|España|Del|bronce|al-wakrah,cordoba,rayo-vallecano,rcd-espanyol-de-barcelona,s-l-benfica,valladolid
robin-le-normand|España|Def|plata|atletico,real-sociedad,stade-brestois-29
sergi-roberto|España|Def|plata|barcelona,como-1907,la-galaxy
sergio-asenjo|España|Por|bronce|atletico,malaga,valladolid,villarreal
darko-kovacevic|Serbia|Del|bronce|fk-crvena-zvezda,fk-proleter-zrenjanin,juventus,lazio,olympiacos,real-sociedad,sheffield-wednesday
christian-karembeu|Francia|Cen|bronce|fc-nantes,middlesbrough,olympiacos,real-madrid,sampdoria,sc-bastia,servette-fc
frederic-kanoute|Francia|Del|plata|beijing-guoan,olympique-de-lyon,sevilla,tottenham-hotspur,west-ham-united
ivan-rakitic|Suiza|Cen|plata|al-shabab,barcelona,fc-basel,hnk-hajduk-split,schalke-04,sevilla
savo-milosevic|Serbia|Del|bronce|aston-villa,atletico-osasuna,fk-partizan,parma,rubin-kazan,zaragoza
thomas-lemar|Francia|Cen|plata|atletico,monaco,stade-malherbe-caen
arthur|Brasil|Cen|bronce|barcelona,gremio,juventus,santos-f-c
geoffrey-kondogbia|Francia|Cen|bronce|atletico,inter,monaco,olympique-de-marsella,r-c-lens,sevilla,valencia
kevin-gameiro|Francia|Del|plata|atletico,f-c-lorient,psg,rc-estrasburgo,sevilla,valencia
wissam-ben-yedder|Francia|Del|plata|monaco,paris-13-atletico,sakaryaspor,sepahan,sevilla,toulouse-fc,uja-alfortville,wydad-casablanca
carlos-vela|México|Del|plata|arsenal,los-angeles,real-sociedad
joaquin-correa|Argentina|Del|bronce|botafogo,estudiantes-de-la-plata,inter,lazio,sampdoria,sevilla
angel-correa|Argentina|Del|plata|atletico,atletico-river-plate,san-lorenzo-de-almagro,tigres-uanl
jeremy-mathieu|Francia|Def|bronce|barcelona,sochaux,sporting-cp,toulouse-fc,valencia
youssef-en-nesyri|Marruecos|Del|plata|al-ittihad,cd-leganes,fenerbahce-istanbul,malaga,sevilla
agustin-marchesin|Argentina|Por|bronce|america,boca-juniors,gremio,lanus,porto,rc-celta-de-vigo,santos-laguna
nicolas-otamendi|Argentina|Def|plata|atletico-river-plate,atletico-velez-sarsfield,manchester-city,porto,s-l-benfica,valencia
clement-lenglet|Francia|Def|bronce|a-s-nancy-lorraine,atletico,barcelona,sevilla
samuel-umtiti|Francia|Def|plata|barcelona,lille-osc,olympique-de-lyon
stefan-savic|Montenegro|Def|bronce|atletico,bsk-borca,fiorentina,fk-partizan,manchester-city,trabzonspor
goncalo-guedes|Portugal|Del|bronce|psg,real-sociedad,s-l-benfica,valencia,wolverhampton-wanderers-f-c
maxi-gomez|Uruguay|Del|bronce|defensor,nacional,rc-celta-de-vigo,trabzonspor,valencia
geronimo-rulli|Argentina|Por|bronce|ajax,estudiantes-de-la-plata,olympique-de-marsella,real-sociedad,villarreal
aissa-mandi|Argelia|Def|bronce|betis,levante-ud,lille-osc,stade-de-reims,villarreal
juan-foyth|Argentina|Def|bronce|estudiantes-de-la-plata,tottenham-hotspur,villarreal
german-pezzella|Argentina|Def|bronce|atletico-river-plate,betis,fiorentina,penarol
rodrigo-de-paul|Argentina|Cen|plata|atletico,inter-de-miami,racing-club,udinese,valencia
guido-rodriguez|Argentina|Cen|bronce|america,atletico-river-plate,betis,tijuana,valencia,west-ham-united
alexander-sorloth|Noruega|Del|plata|atletico,crystal-palace,fc-midtjylland,groningen,rb-leipzig,rosenborg,villarreal
lucas-ocampos|Argentina|Del|plata|atletico-river-plate,monaco,monterrey,olympique-de-marsella,sevilla
jasper-cillessen|Países Bajos|Por|plata|ajax,barcelona,go-ahead-eagles,nec-nijmegen,ud-las-palmas,valencia
jose-maria-gimenez|Uruguay|Def|plata|atletico,danubio,deportivo-de-a-coruna
andreas-christensen|Dinamarca|Def|plata|barcelona,borussia-monchengladbach,chelsea
alvaro-arbeloa|España|Def|plata|deportivo-de-a-coruna,liverpool,real-madrid,west-ham-united
sergio-reguilon|España|Def|bronce|atletico,brentford,inter-de-miami,man-utd,real-madrid,sevilla,tottenham-hotspur
frenkie-de-jong|Países Bajos|Cen|oro|ajax,barcelona,willem-ii
aurelien-tchouameni|Francia|Cen|oro|fc-girondins-de-burdeos,monaco,real-madrid
eduardo-camavinga|Francia|Cen|oro|real-madrid,stade-rennais
raul-garcia|España|Cen|bronce|athletic-club,atletico,atletico-osasuna
rodrygo|Brasil|Del|oro|real-madrid,santos-f-c
raphinha|Brasil|Del|oro|barcelona,leeds-united-f-c,sporting-cp,stade-rennais,vitoria-s-c
julian-alvarez|Argentina|Del|oro|atletico,atletico-river-plate,manchester-city
gerard-deulofeu|España|Del|bronce|barcelona,everton-f-c,milan,sevilla,udinese,watford
thomas-n-kono|Camerún|Por|leyenda|canon-yaounde,centre-d-esports-sabadell,club-bolivar,rcd-espanyol-de-barcelona,tonnerre-yaounde
claudio-taffarel|Brasil|Por|leyenda|atletico-mineiro,galatasaray-s-k,internacional,parma,reggiana
ladislao-mazurkiewicz|Uruguay|Por|leyenda|america-de-cali,atletico-mineiro,cobreloa,granada,penarol,racing-montevideo
frank-de-boer|Países Bajos|Def|leyenda|ajax,al-rayyan,barcelona,galatasaray-s-k,rangers
manuel-amoros|Francia|Def|leyenda|monaco,olympique-de-lyon,olympique-de-marsella
pietro-vierchowod|Italia|Def|leyenda|as-roma,como-1907,fiorentina,juventus,milan,piacenza,sampdoria
oscar-ruggeri|Argentina|Def|leyenda|america,ancona,atletico-river-plate,atletico-velez-sarsfield,boca-juniors,cd-logrones,lanus,real-madrid,san-lorenzo-de-almagro
alain-giresse|Francia|Cen|leyenda|fc-girondins-de-burdeos,olympique-de-marsella
eusebio-sacristan|España|Cen|leyenda|atletico,barcelona,rc-celta-de-vigo,valladolid
teofilo-cubillas|Perú|Cen|leyenda|alianza-lima,fc-basel,fort-lauderdale-strikers,porto
txiki-begiristain|España|Del|leyenda|barcelona,deportivo-de-a-coruna,real-sociedad,urawa-red-diamonds
roger-milla|Camerún|Del|leyenda|as-saint-etienne,eclair-douala,leopard-douala,madura-united-fc,monaco,montpellier-herault,putra-samarinda,saint-pierroise,sc-bastia,tonnerre-yaounde,valenciennes
ian-rush|Gales|Del|leyenda|chester-city,juventus,leeds-united-f-c,liverpool,newcastle-united,sheffield-united,sydney-olympic,wrexham
gianluigi-donnarumma|Italia|Por|oro|manchester-city,milan,psg
ederson|Brasil|Por|oro|fenerbahce-istanbul,gd-ribeirao,manchester-city,rio-ave,s-l-benfica
achraf-hakimi|Marruecos|Def|oro|borussia-dortmund,inter,psg,real-madrid
theo-hernandez|Francia|Def|plata|al-hilal,deportivo-alaves,milan,real-madrid,real-sociedad
david-alaba|Austria|Def|plata|fc-bayern-munich,real-madrid,tsg-hoffenheim,udinese
joao-cancelo|Portugal|Def|plata|al-hilal,barcelona,fc-bayern-munich,inter,juventus,manchester-city,s-l-benfica,valencia
trent-alexander-arnold|Inglaterra|Def|oro|liverpool,real-madrid
martin-odegaard|Noruega|Cen|plata|arsenal,real-madrid,real-sociedad,sbv-vitesse,sc-heerenveen,stromsgodset
philippe-coutinho|Brasil|Cen|plata|al-duhail,aston-villa,barcelona,cr-vasco-da-gama,fc-bayern-munich,inter,liverpool,rcd-espanyol-de-barcelona,santos-f-c
ilkay-gundogan|Alemania|Cen|plata|1-fc-nurnberg,barcelona,borussia-dortmund,galatasaray-s-k,manchester-city
arda-guler|Turquía|Cen|plata|fenerbahce-istanbul,real-madrid
ousmane-dembele|Francia|Del|oro|barcelona,borussia-dortmund,psg,stade-rennais
joao-felix|Portugal|Del|plata|al-nassr,atletico,barcelona,chelsea,milan,s-l-benfica
angelo-peruzzi|Italia|Por|leyenda|as-roma,hellas-verona,inter,juventus,lazio
jurgen-kohler|Alemania|Def|leyenda|1-fc-koln,borussia-dortmund,fc-bayern-munich,juventus,waldhof-mannheim
ciro-ferrara|Italia|Def|leyenda|juventus,ssc-napoli
sinisa-mihajlovic|Serbia|Def|leyenda|as-roma,borovo,fk-crvena-zvezda,inter,lazio,sampdoria,vojvodina
stuart-pearce|Inglaterra|Def|leyenda|coventry-city,manchester-city,newcastle-united,nottingham-forest,west-ham-united
didier-deschamps|Francia|Cen|leyenda|chelsea,fc-girondins-de-burdeos,fc-nantes,juventus,olympique-de-marsella,valencia
zvonimir-boban|Croacia|Cen|leyenda|bari,gnk-dinamo-zagreb,milan,rc-celta-de-vigo
paul-gascoigne|Inglaterra|Cen|leyenda|burnley,everton-f-c,lazio,middlesbrough,newcastle-united,rangers,tottenham-hotspur
gianfranco-zola|Italia|Del|leyenda|cagliari,chelsea,nuorese,parma,sef-torres,ssc-napoli
gianluca-vialli|Italia|Del|leyenda|chelsea,cremonese,juventus,sampdoria
rudi-voller|Alemania|Del|leyenda|as-roma,bayer-04-leverkusen,kickers-offenbach,olympique-de-marsella,tsv-1860-munich,werder-bremen
carlos-kameni|Camerún|Por|bronce|fenerbahce-istanbul,le-havre,malaga,rcd-espanyol-de-barcelona
miranda|Brasil|Def|plata|atletico,coritiba,inter,jiangsu-suning,sao-paulo-fc,sochaux
hector-moreno|México|Def|bronce|al-gharafa,as-roma,az-alkmaar,monterrey,psv-eindhoven,pumas-unam,rcd-espanyol-de-barcelona,real-sociedad
asier-del-horno|España|Def|bronce|athletic-club,chelsea,levante-ud,valencia
takefusa-kubo|Japón|Cen|plata|fc-tokyo,real-sociedad
arda-turan|Turquía|Cen|plata|atletico,barcelona,galatasaray-s-k
andres-guardado|México|Cen|plata|atlas-f-c,betis,deportivo-de-a-coruna,leon,psv-eindhoven,valencia
sergio-canales|España|Cen|plata|betis,monterrey,racing-de-santander,real-madrid,real-sociedad,valencia
julio-baptista|Brasil|Cen|plata|as-roma,cfr-cluj,cruzeiro-e-c,malaga,orlando-city,real-madrid,sao-paulo-fc,sevilla
luis-garcia|España|Cen|plata|atletico,atletico-de-kolkata,barcelona,central-coast-mariners,liverpool,panathinaikos,puebla,pumas-unam,racing-de-santander
chicharito-hernandez|México|Del|plata|bayer-04-leverkusen,guadalajara,la-galaxy,man-utd,sevilla,west-ham-united
memphis-depay|Países Bajos|Del|plata|atletico,barcelona,man-utd,olympique-de-lyon,psv-eindhoven,s-c-corinthians-paulista
cedric-bakambu|RD Congo|Del|bronce|beijing-guoan,betis,bursaspor,galatasaray-s-k,olympiacos,olympique-de-marsella,san-diego-fc,sochaux,villarreal
rene-higuita|Colombia|Por|leyenda|atletico-junior,atletico-nacional,aucas,deportivo-independiente-medellin,deportivo-pereira,millonarios,real-cartagena,valladolid,veracruz
neville-southall|Gales|Por|leyenda|bury,doncaster-rovers,everton-f-c,stoke-city,torquay-united
eric-gerets|Bélgica|Def|leyenda|milan,mvv-maastricht,psv-eindhoven,standard-lieja
paul-mcgrath|Irlanda|Def|leyenda|aston-villa,derby-county,man-utd,sheffield-united,st-patricks-athletic
morten-olsen|Dinamarca|Def|leyenda|1-fc-koln,b-1901,cercle-brugge,r-s-c-anderlecht,rwd-molenbeek
carlos-valderrama|Colombia|Cen|leyenda|atletico-junior,colorado-rapids,deportivo-cali,deportivo-independiente-medellin,miami-fusion,millonarios,montpellier-herault,tampa-bay-mutiny,union-magdalena,valladolid
abedi-pele|Ghana|Cen|leyenda|al-ain,al-sadd,chamois-niortais,dragons-de-l-oueme,mulhouse,olympique-de-lyon,olympique-de-marsella,real-tamale-united,torino,tsv-1860-munich
robert-prosinecki|Croacia|Cen|leyenda|barcelona,fk-crvena-zvezda,gnk-dinamo-zagreb,hrvatski-dragovoljac,nk-zagreb,olimpija-ljubljana,portsmouth,real-madrid,sevilla,standard-lieja
graeme-souness|Escocia|Cen|leyenda|liverpool,middlesbrough,rangers,sampdoria
allan-simonsen|Dinamarca|Del|leyenda|barcelona,borussia-monchengladbach,charlton-athletic,vejle
rabah-madjer|Argelia|Del|leyenda|na-hussein-dey,porto,qatar-sc,racing-club-de-france
cha-bum-kun|Corea del Sur|Del|leyenda|bayer-04-leverkusen,darmstadt-98,eintracht-frankfurt
leo-franco|Argentina|Por|bronce|atletico,galatasaray-s-k,independiente,rcd-mallorca,san-lorenzo-de-almagro,sd-huesca,zaragoza
dudu-aouate|Israel|Por|bronce|deportivo-de-a-coruna,hapoel-haifa,maccabi-haifa,maccabi-tel-aviv,racing-de-santander,rcd-mallorca
fabricio-coloccini|Argentina|Def|plata|aldosivi,boca-juniors,deportivo-de-a-coruna,milan,newcastle-united,san-lorenzo-de-almagro
luis-amaranto-perea|Colombia|Def|plata|atletico,boca-juniors,cruz-azul,deportivo-independiente-medellin
djene|Togo|Def|bronce|alcorcon,coton-sport,getafe,sint-truiden,tonnerre-abomey
ivan-helguera|España|Def|plata|albacete-balompie,as-roma,manchego,rcd-espanyol-de-barcelona,real-madrid,valencia
sergi-barjuan|España|Def|plata|atletico,barcelona
david-albelda|España|Cen|plata|valencia
nabil-fekir|Francia|Cen|plata|abha,al-jazira-club,betis,olympique-de-lyon
giovani-lo-celso|Argentina|Cen|plata|atletico-rosario-central,betis,psg,tottenham-hotspur
maxi-rodriguez|Argentina|Cen|plata|atletico,liverpool,newell-s-old-boys,penarol,rcd-espanyol-de-barcelona
martin-braithwaite|Dinamarca|Del|bronce|barcelona,cd-leganes,esbjerg-fb,gremio,middlesbrough,rcd-espanyol-de-barcelona,toulouse-fc
luka-jovic|Serbia|Del|bronce|aek-atenas,eintracht-frankfurt,fiorentina,fk-crvena-zvezda,milan,real-madrid,s-l-benfica
david-seaman|Inglaterra|Por|leyenda|arsenal,birmingham-city-fc,manchester-city,peterborough-united,qpr
tarcisio-burgnich|Italia|Def|leyenda|inter,juventus,palermo-fc,ssc-napoli,udinese
antonio-cabrini|Italia|Def|leyenda|atalanta-bc,bologna-f-c-1909,cremonese,juventus
hong-myung-bo|Corea del Sur|Def|leyenda|bellmare-hiratsuka,kashiwa,la-galaxy,pohang-steelers
karlheinz-forster|Alemania|Def|leyenda|olympique-de-marsella,vfb-stuttgart
osvaldo-ardiles|Argentina|Cen|leyenda|atletico-huracan,belgrano,blackburn-rovers,fort-lauderdale-strikers,instituto-atletico-central-cordoba,qpr,swindon-town,tottenham-hotspur
gerson|Brasil|Cen|leyenda|botafogo,flamengo,fluminense,sao-paulo-fc
dragan-stojkovic|Serbia|Cen|leyenda|fk-crvena-zvezda,nagoya-grampus,olympique-de-marsella,radnicki-nis
oleg-blokhin|Ucrania|Del|leyenda|aris-limassol,fc-dynamo-kyiv,vorwarts-steyr
denis-law|Escocia|Del|leyenda|huddersfield-town,man-utd,manchester-city,torino
jimmy-greaves|Inglaterra|Del|leyenda|chelsea,milan,tottenham-hotspur,west-ham-united
preben-elkjaer|Dinamarca|Del|leyenda|1-fc-koln,hellas-verona,lokeren,vanlose,vejle
german-burgos|Argentina|Por|bronce|atletico,atletico-river-plate,ferro-carril-oeste,rcd-mallorca
juliano-belletti|Brasil|Def|plata|barcelona,chelsea,cruzeiro-e-c,fluminense,sao-paulo-fc,villarreal
giovanni-van-bronckhorst|Países Bajos|Def|plata|arsenal,barcelona,feyenoord-rotterdam,rangers
jorge-andrade|Portugal|Def|plata|deportivo-de-a-coruna,estrela-amadora,juventus,porto
amedeo-carboni|Italia|Def|plata|arezzo,as-roma,empoli,parma,sampdoria,valencia
diego-simeone|Argentina|Cen|oro|atletico,atletico-velez-sarsfield,inter,lazio,pisa-sc,racing-club,sevilla
phillip-cocu|Países Bajos|Cen|oro|al-jazira-club,az-alkmaar,barcelona,psv-eindhoven,sbv-vitesse
aleksandr-mostovoi|Rusia|Cen|plata|deportivo-alaves,krasnaya-presnya,rc-celta-de-vigo,rc-estrasburgo,s-l-benfica,spartak-moscu
axel-witsel|Bélgica|Cen|plata|atletico,borussia-dortmund,girona,ogc-niza,s-l-benfica,standard-lieja,tianjin-tianhai,zenit
jose-antonio-reyes|España|Cen|plata|arsenal,atletico,cordoba,extremadura-ud,rcd-espanyol-de-barcelona,sevilla,xinjiang-tianshan
denilson|Brasil|Del|plata|al-nassr,betis,fc-dallas,fc-girondins-de-burdeos,hai-phong,sao-paulo-fc,sociedade-esportiva-palmeiras
finidi-george|Nigeria|Del|plata|ajax,betis,calabar-rovers,ipswich-town,iwuanyanwu-nationale,rcd-mallorca,sharks
simao-sabrosa|Portugal|Del|plata|atletico,barcelona,besiktas-j-k,northeast-united,rcd-espanyol-de-barcelona,s-l-benfica,sporting-cp
michel-preud-homme|Bélgica|Por|leyenda|malinas,s-l-benfica,standard-lieja
giuseppe-bergomi|Italia|Def|leyenda|inter
karl-heinz-schnellinger|Alemania|Def|leyenda|1-fc-koln,as-roma,mantova,milan,tennis-borussia-berlin
matthias-sammer|Alemania|Cen|leyenda|borussia-dortmund,dynamo-dresden,inter,vfb-stuttgart
sandro-mazzola|Italia|Cen|leyenda|inter
enzo-scifo|Bélgica|Cen|leyenda|aj-auxerre,charleroi,fc-girondins-de-burdeos,inter,monaco,r-s-c-anderlecht,torino
pierre-littbarski|Alemania|Cen|leyenda|1-fc-koln,brummell-sendai,jef-united,racing-club-de-france
george-best|Irlanda del Norte|Del|leyenda|afc-bournemouth,cork-celtic,fort-lauderdale-strikers,fulham,hibernian,los-angeles-aztecs,man-utd,san-jose-earthquakes,stockport-county
paulo-futre|Portugal|Del|leyenda|atletico,milan,olympique-de-marsella,porto,reggiana,s-l-benfica,sporting-cp,west-ham-united,yokohama-flugels
gigi-riva|Italia|Del|leyenda|cagliari,legnano
dragan-dzajic|Serbia|Del|leyenda|fk-crvena-zvezda,sc-bastia
laszlo-kubala|España|Del|leyenda|barcelona,fc-zurich,ferencvaros,pro-patria,rcd-espanyol-de-barcelona,slovan-bratislava,toronto-city,toronto-falcons,vasas
carlos-roa|Argentina|Por|plata|albacete-balompie,lanus,olimpo,racing-club,rcd-mallorca
jacques-songo-o|Camerún|Por|plata|canon-yaounde,deportivo-de-a-coruna,fc-metz,sc-toulon
sylvinho|Brasil|Def|plata|arsenal,barcelona,manchester-city,rc-celta-de-vigo,s-c-corinthians-paulista
lucas-digne|Francia|Def|bronce|aston-villa,barcelona,everton-f-c,lille-osc,psg
thomas-vermaelen|Bélgica|Def|plata|ajax,arsenal,barcelona,vissel-kobe
rafael-alkorta|España|Def|plata|athletic-club,real-madrid
sergino-dest|Estados Unidos|Def|bronce|ajax,barcelona,psv-eindhoven
emerson|Brasil|Cen|oro|as-roma,bayer-04-leverkusen,gremio,juventus,milan,real-madrid,santos-f-c
christian-poulsen|Dinamarca|Cen|bronce|ajax,evian,fc-copenhague,holbaek,juventus,liverpool,schalke-04,sevilla
andre-gomes|Portugal|Cen|bronce|barcelona,columbus-crew,everton-f-c,lille-osc,s-l-benfica,valencia
vedat-muriqi|Kosovo|Del|bronce|fenerbahce-istanbul,genclerbirligi,giresunspor,lazio,liria-prizren,rcd-mallorca,rizespor,teuta
sonny-anderson|Brasil|Del|oro|al-gharafa,al-rayyan,barcelona,cr-vasco-da-gama,guarani-futebol-clube,monaco,olympique-de-lyon,olympique-de-marsella,servette-fc,villarreal
nikola-zigic|Serbia|Del|bronce|backa-topola,birmingham-city-fc,fk-crvena-zvezda,kolubara,mornar,racing-de-santander,valencia
pat-jennings|Irlanda del Norte|Por|leyenda|arsenal,tottenham-hotspur,watford
ray-clemence|Inglaterra|Por|leyenda|liverpool,scunthorpe-united,tottenham-hotspur
jose-santamaria|Uruguay|Def|leyenda|nacional,real-madrid
manfred-kaltz|Alemania|Def|leyenda|fc-girondins-de-burdeos,hamburger-sv,mulhouse
wim-suurbier|Países Bajos|Def|leyenda|ajax,fc-metz,los-angeles-aztecs,san-jose-earthquakes,schalke-04
alan-hansen|Escocia|Def|leyenda|liverpool,partick-thistle
marco-tardelli|Italia|Cen|leyenda|como-1907,fc-st-gallen,inter,juventus,pisa-sc
gunter-netzer|Alemania|Cen|leyenda|borussia-monchengladbach,grasshoppers,real-madrid
pirri|España|Cen|leyenda|granada,puebla,real-madrid
careca|Brasil|Del|leyenda|guarani-futebol-clube,kashiwa,santos-f-c,sao-paulo-fc,ssc-napoli
johnny-rep|Países Bajos|Del|leyenda|ajax,as-saint-etienne,fc-zwolle,feyenoord-rotterdam,hfc-haarlem,sc-bastia,valencia
telmo-zarra|España|Del|leyenda|athletic-club,barakaldo,erandio,indautxu
marko-dmitrovic|Serbia|Por|bronce|alcorcon,cd-leganes,charlton-athletic,rcd-espanyol-de-barcelona,sd-eibar,sevilla,ujpest
willy-caballero|Argentina|Por|bronce|boca-juniors,chelsea,elche,malaga,manchester-city,southampton
adriano-correia|Brasil|Def|plata|athletico-paranaense,barcelona,besiktas-j-k,coritiba,eupen,sevilla
cata-diaz|Argentina|Def|bronce|atletico,atletico-rosario-central,boca-juniors,colon,cruz-azul,fuenlabrada,getafe,nueva-chicago
lionel-scaloni|Argentina|Def|bronce|atalanta-bc,deportivo-de-a-coruna,estudiantes-de-la-plata,lazio,newell-s-old-boys,racing-de-santander
eric-bailly|Costa de Marfil|Def|bronce|besiktas-j-k,columbus-crew,man-utd,rcd-espanyol-de-barcelona,real-oviedo,villarreal
omar-alderete|Paraguay|Def|bronce|atletico-huracan,cerro-porteno,fc-basel,getafe,hertha-bsc,sunderland
marcos-assuncao|Brasil|Cen|plata|al-ahli,al-shabab-dubai,as-roma,betis,criciuma,figueirense,flamengo,gremio-prudente,portuguesa,rio-branco-esporte-clube,sampaio-correa,santos-f-c,sociedade-esportiva-palmeiras
sofiane-feghouli|Argelia|Cen|bronce|amanat-baghdad,fatih-karagumruk,galatasaray-s-k,grenoble,valencia,west-ham-united
papu-gomez|Argentina|Cen|plata|ac-monza,arsenal-de-sarandi,atalanta-bc,calcio-padova,catania,metalist-jarkov,san-lorenzo-de-almagro,sevilla
antony|Brasil|Del|plata|ajax,betis,man-utd,sao-paulo-fc
ante-budimir|Croacia|Del|plata|atletico-osasuna,crotone,hnk-gorica,lokomotiva-zagreb,nk-inter-zapresic,rcd-mallorca,sampdoria,st-pauli
emmanuel-amunike|Nigeria|Del|plata|al-najma,al-wehdat,albacete-balompie,barcelona,busan-ipark,concord,julius-berger,sporting-cp,zamalek
toni-schumacher|Alemania|Por|leyenda|1-fc-koln,borussia-dortmund,fc-bayern-munich,fenerbahce-istanbul,schalke-04
jan-tomaszewski|Polonia|Por|leyenda|beerschot,hercules,legia,lks-lodz,slask-wroclaw
antoni-ramallets|España|Por|leyenda|barcelona,rcd-mallorca
tony-adams|Inglaterra|Def|leyenda|arsenal
luis-pereira|Brasil|Def|leyenda|associacao-desportiva-sao-caetano,atletico,flamengo,portuguesa,s-c-corinthians-paulista,santo-andre,sao-bento,sao-bernardo,sociedade-esportiva-palmeiras
maxime-bossis|Francia|Def|leyenda|fc-nantes,racing-club-de-france
aldair|Brasil|Def|leyenda|as-roma,flamengo,genoa-cfc,s-l-benfica
juan-alberto-schiaffino|Uruguay|Cen|leyenda|as-roma,milan,penarol
toninho-cerezo|Brasil|Cen|leyenda|america-mineiro,as-roma,atletico-mineiro,cruzeiro-e-c,paulista-futebol-clube,sampdoria,sao-paulo-fc
tostao|Brasil|Del|leyenda|america-mineiro,cr-vasco-da-gama,cruzeiro-e-c
omar-sivori|Argentina|Del|leyenda|atletico-river-plate,juventus,ssc-napoli
florian-albert|Hungría|Del|leyenda|ferencvaros
joan-garcia|España|Por|plata|barcelona,rcd-espanyol-de-barcelona
eric-garcia|España|Def|plata|barcelona,manchester-city
cuti-romero|Argentina|Def|oro|atletico,belgrano,genoa-cfc,tottenham-hotspur
denzel-dumfries|Países Bajos|Def|plata|inter,psv-eindhoven,real-madrid,sc-heerenveen,sparta-rotterdam
ibrahima-konate|Francia|Def|plata|liverpool,rb-leipzig,real-madrid,sochaux
marc-casado|España|Cen|bronce|barcelona
pablo-barrios|España|Cen|plata|atletico
nico-paz|Argentina|Cen|plata|como-1907,real-madrid
mario-gotze|Alemania|Cen|oro|borussia-dortmund,eintracht-frankfurt,fc-bayern-munich,psv-eindhoven
endrick|Brasil|Del|bronce|real-madrid,sociedade-esportiva-palmeiras
franco-mastantuono|Argentina|Del|bronce|atletico-river-plate,real-madrid
giuliano-simeone|Argentina|Del|plata|atletico
cole-palmer|Inglaterra|Del|oro|chelsea,manchester-city
michael-olise|Francia|Del|oro|crystal-palace,fc-bayern-munich,reading
rafael-leao|Portugal|Del|oro|galatasaray-s-k,lille-osc,milan,sporting-cp
christian-pulisic|Estados Unidos|Del|plata|borussia-dortmund,chelsea,milan
marco-reus|Alemania|Del|oro|borussia-dortmund,borussia-monchengladbach,la-galaxy,rot-weiss-ahlen
anthony-gordon|Inglaterra|Del|plata|barcelona,everton-f-c,newcastle-united
gabriel-jesus|Brasil|Del|plata|arsenal,barcelona,manchester-city,sociedade-esportiva-palmeiras
karim-adeyemi|Alemania|Del|plata|barcelona,borussia-dortmund,fc-red-bull-salzburg
ademola-lookman|Nigeria|Del|oro|atalanta-bc,atletico,charlton-athletic,everton-f-c,rb-leipzig
conor-gallagher|Inglaterra|Cen|plata|atletico,chelsea,tottenham-hotspur
gonzalo-garcia|España|Del|bronce|fulham,real-madrid
marc-bernal|España|Cen|bronce|barcelona
oihan-sancet|España|Cen|plata|athletic-club
jack-grealish|Inglaterra|Del|plata|aston-villa,manchester-city
alejandro-garnacho|Argentina|Del|plata|chelsea,man-utd
savinho|Brasil|Del|plata|atletico-mineiro,manchester-city,tottenham-hotspur
willian-pacho|Ecuador|Def|oro|eintracht-frankfurt,independiente-del-valle,psg,royal-antwerp
harry-maguire|Inglaterra|Def|plata|hull-city,leicester-city,man-utd,sheffield-united
cody-gakpo|Países Bajos|Del|plata|liverpool,psv-eindhoven
serge-gnabry|Alemania|Del|plata|arsenal,fc-bayern-munich,werder-bremen
juan-musso|Argentina|Por|plata|atalanta-bc,atletico,racing-club,udinese
bernd-leno|Alemania|Por|plata|arsenal,bayer-04-leverkusen,fulham
nayef-aguerd|Marruecos|Def|plata|dijon,fus-rabat,olympique-de-marsella,stade-rennais,west-ham-united
noussair-mazraoui|Marruecos|Def|plata|ajax,fc-bayern-munich,man-utd
fabian-schar|Suiza|Def|plata|deportivo-de-a-coruna,fc-basel,fc-wil,newcastle-united,tsg-hoffenheim
wesley-fofana|Francia|Def|plata|as-saint-etienne,chelsea,leicester-city
emre-can|Alemania|Cen|plata|bayer-04-leverkusen,borussia-dortmund,fc-bayern-munich,juventus,liverpool
youri-tielemans|Bélgica|Cen|plata|aston-villa,leicester-city,man-utd,monaco,r-s-c-anderlecht
teun-koopmeiners|Países Bajos|Cen|plata|atalanta-bc,az-alkmaar,juventus
darwin-nunez|Uruguay|Del|plata|al-hilal,liverpool,penarol,s-l-benfica,union-deportiva-almeria
thiago-almada|Argentina|Cen|plata|atlanta-united,atletico,atletico-river-plate,atletico-velez-sarsfield,botafogo
samu-aghehowa|España|Del|plata|granada,porto
nicolas-jackson|Senegal|Del|plata|aston-villa,casa-sports,chelsea,villarreal
dusan-vlahovic|Serbia|Del|plata|besiktas-j-k,fiorentina,fk-partizan,juventus
rasmus-hojlund|Dinamarca|Del|plata|atalanta-bc,fc-copenhague,man-utd,ssc-napoli,sturm-graz
moise-kean|Italia|Del|plata|everton-f-c,fiorentina,juventus"""

A = {}
for line in ATTRS.split('\n'):
    i, pais, pos, rz, clubs = line.split('|')
    A[i] = dict(pais=pais, pos=pos, rz=rz, clubs=set(clubs.split(',')))

CAL = json.load(open(sys.argv[1] if len(sys.argv) > 1 else 'tools/datos/calendario_2026_12_05.json'))
D0 = date(2026, 11, 30)
# Antes de esto no se toca (ventana de 21 días de los sobres). Segundo argumento opcional: fecha desde la que se
# puede tocar (20 dic, lote 3: 2027-01-11).
LIBRE = (date.fromisoformat(sys.argv[2]) if len(sys.argv) > 2 else date(2026, 12, 27)) - D0
LIBRE = LIBRE.days
NIVELES = sys.argv[3].split(',') if len(sys.argv) > 3 else ['leyenda', 'facil']
GAP = 34


def penal(nivel, c, i):
    """Penalización de los términos que acaban en el día i (mira i-2, i-1, i)."""
    if i < 1:
        return 0
    a, b = A[c[i]], A[c[i - 1]]
    p = 0
    if a['pais'] == b['pais']:
        p += 0.2 if nivel == 'facil' else 1
    if a['clubs'] & b['clubs']:
        p += 2
    if i >= 2:
        z = A[c[i - 2]]
        if a['pais'] == b['pais'] == z['pais']:
            p += 100
        if a['pos'] == b['pos'] == z['pos']:
            p += 3
        if nivel == 'facil' and a['rz'] == b['rz'] == z['rz'] == 'oro':
            p += 3
    if nivel == 'leyenda' and len(a['clubs']) <= 2 and len(b['clubs']) <= 2:
        p += 3
    if nivel == 'facil' and i >= 4 and not any(A[c[k]]['rz'] == 'oro' for k in range(i - 4, i + 1)):
        p += 1  # cinco días seguidos sin ningún oro
    return p


def total(nivel, c):
    return sum(penal(nivel, c, i) for i in range(len(c)))


GAP_MAX = 100


def gap_ok(c, i, jug):
    pos = [k for k, x in enumerate(c) if x == jug]
    return all(GAP <= b - a <= GAP_MAX for a, b in zip(pos, pos[1:]))


def contar(nivel, c, desde=7):
    r = dict(pos3=0, pais_ayer=0, club_ayer=0, pocos2=0, oro3=0, sin_oro5=0, pais3=0)
    for i in range(max(2, desde), len(c)):
        a, b, z = A[c[i]], A[c[i - 1]], A[c[i - 2]]
        r['pos3'] += a['pos'] == b['pos'] == z['pos']
        r['pais_ayer'] += a['pais'] == b['pais']
        r['pais3'] += a['pais'] == b['pais'] == z['pais']
        r['club_ayer'] += bool(a['clubs'] & b['clubs'])
        r['pocos2'] += len(a['clubs']) <= 2 and len(b['clubs']) <= 2
        r['oro3'] += a['rz'] == b['rz'] == z['rz'] == 'oro'
        if i >= 4:
            r['sin_oro5'] += not any(A[c[k]]['rz'] == 'oro' for k in range(i - 4, i + 1))
    return r


random.seed(5)
salida = {}
for nivel in NIVELES:
    c = CAL[nivel][:]
    antes = contar(nivel, c)
    t = total(nivel, c)
    n = len(c)
    for it in range(400000):
        i, j = random.randrange(LIBRE, n), random.randrange(LIBRE, n)
        if i == j or c[i] == c[j]:
            continue
        idx = sorted(set(k for x in (i, j) for k in range(x, min(n, x + 5))))
        viejo = sum(penal(nivel, c, k) for k in idx)
        c[i], c[j] = c[j], c[i]
        if not (gap_ok(c, i, c[i]) and gap_ok(c, j, c[j])):
            c[i], c[j] = c[j], c[i]
            continue
        nuevo = sum(penal(nivel, c, k) for k in idx)
        temp = max(0.01, 1.5 * (1 - it / 300000))
        if nuevo <= viejo or random.random() < 2.718 ** ((viejo - nuevo) / temp):
            t += nuevo - viejo
        else:
            c[i], c[j] = c[j], c[i]
    despues = contar(nivel, c)
    cambios = [((D0 + timedelta(days=k)).isoformat(), c[k]) for k in range(n) if c[k] != CAL[nivel][k]]
    salida[nivel] = cambios
    print(nivel, 'antes', antes, '\n       después', despues, 'cambios', len(cambios), file=sys.stderr)
json.dump(salida, open('cambios.json', 'w'))

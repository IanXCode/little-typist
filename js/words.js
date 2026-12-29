/* Little Typist — the big word list.
   One word per line:  english|indonesian|optional note for the illustrator
   A word only appears in the game once its picture exists in assets/art
   (see js/artlist.js, written by tools/make_art.py). */
const WORD_LISTS = {
  animals: `
ant|semut
bear|beruang
bat|kelelawar|the flying animal
butterfly|kupu-kupu
camel|unta
crab|kepiting
crocodile|buaya
deer|rusa
dolphin|lumba-lumba
donkey|keledai
duck|bebek
elephant|gajah
frog|katak
giraffe|jerapah
goat|kambing
goose|angsa
gorilla|gorila
hamster|hamster
hippo|kuda nil
kangaroo|kanguru
kitten|anak kucing
puppy|anak anjing
lion|singa
lizard|kadal
monkey|monyet
mouse|tikus
octopus|gurita
owl|burung hantu
parrot|burung beo
peacock|merak
penguin|penguin
pig|babi
pigeon|merpati
rabbit|kelinci
rhino|badak
rooster|ayam jago
seal|anjing laut|the sea animal
shark|hiu
sheep|domba
snail|siput
snake|ular
spider|laba-laba
squirrel|tupai
tiger|harimau
turtle|kura-kura
whale|paus
wolf|serigala
worm|cacing
dragonfly|capung
ladybug|kepik
caterpillar|ulat
grasshopper|belalang
mosquito|nyamuk
fly|lalat|the insect
jellyfish|ubur-ubur
starfish|bintang laut
shrimp|udang
squid|cumi-cumi
lobster|lobster
seahorse|kuda laut
fox|rubah
hedgehog|landak
buffalo|kerbau|water buffalo
komodo|komodo|komodo dragon
gecko|cicak
eel|belut
stork|bangau
crow|gagak
sparrow|burung pipit
chick|anak ayam
duckling|anak bebek
lamb|anak domba
calf|anak sapi
pony|kuda poni
bull|banteng
leopard|macan tutul
cheetah|citah
llama|llama
otter|berang-berang
raccoon|rakun
sloth|kungkang
chameleon|bunglon
toad|kodok
tadpole|kecebong
moth|ngengat
wasp|tawon
scorpion|kalajengking
centipede|kelabang
clam|kerang
goldfish|ikan mas
catfish|ikan lele
stingray|ikan pari
toucan|tukan
hornbill|rangkong
cockatoo|kakatua
hummingbird|kolibri
woodpecker|burung pelatuk
ostrich|burung unta
turkey|kalkun|the bird
polar bear|beruang kutub
tarsier|tarsius
tapir|tapir
pangolin|trenggiling
reindeer|rusa kutub
walrus|walrus
mouse deer|kancil
firefly|kunang-kunang
cricket|jangkrik|the insect
cockroach|kecoa
`,
  food: `
banana|pisang
orange|jeruk|the fruit
grape|anggur
watermelon|semangka
pineapple|nanas
papaya|pepaya
coconut|kelapa
strawberry|stroberi
cherry|ceri
pear|pir
peach|persik
melon|melon
durian|durian
rambutan|rambutan
mangosteen|manggis
guava|jambu biji
starfruit|belimbing
jackfruit|nangka
avocado|alpukat
lime|jeruk nipis
kiwi|kiwi|the fruit
blueberry|bluberi
dragon fruit|buah naga
carrot|wortel
potato|kentang
corn|jagung
onion|bawang
garlic|bawang putih
chili|cabai
cucumber|timun
eggplant|terong
spinach|bayam
cabbage|kubis
broccoli|brokoli
pumpkin|labu
mushroom|jamur
peanut|kacang
bean|buncis|green beans
pea|kacang polong
ginger|jahe
lettuce|selada
celery|seledri
radish|lobak
sweet potato|ubi
cassava|singkong
bread|roti
cake|kue
cookie|kue kering
candy|permen
ice cream|es krim
cheese|keju
butter|mentega
honey|madu
jam|selai|jar of fruit jam
sugar|gula
salt|garam
pepper|merica|pepper shaker
noodles|mi
soup|sup
pizza|pizza
burger|burger
sandwich|roti lapis
sausage|sosis
meatball|bakso|bowl of bakso meatball soup
satay|sate
fried rice|nasi goreng
tofu|tahu
tempeh|tempe
cracker|kerupuk|Indonesian kerupuk crackers
porridge|bubur
pancake|panekuk
donut|donat
popcorn|popcorn
juice|jus
coffee|kopi
soda|soda
yogurt|yogurt
cereal|sereal
pasta|pasta
steak|steik
fried chicken|ayam goreng
french fries|kentang goreng
omelet|telur dadar
sushi|sushi
pie|pai
pudding|puding
jelly|jeli
lollipop|lolipop
biscuit|biskuit
cupcake|kue mangkuk
sauce|saus
ketchup|saus tomat
soy sauce|kecap
coconut milk|santan
ice|es|ice cubes
meat|daging
fried egg|telur mata sapi
boiled egg|telur rebus
fried banana|pisang goreng
rendang|rendang|Indonesian beef rendang on a plate
martabak|martabak|Indonesian sweet martabak
klepon|klepon|green Indonesian klepon rice balls with coconut
lontong|lontong|Indonesian rice cake in banana leaf
ketupat|ketupat|woven diamond rice cake
sambal|sambal|small bowl of red chili sambal
lunch box|kotak bekal
snack|camilan
breakfast|sarapan
lunch|makan siang
dinner|makan malam
vegetable|sayur|a basket of vegetables
fruit|buah|a bowl of mixed fruit
seed|biji
flour|tepung
oil|minyak|bottle of cooking oil
lemonade|limun
milkshake|susu kocok
toast|roti bakar
dumpling|pangsit
spring roll|lumpia
cotton candy|permen kapas
gum|permen karet|bubble gum
raisin|kismis
olive|zaitun
date|kurma|the sweet fruit
cashew|kacang mete
cinnamon|kayu manis
`,
  body: `
head|kepala
hair|rambut
face|wajah
ear|telinga
nose|hidung
mouth|mulut
tooth|gigi
tongue|lidah
lip|bibir
neck|leher
shoulder|bahu
arm|lengan
elbow|siku
finger|jari
fingernail|kuku
tummy|perut
back|punggung|a child's back
leg|kaki
knee|lutut
toe|jari kaki
brain|otak
bone|tulang
skin|kulit
eyebrow|alis
eyelash|bulu mata
cheek|pipi
chin|dagu
beard|janggut
moustache|kumis
muscle|otot
tear|air mata|a teardrop on a cheek
smile|senyum
palm|telapak tangan
forehead|dahi
heel|tumit
waist|pinggang
body|badan
`,
  people: `
baby|bayi
boy|anak laki-laki
girl|anak perempuan
child|anak
older sibling|kakak|big sister holding little brother's hand, arrow to the big one
younger sibling|adik|little brother with big sister, arrow to the little one
grandma|nenek
grandpa|kakek
aunt|bibi
uncle|paman
family|keluarga
twins|kembar
cousin|sepupu
teacher|guru
doctor|dokter
nurse|perawat
farmer|petani
fisherman|nelayan
police|polisi|friendly police officer
firefighter|pemadam kebakaran
pilot|pilot
driver|sopir
chef|koki
baker|tukang roti
dentist|dokter gigi
soldier|tentara
sailor|pelaut
astronaut|astronaut
singer|penyanyi
dancer|penari
painter|pelukis
writer|penulis
king|raja
prince|pangeran
princess|putri
knight|kesatria
pirate|bajak laut
clown|badut
wizard|penyihir
fairy|peri
mermaid|putri duyung
giant|raksasa
robot|robot
alien|alien
ghost|hantu|cute friendly ghost
monster|monster|cute friendly monster
dragon|naga
angel|malaikat
superhero|pahlawan super
student|murid
neighbor|tetangga
guest|tamu
tailor|penjahit
barber|tukang cukur
carpenter|tukang kayu
mechanic|montir
postman|tukang pos
waiter|pelayan
seller|penjual|market seller at a stall
judge|hakim
president|presiden
scientist|ilmuwan
athlete|atlet
swimmer|perenang
cyclist|pesepeda
magician|pesulap
detective|detektif
vet|dokter hewan
librarian|pustakawan
photographer|fotografer
musician|musisi
gardener|tukang kebun
builder|tukang bangunan
team|tim
man|pria
woman|wanita
person|orang
hero|pahlawan
thief|pencuri|cartoon burglar with mask and sack
dwarf|kurcaci|fairy-tale dwarf
`,
  home: `
table|meja
chair|kursi
bed|tempat tidur
pillow|bantal
blanket|selimut
lamp|lampu
window|jendela
door|pintu
roof|atap
wall|dinding|brick wall
floor|lantai|tiled floor
stairs|tangga
key|kunci
clock|jam
mirror|cermin
sofa|sofa
cupboard|lemari
shelf|rak
fan|kipas
fridge|kulkas
stove|kompor
oven|oven
sink|wastafel
tap|keran
bathtub|bak mandi
shower|pancuran
toilet|toilet
soap|sabun
towel|handuk
toothbrush|sikat gigi
toothpaste|pasta gigi
comb|sisir
shampoo|sampo
bucket|ember
broom|sapu
mop|pel
trash can|tempat sampah
plate|piring
bowl|mangkuk
spoon|sendok
fork|garpu
knife|pisau|table knife
cup|cangkir
bottle|botol
pan|wajan
pot|panci
kettle|ketel
teapot|teko
tray|nampan
basket|keranjang
candle|lilin
matches|korek api
umbrella|payung
phone|telepon
television|televisi
radio|radio
computer|komputer
laptop|laptop
keyboard|keyboard
camera|kamera
battery|baterai
flashlight|senter
bell|lonceng
rope|tali
ladder|tangga lipat
hammer|palu
nail|paku|a metal nail
saw|gergaji
screwdriver|obeng
scissors|gunting
needle|jarum
thread|benang
button|kancing
glue|lem
tape|selotip
paper|kertas
pencil|pensil
pen|pena
eraser|penghapus
ruler|penggaris
crayon|krayon
paint|cat|cans of paint
brush|kuas|paintbrush
notebook|buku tulis
letter|surat|a letter in the mail
envelope|amplop
stamp|prangko
map|peta
globe|bola dunia
calendar|kalender
newspaper|koran
magazine|majalah
picture|gambar|a child's drawing
photo|foto
frame|bingkai
gift|hadiah
balloon|balon
kite|layang-layang
doll|boneka
puzzle|puzzle
blocks|balok|toy building blocks
marbles|kelereng
drum|drum
piano|piano
violin|biola
flute|seruling
trumpet|terompet
angklung|angklung|Indonesian bamboo angklung instrument
gong|gong
whistle|peluit
ticket|tiket
money|uang
coin|koin
wallet|dompet
suitcase|koper
tent|tenda
lantern|lentera
mat|tikar|woven floor mat
carpet|karpet
curtain|tirai
fence|pagar
gate|gerbang
garden|taman
well|sumur|water well
swing|ayunan
slide|perosotan|playground slide
seesaw|jungkat-jungkit
pool|kolam
hose|selang
watering can|penyiram tanaman
shovel|sekop
rake|garu
wheelbarrow|gerobak
flowerpot|pot bunga
mailbox|kotak surat
doorbell|bel pintu
padlock|gembok
chain|rantai
magnet|magnet
telescope|teleskop
microscope|mikroskop
compass|kompas
binoculars|teropong
thermometer|termometer
medicine|obat
bandage|perban
glasses|kacamata
watch|jam tangan
ring|cincin
necklace|kalung
crown|mahkota
mask|topeng
wand|tongkat sihir
treasure|harta karun
medal|medali
whiteboard|papan tulis
chalk|kapur
desk|meja tulis
sticker|stiker
toy car|mobil mainan
sponge|spons
iron|setrika|clothes iron
washing machine|mesin cuci
vacuum|penyedot debu
light bulb|bola lampu
plug|steker
remote|remot
speaker|pengeras suara
headphones|headphone
microphone|mikrofon
tablet|tablet
printer|printer
screen|layar|computer monitor
hanger|gantungan baju
drawer|laci
bench|bangku
diaper|popok
pacifier|dot
stroller|kereta bayi
`,
  clothes: `
shirt|baju
pants|celana
shorts|celana pendek
skirt|rok
dress|gaun
sock|kaus kaki
sandal|sandal
boot|sepatu bot
glove|sarung tangan
scarf|syal
belt|sabuk
tie|dasi|necktie
cap|topi pet
helmet|helm
raincoat|jas hujan
sweater|sweter
pajamas|piyama
uniform|seragam|Indonesian red and white school uniform
batik|batik|batik shirt
sarong|sarung
kebaya|kebaya
peci|peci|black Indonesian peci cap
hijab|hijab|smiling girl wearing a hijab
swimsuit|baju renang
pocket|saku
zipper|ritsleting
ribbon|pita
slipper|selop
coat|mantel
vest|rompi
apron|celemek
earring|anting
bracelet|gelang
`,
  nature: `
sky|langit
cloud|awan
wind|angin
storm|badai
lightning|petir
thunder|guntur|dark cloud with a loud boom
snow|salju
fog|kabut
sea|laut
beach|pantai
wave|ombak
sand|pasir|sandcastle pile of sand
island|pulau
river|sungai
lake|danau
waterfall|air terjun
mountain|gunung
volcano|gunung berapi
hill|bukit
forest|hutan
field|ladang
rice field|sawah
cave|gua
stone|batu
soil|tanah
mud|lumpur
grass|rumput
leaf|daun
root|akar
branch|ranting
bamboo|bambu
palm tree|pohon kelapa
rose|mawar
jasmine|melati
orchid|anggrek
sunflower|bunga matahari
lotus|teratai
cactus|kaktus
seedling|bibit
fire|api
smoke|asap
earth|bumi|planet Earth
planet|planet|ringed planet
comet|komet
space|luar angkasa
world|dunia|world map
desert|gurun
valley|lembah
cliff|tebing
pond|kolam ikan
bridge|jembatan
road|jalan
village|desa
city|kota
market|pasar
shop|toko
mall|mal
hospital|rumah sakit
mosque|masjid
church|gereja
temple|candi|Borobudur-style stone temple
library|perpustakaan
museum|museum
zoo|kebun binatang
playground|taman bermain
farm|peternakan
factory|pabrik
office|kantor
bank|bank
hotel|hotel
restaurant|restoran
kitchen|dapur
bedroom|kamar tidur
bathroom|kamar mandi
classroom|ruang kelas
yard|halaman
garage|garasi
station|stasiun|train station
airport|bandara
harbor|pelabuhan
bus stop|halte
gas station|pom bensin
post office|kantor pos
police station|kantor polisi
stadium|stadion
cinema|bioskop
castle|istana
tower|menara
lighthouse|mercusuar
windmill|kincir angin
tunnel|terowongan
hut|gubuk
stall|warung|small Indonesian warung food stall
swimming pool|kolam renang
sports field|lapangan
circus|sirkus
campsite|perkemahan
morning|pagi|sun rising with a rooster
noon|siang|sun high over a house
afternoon|sore|orange late-afternoon sun
night|malam|night sky with moon and stars
day|hari|a sunny day
sunrise|matahari terbit
sunset|matahari terbenam
shadow|bayangan
light|cahaya|rays of light
dark|gelap|dark room with two eyes
hot|panas|sweating sun
cold|dingin|shivering child in snow
warm|hangat|child with a warm blanket and cocoa
flood|banjir
earthquake|gempa
puddle|genangan
dew|embun
bubble|gelembung
seashell|cangkang
coral|karang
pearl|mutiara
gold|emas
silver|perak
diamond|berlian
crystal|kristal
wood|kayu
log|batang kayu
nest|sarang
feather|bulu
tail|ekor
wing|sayap
horn|tanduk
paw|cakar
beak|paruh
fin|sirip
spider web|jaring laba-laba
hive|sarang lebah
footprint|jejak kaki
`,
  transport: `
bicycle|sepeda
motorcycle|sepeda motor
truck|truk
train|kereta api
plane|pesawat
boat|perahu
ship|kapal
taxi|taksi
ambulance|ambulans
fire truck|mobil pemadam
police car|mobil polisi
tractor|traktor
scooter|skuter
becak|becak|Indonesian becak pedicab
angkot|angkot|Indonesian angkot minibus
ojek|ojek|motorcycle taxi with driver and passenger
bajaj|bajaj|three-wheeled bajaj
delman|delman|horse-drawn delman cart
canoe|kano
raft|rakit
submarine|kapal selam
hot air balloon|balon udara
parachute|parasut
skateboard|papan luncur
roller skates|sepatu roda
wheel|roda
tire|ban
engine|mesin
steering wheel|setir
seat belt|sabuk pengaman
traffic light|lampu lalu lintas
road sign|rambu
crosswalk|zebra cross
rail|rel|railway track
anchor|jangkar
oar|dayung
garbage truck|truk sampah
excavator|ekskavator
crane|derek|construction crane
bulldozer|buldoser
cable car|kereta gantung
jet|jet
spaceship|pesawat luar angkasa
satellite|satelit
speedboat|perahu cepat
ferry|feri
`,
  school: `
circle|lingkaran
square|persegi
triangle|segitiga
rectangle|persegi panjang
oval|oval
cube|kubus
line|garis
dot|titik
arrow|panah
cross|silang|a red X mark
check mark|centang
yellow|kuning|yellow paint splash
green|hijau|green paint splash
purple|ungu|purple paint splash
pink|merah muda|pink paint splash
brown|cokelat tua|brown paint splash
black|hitam|black paint splash
white|putih|white paint splash with a grey outline
gray|abu-abu|gray paint splash
colorful|warna-warni|many colours of paint
four|empat|four balloons
five|lima|five balloons
six|enam|six balloons
seven|tujuh|seven balloons
eight|delapan|eight balloons
nine|sembilan|nine balloons
ten|sepuluh|ten balloons
zero|nol|an empty plate with nothing on it
first|pertama|first place podium
half|setengah|half a cake
many|banyak|a big pile of many balls
few|sedikit|only two balls
alphabet|abjad|toy alphabet blocks
word|kata|a speech bubble
number|angka|counting on fingers
story|cerita|open storybook with a castle rising from it
song|lagu|music notes
poem|puisi|a scroll with a feather pen
game|permainan|board game with dice
test|ujian|a test paper with a pencil
homework|pekerjaan rumah
lesson|pelajaran
question|pertanyaan
answer|jawaban|a light bulb over a raised hand
idea|ide
dream|mimpi|sleeping child with a dream cloud
name|nama|a name tag
music|musik
dance|tarian
sport|olahraga
soccer|sepak bola
badminton|bulu tangkis
basketball|bola basket
volleyball|bola voli
tennis|tenis
swimming|renang
karate|karate
pencak silat|pencak silat|child doing Indonesian pencak silat
chess|catur
hide and seek|petak umpet
jump rope|lompat tali
hopscotch|engklek
congklak|congklak|Indonesian congklak board game
racket|raket
shuttlecock|kok
goal|gawang|soccer goal
winner|juara
race|lomba
holiday|liburan
birthday|ulang tahun
wedding|pernikahan
fireworks|kembang api
parade|pawai
picnic|piknik
camping|berkemah
trip|perjalanan
puppet|wayang|Indonesian wayang shadow puppet
storybook|buku cerita
dictionary|kamus
`,
  actions: `
walk|jalan kaki
sit|duduk
stand|berdiri
read|membaca
write|menulis
draw|menggambar
sing|bernyanyi
play|bermain
swim|berenang
climb|memanjat
cook|memasak
wash|mencuci
clean|membersihkan
sweep|menyapu
brush teeth|menyikat gigi
bathe|mandi
drink|minum
cry|menangis
laugh|tertawa
shout|berteriak
whisper|berbisik
talk|berbicara
listen|mendengar
look|melihat
smell|mencium|child smelling a flower
touch|menyentuh
taste|mencicipi
think|berpikir
learn|belajar
teach|mengajar
count|berhitung
open|buka|an open door
close|tutup|a closed door
push|dorong
pull|tarik
throw|lempar
catch|tangkap
kick|tendang
carry|membawa
lift|mengangkat
give|memberi
take|mengambil
buy|membeli
sell|menjual
pay|membayar
help|menolong
hug|memeluk
clap|tepuk tangan
point|menunjuk
wake up|bangun
yawn|menguap
hide|bersembunyi
seek|mencari
find|menemukan
wait|menunggu
hurry|bergegas
stop|berhenti|a stop hand sign
go|pergi|child walking away with a backpack
come|datang|child arriving at a door
enter|masuk
exit|keluar
up|naik|arrow pointing up with a child climbing stairs
down|turun|arrow pointing down with a child going down stairs
ride|mengendarai
drive|menyetir
sail|berlayar
plant|menanam
pick|memetik
dig|menggali
build|membangun
fix|memperbaiki
cut|memotong
paste|menempel
fold|melipat
sew|menjahit
pour|menuang
stir|mengaduk
bake|memanggang
fry|menggoreng
boil|merebus
feed|memberi makan
share|berbagi
pray|berdoa
greet|menyapa
thanks|terima kasih
sorry|maaf
please|tolong
yes|ya|child nodding with a green check
no|tidak|child shaking head with a red X
hello|halo
goodbye|selamat tinggal
good morning|selamat pagi
good night|selamat malam
welcome|selamat datang
win|menang
lose|kalah
try|mencoba
practice|berlatih
type|mengetik
click|klik|a finger clicking a computer mouse
call|menelepon
send|mengirim
sneeze|bersin
cough|batuk
blow|meniup
bite|menggigit
chew|mengunyah
lick|menjilat
stretch|meregang
crawl|merangkak
roll|berguling
spin|berputar
knock|mengetuk
measure|mengukur
weigh|menimbang
choose|memilih
tidy|merapikan
rest|istirahat
exercise|senam
`,
  describing: `
small|kecil|a tiny mouse next to a big ball
tall|tinggi|a tall giraffe next to a short child
short|pendek|a short pencil next to a long one, arrow on the short one
long|panjang|a very long snake
thin|tipis|a thin book
thick|tebal|a very thick book
heavy|berat
fast|cepat
slow|lambat
new|baru|a shiny new toy with sparkles
old|tua|an old worn teddy bear with patches
young|muda
dirty|kotor
wet|basah
dry|kering
full|penuh|a full glass
empty|kosong|an empty jar
hard|keras|a hammer bouncing off a rock
soft|lembut|a soft fluffy pillow
sweet|manis
sour|asam
salty|asin
bitter|pahit
spicy|pedas
delicious|enak
hungry|lapar
thirsty|haus
sleepy|mengantuk
tired|lelah
sick|sakit
healthy|sehat
strong|kuat
weak|lemah
brave|berani
scared|takut
angry|marah
shy|malu
proud|bangga
surprised|terkejut
confused|bingung
bored|bosan
excited|bersemangat
calm|tenang
kind|baik hati
good|bagus|a gold star and a thumbs up
bad|buruk|a thumbs down
naughty|nakal
smart|pintar
funny|lucu
beautiful|cantik
handsome|tampan
cute|imut
rich|kaya
noisy|berisik
quiet|sunyi|child with a finger on lips
bright|terang
same|sama|two identical socks
different|beda|two different socks
correct|benar|a big green check mark on paper
wrong|salah|a big red X on paper
left|kiri|an arrow pointing left
right|kanan|an arrow pointing right
near|dekat
far|jauh
inside|di dalam|a cat inside a box
outside|di luar|a cat outside a box
above|di atas|a bird above a table
below|di bawah|a cat below a table
front|depan
behind|belakang
between|di antara|a cat between two boxes
beside|di samping
low|rendah
deep|dalam|a deep well
shallow|dangkal|a child standing in shallow water
wide|lebar
narrow|sempit
round|bulat
flat|datar
sharp|tajam
smooth|halus
rough|kasar
sticky|lengket
slippery|licin
broken|rusak
busy|sibuk
lazy|malas
diligent|rajin
careful|hati-hati
polite|sopan
honest|jujur
friendly|ramah
lonely|kesepian
lucky|beruntung
ready|siap
late|terlambat
last|terakhir
next|berikutnya
favorite|kesukaan
special|istimewa
magic|sulap
secret|rahasia
`,
  more: `
today|hari ini|calendar with today circled
tomorrow|besok|calendar with an arrow to the next day
yesterday|kemarin|calendar with an arrow to the day before
week|minggu
month|sebulan
year|tahun
minute|menit
north|utara|compass pointing north
south|selatan|compass pointing south
east|timur|compass pointing east
west|barat|compass pointing west
country|negara
language|bahasa
news|berita
sound|suara
color|warna
shape|bentuk
size|ukuran
price|harga
peace|damai
time|waktu
weather|cuaca
air|udara
joke|lelucon
riddle|teka-teki
surprise|kejutan
promise|janji
rule|aturan
turn|giliran
queue|antrean
piece|potongan
pair|sepasang
group|kelompok
row|baris
corner|sudut
middle|tengah
edge|tepi
hole|lubang
knot|simpul
spot|bintik
pattern|pola
energy|energi
electricity|listrik
internet|internet
password|kata sandi
email|surel
message|pesan
video|video
cartoon|kartun
movie|film
`,
};

// Short sentences, typed after capital letters and the full stop have been learned.
// A sentence is offered once every key it needs has been taught.
const SENTENCES = [
  ['The cat is big.', 'Kucing itu besar.'],
  ['I like rice.', 'Aku suka nasi.'],
  ['My dog can run.', 'Anjingku bisa lari.'],
  ['The sun is hot.', 'Matahari itu panas.'],
  ['I see a bird.', 'Aku lihat burung.'],
  ['We go to school.', 'Kami pergi ke sekolah.'],
  ['Mom has a book.', 'Ibu punya buku.'],
  ['Dad is at home.', 'Ayah ada di rumah.'],
  ['The fish can swim.', 'Ikan bisa berenang.'],
  ['I drink milk.', 'Aku minum susu.'],
  ['This is my bag.', 'Ini tasku.'],
  ['The moon is up.', 'Bulan sudah naik.'],
  ['I love my mom.', 'Aku sayang ibu.'],
  ['The ball is red.', 'Bola itu merah.'],
  ['We play in the rain.', 'Kami main di hujan.'],
  ['My friend is happy.', 'Temanku senang.'],
  ['The cow eats grass.', 'Sapi makan rumput.'],
  ['I can jump high.', 'Aku bisa lompat tinggi.'],
  ['The tree is tall.', 'Pohon itu tinggi.'],
  ['It is time to sleep.', 'Waktunya tidur.'],
  ['I eat an egg.', 'Aku makan telur.'],
  ['The bus is here.', 'Bis sudah datang.'],
  ['She has a hat.', 'Dia punya topi.'],
  ['He is my friend.', 'Dia temanku.'],
  ['I can type.', 'Aku bisa mengetik.'],
  ['The sky is blue.', 'Langit itu biru.'],
  ['We sing a song.', 'Kami menyanyi lagu.'],
  ['I wash my hands.', 'Aku cuci tangan.'],
  ['The bee is small.', 'Lebah itu kecil.'],
  ['I read a book.', 'Aku baca buku.'],
  ['I see a cat, a dog, and a bird.', 'Aku lihat kucing, anjing, dan burung.'],
  ['Mom, I am home.', 'Ibu, aku pulang.'],
  ['I like red, blue, and pink.', 'Aku suka merah, biru, dan pink.'],
  ['Yes, I can.', 'Ya, aku bisa.'],
  ['No, thank you.', 'Tidak, terima kasih.'],
  ['How are you?', 'Apa kabar?'],
  ['What is this?', 'Ini apa?'],
  ['Where is my shoe?', 'Di mana sepatuku?'],
  ['Can I play?', 'Boleh aku main?'],
  ['I did it!', 'Aku berhasil!'],
  ['Good morning!', 'Selamat pagi!'],
  ['Look, a rainbow!', 'Lihat, ada pelangi!'],
  ["It's my turn.", 'Sekarang giliranku.'],
  ["I'm happy today.", 'Aku senang hari ini.'],
  ["Let's go!", 'Ayo pergi!'],
  ['Mom said, "Time to eat."', 'Ibu bilang, "Waktunya makan."'],
  ['"Hello," said the cat.', '"Halo," kata kucing.'],
  ['I am 7 years old.', 'Umurku 7 tahun.'],
  ['I have 2 cats.', 'Aku punya 2 kucing.'],
  ['We need 3 eggs.', 'Kita perlu 3 telur.'],
  ['My house is number 10.', 'Rumahku nomor 10.'],
  ['I can count to 20.', 'Aku bisa berhitung sampai 20.'],
  ['There are 5 birds.', 'Ada 5 burung.'],
  ['School starts at 7.', 'Sekolah mulai jam 7.'],
  ['I got 100 on my test!', 'Aku dapat 100 di ujian!'],
  ['Is it 4 or 6?', 'Ini 4 atau 6?'],
  ['I read 8 books in 9 days.', 'Aku baca 8 buku dalam 9 hari.'],
];
if (typeof module !== 'undefined') module.exports = { WORD_LISTS, SENTENCES };

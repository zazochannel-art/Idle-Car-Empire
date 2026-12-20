// The words of scripts/quiz-long.mjs: "Only Seniors Born Before 1970 Know These 25 Classic Cars".
// Every photo is a file on Wikimedia Commons under a free license; the script downloads it and lists its
// author and license in the description. `answer` is the index of the right option. Facts are kept to
// ones that are well documented (Wikipedia articles of each car).

export const TITLE = "Only Seniors Born Before 1970 Know These 25 Classic Cars";
export const CHANNEL = "Fast Brains";

export const LEVELS = [
  { name: "EASY", say: "Level one. Easy. You saw these on every street.", ink: "purple" },
  { name: "MEDIUM", say: "Level two. Medium. Now it gets interesting.", ink: "teal" },
  { name: "HARD", say: "Level three. Hard. Only real car lovers get these.", ink: "amber" },
  { name: "EXPERT", say: "Level four. Expert. Take your time.", ink: "rose" },
  { name: "LEGEND", say: "Level five. Legend. If you know these, you are a true car legend.", ink: "blue" },
];

/** Five cars per level, in order. `name` is shown big on the answer card, `year` under it. */
export const CARS = [
  // ---- level 1: easy
  {
    file: "VW Käfer Baujahr 1966.jpg", name: "VOLKSWAGEN BEETLE", year: "1966",
    opts: ["VOLKSWAGEN BEETLE", "RENAULT 4CV", "MORRIS MINOR"], answer: 0,
    fact: ["MORE THAN 21 MILLION BUILT.", "THE LAST ONE LEFT MEXICO IN 2003"],
    tell: "The Volkswagen Beetle! More than twenty-one million were built, and the very last original Beetle rolled out of a factory in Mexico in 2003.",
  },
  {
    file: "1965 Ford Mustang 2D Hardtop Front.jpg", name: "FORD MUSTANG", year: "1965",
    opts: ["PLYMOUTH BARRACUDA", "FORD MUSTANG", "CHEVROLET CAMARO"], answer: 1,
    fact: ["FORD HOPED FOR 100,000 SALES", "IN YEAR ONE. IT SOLD OVER 400,000"],
    tell: "The Ford Mustang! It was unveiled in April 1964. Ford hoped to sell one hundred thousand in the first year, and sold more than four hundred thousand.",
  },
  {
    file: "57 Chevy BelAir.jpg", name: "CHEVROLET BEL AIR", year: "1957",
    opts: ["FORD FAIRLANE", "PLYMOUTH FURY", "CHEVROLET BEL AIR"], answer: 2,
    fact: ["THE '57 CHEVY: TAIL FINS AND CHROME,", "THE SYMBOL OF THE FIFTIES"],
    tell: "The 1957 Chevrolet Bel Air! The famous fifty-seven Chevy, with its tail fins and chrome, became the very symbol of the fifties.",
  },
  {
    file: "Morris Mini-Minor 1959 (621 AOK).jpg", name: "THE MINI", year: "1959",
    opts: ["THE MINI", "FIAT 600", "HILLMAN IMP"], answer: 0,
    fact: ["ENGINE TURNED SIDEWAYS: 80% OF THE CAR", "WAS LEFT FOR PEOPLE AND LUGGAGE"],
    tell: "The Mini! Alec Issigonis turned the engine sideways, so eighty percent of this tiny car was left for passengers and luggage.",
  },
  {
    file: "1954 Volkswagen T1 Samba Bus.jpg", name: "VOLKSWAGEN BUS", year: "1954",
    opts: ["FORD ECONOLINE", "VOLKSWAGEN BUS", "CHEVROLET GREENBRIER"], answer: 1,
    fact: ["IT STARTED AS A SKETCH IN 1947.", "IN THE '60S IT CARRIED THE HIPPIES"],
    tell: "The Volkswagen Bus! It started in 1947 as a quick sketch by a Dutch importer, and in the sixties it became the van of surfers and hippies.",
  },
  // ---- level 2: medium
  {
    file: "1959 Cadillac Series 63 Coupe deVille (26326647690).jpg", name: "CADILLAC COUPE DE VILLE", year: "1959",
    opts: ["CHRYSLER IMPERIAL", "LINCOLN PREMIERE", "CADILLAC COUPE DE VILLE"], answer: 2,
    fact: ["THE TALLEST TAIL FINS EVER,", "WITH TWIN BULLET TAILLIGHTS"],
    tell: "The 1959 Cadillac! It had the tallest tail fins ever put on a production car, each one with twin bullet taillights.",
  },
  {
    file: "Chevrolet Corvette C1 front-right 2016 Shanghai Auto Museum.jpg", name: "CHEVROLET CORVETTE", year: "1953–1962",
    opts: ["CHEVROLET CORVETTE", "AUSTIN-HEALEY 100", "NASH-HEALEY"], answer: 0,
    fact: ["ONLY 300 BUILT IN 1953,", "ALL WHITE, ALL BY HAND"],
    tell: "The Chevrolet Corvette! In 1953 only three hundred were built, by hand, and every single one was white with a red interior.",
  },
  {
    file: "1957 Ford Thunderbird (20418643125) (cropped).jpg", name: "FORD THUNDERBIRD", year: "1957",
    opts: ["STUDEBAKER GOLDEN HAWK", "FORD THUNDERBIRD", "KAISER DARRIN"], answer: 1,
    fact: ["FORD CALLED IT A", "\"PERSONAL LUXURY CAR\""],
    tell: "The Ford Thunderbird! Ford never called it a sports car. It was a personal luxury car, and the hardtop had those little round porthole windows.",
  },
  {
    file: "Bornholm Rundt 2012 (2012-07-08), by Klugschnacker modified.jpg", name: "CITROËN DS", year: "1955–1975",
    opts: ["PEUGEOT 403", "PANHARD PL 17", "CITROËN DS"], answer: 2,
    fact: ["IN 1962 IT SAVED DE GAULLE,", "DRIVING ON WITH ITS TIRES SHOT"],
    tell: "The Citroën DS! Its clever suspension let it keep going after an attack in 1962, carrying President de Gaulle to safety with its tires shot.",
  },
  {
    file: "Jaguar E-Type Series 1 3.8 Litre 1961.jpg", name: "JAGUAR E-TYPE", year: "1961",
    opts: ["JAGUAR E-TYPE", "ASTON MARTIN DB4", "TRIUMPH TR4"], answer: 0,
    fact: ["ENZO FERRARI REPORTEDLY CALLED IT", "\"THE MOST BEAUTIFUL CAR EVER MADE\""],
    tell: "The Jaguar E-Type! It was launched in Geneva in 1961, and Enzo Ferrari himself is said to have called it the most beautiful car ever made.",
  },
  // ---- level 3: hard
  {
    file: "Chevrolet Impala Convertible 1959 Leimershof -20190907-RM-163522.jpg", name: "CHEVROLET IMPALA", year: "1959",
    opts: ["PONTIAC BONNEVILLE", "CHEVROLET IMPALA", "FORD GALAXIE"], answer: 1,
    fact: ["FINS FLAT LIKE BAT WINGS,", "OVER \"CAT'S EYE\" TAILLIGHTS"],
    tell: "The 1959 Chevrolet Impala! Look at the back: its fins lay flat like bat wings, right above the cat's eye taillights.",
  },
  {
    file: "1958 Edsel Citation - 48147933217.jpg", name: "EDSEL", year: "1958",
    opts: ["EDSEL", "MERCURY TURNPIKE CRUISER", "DESOTO FIREDOME"], answer: 0,
    fact: ["FORD'S BIG HOPE OF 1958", "BECAME A FAMOUS FLOP"],
    tell: "The Edsel! Ford's big hope of 1958 became one of the most famous flops in history. People made fun of its grille, and Ford lost hundreds of millions of dollars.",
  },
  {
    file: "1958 Volkswagen Type 14 Karmann.jpg", name: "VOLKSWAGEN KARMANN GHIA", year: "1958",
    opts: ["PORSCHE 356", "ALFA ROMEO GIULIETTA", "VOLKSWAGEN KARMANN GHIA"], answer: 2,
    fact: ["ITALIAN DESIGN, GERMAN BODY,", "AND A BEETLE UNDERNEATH"],
    tell: "The Volkswagen Karmann Ghia! Italian design from Ghia, a German body from Karmann, and underneath, a humble Beetle.",
  },
  {
    file: "Fiat Nuova 500.JPG", name: "FIAT 500", year: "1957–1975",
    opts: ["NSU PRINZ", "FIAT 500", "BMW ISETTA"], answer: 1,
    fact: ["JUST 13 HORSEPOWER AT LAUNCH.", "ALMOST 4 MILLION BUILT"],
    tell: "The Fiat 500! When it came out in 1957 it had just thirteen horsepower, and almost four million were built. It put Italy on wheels.",
  },
  {
    file: "1965 Pontiac GTO hardtop, front left, 09-07-2024.jpg", name: "PONTIAC GTO", year: "1965",
    opts: ["OLDSMOBILE 442", "BUICK GRAN SPORT", "PONTIAC GTO"], answer: 2,
    fact: ["OFTEN CALLED THE FIRST MUSCLE CAR.", "NICKNAME: \"THE GOAT\""],
    tell: "The Pontiac GTO! Many call it the first muscle car. The name was borrowed from a Ferrari, and everybody called it the Goat.",
  },
  // ---- level 4: expert
  {
    file: "1963 Studebaker Avanti gold at Concord University.JPG", name: "STUDEBAKER AVANTI", year: "1963",
    opts: ["STUDEBAKER AVANTI", "BUICK RIVIERA", "CHRYSLER 300"], answer: 0,
    fact: ["A FIBERGLASS BODY,", "AND NO GRILLE ON THE FRONT"],
    tell: "The Studebaker Avanti! Raymond Loewy's team designed it in about forty days, with a fiberglass body and no grille on the front.",
  },
  {
    file: "Flickr - DVS1mn - 64 Chevrolet Corvair Monza (3) (cropped).jpg", name: "CHEVROLET CORVAIR", year: "1964",
    opts: ["FORD FALCON", "CHEVROLET CORVAIR", "PLYMOUTH VALIANT"], answer: 1,
    fact: ["AN AIR-COOLED ENGINE IN THE BACK,", "JUST LIKE A BEETLE"],
    tell: "The Chevrolet Corvair! An American car with an air-cooled engine in the back, like a Beetle. Ralph Nader made it famous in his 1965 book, Unsafe at Any Speed.",
  },
  {
    file: "1948 Tucker Torpedo (no. 51) in Maroon, front left.jpg", name: "TUCKER 48", year: "1948",
    opts: ["HUDSON COMMODORE", "KAISER MANHATTAN", "TUCKER 48"], answer: 2,
    fact: ["ONLY 51 EVER BUILT. THE MIDDLE", "LIGHT TURNED WITH THE WHEEL"],
    tell: "The Tucker 48! Only fifty-one were ever built. Its third headlight in the middle, the Cyclops eye, turned together with the steering wheel.",
  },
  {
    file: "Fox Classic Car Collection, 2008 (02).JPG", name: "MERCEDES-BENZ 300 SL", year: "1954–1963",
    opts: ["MERCEDES-BENZ 300 SL", "BMW 507", "PORSCHE 550"], answer: 0,
    fact: ["DOORS THAT OPEN UP LIKE WINGS:", "THE \"GULLWING\""],
    tell: "The Mercedes-Benz 300 SL! The coupe's doors open upward like wings, so everybody called it the Gullwing. It was one of the first production cars with fuel injection.",
  },
  {
    file: "Series III Hardtop.jpg", name: "NASH METROPOLITAN", year: "1954–1961",
    opts: ["CROSLEY HOTSHOT", "NASH METROPOLITAN", "HILLMAN MINX"], answer: 1,
    fact: ["AN AMERICAN CAR,", "BUILT IN ENGLAND BY AUSTIN"],
    tell: "The Nash Metropolitan! A little American car that was actually built in England, by Austin. It was sold as the perfect second car for running errands.",
  },
  // ---- level 5: legend
  {
    file: "Hudson Hornet 4-door burgundy.JPG", name: "HUDSON HORNET", year: "1951–1954",
    opts: ["PACKARD CLIPPER", "NASH AMBASSADOR", "HUDSON HORNET"], answer: 2,
    fact: ["IT RULED NASCAR IN THE EARLY '50S.", "TODAY: \"DOC HUDSON\" IN CARS"],
    tell: "The Hudson Hornet! Its low step-down design hugged the road, and it ruled NASCAR in the early fifties. Your grandchildren know it as Doc Hudson from the movie Cars.",
  },
  {
    file: "Plymouth Road Runner 1969 5312706.jpg", name: "PLYMOUTH ROAD RUNNER", year: "1969",
    opts: ["PLYMOUTH ROAD RUNNER", "DODGE SUPER BEE", "AMC JAVELIN"], answer: 0,
    fact: ["THE CARTOON NAME COST ABOUT $50,000,", "AND THE HORN WENT \"BEEP-BEEP\""],
    tell: "The Plymouth Road Runner! Plymouth paid about fifty thousand dollars for the cartoon name, and gave it a horn that went beep beep.",
  },
  {
    file: "Shelby AC 427 Cobra vl blue.jpg", name: "SHELBY COBRA", year: "1965",
    opts: ["SUNBEAM TIGER", "SHELBY COBRA", "AUSTIN-HEALEY 3000"], answer: 1,
    fact: ["A LIGHT BRITISH ROADSTER", "WITH A BIG FORD V8"],
    tell: "The Shelby Cobra! Carroll Shelby took a light British AC roadster and dropped a big Ford V8 into it. One of the fastest cars of the sixties.",
  },
  {
    file: "1961 Lincoln Continental Sedan.jpg", name: "LINCOLN CONTINENTAL", year: "1961",
    opts: ["IMPERIAL CROWN", "CADILLAC FLEETWOOD", "LINCOLN CONTINENTAL"], answer: 2,
    fact: ["THE BACK DOORS OPEN THE \"WRONG\" WAY:", "THE FAMOUS SUICIDE DOORS"],
    tell: "The 1961 Lincoln Continental! Its back doors open the other way, the famous suicide doors. President Kennedy rode in a 1961 Continental convertible.",
  },
  {
    file: "1966 Ford GT40 Mk I.jpg", name: "FORD GT40", year: "1964–1969",
    opts: ["FORD GT40", "FERRARI 330 P4", "CHAPARRAL 2"], answer: 0,
    fact: ["ONLY 40 INCHES TALL.", "IT BEAT FERRARI AT LE MANS IN 1966"],
    tell: "The Ford GT40! It was named for its height, just forty inches. It beat Ferrari at Le Mans in 1966, and won four years in a row.",
  },
];

/** What the voice says over the cards around the cars. */
export const SAY = {
  hook: "Twenty-five classic cars. If you grew up in the fifties or sixties, you saw them on every street. Most people today can't name ten. Let's see how sharp your memory is!",
  rules: "Five levels, from easy to legendary. You get ten seconds for each car. Keep score, and tell me your result in the comments.",
  asks: ["Car number {n}. What is this car?", "Number {n}. Do you remember this one?", "Car number {n}. Which car is this?", "Number {n}. What do you think?"],
  halfway: "Halfway there! How many have you got so far? Remember the number.",
  score: "So, what's your score? Twenty-three or more, and you are a true legend.",
  end: "Write your score in the comments, and tell me which car your family had when you were young. Subscribe for a new quiz every week!",
};

/** The score bands on the last cards, best first. */
export const SCORES = [["23–25", "TRUE LEGEND"], ["18–22", "EXPERT"], ["11–17", "CAR BUFF"], ["0–10", "TRY AGAIN!"]];

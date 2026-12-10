// Biblioteca d'exercicis: nom anglès (com Hevy) | nom català | múscul principal | material | tipus | músculs secundaris
// Tipus: wr=pes+reps, bw=reps (pes corporal), wbw=pes corporal + llast, abw=pes corporal assistit,
// dur=temps, dist=distància+temps, wd=pes+distància, wt=pes+temps
const MUSCLES={chest:'Pit',lats:'Dorsals',upper:'Esquena alta',shoulders:'Espatlles',biceps:'Bíceps',triceps:'Tríceps',forearms:'Avantbraços',quads:'Quàdriceps',hams:'Isquiotibials',glutes:'Glutis',calves:'Bessons',abs:'Abdominals',lower:'Lumbars',traps:'Trapezi',adduct:'Adductors',abduct:'Abductors',neck:'Coll',full:'Cos sencer',cardio:'Cardio',other:'Altres'};
const EQUIP={bar:'Barra',db:'Manuelles',mach:'Màquina',cable:'Politja',bw:'Pes corporal',kb:'Kettlebell',band:'Goma',plate:'Disc',ez:'Barra Z',smith:'Smith',other:'Altres',none:'Cap'};
const TYPES={wr:'Pes i repeticions',bw:'Repeticions (pes corporal)',wbw:'Pes corporal + llast',abw:'Pes corporal assistit',dur:'Temps',dist:'Distància i temps',wd:'Pes i distància',wt:'Pes i temps'};
const MUSCLE_COL={chest:'#ff6b2c',lats:'#3b82f6',upper:'#2563eb',shoulders:'#a855f7',biceps:'#ec4899',triceps:'#f43f5e',forearms:'#d946ef',quads:'#22c55e',hams:'#16a34a',glutes:'#14b8a6',calves:'#0ea5e9',abs:'#eab308',lower:'#f59e0b',traps:'#6366f1',adduct:'#10b981',abduct:'#06b6d4',neck:'#8b5cf6',full:'#ef4444',cardio:'#f97316',other:'#64748b'};
const EX_RAW=`Bench Press (Barbell)|Press de banca (barra)|chest|bar|wr|triceps,shoulders
Bench Press (Dumbbell)|Press de banca (manuelles)|chest|db|wr|triceps,shoulders
Bench Press (Smith Machine)|Press de banca (Smith)|chest|smith|wr|triceps,shoulders
Incline Bench Press (Barbell)|Press inclinat (barra)|chest|bar|wr|shoulders,triceps
Incline Bench Press (Dumbbell)|Press inclinat (manuelles)|chest|db|wr|shoulders,triceps
Incline Bench Press (Smith Machine)|Press inclinat (Smith)|chest|smith|wr|shoulders,triceps
Decline Bench Press (Barbell)|Press declinat (barra)|chest|bar|wr|triceps
Decline Bench Press (Dumbbell)|Press declinat (manuelles)|chest|db|wr|triceps
Close Grip Bench Press|Press de banca agafada estreta|triceps|bar|wr|chest
Floor Press (Dumbbell)|Press a terra (manuelles)|chest|db|wr|triceps
Chest Press (Machine)|Press de pit (màquina)|chest|mach|wr|triceps
Incline Chest Press (Machine)|Press de pit inclinat (màquina)|chest|mach|wr|shoulders
Chest Fly (Dumbbell)|Obertures (manuelles)|chest|db|wr|
Incline Chest Fly (Dumbbell)|Obertures inclinades (manuelles)|chest|db|wr|shoulders
Butterfly (Pec Deck)|Contractora (pec deck)|chest|mach|wr|
Cable Fly Crossovers|Creuaments a la politja|chest|cable|wr|
Low Cable Fly Crossovers|Creuaments de baix a dalt (politja)|chest|cable|wr|shoulders
Chest Dip|Fons de pit|chest|bw|wbw|triceps,shoulders
Chest Dip (Assisted)|Fons assistits (màquina)|chest|mach|abw|triceps
Push Up|Flexions|chest|bw|bw|triceps,shoulders
Incline Push Ups|Flexions inclinades|chest|bw|bw|triceps
Decline Push Up|Flexions declinades|chest|bw|bw|shoulders,triceps
Diamond Push Up|Flexions diamant|triceps|bw|bw|chest
Knee Push Ups|Flexions amb genolls|chest|bw|bw|triceps
Pullover (Dumbbell)|Pullover (manuella)|chest|db|wr|lats
Pull Up|Dominades|lats|bw|wbw|biceps,upper
Pull Up (Band)|Dominades amb goma|lats|band|abw|biceps
Pull Up (Assisted)|Dominades assistides (màquina)|lats|mach|abw|biceps
Weighted Pull Up|Dominades amb llast|lats|bw|wbw|biceps
Chin Up|Dominades supines|lats|bw|wbw|biceps
Negative Pull Up|Dominades negatives|lats|bw|bw|biceps
Lat Pulldown (Cable)|Jaló al pit (politja)|lats|cable|wr|biceps
Lat Pulldown - Close Grip (Cable)|Jaló agafada estreta (politja)|lats|cable|wr|biceps
Lat Pulldown (Machine)|Jaló al pit (màquina)|lats|mach|wr|biceps
Single Arm Lat Pulldown|Jaló a una mà|lats|cable|wr|biceps
Straight Arm Lat Pulldown (Cable)|Pullover a la politja (braços estirats)|lats|cable|wr|
Bent Over Row (Barbell)|Rem inclinat (barra)|upper|bar|wr|lats,biceps
Bent Over Row (Dumbbell)|Rem inclinat (manuelles)|upper|db|wr|lats,biceps
Pendlay Row (Barbell)|Rem Pendlay (barra)|upper|bar|wr|lats
Dumbbell Row|Rem a una mà (manuella)|lats|db|wr|upper,biceps
T Bar Row|Rem en T|upper|bar|wr|lats,biceps
Seated Cable Row - V Grip (Cable)|Rem assegut (politja, agafada en V)|upper|cable|wr|lats,biceps
Seated Cable Row - Bar Wide Grip|Rem assegut agafada ampla (politja)|upper|cable|wr|lats
Seated Row (Machine)|Rem assegut (màquina)|upper|mach|wr|lats,biceps
Iso-Lateral Row (Machine)|Rem unilateral (màquina)|upper|mach|wr|lats
Chest Supported Incline Row (Dumbbell)|Rem amb pit recolzat (manuelles)|upper|db|wr|lats
Inverted Row|Rem invertit|upper|bw|bw|lats,biceps
Renegade Row (Dumbbell)|Rem renegat (manuelles)|upper|db|wr|abs
Face Pull|Face pull (politja)|shoulders|cable|wr|upper,traps
Band Pullaparts|Obertures amb goma|upper|band|bw|shoulders
Reverse Fly (Dumbbell)|Obertures invertides (manuelles)|shoulders|db|wr|upper
Rear Delt Reverse Fly (Machine)|Deltoide posterior (màquina)|shoulders|mach|wr|upper
Back Extension (Hyperextension)|Hiperextensions|lower|bw|wbw|glutes,hams
Superman|Superman|lower|bw|bw|glutes
Good Morning (Barbell)|Bon dia (barra)|hams|bar|wr|lower,glutes
Deadlift (Barbell)|Pes mort (barra)|hams|bar|wr|glutes,lower,traps
Deadlift (Dumbbell)|Pes mort (manuelles)|hams|db|wr|glutes,lower
Deadlift (Trap bar)|Pes mort amb barra hexagonal|quads|bar|wr|glutes,hams
Sumo Deadlift|Pes mort sumo|glutes|bar|wr|hams,adduct,quads
Romanian Deadlift (Barbell)|Pes mort romanès (barra)|hams|bar|wr|glutes,lower
Romanian Deadlift (Dumbbell)|Pes mort romanès (manuelles)|hams|db|wr|glutes,lower
Single Leg Romanian Deadlift (Dumbbell)|Pes mort romanès a una cama|hams|db|wr|glutes
Rack Pull|Rack pull|lower|bar|wr|traps,glutes
Shrug (Barbell)|Encongiments (barra)|traps|bar|wr|
Shrug (Dumbbell)|Encongiments (manuelles)|traps|db|wr|forearms
Overhead Press (Barbell)|Press militar (barra)|shoulders|bar|wr|triceps
Overhead Press (Dumbbell)|Press d'espatlles (manuelles)|shoulders|db|wr|triceps
Seated Overhead Press (Dumbbell)|Press d'espatlles assegut (manuelles)|shoulders|db|wr|triceps
Shoulder Press (Machine Plates)|Press d'espatlles (màquina)|shoulders|mach|wr|triceps
Arnold Press (Dumbbell)|Press Arnold|shoulders|db|wr|triceps
Push Press|Push press|shoulders|bar|wr|triceps,quads
Landmine Press|Press landmine|shoulders|bar|wr|chest,triceps
Lateral Raise (Dumbbell)|Elevacions laterals (manuelles)|shoulders|db|wr|
Lateral Raise (Cable)|Elevacions laterals (politja)|shoulders|cable|wr|
Lateral Raise (Machine)|Elevacions laterals (màquina)|shoulders|mach|wr|
Front Raise (Dumbbell)|Elevacions frontals (manuelles)|shoulders|db|wr|
Front Raise (Plate)|Elevacions frontals (disc)|shoulders|plate|wr|
Upright Row (Barbell)|Rem vertical (barra)|shoulders|bar|wr|traps
Pike Pushup|Flexions en pica|shoulders|bw|bw|triceps
Handstand Push Up|Flexions en vertical|shoulders|bw|bw|triceps
Bicep Curl (Barbell)|Curl de bíceps (barra)|biceps|bar|wr|forearms
Bicep Curl (Dumbbell)|Curl de bíceps (manuelles)|biceps|db|wr|forearms
Bicep Curl (Cable)|Curl de bíceps (politja)|biceps|cable|wr|
Bicep Curl (Machine)|Curl de bíceps (màquina)|biceps|mach|wr|
EZ Bar Biceps Curl|Curl amb barra Z|biceps|ez|wr|forearms
Hammer Curl (Dumbbell)|Curl martell (manuelles)|biceps|db|wr|forearms
Hammer Curl (Cable)|Curl martell (politja, corda)|biceps|cable|wr|forearms
Incline Curl (Dumbbell)|Curl inclinat (manuelles)|biceps|db|wr|
Preacher Curl (Barbell)|Curl Scott (barra)|biceps|ez|wr|
Preacher Curl (Dumbbell)|Curl Scott (manuella)|biceps|db|wr|
Preacher Curl (Machine)|Curl Scott (màquina)|biceps|mach|wr|
Concentration Curl|Curl concentrat|biceps|db|wr|
Spider Curl (Dumbbell)|Curl aranya (manuelles)|biceps|db|wr|
Single Arm Curl (Cable)|Curl a una mà (politja)|biceps|cable|wr|
Reverse Curl (Barbell)|Curl invers (barra)|forearms|bar|wr|biceps
Triceps Pushdown|Extensió de tríceps (politja, barra)|triceps|cable|wr|
Triceps Rope Pushdown|Extensió de tríceps (politja, corda)|triceps|cable|wr|
Single Arm Triceps Pushdown (Cable)|Extensió de tríceps a una mà (politja)|triceps|cable|wr|
Triceps Extension (Cable)|Extensió de tríceps per sobre el cap (politja)|triceps|cable|wr|
Triceps Extension (Dumbbell)|Extensió de tríceps per sobre el cap (manuella)|triceps|db|wr|
Skullcrusher (Barbell)|Press francès (barra)|triceps|ez|wr|
Skullcrusher (Dumbbell)|Press francès (manuelles)|triceps|db|wr|
Triceps Kickback (Dumbbell)|Patada de tríceps (manuella)|triceps|db|wr|
Triceps Dip|Fons de tríceps|triceps|bw|wbw|chest,shoulders
Bench Dip|Fons a banc|triceps|bw|bw|chest
Triceps Extension (Machine)|Extensió de tríceps (màquina)|triceps|mach|wr|
Wrist Curl (Barbell)|Curl de canell (barra)|forearms|bar|wr|
Farmers Walk|Passeig del granger|forearms|db|wd|traps,full
Dead Hang|Penjat a la barra|forearms|bw|dur|lats
Squat (Barbell)|Esquat (barra)|quads|bar|wr|glutes,hams,lower
Front Squat|Esquat frontal|quads|bar|wr|glutes,abs
Squat (Smith Machine)|Esquat (Smith)|quads|smith|wr|glutes
Squat (Bodyweight)|Esquat (pes corporal)|quads|bw|bw|glutes
Squat (Dumbbell)|Esquat (manuelles)|quads|db|wr|glutes
Goblet Squat|Esquat goblet|quads|kb|wr|glutes,abs
Box Squat (Barbell)|Esquat a caixó (barra)|quads|bar|wr|glutes
Pause Squat (Barbell)|Esquat amb pausa (barra)|quads|bar|wr|glutes
Jump Squat|Esquat amb salt|quads|bw|bw|glutes,calves
Pistol Squat|Esquat pistola|quads|bw|bw|glutes
Hack Squat (Machine)|Hack squat (màquina)|quads|mach|wr|glutes
Leg Press (Machine)|Premsa de cames|quads|mach|wr|glutes,hams
Single Leg Press (Machine)|Premsa a una cama|quads|mach|wr|glutes
Leg Extension (Machine)|Extensió de quàdriceps (màquina)|quads|mach|wr|
Lunge|Gambades|quads|bw|bw|glutes,hams
Lunge (Dumbbell)|Gambades (manuelles)|quads|db|wr|glutes,hams
Lunge (Barbell)|Gambades (barra)|quads|bar|wr|glutes,hams
Reverse Lunge (Barbell)|Gambades enrere (barra)|quads|bar|wr|glutes
Reverse Lunge (Dumbbell)|Gambades enrere (manuelles)|quads|db|wr|glutes
Walking Lunge (Dumbbell)|Gambades caminant (manuelles)|quads|db|wr|glutes
Bulgarian Split Squat|Esquat búlgar|quads|bw|bw|glutes
Bulgarian Split Squat (Dumbbell)|Esquat búlgar (manuelles)|quads|db|wr|glutes,hams
Step Up|Pujades a caixó|quads|bw|bw|glutes
Step Up (Dumbbell)|Pujades a caixó (manuelles)|quads|db|wr|glutes
Wall Sit|Cadireta a la paret|quads|bw|dur|glutes
Sissy Squat|Sissy squat|quads|bw|bw|
Lying Leg Curl (Machine)|Curl femoral estirat (màquina)|hams|mach|wr|
Seated Leg Curl (Machine)|Curl femoral assegut (màquina)|hams|mach|wr|
Standing Leg Curls|Curl femoral dempeus|hams|band|wr|
Nordic Hamstrings Curls|Curl nòrdic|hams|bw|bw|glutes
Hip Thrust|Hip thrust (pes corporal)|glutes|bw|bw|hams
Hip Thrust (Barbell)|Hip thrust (barra)|glutes|bar|wr|hams
Hip Thrust (Dumbbell)|Hip thrust (manuella)|glutes|db|wr|hams
Hip Thrust (Machine)|Hip thrust (màquina)|glutes|mach|wr|hams
Glute Bridge|Pont de glutis|glutes|bw|bw|hams
Single Leg Glute Bridge|Pont de glutis a una cama|glutes|bw|bw|hams
Glute Kickback (Cable)|Patada de glutis (politja)|glutes|cable|wr|hams
Glute Kickback (Machine)|Patada de glutis (màquina)|glutes|mach|wr|
Kettlebell Swing|Swing amb kettlebell|glutes|kb|wr|hams,full
Cable Pull Through|Pull through (politja)|glutes|cable|wr|hams
Hip Abduction (Machine)|Abducció de maluc (màquina)|abduct|mach|wr|glutes
Hip Adduction (Machine)|Adducció de maluc (màquina)|adduct|mach|wr|
Lateral Band Walks|Passes laterals amb goma|abduct|band|bw|glutes
Clamshell|Clamshell (petxina)|abduct|band|bw|glutes
Copenhagen Plank|Planxa Copenhagen|adduct|bw|dur|abs
Standing Calf Raise|Elevació de bessons dempeus|calves|bw|bw|
Standing Calf Raise (Machine)|Elevació de bessons dempeus (màquina)|calves|mach|wr|
Standing Calf Raise (Dumbbell)|Elevació de bessons (manuelles)|calves|db|wr|
Single Leg Standing Calf Raise|Elevació de bessons a una cama|calves|bw|bw|
Seated Calf Raise|Elevació de bessons assegut|calves|mach|wr|
Calf Press on Leg Press|Bessons a la premsa|calves|mach|wr|
Tibialis Raise|Elevació de tibial|calves|bw|bw|
Plank|Planxa|abs|bw|dur|
Side Plank|Planxa lateral|abs|bw|dur|
Crunch|Abdominals (crunch)|abs|bw|bw|
Crunch (Machine)|Abdominals (màquina)|abs|mach|wr|
Cable Crunch|Abdominals de genolls (politja)|abs|cable|wr|
Sit Up|Abdominals complets (sit up)|abs|bw|bw|
Bicycle Crunch|Abdominals bicicleta|abs|bw|bw|
Leg Raise Parallel Bars|Elevació de cames a les paral·leles|abs|bw|bw|
Hanging Leg Raise|Elevació de cames penjat|abs|bw|bw|forearms
Hanging Knee Raise|Elevació de genolls penjat|abs|bw|bw|
Lying Leg Raise|Elevació de cames estirat|abs|bw|bw|
Russian Twist (Weighted)|Torsió russa|abs|plate|wr|
Ab Wheel|Roda abdominal|abs|other|bw|lower
Dead Bug|Dead bug (insecte mort)|abs|bw|bw|
Bird Dog|Bird dog|lower|bw|bw|abs,glutes
Hollow Rock|Hollow rock|abs|bw|bw|
Hollow Body Hold|Posició hollow|abs|bw|dur|
Cable Core Pallof Press|Press Pallof|abs|cable|wr|
Mountain Climber|Escaladors|abs|bw|bw|cardio
Toes to Bar|Peus a la barra|abs|bw|bw|forearms
V Up|V-up|abs|bw|bw|
Woodchopper (Cable)|Llenyataire (politja)|abs|cable|wr|
Burpee|Burpees|full|bw|bw|cardio
Clean and Jerk|Dos temps|full|bar|wr|
Power Clean|Cargolada de potència|full|bar|wr|traps
Clean|Cargolada|full|bar|wr|
Snatch|Arrencada|full|bar|wr|
Dumbbell Snatch|Arrencada amb manuella|full|db|wr|shoulders
Thruster (Barbell)|Thruster (barra)|full|bar|wr|quads,shoulders
Thruster (Dumbbell)|Thruster (manuelles)|full|db|wr|quads,shoulders
Wall Ball|Wall ball|full|other|wr|quads,shoulders
Ball Slams|Llançaments de pilota medicinal|full|other|wr|abs
Battle Ropes|Cordes de combat|full|other|dur|shoulders
Box Jump|Salts a caixó|quads|bw|bw|glutes,calves
Broad Jump|Salt horitzontal|quads|bw|bw|glutes
Sled Push|Empenta de trineu|quads|other|wd|glutes,full
Sled Pull|Estirada de trineu|hams|other|wd|full
Sandbag Lunges|Gambades amb sac|quads|other|wd|glutes
Turkish Get Up|Turkish get up|full|kb|wr|shoulders,abs
Kettlebell Clean|Cargolada amb kettlebell|full|kb|wr|
Kettlebell Goblet Squat|Esquat goblet (kettlebell)|quads|kb|wr|glutes
Neck Curl|Flexió de coll|neck|plate|wr|
Running|Córrer|cardio|none|dist|
Treadmill|Cinta de córrer|cardio|mach|dist|
Cycling|Bicicleta|cardio|none|dist|
Indoor Cycling|Bicicleta estàtica|cardio|mach|dist|
Rowing Machine|Rem (ergòmetre)|cardio|mach|dist|upper,full
Ski Erg|SkiErg|cardio|mach|dist|lats,triceps
Elliptical Trainer|El·líptica|cardio|mach|dist|
Stair Machine (Steps)|Màquina d'escales|cardio|mach|dur|quads
Swimming|Natació|cardio|none|dist|full
Walking|Caminar|cardio|none|dist|
Jump Rope|Saltar a corda|cardio|other|dur|calves
Jumping Jack|Jumping jacks|cardio|bw|bw|
Stretching|Estiraments|other|none|dur|
Foam Roller|Rodet d'escuma|other|other|dur|
Warm Up|Escalfament|other|none|dur|
Yoga|Ioga|other|none|dur|`;

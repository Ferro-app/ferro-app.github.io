// Biblioteca d'exercicis: nom anglès (com Hevy) | nom català | múscul principal | material | tipus | músculs secundaris
// Tipus: wr=pes+reps, bw=reps (pes corporal), wbw=pes corporal + llast, abw=pes corporal assistit,
// dur=temps, dist=distància+temps, wd=pes+distància, wt=pes+temps
const MUSCLES={chest:'Pit',lats:'Dorsals',upper:'Esquena alta',shoulders:'Espatlles',biceps:'Bíceps',triceps:'Tríceps',forearms:'Avantbraços',quads:'Quàdriceps',hams:'Isquiotibials',glutes:'Glutis',calves:'Bessons',abs:'Abdominals',lower:'Lumbars',traps:'Trapezi',adduct:'Adductors',abduct:'Abductors',neck:'Coll',full:'Cos sencer',cardio:'Cardio',other:'Altres'};
const EQUIP={bar:'Barra',db:'Manuelles',mach:'Màquina',cable:'Politja',bw:'Pes corporal',kb:'Kettlebell',band:'Goma',plate:'Disc',ez:'Barra Z',smith:'Smith',other:'Altres',none:'Cap',susp:'Suspensió (TRX)'};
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
Lat Pulldown (Divergent Machine)|Jaló divergent (màquina)|lats|mach|wr|biceps,upper
Seated Dip Machine|Fons asseguts (màquina)|triceps|mach|wr|chest,shoulders
Bear Hold|Posició d'ós (isomètric)|abs|bw|dur|shoulders,quads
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
Run Interval|Córrer (interval)|cardio|none|dur|
Brisk Walk|Caminar ràpid|cardio|none|dur|
Jump Rope|Saltar a corda|cardio|other|dur|calves
Jumping Jack|Jumping jacks|cardio|bw|bw|
Stretching|Estiraments|other|none|dur|
Foam Roller|Rodet d'escuma|other|other|dur|
Warm Up|Escalfament|other|none|dur|
Yoga|Ioga|other|none|dur|
21s Bicep Curl|Curl de bíceps 21s|biceps|bar|wr|
Ab Scissors|Tisores abdominals|abs|bw|bw|
Aerobics|Aeròbic|cardio|none|dur|
Air Bike|Bicicleta d'aire (air bike)|cardio|mach|dur|
Around The World|Volta al món (disc)|chest|db|wr|upper,shoulders,lats
Assisted Pistol Squats|Esquat pistola assistit|quads|bw|bw|hams,glutes
Back Extension (Machine)|Extensió lumbar (màquina)|lower|mach|wr|
Back Extension (Weighted Hyperextension)|Hiperextensió amb pes|lower|mach|wbw|hams,glutes
Bear Crawl|Caminada d'ós|full|bw|dist|
Behind the Back Curl (Cable)|Curl per darrere l'esquena (politja)|biceps|cable|wr|
Behind the Back Wrist Curl (Barbell)|Curl de canell per darrere (barra)|forearms|bar|wr|
Belt Squat (Machine)|Esquat amb cinturó (màquina)|quads|mach|wr|glutes,hams
Bench Press (Cable)|Press de banca (politja)|chest|cable|wr|shoulders,triceps
Bench Press - Wide Grip (Barbell)|Press de banca agafada ampla (barra)|chest|bar|wr|shoulders,triceps
Bent Over Row (Band)|Rem inclinat (goma)|upper|band|wr|lats,biceps,forearms
Bent Over Row (Smith Machine)|Rem inclinat (Smith)|upper|smith|wr|lats,biceps,forearms
Bicep Curl (Suspension)|Curl de bíceps (TRX)|biceps|susp|bw|
Bicycle Crunch Raised Legs|Bicicleta abdominal cames elevades|abs|bw|bw|
Boxing|Boxa|cardio|none|dur|
Bulgarian Split Squat (Barbell)|Esquat búlgar (barra)|quads|bar|wr|glutes,hams
Burpee Broad Jumps|Burpee amb salt de longitud|full|bw|dist|
Burpee Over the Bar|Burpee saltant la barra|full|bw|bw|
Calf Extension (Machine)|Extensió de bessons (màquina)|calves|mach|wr|
Chest Dip (Weighted)|Fons de pit amb llast|chest|mach|wbw|triceps,shoulders
Chest Fly (Band)|Obertures (goma)|chest|band|wr|
Chest Fly (Machine)|Obertures (màquina)|chest|mach|wr|
Chest Fly (Suspension)|Obertures (TRX)|chest|susp|bw|
Chest Press (Band)|Press de pit (goma)|chest|band|wr|shoulders,triceps
Chest Supported Reverse Fly (Dumbbell)|Obertura posterior amb suport de pit (manuelles)|shoulders|db|wr|upper
Chest Supported T Bar Row|Rem en T amb suport de pit|upper|mach|wr|lats,biceps,forearms
Chest Supported Y Raise (Dumbbell)|Elevació en Y amb suport de pit (manuelles)|shoulders|db|wr|upper
Chin Up (Assisted)|Dominada supina assistida|lats|mach|abw|upper,biceps,forearms
Chin Up (Weighted)|Dominada supina amb llast|lats|mach|wbw|upper,biceps,forearms
Clap Push Ups|Flexions amb palmada|chest|bw|bw|triceps,shoulders
Clean Pull|Estirada de cargolada|full|bar|wr|
Clean and Press|Cargolada i press|full|bar|wr|
Climbing|Escalada|cardio|none|dur|
Cross Body Hammer Curl|Curl martell creuat|biceps|db|wr|forearms
Crunch (Weighted)|Encongiment abdominal amb pes|abs|bw|wbw|
Curtsy Lunge (Dumbbell)|Gambada creuada (manuelles)|quads|db|wr|glutes,hams,adduct
Deadlift (Band)|Pes mort (goma)|glutes|band|wr|hams,quads,lower,upper,lats,traps
Deadlift (Smith Machine)|Pes mort (Smith)|glutes|smith|wr|hams,quads,lower,upper,lats,traps
Deadlift High Pull|Pes mort amb estirada alta|full|bar|wr|
Decline Bench Press (Machine)|Press declinat (màquina)|chest|mach|wr|shoulders,triceps
Decline Bench Press (Smith Machine)|Press declinat (Smith)|chest|smith|wr|shoulders,triceps
Decline Chest Fly (Dumbbell)|Obertures declinades (manuelles)|chest|db|wr|
Decline Crunch|Encongiment declinat|abs|bw|bw|
Decline Crunch (Weighted)|Encongiment declinat amb pes|abs|bw|wbw|
Downward Dog|Gos cap per avall|full|bw|bw|
Drag Curl|Curl arrossegat|biceps|bar|wr|
Dragon Flag|Bandera del drac|abs|bw|bw|
Dragonfly|Libèl·lula (abdominal)|abs|bw|bw|
Dumbbell Squeeze Press|Press amb manuelles juntes|chest|db|wr|shoulders,triceps
Elbow to Knee|Colze al genoll|abs|bw|bw|
Feet Up Bench Press (Barbell)|Press de banca amb peus enlaire (barra)|chest|bar|wr|shoulders,triceps
Fire Hydrants|Boca d'incendi (abducció de quatre suports)|glutes|bw|bw|
Floor Press (Barbell)|Press a terra (barra)|chest|bar|wr|shoulders,triceps
Floor Triceps Dip|Fons de tríceps a terra|triceps|bw|bw|shoulders
Flutter Kicks|Batec de cames|abs|bw|bw|
Frog Jumps|Salts de granota|quads|bw|bw|glutes,hams,calves
Frog Pumps (Dumbbell)|Pont de granota (manuella)|glutes|db|wr|hams
Front Lever Hold|Front lever (aguantar)|full|bw|dur|
Front Lever Raise|Front lever (elevacions)|full|bw|bw|
Front Raise (Band)|Elevació frontal (goma)|shoulders|band|wr|
Front Raise (Barbell)|Elevació frontal (barra)|shoulders|bar|wr|
Front Raise (Cable)|Elevació frontal (politja)|shoulders|cable|wr|
Front Raise (Suspension)|Elevació frontal (TRX)|shoulders|susp|bw|
Full Squat|Esquat complet|quads|bar|wr|hams,glutes
Glute Bridge (Barbell)|Pont de glutis (barra)|glutes|bar|wr|hams,adduct,quads
Glute Ham Raise|Glute ham raise (isquios)|hams|mach|bw|glutes
Glute Kickback on Floor|Patada de gluti a terra|glutes|bw|bw|hams
Gorilla Row (Kettlebell)|Rem goril·la (kettlebell)|upper|kb|wr|lats,biceps,forearms
Hack Squat|Esquat hack|quads|bar|wr|hams,glutes
Hammer Curl (Band)|Curl martell (goma)|biceps|band|wr|forearms
Handstand Hold|Vertical (aguantar)|full|bw|dur|
Hang Clean|Cargolada des de penjat|full|bar|wr|
Hang Snatch|Arrencada des de penjat|full|bar|wr|
Heel Taps|Tocs de taló|abs|bw|bw|
High Knee Skips|Skipping genolls amunt|full|bw|bw|
Hiking|Excursionisme|cardio|none|dist|
Hip Abduction (Cable)|Abducció de maluc (politja)|abduct|cable|wr|
Hip Adduction (Cable)|Adducció de maluc (politja)|adduct|cable|wr|
Hip Thrust (Smith Machine)|Hip thrust (Smith)|glutes|smith|wr|hams,quads,adduct
Iso-Lateral Chest Press (Machine)|Press de pit isolateral (màquina)|chest|mach|wr|shoulders,triceps
Iso-Lateral High Row (Machine)|Rem alt isolateral (màquina)|lats|mach|wr|upper,biceps,forearms
Iso-Lateral Low Row|Rem baix isolateral|upper|mach|wr|lats,biceps,forearms
JM Press (Barbell)|Press JM (barra)|triceps|bar|wr|chest,shoulders
Jack Knife (Suspension)|Navalla (TRX)|abs|susp|bw|
Jackknife Sit Up|Abdominal en navalla|abs|bw|bw|
Jump Shrug|Encongiment amb salt|full|bar|wr|
Jumping Lunge|Gambada amb salt|quads|bw|bw|hams,glutes,calves
Kettlebell Around the World|Volta al món (kettlebell)|shoulders|kb|wr|traps,chest,abs
Kettlebell Curl|Curl amb kettlebell|biceps|kb|wr|
Kettlebell Halo|Halo amb kettlebell|shoulders|kb|wr|traps,upper
Kettlebell High Pull|Estirada alta amb kettlebell|full|kb|wr|traps
Kettlebell Shoulder Press|Press d'espatlla amb kettlebell|shoulders|kb|wr|triceps
Kettlebell Snatch|Arrencada amb kettlebell|full|kb|wr|
Kipping Pull Up|Dominada kipping|lats|mach|bw|upper,biceps,forearms
Knee Raise Parallel Bars|Elevació de genolls a les paral·leles|abs|mach|bw|
Kneeling Pulldown (band)|Jalonament agenollat (goma)|lats|cable|wr|upper,biceps,forearms
L-Sit Hold|L-sit (aguantar)|abs|bw|dur|triceps
Landmine 180|Landmine 180|abs|bar|wr|shoulders,chest,upper,traps,biceps,forearms
Landmine Row|Rem landmine|upper|bar|wr|lats,biceps,forearms
Landmine Squat and Press|Esquat i press landmine|full|bar|wr|
Lat Pulldown (Band)|Jalonament (goma)|lats|band|wr|upper,biceps,forearms
Lateral Box Jump|Salt lateral a caixa|quads|other|bw|hams,glutes,calves
Lateral Leg Raises|Elevacions laterals de cama|glutes|bw|bw|abduct
Lateral Lunge|Gambada lateral|quads|bw|bw|hams,glutes,abduct
Lateral Raise (Band)|Elevació lateral (goma)|shoulders|band|wr|
Lateral Squat|Esquat lateral|quads|bw|bw|hams,glutes,abduct
Leg Press Horizontal (Machine)|Premsa horitzontal (màquina)|quads|mach|wr|hams,glutes
Lying Knee Raise|Elevació de genolls estirat|abs|bw|bw|
Lying Neck Curls|Flexió de coll estirat|neck|bw|bw|
Lying Neck Curls (Weighted)|Flexió de coll estirat amb pes|neck|plate|wr|
Lying Neck Extension|Extensió de coll estirat|neck|bw|bw|
Lying Neck Extension (Weighted)|Extensió de coll estirat amb pes|neck|plate|wr|
Meadows Rows (Barbell)|Rem Meadows (barra)|upper|bar|wr|lats,biceps,forearms
Muscle Up|Muscle up|full|mach|bw|
Oblique Crunch|Encongiment oblic|abs|bw|bw|
One Arm Push Up|Flexió a un braç|chest|bw|bw|shoulders,triceps
Overhead Curl (Cable)|Curl per sobre del cap (politja)|biceps|cable|wr|
Overhead Dumbbell Lunge|Gambada amb manuella amunt|quads|db|wr|hams,glutes,shoulders,triceps,upper
Overhead Plate Raise|Elevació de disc per sobre del cap|shoulders|plate|wr|traps
Overhead Press (Smith Machine)|Press militar (Smith)|shoulders|smith|wr|triceps
Overhead Squat|Esquat per sobre del cap|full|bar|wr|
Overhead Triceps Extension (Cable)|Extensió de tríceps per sobre del cap (politja)|triceps|cable|wr|
Partial Glute Bridge (Barbell)|Pont de glutis parcial (barra)|glutes|bar|wr|hams,adduct
Pendulum Squat (Machine)|Esquat pèndol (màquina)|quads|mach|wr|glutes,hams
Pilates|Pilates|full|bw|dur|
Pinwheel Curl (Dumbbell)|Curl creuat (manuella)|biceps|db|wr|forearms
Plank Pushup|Planxa amb flexió|chest|bw|bw|shoulders,triceps,abs
Plate Curl|Curl amb disc|biceps|plate|wr|forearms
Plate Press|Press amb disc|chest|plate|wr|shoulders,triceps
Plate Squeeze (Svend Press)|Press Svend (disc)|chest|plate|wr|shoulders,triceps
Power Snatch|Arrencada de potència|full|bar|wr|
Press Under|Press sota la barra|full|bar|wr|
Pullover (Machine)|Pullover (màquina)|lats|mach|wr|upper,chest,triceps
Push Up (Weighted)|Flexions amb llast|chest|bw|wbw|triceps,shoulders
Push Up - Close Grip|Flexions estretes|chest|bw|bw|triceps,shoulders
Rear Delt Reverse Fly (Cable)|Obertura posterior (politja)|shoulders|cable|wr|upper
Rear Kick (Machine)|Patada posterior (màquina)|glutes|mach|wr|hams
Recumbent Bike|Bicicleta reclinada|cardio|mach|dist|
Reverse Crunch|Encongiment invers|abs|bw|bw|
Reverse Curl (Cable)|Curl invers (politja)|biceps|cable|wr|forearms
Reverse Curl (Dumbbell)|Curl invers (manuelles)|biceps|db|wr|forearms
Reverse Fly Single Arm (Cable)|Obertura posterior a un braç (politja)|shoulders|cable|wr|upper
Reverse Grip Concentration Curl|Curl concentrat amb presa invertida|biceps|db|wr|forearms
Reverse Grip Lat Pulldown (Cable)|Jalonament amb presa supina (politja)|lats|cable|wr|upper,biceps
Reverse Grip Triceps Pushdown|Extensió de tríceps amb presa invertida|triceps|cable|wr|
Reverse Hyperextension|Hiperextensió inversa|glutes|mach|wr|hams,lower
Reverse Lunge|Gambada enrere|quads|bw|bw|hams,glutes
Reverse Plank|Planxa invertida|abs|bw|dur|triceps
Reverse Wrist Curl (Dumbbell)|Curl de canell invers (manuelles)|forearms|db|wr|
Ring Dips|Fons a les anelles|chest|bw|bw|shoulders,triceps
Romanian Deadlift (Smith Machine)|Pes mort romanès (Smith)|hams|smith|wr|glutes,lower,upper,lats
Rope Cable Curl|Curl amb corda (politja)|biceps|cable|wr|forearms
Rope Straight Arm Pulldown|Pullover amb corda a la politja|lats|cable|wr|triceps
Russian Twist (Bodyweight)|Gir rus (sense pes)|abs|bw|bw|
Scapular Pull Ups|Dominades escapulars|upper|bw|bw|lats,forearms
Seal Row (Barbell)|Rem foca (barra)|upper|bar|wr|lats,biceps,forearms
Seal Row (Dumbbell)|Rem foca (manuelles)|upper|db|wr|lats,biceps,forearms
Seated Cable Row - Bar Grip|Rem assegut a la politja (barra)|upper|cable|wr|lats,biceps,forearms
Seated Chest Flys (Cable)|Obertures assegut (politja)|chest|cable|wr|
Seated Incline Curl (Dumbbell)|Curl inclinat assegut (manuelles)|biceps|db|wr|
Seated Incline Hammer Curl (Dumbbell)|Curl martell inclinat assegut (manuelles)|biceps|db|wr|forearms
Seated Lateral Raise (Dumbbell)|Elevació lateral asseguda (manuelles)|shoulders|db|wr|
Seated Overhead Press (Barbell)|Press militar assegut (barra)|shoulders|bar|wr|triceps
Seated Palms Up Wrist Curl|Curl de canell assegut palmells amunt|forearms|db|wr|
Seated Shoulder Press (Machine)|Press d'espatlla assegut (màquina)|shoulders|mach|wr|triceps
Seated Triceps Press|Press de tríceps assegut|triceps|mach|wr|
Seated Wrist Extension (Barbell)|Extensió de canell asseguda (barra)|forearms|bar|wr|
Shoulder Press (Dumbbell)|Press d'espatlla (manuelles)|shoulders|db|wr|triceps
Shoulder Taps|Tocs d'espatlla|shoulders|bw|bw|chest,triceps
Shrug (Cable)|Encongiment d'espatlles (politja)|traps|cable|wr|neck
Shrug (Machine)|Encongiment d'espatlles (màquina)|traps|mach|wr|neck
Shrug (Smith Machine)|Encongiment d'espatlles (Smith)|traps|smith|wr|neck
Side Bend|Flexió lateral del tronc|abs|bw|bw|
Side Bend (Dumbbell)|Flexió lateral del tronc (manuella)|abs|db|wr|
Single Arm Cable Crossover|Creuament a un braç (politja)|chest|cable|wr|
Single Arm Cable Row|Rem a un braç (politja)|upper|cable|wr|lats,biceps,forearms
Single Arm Landmine Press (Barbell)|Press landmine a un braç|shoulders|bar|wr|triceps,chest
Single Arm Lateral Raise (Cable)|Elevació lateral a un braç (politja)|shoulders|cable|wr|
Single Arm Tricep Extension (Dumbbell)|Extensió de tríceps a un braç (manuella)|triceps|db|wr|
Single Leg Extensions|Extensió de quàdriceps a una cama|quads|mach|wr|
Single Leg Romanian Deadlift (Barbell)|Pes mort romanès a una cama (barra)|hams|bar|wr|glutes,lower,upper,lats
Single Leg Standing Calf Raise (Barbell)|Elevació de bessons a una cama (barra)|calves|bar|wr|
Single Leg Standing Calf Raise (Dumbbell)|Elevació de bessons a una cama (manuella)|calves|db|wr|
Single Leg Standing Calf Raise (Machine)|Elevació de bessons a una cama (màquina)|calves|mach|wr|
Sissy Squat (Weighted)|Esquat sissy amb pes|quads|bw|wr|
Sit Up (Weighted)|Abdominal complet amb pes|abs|bw|wbw|
Skating|Patinatge|cardio|none|dur|
Skiing|Esquí|cardio|none|dur|
Snowboarding|Surf de neu|cardio|none|dur|
Spider Curl (Barbell)|Curl aranya (barra)|biceps|bar|wr|
Spiderman|Planxa Spiderman|abs|bw|bw|
Spinning|Spinning|cardio|mach|dur|
Split Jerk|Jerk en tisora|full|bar|wr|
Split Squat (Dumbbell)|Esquat dividit (manuelles)|quads|db|wr|hams,glutes
Sprints|Esprints|cardio|none|dist|
Squat (Band)|Esquat (goma)|quads|band|wr|hams,glutes
Squat (Machine)|Esquat (màquina)|quads|mach|wr|hams,glutes
Squat (Suspension)|Esquat (TRX)|quads|susp|bw|glutes,hams
Squat Row|Esquat amb rem|full|mach|wr|
Stair Machine (Floors)|Màquina d'escales (pisos)|cardio|mach|dur|
Standing Cable Glute Kickbacks|Patada de gluti dempeus (politja)|glutes|cable|wr|hams
Standing Calf Raise (Barbell)|Elevació de bessons dempeus (barra)|calves|bar|wr|
Standing Calf Raise (Smith)|Elevació de bessons dempeus (Smith)|calves|smith|wr|
Standing Military Press (Barbell)|Press militar dempeus (barra)|shoulders|bar|wr|triceps
Standing Y Raise (Cable)|Elevació en Y dempeus (politja)|shoulders|cable|wr|upper
Sternum Pull up (Gironda)|Dominada a l'estèrnum (Gironda)|lats|mach|bw|upper,biceps,forearms
Suitcase Carry (Dumbbell)|Passeig de maleta (manuella)|full|db|wd|
Sumo Squat|Esquat sumo|quads|bw|bw|glutes,adduct,hams
Sumo Squat (Barbell)|Esquat sumo (barra)|quads|bar|wr|hams,glutes,adduct
Sumo Squat (Dumbbell)|Esquat sumo (manuella)|quads|db|wr|glutes,adduct,hams
Sumo Squat (Kettlebell)|Esquat sumo (kettlebell)|quads|kb|wr|glutes,adduct,hams
Thruster (Kettlebell)|Thruster (kettlebell)|full|kb|wr|
Torso Rotation|Rotació de tronc|abs|mach|wr|
Triceps Dip (Assisted)|Fons de tríceps assistits|triceps|mach|abw|chest,shoulders
Triceps Dip (Weighted)|Fons de tríceps amb llast|triceps|mach|wbw|chest,shoulders
Triceps Extension (Barbell)|Extensió de tríceps (barra)|triceps|bar|wr|
Triceps Extension (Suspension)|Extensió de tríceps (TRX)|triceps|susp|bw|
Triceps Kickback (Cable)|Patada de tríceps (politja)|triceps|cable|wr|
Triceps Pressdown|Extensió de tríceps a la politja (barra)|triceps|cable|wr|
Upright Row (Cable)|Rem vertical (politja)|shoulders|cable|wr|traps,upper,biceps,forearms
Upright Row (Dumbbell)|Rem vertical (manuelles)|shoulders|db|wr|traps,upper,biceps,forearms
Vertical Traction (Machine)|Tracció vertical (màquina)|lats|mach|wr|upper,biceps,forearms
Waiter Curl (Dumbbell)|Curl cambrer (manuella)|biceps|db|wr|forearms
Walking Lunge|Gambades caminant|quads|bw|bw|glutes,hams
Walking Lunge (Sandbag)|Gambades caminant (sac de sorra)|quads|other|wd|hams,glutes
Wide-Elbow Triceps Press (Dumbbell)|Press de tríceps colzes oberts (manuelles)|triceps|db|wr|chest,shoulders
Wrist Roller|Enrotllador de canell|forearms|mach|wr|shoulders
Zercher Squat|Esquat Zercher|quads|bar|wr|hams,glutes,biceps
Zottman Curl (Dumbbell)|Curl Zottman (manuelles)|biceps|db|wr|forearms
`;

// Noms de Hevy que corresponen a exercicis que ja tenim amb un altre nom
const EX_ALIAS={"Bench Press - Close Grip (Barbell)": "Close Grip Bench Press", "Kneeling Push Up": "Knee Push Ups", "Rear Delt Reverse Fly (Dumbbell)": "Reverse Fly (Dumbbell)", "Seated Wrist Curl (Barbell)": "Wrist Curl (Barbell)", "Dumbbell Step Up": "Step Up (Dumbbell)", "Pull Up (Weighted)": "Weighted Pull Up", "Plate Front Raise": "Front Raise (Plate)", "Kettlebell Turkish Get Up": "Turkish Get Up", "Calf Press (Machine)": "Calf Press on Leg Press", "Dorsal En Polea Alta Divergente": "Lat Pulldown (Divergent Machine)", "Hex Press (Dumbbell)": "Dumbbell Squeeze Press", "High Knees": "High Knees (Warm Up)"};
// Hevy en castellà (exportacions antigues): mateix exercici, nom traduït
Object.assign(EX_ALIAS,{"Abdominal Corto (Máquina)":"Crunch (Machine)","Abducción de Caderas":"Hip Abduction (Machine)","Aducción de Caderas":"Hip Adduction (Machine)","Curl de Piernas Acostado (Máquina)":"Lying Leg Curl (Machine)","Elevacion Laterales (Máquina)":"Lateral Raise (Machine)","Elevación Laterales (Máquina)":"Lateral Raise (Machine)","Escaladores":"Mountain Climber","Extension de Pantorrilla (Máquina)":"Calf Extension (Machine)","Jalón al Pecho (Máquina)":"Lat Pulldown (Machine)","Mariposa (Pec Deck)":"Butterfly (Pec Deck)","Máquina de Remo":"Rowing Machine","Máquina para Fondos Sentado":"Seated Dip Machine","Patada de Burro (Máquina)":"Rear Kick (Machine)","Plancha":"Plank","Plancha Lateral":"Side Plank","Press de Banca (Mancuerna)":"Bench Press (Dumbbell)","Press de Banca (Barra)":"Bench Press (Barbell)","Press de Hombros (Máquina de Placas)":"Shoulder Press (Machine Plates)","Press de Hombros Sentado (Máquina)":"Seated Shoulder Press (Machine)","Press de Pecho (Máquina)":"Chest Press (Machine)","Press de Piernas Sentado":"Leg Press Horizontal (Machine)","Puente de Glúteos":"Glute Bridge","Remo Sentado (Máquina)":"Seated Row (Machine)","Sentadilla (Barra)":"Squat (Barbell)","Sentadilla (Peso Corporal)":"Squat (Bodyweight)","Sentadilla Delantera":"Front Squat","Vuelos Posteriores (Máquina)":"Rear Delt Reverse Fly (Machine)","Zancada":"Lunge","Zancada Lateral":"Lateral Lunge","Flexiones":"Push Up","Dominadas":"Pull Up","Peso Muerto (Barra)":"Deadlift (Barbell)","Curl de Bíceps (Mancuerna)":"Bicep Curl (Dumbbell)"});

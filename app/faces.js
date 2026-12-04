// Drawn profile pictures for the made-up people, loaded from DiceBear (the "Avataaars" style by Pablo Stanley,
// free to use). The files in public/faces are supplied photos in which no face shows; check you may use them before publishing.
const face = (seed, hair, extra = "") => `https://api.dicebear.com/9.x/avataaars/svg?seed=${seed}&top=${hair}&hairColor=2c1b18&skinColor=ae5d29,d08b5b,edb98a`
  + `&eyes=default,happy&eyebrows=default,defaultNatural&mouth=smile,default,twinkle&accessoriesProbability=25&clothing=shirtCrewNeck,collarAndSweater,hoodie,shirtVNeck&radius=50${extra}`;
const woman = (seed, hair, background) => face(seed, hair, `&facialHairProbability=0&backgroundColor=${background}`);
const man = (seed, hair, background, beard = 60) => face(seed, hair, `&facialHairProbability=${beard}&facialHair=beardLight,beardMedium&facialHairColor=2c1b18&backgroundColor=${background}`);

export const FACES = {
  "Anjali Nair": "/faces/hills.jpg",
  "Rahul Menon": "/faces/cap.jpg",
  "Fathima Rasheed": woman("fathima", "hijab", "d1d4f9"),
  "Arjun Das": "/faces/lake.jpg",
  "Sneha Thomas": "/faces/garden.jpg",
  "Nikhil Varma": "/faces/hoodie.jpg",
  "Priya Suresh": "/faces/earring.jpg",
  "Kiran Joseph": "/faces/bowed.jpg",
  "Vishnu Prasad": man("vishnu", "shortRound", "c0aede"),
  "Meera Krishnan": woman("meera", "curvy", "ffd5dc"),
  "Adil Shah": man("adil", "sides", "c7f0d8", 100),
  "Divya Mohan": woman("divya", "straight02", "ffdfbf"),
};

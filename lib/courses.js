export const COURSES = {
  DM: { name: "Digital Marketing", icon: "📣", color: "#e8590c", query: "digital marketing" },
  DA: { name: "Data Analytics", icon: "📊", color: "#0c8599", query: "data analyst" },
  NET: { name: "ASP.NET + Angular", icon: "🧩", color: "#7048e8", query: ".net developer" },
  PY: { name: "Python Django + React", icon: "🐍", color: "#2b8a3e", query: "python developer" },
  DS: { name: "Data Science / AI", icon: "🤖", color: "#c2255c", query: "machine learning" },
  QA: { name: "Software Testing", icon: "🧪", color: "#e67700", query: "software tester" },
  MERN: { name: "MEAN / MERN", icon: "⚛️", color: "#1971c2", query: "react developer" },
  ROBO: { name: "Robotics + IoT", icon: "🦾", color: "#495057", query: "robotics iot" },
  JAVA: { name: "Java Spring", icon: "☕", color: "#a0522d", query: "java developer" },
  FLUTTER: { name: "Flutter", icon: "📱", color: "#9c36b5", query: "flutter developer" },
};

const RULES = {
  DM: /digital market|\bseo\b|social media|performance market|google ads|digital ads|\bppc\b/i,
  DA: /data analy|power ?bi|business intelligence|\betl\b|data engineer|data intern/i,
  NET: /\.net\b|asp\.?net|\bc#|dotnet|angular/i,
  PY: /python|django|react(?!.*native)|full[ -]?stack/i,
  DS: /data scien|machine learning|\bml\b|\bai\b.*(engineer|developer|trainee|intern)|deep learning|generative ai/i,
  QA: /\bqa\b|quality assurance|software test|\btester\b|test(ing)? (engineer|trainee|intern)|automation (test|engineer)|\bsdet\b/i,
  MERN: /\bmern\b|\bmean\b|node\.?js|react|angular|full[ -]?stack/i,
  ROBO: /robotic|\biot\b|embedded/i,
  JAVA: /\bjava\b|spring ?boot/i,
  FLUTTER: /flutter|\bdart\b/i,
};

// Many Flutter openings are titled only "Mobile App Developer" or "Full Stack Developer". A mobile role needs one
// mention in the description; other developer roles need two, because company profiles list it once in passing.
const MOBILE_ROLE = /\bmobile\b|\bandroid\b|\bios\b|\bapp developer/i;
const DEVELOPER_ROLE = /developer|programmer|software (engineer|trainee|intern)|full[ -]?stack/i;
function asksForFlutter(title, description) {
  const needed = MOBILE_ROLE.test(title) ? 1 : DEVELOPER_ROLE.test(title) ? 2 : 0;
  return needed > 0 && (description.match(/\bflutter\b/gi) || []).length >= needed;
}

export function classify(title = "", description = "") {
  const found = Object.keys(RULES).filter((k) => RULES[k].test(title));
  if (!found.includes("FLUTTER") && asksForFlutter(title, description)) found.push("FLUTTER");
  return found;
}

export const level = (title) =>
  /\bintern(ship)?\b|trainee|apprentice/i.test(title) ? "Intern / Trainee"
  : /senior|\bsr\b|lead|architect|manager|head|principal|\d\s*\+|\d\s*-\s*\d|\byrs\b|years/i.test(title) ? "Experienced"
  : /junior|\bjr\b|fresher|entry level/i.test(title) ? "Junior"
  : "Not stated";

const KERALA = [
  ["Kochi", /kochi|cochin|ernakulam|kakkanad|aluva/i],
  ["Thiruvananthapuram", /thiruvananthapuram|trivandrum|kazhak+oot+am/i],
  ["Kozhikode", /kozhikode|calicut/i],
  ["Thrissur", /thrissur|trichur/i],
  ["Kollam", /kollam/i], ["Kottayam", /kottayam/i], ["Kannur", /kannur/i],
  ["Palakkad", /palakkad|palghat/i], ["Malappuram", /malappuram/i], ["Alappuzha", /alappuzha|alleppey/i],
  ["Pathanamthitta", /pathanamthitta/i], ["Idukki", /idukki/i], ["Wayanad", /wayanad/i], ["Kasaragod", /kasara?god/i],
  // some sources give only the town, which must not be counted as outside Kerala
  ["Kerala (other)", /kerala|perinthalmanna|thodupuzha|muvattupuzha|angamaly|perumbavoor|\btirur\b|manjeri|thalassery|payyanur|vadakara|koyilandy|changanassery|kayamkulam|cherthala|chalakudy|kodungallur|irinjalakuda|guruvayur|ottapalam|attingal|neyyattinkara|thiruvalla|punalur|karunagappally|kalpetta|kanhangad|koratty/i],
];
// Cities outside Kerala that go by more than one name or area, so each is listed once. Other places keep the source's name.
const OUTSIDE = [
  ["Bengaluru", /bengaluru|bangalore/i], ["Chennai", /chennai/i], ["Coimbatore", /coimbatore/i],
  ["Mysuru", /mysuru|mysore/i], ["Mangaluru", /mangaluru|mangalore/i], ["Hyderabad", /hyderabad|secunderabad/i],
  ["Pune", /\bpune\b/i], ["Mumbai", /mumbai|\bthane\b/i],
  ["Delhi NCR", /\bdelhi\b|gurugram|gurgaon|\bnoida\b|faridabad|ghaziabad/i],
  ["Ahmedabad", /ahmedabad|ahmadabad/i], ["Kolkata", /kolkata|calcutta/i], ["Visakhapatnam", /visakhapatnam|\bvizag\b/i],
  ["Vadodara", /vadodara|\bbaroda\b/i], ["Tiruchirappalli", /tiruchirappalli|\btrichy\b/i],
  ["Puducherry", /puducherry|pondicherry/i], ["Mohali", /mohali|sahibzada ajit singh nagar/i],
];
const INDIA = /\b(india|andhra pradesh|arunachal pradesh|assam|bihar|chhattisgarh|goa|gujarat|haryana|himachal pradesh|jharkhand|karnataka|madhya pradesh|maharashtra|manipur|meghalaya|mizoram|nagaland|odisha|orissa|punjab|rajasthan|sikkim|tamil ?nadu|telangana|tripura|uttar pradesh|uttarakhand|west bengal|andaman|chandigarh|jammu|ladakh)\b/i;
// Words a source may put where the city goes
const NOT_A_CITY = /^(india|pan[ -]?india|anywhere|remote|hybrid|on-?site|work from home|multiple locations?)$/i;
const find = (places, location) => places.find(([, r]) => r.test(location))?.[0] || null;
export const keralaCity = (location = "") => find(KERALA, location);

// The city a job is listed under, or null for a place outside India. `location` is everything the source says about
// the place, and `named` is its own city (or state) field, used for places on neither list. `inIndia` is for sources
// that only carry jobs in India; for the others the text itself must show that the job is in India.
export function cityOf(location = "", named = "", inIndia = false) {
  // Kerala is checked first, so a job open in Kochi and another city is listed under Kochi
  const known = keralaCity(location) || find(OUTSIDE, location);
  if (known) return known;
  if (!inIndia && !INDIA.test(location)) return null;
  const name = String(named || "").split(/[,(;|/]| - /)[0].replace(/\s+/g, " ").trim();
  if (name && name.length <= 30 && !/\d/.test(name) && !NOT_A_CITY.test(name)) return name;
  return /\bremote\b|anywhere|work from home/i.test(location) ? "Remote" : "India (other)";
}

// "" for remote jobs. A place typed into Add opening may be a Kerala town, so it counts as outside only if recognised.
export const regionOf = (city, typed) => keralaCity(city) ? "kerala"
  : !city || city === "Remote" || city === "NA" ? ""
  : !typed || find(OUTSIDE, city) || INDIA.test(city) ? "outside" : "";

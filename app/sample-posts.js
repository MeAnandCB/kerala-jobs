// Made-up people and posts that fill out the Home feed. None of them is real, and the page labels them "Sample".
// Jobs are never made up: every job on the page comes from the app's own data.
// The photos load from Wikimedia Commons, so they need the internet. Their licences ask for the credit shown on each.
const WIKI = "https://thumb.wikimedia.org/wikipedia/commons/thumb/";
const photo = (path, file, by, licence, alt) => ({ src: `${WIKI}${path}/${file}/960px-${file}`, page: `https://commons.wikimedia.org/wiki/File:${file}`, by, licence, alt });

export const SAMPLE_POSTS = [
  { id: "s1", name: "Anjali Nair", about: "Data Analytics student", place: "Kerala Backwaters", when: "2h", likes: 248, comments: 16,
    text: "Weekend on the backwaters 🛶 then back to my first dashboard: Kerala tourism by district 📊\n\nCleaning the data took longer than drawing the charts!",
    image: photo("4/4e", "Kerala_backwaters%2C_Houseboats%2C_India.jpg", "Vyacheslav Argenberg", "CC BY 4.0", "Houseboats on the Kerala backwaters"),
    tags: ["Kerala", "Backwaters", "PowerBI"] },
  { id: "s10", name: "Dev Roadmap", about: "Sample tech page", place: "Software development", when: "1h", likes: 731, comments: 53,
    text: "Software developer roadmap 🧭\n1. One language well: Java, Python or JavaScript\n2. Git and GitHub\n3. SQL and databases\n4. A web framework: Spring, Django or React\n5. Testing and deployment\nThen build two projects you can explain.",
    image: photo("0/04", "Colorful_lines_of_code_%28Unsplash%29.jpg", "Ilya Pavlov", "CC0", "Colourful lines of code on a screen"),
    tags: ["SoftwareDevelopment","Roadmap","Coding"] },
  { id: "s11", name: "Kiran Joseph", about: "Full stack learner", place: "Coding practice", when: "4h", likes: 367, comments: 29,
    text: "Fixed my first real bug today 🐛\nThe problem was one missing await. Two hours of searching, ten seconds of fixing.\nRead the error message slowly. It is usually telling the truth.",
    image: photo("0/07", "100DaysOfCode_%28Unsplash%29.jpg", "Lewis Ngugi", "CC0", "A developer's laptop showing code"),
    tags: ["SoftwareDeveloper","JavaScript","Debugging"] },
  { id: "s6", name: "Business Buzz", about: "Sample news page", place: "Kochi", when: "3h", likes: 642, comments: 41,
    text: "🏆 Business Awards Night (sample story)\nA made-up start-up team wins \"Best New Idea\" for an app that helps students find internships.",
    image: photo("b/b8", "CPC_Cine_Awards_Trophy.jpg", "Navaneethmadhusoodanan", "CC BY-SA 4.0", "An award trophy"),
    tags: ["BusinessNews","Awards","Startup"] },
  { id: "s2", name: "Rahul Menon", about: "MERN Stack learner", place: "Technopark, Thiruvananthapuram", when: "5h", likes: 512, comments: 39,
    text: "30 days of code, done ✅\nOne small project every day. Next dream: a desk somewhere in these buildings 🌃",
    image: photo("6/62", "Night_View_of_Technopark_Trivandrum.jpg", "Vivek Narayanan", "CC BY-SA 4.0", "Technopark Trivandrum at night"),
    tags: ["Technopark", "100DaysOfCode", "React"] },
  { id: "s7", name: "Nikhil Varma", about: "Robotics + IoT learner", place: "Electronics lab", when: "8h", likes: 318, comments: 22,
    text: "Stacked my first Arduino shields today 🤖\nNext step: a line-following robot.",
    image: photo("f/f8", "Multiple_shields_stacked_on_an_Arduino_board.jpg", "Kushagra Keshari", "CC BY-SA 4.0", "Shields stacked on an Arduino board"),
    tags: ["Arduino","IoT","Robotics"] },
  { id: "s3", name: "Fathima Rasheed", about: "Software Testing trainee", place: "Onam celebrations", when: "1d", likes: 389, comments: 24,
    text: "Onam pookalam time 🌼\nLike testing: every small petal matters, and someone always spots the one out of place 😄",
    image: photo("0/0a", "Onam_Pookalam_Preparation_22.jpg", "MatthewsM2", "CC BY-SA 4.0", "A flower pookalam being made for Onam"),
    tags: ["Onam", "Pookalam", "Testing"] },
  { id: "s8", name: "Tech Daily", about: "Sample news page", place: "Cloud and data", when: "1d", likes: 455, comments: 17,
    text: "Tech explainer 💻\nEvery app you use runs on rooms like this. Learn the basics of cloud and servers before your next interview.",
    image: photo("5/5d", "BalticServers_data_center.jpg", "BalticServers.com", "CC BY-SA 3.0", "Server racks in a data centre"),
    tags: ["Cloud","Servers","TechNews"] },
  { id: "s4", name: "Arjun Das", about: "Digital Marketing student", place: "Fort Kochi", when: "2d", likes: 276, comments: 18,
    text: "Content shoot practice at Fort Kochi 📸\nGolden hour and the Chinese fishing nets did most of the work.",
    image: photo("5/5d", "Chinese_Fishing_Nets_at_Kochi.jpg", "Ppyoonus", "CC BY-SA 4.0", "Chinese fishing nets at Kochi"),
    tags: ["FortKochi", "ContentCreator", "DigitalMarketing"] },
  { id: "s9", name: "Priya Suresh", about: "Python Django learner", place: "Study desk", when: "2d", likes: 204, comments: 12,
    text: "New coding corner ready 👩‍💻\nOne laptop, one notebook, zero excuses.",
    image: photo("a/a6", "Laptop_computer.jpg", "KK IN HK", "CC BY-SA 4.0", "A laptop computer"),
    tags: ["Coding","Python","StudySetup"] },
  { id: "s5", name: "Sneha Thomas", about: "Python Django developer in training", place: "Munnar", when: "3d", likes: 431, comments: 27,
    text: "Finally understood database migrations, so I rewarded myself with chai and a Munnar view ☕🍃",
    image: photo("a/ad", "Tea_plantation_munnar.jpg", "Shino jacob koottanad", "CC BY-SA 4.0", "Tea plantation in Munnar"),
    tags: ["Munnar", "Django", "Python"] },
];

export const SAMPLE_PEOPLE = [
  ["Vishnu Prasad", "Java Spring student"], ["Meera Krishnan", "UI designer · Fresher"], ["Adil Shah", "Flutter learner"], ["Divya Mohan", "Data Science / AI student"],
];

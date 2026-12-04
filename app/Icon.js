// The app's own small icon set, drawn on a 24×24 grid. Icons are decoration: the button or label carries the meaning.
const solid = { fill: "currentColor", stroke: "none" };
const STAR = "m12 3 2.750 5.600 6.150.900-4.450 4.350 1.050 6.150L12 17.100 6.500 20l1.050-6.150L3.100 9.500l6.150-.900z";
const SPARKLE = "M11 3.500 13.100 9.400 19 11.500l-5.900 2.100L11 19.500l-2.100-5.900L3 11.500l5.900-2.100z";

const ICONS = {
  home: <path {...solid} d="M3 10.200 12 3l9 7.200V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" />,
  briefcase: <><rect x="3" y="7" width="18" height="13" rx="2" /><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 12.500h18" /></>,
  sparkle: <><path d={SPARKLE} /><path d="M19 3v4M17 5h4" /></>,
  hourglass: <path d="M6 3h12M6 21h12M7 3v3.500l5 5.500-5 5.500V21M17 3v3.500L12 12l5 5.500V21" />,
  checkCircle: <><circle cx="12" cy="12" r="9" /><path d="m8 12.500 2.800 2.800 5.700-5.800" /></>,
  star: <path d={STAR} />,
  starFill: <path d={STAR} fill="currentColor" />,
  chart: <path d="M5 20v-9M12 20V4M19 20v-6M3 20h18" />,
  sidebar: <><rect x="3" y="4" width="18" height="16" rx="3" /><path d="M9 4v16" /></>,
  gear: <><circle cx="12" cy="12" r="3" /><path d="M12.220 2h-.440a2 2 0 0 0-2 2v.180a2 2 0 0 1-1 1.730l-.430.250a2 2 0 0 1-2 0l-.150-.080a2 2 0 0 0-2.730.730l-.220.380a2 2 0 0 0 .730 2.730l.150.100a2 2 0 0 1 1 1.720v.510a2 2 0 0 1-1 1.740l-.150.090a2 2 0 0 0-.730 2.730l.220.380a2 2 0 0 0 2.730.730l.150-.080a2 2 0 0 1 2 0l.430.250a2 2 0 0 1 1 1.730V20a2 2 0 0 0 2 2h.440a2 2 0 0 0 2-2v-.180a2 2 0 0 1 1-1.730l.430-.250a2 2 0 0 1 2 0l.150.080a2 2 0 0 0 2.730-.730l.220-.390a2 2 0 0 0-.730-2.730l-.150-.080a2 2 0 0 1-1-1.740v-.500a2 2 0 0 1 1-1.740l.150-.090a2 2 0 0 0 .730-2.730l-.220-.380a2 2 0 0 0-2.730-.730l-.150.080a2 2 0 0 1-2 0l-.430-.250a2 2 0 0 1-1-1.730V4a2 2 0 0 0-2-2z" /></>,
  sun: <><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.900 4.900l1.400 1.400M17.700 17.700l1.400 1.400M4.900 19.100l1.400-1.400M17.700 6.300l1.400-1.400" /></>,
  moon: <path d="M20.500 14.500A8.500 8.500 0 0 1 9.500 3.500a8.500 8.500 0 1 0 11 11z" />,
  sheet: <><rect x="3" y="3" width="18" height="18" rx="2" /><path d="M3 9h18M3 15h18M9 9v12" /></>,
  eye: <><path d="M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12z" /><circle cx="12" cy="12" r="3" /></>,
  slides: <><rect x="3" y="4" width="18" height="13" rx="2" /><path d="M12 17v4M8 21h8M8 13V10M12 13V8M16 13v-2" /></>,
  plus: <path d="M12 5v14M5 12h14" />,
  people: <><circle cx="9" cy="8" r="3.500" /><path d="M2.500 20v-1.500A4.500 4.500 0 0 1 7 14h4a4.500 4.500 0 0 1 4.500 4.500V20z" /><circle cx="17" cy="9" r="2.500" /><path d="M17.500 14h.500a3.500 3.500 0 0 1 3.500 3.500V19h-3" /></>,
  message: <path d="M12 4c5 0 9 3.100 9 7s-4 7-9 7c-.800 0-1.600-.100-2.300-.200L5 20.500l1-4.300C4.100 14.900 3 13.100 3 11c0-3.900 4-7 9-7zM8 11h.010M12 11h.010M16 11h.010" />,
  bell: <path d="M6 16v-5a6 6 0 0 1 12 0v5l2 2H4zM10 21h4" />,
  bookmark: <path {...solid} d="M6 3h12v18l-6-4.500L6 21z" />,
  news: <><path d="M4 4h13v16H4zM17 9h3.500v11H17M7.500 8.500h6v3h-6zM7.500 15.500h6" /></>,
  thumb: <path d="M7 11v9H3.500v-9zM7 11l4-8c1.500 0 2.500 1 2.500 2.500L13 9h5.500a2 2 0 0 1 2 2.400l-1.400 7a2 2 0 0 1-2 1.600H7" />,
  repost: <path d="M4 12V9a2 2 0 0 1 2-2h13m-3-3 3 3-3 3M20 12v3a2 2 0 0 1-2 2H5m3 3-3-3 3-3" />,
  send: <path d="M21 3 3 10.500l7.500 3 3 7.500zM21 3l-10.500 10.500" />,
  grid: <path strokeWidth="3.500" d="M5 5h.010M12 5h.010M19 5h.010M5 12h.010M12 12h.010M19 12h.010M5 19h.010M12 19h.010M19 19h.010" />,
  upload: <path d="M12 16V4m-4.500 4.500L12 4l4.500 4.500M4 20h16" />,
  download: <path d="M12 3v12m-4.500-4.500L12 15l4.500-4.500M4 20h16" />,
  copy: <><rect x="9" y="9" width="11" height="11" rx="2" /><path d="M5 15h-.500A1.500 1.500 0 0 1 3 13.500v-9A1.500 1.500 0 0 1 4.500 3h9A1.500 1.500 0 0 1 15 4.500V5" /></>,
  refresh: <path d="M20 11a8 8 0 0 0-14-4.500L4 9m0-5v5h5M4 13a8 8 0 0 0 14 4.500l2-2.500m0 5v-5h-5" />,
  search: <><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></>,
  calendar: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M3 10h18M8 3v4M16 3v4" /></>,
  target: <><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="3" /></>,
  globe: <><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c2.500 2.600 3.800 5.600 3.800 9s-1.300 6.400-3.800 9c-2.500-2.600-3.800-5.600-3.800-9S9.500 5.600 12 3z" /></>,
  pin: <><path d="M12 21s-7-6.100-7-11.500a7 7 0 0 1 14 0C19 14.900 12 21 12 21z" /><circle cx="12" cy="9.500" r="2.500" /></>,
  layers: <path d="m12 3 9 5-9 5-9-5zM3 13l9 5 9-5" />,
  sort: <path d="M4 7h16M7 12h10M10 17h4" />,
  chevron: <path d="m9 5 7 7-7 7" />,
  back: <path d="M19 12H5m6-6-6 6 6 6" />,
  external: <path d="M7 17 17 7M9 7h8v8" />,
  help: <><circle cx="12" cy="12" r="9" /><path d="M9.500 9.500a2.500 2.500 0 1 1 3.400 2.300c-.600.300-.900.800-.900 1.500v.200M12 17h.010" /></>,
  close: <path d="M6 6l12 12M18 6 6 18" />,
  check: <path d="m5 12.500 4.500 4.500L19 7.500" />,
  // filled marks for a job's status
  open: <path {...solid} d="M14 2 4 14h7l-1 8 10-12h-7z" />,
  new: <path {...solid} d="m12 2 2.600 7.400L22 12l-7.400 2.600L12 22l-2.600-7.400L2 12l7.400-2.600z" />,
  closing: <><path {...solid} d="M10.300 3.900 1.900 18.500a2 2 0 0 0 1.700 3h16.800a2 2 0 0 0 1.700-3L13.700 3.900a2 2 0 0 0-3.400 0z" /><path stroke="#fff" d="M12 9.500v4M12 17.300h.010" /></>,
  verified: <><circle {...solid} cx="12" cy="12" r="10" /><path stroke="#fff" strokeWidth="2.500" d="m7.500 12.500 3 3 6-6.500" /></>,
  closed: <><rect {...solid} x="3" y="3" width="18" height="18" rx="4" /><path stroke="#fff" strokeWidth="2.500" d="M8 12h8" /></>,
};

export default function Icon({ name, size = 16 }) {
  return (
    <svg className="icon" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{ICONS[name]}</svg>);
}

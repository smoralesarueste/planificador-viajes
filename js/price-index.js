// js/price-index.js - Base precargada ligera de indices de precios (Ciudad y Pais)
(function () {
  var countryIndex = {
    CH: 1.68, LI: 1.55, IS: 1.65, NO: 1.42, DK: 1.38, LU: 1.35, IE: 1.35, GB: 1.30,
    NL: 1.28, SE: 1.20, FI: 1.18, FR: 1.18, BE: 1.12, AT: 1.08, DE: 1.06, IT: 1.02,
    ES: 0.94, PT: 0.86, GR: 0.88, CY: 0.90, MT: 0.95, MC: 1.95, AD: 1.02,
    SI: 0.86, EE: 0.86, LT: 0.78, LV: 0.78, CZ: 0.80, SK: 0.76, PL: 0.74, HU: 0.70,
    HR: 0.85, ME: 0.68, RO: 0.65, BG: 0.62, RS: 0.62, BA: 0.54, AL: 0.55, MK: 0.50,
    XK: 0.50, MD: 0.52, UA: 0.48, BY: 0.50, TR: 0.66, GE: 0.56, AM: 0.58, AZ: 0.58,
    US: 1.42, CA: 1.22, MX: 0.70, CR: 0.86, PA: 0.82, GT: 0.62, BZ: 0.88, SV: 0.64,
    HN: 0.58, NI: 0.54, CU: 0.65, DO: 0.76, PR: 1.18, JM: 0.92, BS: 1.45, BB: 1.30, AW: 1.35,
    UY: 0.86, CL: 0.74, AR: 0.64, BR: 0.64, PE: 0.58, EC: 0.58, CO: 0.54, PY: 0.50, BO: 0.46, VE: 0.60,
    IL: 1.30, AE: 1.28, QA: 1.22, SA: 0.98, JO: 0.82, OM: 0.92, KW: 1.05, LB: 0.75,
    SG: 1.42, HK: 1.32, JP: 0.96, KR: 0.94, TW: 0.80, CN: 0.72, MO: 1.10,
    TH: 0.54, MY: 0.54, VN: 0.46, ID: 0.52, PH: 0.52, KH: 0.48, LA: 0.45, MM: 0.45,
    IN: 0.44, LK: 0.48, NP: 0.42, MV: 1.35, KZ: 0.58, UZ: 0.48,
    AU: 1.32, NZ: 1.24, PF: 1.65, FJ: 0.95,
    ZA: 0.64, MA: 0.58, EG: 0.46, TN: 0.50, KE: 0.62, TZ: 0.65, MU: 0.88, SC: 1.30, NA: 0.62
  };

  var rawCityIndex = {
    "roma,rome|IT": 1.15, "florencia,florence,firenze|IT": 1.12, "venecia,venice,venezia|IT": 1.32,
    "milan,milano|IT": 1.22, "napoles,naples,napoli|IT": 0.90, "bolonia,bologna|IT": 1.02,
    "turin,torino|IT": 0.96, "verona|IT": 1.04, "palermo|IT": 0.84, "bari|IT": 0.84, "amalfi,positano|IT": 1.55,
    "zurich,zuerich|CH": 1.78, "ginebra,geneva,geneve|CH": 1.75, "lucerna,lucerne,luzern|CH": 1.68,
    "interlaken|CH": 1.70, "berna,bern|CH": 1.62, "basilea,basel|CH": 1.65, "zermatt|CH": 1.85,
    "vaduz|LI": 1.55,
    "viena,vienna,wien|AT": 1.08, "innsbruck|AT": 1.10, "salzburgo,salzburg|AT": 1.15, "graz|AT": 0.96,
    "munich,munchen,muenchen|DE": 1.25, "berlin|DE": 1.08, "frankfurt,francfort|DE": 1.14,
    "hamburgo,hamburg|DE": 1.15, "colonia,cologne,koln|DE": 1.06, "heidelberg|DE": 1.04,
    "paris|FR": 1.42, "niza,nice|FR": 1.28, "lyon|FR": 1.10, "marsella,marseille|FR": 1.05, "burdeos,bordeaux|FR": 1.08,
    "londres,london|GB": 1.60, "edimburgo,edinburgh|GB": 1.32, "manchester|GB": 1.18, "oxford|GB": 1.28,
    "dublin|IE": 1.46, "galway|IE": 1.25,
    "amsterdam|NL": 1.48, "roterdam,rotterdam|NL": 1.22, "utrecht|NL": 1.24,
    "bruselas,brussels,bruxelles|BE": 1.14, "brujas,bruges,brugge|BE": 1.20, "gante,ghent,gent|BE": 1.12,
    "madrid|ES": 1.00, "barcelona|ES": 1.12, "sevilla,seville|ES": 0.88, "valencia|ES": 0.90,
    "granada|ES": 0.82, "cordoba|ES": 0.82, "malaga|ES": 0.94, "san sebastian,donostia|ES": 1.15, "ibiza,mallorca,palma|ES": 1.28,
    "lisboa,lisbon|PT": 0.96, "oporto,porto|PT": 0.86, "faro,lagos|PT": 0.90,
    "copenhague,copenhagen,kobenhavn|DK": 1.48, "oslo|NO": 1.46, "bergen|NO": 1.42, "tromso|NO": 1.48,
    "estocolmo,stockholm|SE": 1.28, "gotemburgo,gothenburg|SE": 1.16, "helsinki|FI": 1.22, "reikiavik,reykjavik|IS": 1.72,
    "praga,prague,praha|CZ": 0.88, "brno|CZ": 0.74,
    "bratislava|SK": 0.78, "budapest|HU": 0.72,
    "varsovia,warsaw,warszawa|PL": 0.80, "cracovia,krakow,cracow|PL": 0.74, "gdansk|PL": 0.76,
    "liubliana,ljubljana|SI": 0.90, "bled|SI": 1.02,
    "zagreb|HR": 0.78, "split|HR": 0.92, "dubrovnik|HR": 1.24, "zadar|HR": 0.84, "hvar|HR": 1.20,
    "sarajevo|BA": 0.54, "mostar|BA": 0.52,
    "kotor|ME": 0.76, "budva|ME": 0.78, "podgorica|ME": 0.60,
    "pristina,prishtina|XK": 0.50, "prizren|XK": 0.48,
    "skopje,escopia|MK": 0.50, "ohrid|MK": 0.54,
    "tirana|AL": 0.56, "vlore,vlora|AL": 0.56, "sarande,ksamil|AL": 0.66, "berat|AL": 0.50,
    "belgrado,belgrade,beograd|RS": 0.66, "novi sad|RS": 0.58,
    "bucarest,bucharest,bucuresti|RO": 0.68, "brasov,cluj-napoca|RO": 0.64, "sofia|BG": 0.64,
    "atenas,athens,athina|GR": 0.90, "tesalonica,thessaloniki|GR": 0.82, "santorini,thira,mykonos|GR": 1.48, "creta,chania,heraklion,corfu|GR": 0.96,
    "larnaca,larnaka|CY": 0.92, "limassol,limasol|CY": 0.98, "pafos,paphos,ayia napa|CY": 0.95, "nicosia|CY": 0.86,
    "estambul,istanbul|TR": 0.72, "antalya,capadocia,goreme,bodrum|TR": 0.76,
    "tel aviv,tel aviv-yafo|IL": 1.38, "jerusalen,jerusalem|IL": 1.26, "haifa|IL": 1.18, "eilat|IL": 1.30,
    "dubai|AE": 1.38, "abu dabi,abu dhabi|AE": 1.30, "doha|QA": 1.25, "aman,amman|JO": 0.84, "petra,wadi musa|JO": 0.90,
    "nueva york,new york,new york city|US": 1.90, "san francisco|US": 1.78, "boston|US": 1.68,
    "los angeles|US": 1.56, "miami,miami beach|US": 1.54, "chicago|US": 1.46, "washington|US": 1.52,
    "las vegas|US": 1.38, "orlando|US": 1.32, "seattle|US": 1.56, "honolulu|US": 1.75,
    "vancouver|CA": 1.36, "toronto|CA": 1.34, "montreal|CA": 1.16, "quebec|CA": 1.14, "banff|CA": 1.50,
    "ciudad de mexico,mexico city,cdmx|MX": 0.74, "cancun,playa del carmen,tulum|MX": 1.06,
    "oaxaca,guadalajara,merida|MX": 0.66, "los cabos,cabo san lucas,puerto vallarta|MX": 1.08,
    "san jose|CR": 0.82, "tamarindo,la fortuna,manuel antonio|CR": 0.98,
    "ciudad de panama,panama city|PA": 0.84, "punta cana|DO": 0.98, "santo domingo|DO": 0.72,
    "bogota|CO": 0.54, "medellin|CO": 0.58, "cartagena|CO": 0.74, "san andres|CO": 0.76,
    "lima|PE": 0.60, "cusco,cuzco|PE": 0.66, "arequipa|PE": 0.52,
    "quito|EC": 0.58, "galapagos,puerto ayora|EC": 1.05, "la paz|BO": 0.46, "uyuni|BO": 0.54,
    "santiago|CL": 0.74, "san pedro de atacama|CL": 0.96, "puerto natales,punta arenas|CL": 0.92,
    "valparaiso,vina del mar,pucon,puerto varas|CL": 0.78, "hanga roa,isla de pascua|CL": 1.15,
    "buenos aires|AR": 0.66, "san carlos de bariloche,bariloche,ushuaia,el calafate|AR": 0.86,
    "mendoza|AR": 0.68, "cordoba,salta|AR": 0.58, "montevideo|UY": 0.84, "punta del este|UY": 1.18,
    "rio de janeiro|BR": 0.72, "sao paulo|BR": 0.70, "florianopolis,salvador,buzios|BR": 0.68,
    "tokio,tokyo|JP": 1.06, "kioto,kyoto|JP": 1.02, "osaka|JP": 0.94, "sapporo,fukuoka,hiroshima|JP": 0.86,
    "seul,seoul|KR": 0.98, "busan|KR": 0.84, "taipei|TW": 0.84, "hong kong|HK": 1.34,
    "pekin,beijing,shanghai|CN": 0.80, "singapur,singapore|SG": 1.44,
    "bangkok|TH": 0.58, "phuket,koh samui,krabi|TH": 0.68, "chiang mai|TH": 0.46,
    "bali,ubud,denpasar,seminyak,canggu|ID": 0.64, "yakarta,jakarta|ID": 0.54,
    "hanoi,ciudad ho chi minh,ho chi minh city,da nang|VN": 0.46,
    "kuala lumpur|MY": 0.56, "manila|PH": 0.54, "el nido,boracay,cebu|PH": 0.62, "siem reap|KH": 0.50,
    "nueva delhi,new delhi,mumbai,bombay|IN": 0.50, "goa,jaipur|IN": 0.46,
    "sidney,sydney|AU": 1.42, "melbourne|AU": 1.34, "auckland|NZ": 1.26, "queenstown|NZ": 1.44,
    "ciudad del cabo,cape town|ZA": 0.72, "marrakech|MA": 0.62, "el cairo,cairo|EG": 0.48
  };

  function norm(s) {
    return String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
  }

  var cityMap = {};
  var cityAnyCountry = {};
  Object.keys(rawCityIndex).forEach(function (entry) {
    var val = rawCityIndex[entry];
    var parts = entry.split("|");
    var names = parts[0].split(",");
    var cc = (parts[1] || "").toUpperCase();
    names.forEach(function (n) {
      var clean = norm(n);
      if (cc) cityMap[clean + "|" + cc] = val;
      cityAnyCountry[clean] = val;
    });
  });

  function tierWord(m) {
    if (m >= 1.45) return "Muy alto";
    if (m >= 1.15) return "Alto";
    if (m >= 0.82) return "Medio";
    if (m >= 0.60) return "Moderado";
    return "Económico";
  }

  function lookup(city, countryCode, countryName) {
    var cNorm = norm(city);
    var cc = String(countryCode || "").toUpperCase();

    if (cc && cityMap[cNorm + "|" + cc] != null) {
      var mCity = cityMap[cNorm + "|" + cc];
      return {
        multiplier: mCity,
        matchedBy: "city",
        label: "📍 Ciudad · " + tierWord(mCity) + " (" + mCity.toFixed(2) + "x)"
      };
    }

    if (!cc && cityAnyCountry[cNorm] != null) {
      var mAny = cityAnyCountry[cNorm];
      return {
        multiplier: mAny,
        matchedBy: "city",
        label: "📍 Ciudad · " + tierWord(mAny) + " (" + mAny.toFixed(2) + "x)"
      };
    }

    var mCountry = (cc && countryIndex[cc] != null) ? countryIndex[cc] : 0.80;
    var cLabel = countryName || cc || "Global";
    return {
      multiplier: mCountry,
      matchedBy: "country",
      label: "🏳️ Promedio " + cLabel + " · " + tierWord(mCountry) + " (" + mCountry.toFixed(2) + "x)"
    };
  }

  window.PriceIndex = {
    lookup: lookup,
    countryIndex: countryIndex
  };
})();

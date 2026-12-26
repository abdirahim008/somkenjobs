/**
 * Employer types for the NGO and UN landing pages.
 *
 * A job is classified ONLY by the employer that published it, matched exactly
 * against reviewed names and aliases. Job titles and descriptions are never
 * used: almost every advert mentions the UN, NGOs or "development" somewhere.
 *
 * An employer that is not listed is left off both pages until someone adds it.
 * `npm run audit:landing` prints the unlisted employers with current jobs.
 */
export type EmployerType =
  | "un" // UN Secretariat, funds, programmes, specialised agencies and missions
  | "ngo" // NGOs, charities, and Red Cross / Red Crescent organisations
  | "intergovernmental" // AU, IGAD, World Bank and other non-UN bodies
  | "government" // governments, public bodies and bilateral agencies
  | "commercial" // companies, private clinics/schools, contractors, recruiters
  | "other"; // universities, think tanks, professional associations

/** Comparison key: case, accents, HTML entities and punctuation are ignored. */
export const normalizeEmployerName = (name: string): string =>
  name
    .replace(/&amp;/gi, " and ")
    .replace(/&#0?39;|&apos;|&rsquo;/gi, "'")
    .replace(/&/g, " and ")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f'’`]/g, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();

// One employer per line; aliases are separated by "|". A trailing acronym in
// brackets ("World Food Programme (WFP)") is ignored and need not be listed.
const EMPLOYERS: Record<EmployerType, string> = {
  un: `
    United Nations | UN | United Nations Secretariat | UN Secretariat
    UNICEF | United Nations Children's Fund | UN Children's Fund | United Nations International Children's Emergency Fund
    UNHCR | United Nations High Commissioner for Refugees | UN High Commissioner for Refugees | UN Refugee Agency | Office of the United Nations High Commissioner for Refugees
    UNDP | United Nations Development Programme | UN Development Programme | United Nations Development Program
    WFP | World Food Programme | World Food Program | United Nations World Food Programme | UN World Food Programme
    WHO | World Health Organization | World Health Organisation
    FAO | Food and Agriculture Organization | Food and Agriculture Organisation | Food and Agriculture Organization of the United Nations
    IOM | International Organization for Migration | International Organisation for Migration | UN Migration
    UNOPS | United Nations Office for Project Services | UN Office for Project Services
    UNFPA | United Nations Population Fund | UN Population Fund
    UN Women | UNWOMEN | United Nations Entity for Gender Equality and the Empowerment of Women | UN Entity for Gender Equality and the Empowerment of Women
    UNEP | United Nations Environment Programme | UN Environment Programme | UN Environment
    UN-Habitat | UNHABITAT | United Nations Human Settlements Programme | UN Human Settlements Programme | UN Human Settlements Program
    UNESCO | United Nations Educational, Scientific and Cultural Organization | UN Educational, Scientific and Cultural Organization
    UNIDO | United Nations Industrial Development Organization | UN Industrial Development Organization
    UNODC | United Nations Office on Drugs and Crime | UN Office on Drugs and Crime
    OCHA | UNOCHA | UN OCHA | United Nations Office for the Coordination of Humanitarian Affairs | UN Office for the Coordination of Humanitarian Affairs | Office for the Coordination of Humanitarian Affairs
    OHCHR | UNOHCHR | UN Human Rights | United Nations Human Rights | Office of the High Commissioner for Human Rights | UN Office of the High Commissioner for Human Rights | Office of the United Nations High Commissioner for Human Rights
    ILO | International Labour Organization | International Labour Organisation | International Labor Organization
    IFAD | International Fund for Agricultural Development
    UNAIDS | Joint United Nations Programme on HIV/AIDS
    UNCDF | United Nations Capital Development Fund | UN Capital Development Fund
    UNCTAD | UN Trade and Development | United Nations Conference on Trade and Development
    UNDRR | United Nations Office for Disaster Risk Reduction | UN Office for Disaster Risk Reduction
    UNDSS | United Nations Department of Safety and Security | UN Department of Safety and Security
    UNMAS | United Nations Mine Action Service | UN Mine Action Service
    UNSOS | United Nations Support Office in Somalia | UN Support Office in Somalia
    UNSOM | United Nations Assistance Mission in Somalia | UN Assistance Mission in Somalia
    UNTMIS | United Nations Transition Mission in Somalia | United Nations Transitional Assistance Mission in Somalia | UN Transitional Assistance Mission in Somalia
    UNON | United Nations Office at Nairobi | UN Office at Nairobi
    UNECA | United Nations Economic Commission for Africa | UN Economic Commission for Africa | Economic Commission for Africa
    UNRCS | Resident Coordinator System | United Nations Resident Coordinator System | UN Resident Coordinator Office | United Nations Resident Coordinator Office
    UNV | UNVolunteers | UN Volunteers | United Nations Volunteers
    UNITAR | United Nations Institute for Training and Research
    ITU | International Telecommunication Union
    ICAO | International Civil Aviation Organization
    IMO | International Maritime Organization
    WMO | World Meteorological Organization
    WIPO | World Intellectual Property Organization
    IAEA | International Atomic Energy Agency
    United Nations Office of Counter-Terrorism | UNOCT
    United Nations Department of Peace Operations | UN Department of Peace Operations
    United Nations Office of the Special Envoy of the Secretary-General for the Horn of Africa
  `,
  ngo: `
    Academy for Peace and Development | APD
    Access Development and Relief Organization | ADRO
    ACTED | Agency for Technical Cooperation and Development
    Action Against Hunger | Action Contre la Faim | ACF
    ActionAid | Action Aid | ActionAid International | Action Aid International | MS ActionAid Denmark
    ADRA | Adventist Development and Relief Agency | Adventist Development and Relief Agency International
    Africa Enterprise Challenge Fund | AECF
    ACRIF
    African Resilience Concern
    Africas Voices Foundation | Africas Voices
    ALIGHT | American Refugee Committee
    American Friends Service Committee | AFSC
    Amref | Amref Health Africa
    arche noVa
    Barwaaqo Voluntary Organization
    BBC Media Action
    Candlelight | Candlelight for Environment, Education and Health
    CARE | CARE International | CARE Somalia | CARE Kenya
    Caritas | Caritas Germany | Caritas Somalia
    Catholic Relief Services | CRS
    CEFA | European Committee for Agricultural Training | European Committee for Training and Agriculture
    Center for Civilians in Conflict | CIVIC
    Centre for Peace and Democracy | Centre For Peace And Democracy - (CPD)
    CESVI
    Christian Aid
    Christian Blind Mission | CBM | CBM International
    CISP | CISP - Sviluppo dei Popoli
    Concern Worldwide | Concern
    Consortium of Christian Relief and Development Associations | CCRDA
    COOPI | Cooperazione Internazionale
    Corus International | Lutheran World Relief | IMA World Health
    DanChurchAid | DCA
    Danish Refugee Council | DRC
    Deegaan Relief Services
    Development And Empowerment For Humanity
    Dhaxalreeb | Dhaxalreeb Center for Leadership Development
    Dignity First Somalia
    Education Development Center | EDC
    EMERGENCY | Emergency - Life Support for Civilian War Victims
    EngenderHealth | Engender Health
    Feed the Children
    FENPS - Education Development Organisation | FENPS | Formal Education Network for Private Schools
    FCA | Finn Church Aid
    Food for the Hungry | Food for the Hungry International
    Galkayo Education Center for Peace and Development | GECPD
    Girl Effect
    Global Initiative Against Transnational Organized Crime
    GOAL | GOAL Global
    GREDO | Gargaar Relief and Development Organization
    Habitat for Humanity
    HALO Trust | The HALO Trust
    HelpAge International
    Himilo Organization For Development | Himilo Organization For Development - (HOD)
    Hope for Justice
    Human Appeal
    Humanity and Inclusion | Humanity & Inclusion | Handicap International | Handicap International - Humanity & Inclusion
    humedica
    IDinsight
    Initiative for Relief and Climate Action
    INSO | International NGO Safety Organisation | The International NGO Safety Organisation
    INTERSOS
    International Committee of the Red Cross | ICRC
    International Federation of Red Cross and Red Crescent Societies | IFRC
    Ethiopian Red Cross Society | Ethiopian Red Cross
    Finnish Red Cross
    Danish Red Cross
    German Red Cross
    Kenya Red Cross Society | Kenya Red Cross
    Norwegian Red Cross
    Qatar Red Crescent Society | Qatar Red Crescent
    SRCS | Somali Red Crescent Society | Somali Red Crescent
    International Medical Corps | IMC
    International Rescue Committee | IRC
    International Solidarity Foundation
    Islamic Relief | Islamic Relief Worldwide | Islamic Relief Somalia | Islamic Relief Kenya
    Jesuit Refugee Service
    Legal Action Worldwide
    Lifeline Gedo
    Lutheran World Federation | LWF | LWF World Services
    MARDO
    Matan Health Foundation
    MEDAIR
    Medecins Sans Frontieres | MSF | Doctors Without Borders
    Medical Teams International
    Mercy Corps | Prosper Global
    Mercy-USA | Mercy-USA for Aid and Development
    Mines Advisory Group
    Mother and Child Development Organization
    Nafis Network
    Nagaad Network | NAGAAD
    NCA | Norwegian Church Aid
    Norwegian Refugee Council | NRC
    Observatory Development and Welfare Organisation | ODAWO
    One Acre Fund
    Oxfam | Oxfam International | Oxfam GB | Oxfam Novib
    Pak Rural Development program | PRDP
    Partnership For Pastoralists Development Association | Partnership for Pastoralist Development Association
    PASOS | Peace Action Society Organization for Somalia
    Pastoralist In Action Development Organization | PIADO
    PENHA | Pastoral and Environmental Network in the Horn of Africa
    People in Need | People in Need Foundation
    Pharo Foundation
    Plan International
    Polish Humanitarian Action
    RACIDA | Rural Agency for Community Development and Assistance
    Refugee Consortium of Kenya
    RefuSHE
    Relief International
    SADO | Social-Life & Agricultural Development Organization
    Saferworld
    Samaritan's Purse
    Save Somali Women And Children | SSWC
    Save the Children | Save The Children International | Save The Childrens International
    Secours Islamique France
    SeedChange | Seed Change
    SHACDO | Shabelle Community Development Organization
    Shaqodoon Organization | Shaqodoon
    Shining Hope For Communities | SHOFCO
    Shuraako Capital | Shuraako | One Earth Future
    Sightsavers
    Sign of Hope
    Socio-Economic Development and Human Rights Organization | SEDHURO
    Solidaridad | Solidaridad Network | Solidaridad East & Central Africa
    Solidarites International
    Somali Community Concern
    Somali Lifeline Organization
    Somali Youth Development Foundation
    Somaliland Family Health Association | SOFHA
    Somaliland National Youth Organizations | Somaliland National Youth Organization | SONYO
    Somaliland Non-State Actors Forum | SONSAF
    Somaliland Skills Training Association
    SOS Children's Villages | SOS Childrens Villages International | SOS-Kinderdorf International
    TAAKULO | Taakulo Somali Community
    Talk to Loop
    Tearfund
    Terre des Hommes
    Tiko | Triggerise
    Together for Inclusion
    Trocaire
    UBAH Inspire Initiative Organisation | UBAH Inspire Initiative Organization
    Vital Strategies
    VSF - Suisse | VSF Suisse | Veterinaires Sans Frontieres Suisse
    VSF Germany
    Wamo Relief And Rehabilitation Services | WRRS
    WARDI Relief & Development Initiatives | WARDI | WARDI Relief and Development Initiatives
    Welthungerhilfe | Deutsche Welthungerhilfe
    Windle International Somalia | Windle International | Windle International Kenya | Windle Trust International | WTI
    WORDA | Women Rehabilitation and Development Association
    World Vision | World Vision International | World Vision Somalia | World Vision Kenya
    Y-Peer | Somaliland Y-Peer
    Young Volunteers for the Environment Somaliland
    YouthLink | YouthLink Somalia
    ZOA
  `,
  intergovernmental: `
    African Union | African Union Commission | AUDA-NEPAD | Africa CDC
    African Development Bank | African Development Bank Group
    European Union | EUCAP Somalia
    IGAD | Intergovernmental Authority on Development
    International Development Law Organization
    International Union for Conservation of Nature | IUCN | The World Conservation Union
    International Vaccine Institute
    World Bank | World Bank Group | The World Bank
  `,
  government: `
    Borama Local Government
    British Government
    Central Bank Of Somalia
    Dawladda Hoosee Ee Degmada Berbera
    Ethiopian Agricultural Transformation Agency | Ethiopian Agricultural Transformation Agency (ATA
    Expertise France
    Federal Government Of Somalia
    Galmudug State Of Somalia
    GIZ | Deutsche Gesellschaft fur Internationale Zusammenarbeit
    Government Of Somaliland
    Hargeisa Local Government
    Hirshabelle State Of Somalia
    Italian Agency for Development Cooperation
    Jubaland State Of Somalia
    National Election Board of Ethiopia
    National Leadership Academy
    Puntland State Of Somalia
    Somali Development and Reconstruction Bank
    Somaliland Civil Service Commission
    Somaliland Development Fund
    Somaliland Quality Control Commission
    Somaliland Roads Development Agency
    Southwest State Of Somalia
  `,
  commercial: `
    Aboosto | Abco Spare Parts & Car Accessories | Active Stationery | Adam Smith International | AL Baraka Hospital
    Al Ihsan Specialist Hospital | Al Rahma Specialty Hospital | AL-HIDIK HARDWARE & CONSTRUCTION CO. LTD | Alam Travel and Logistics Agency | Aleel Real Estate
    Amal Bank | Amal Real Estate and Construction | Amanah Insurance | AMTEL | Armaan Hospital | Asal Microfinance
    At-Con Engineering & Architecture Consultancy PLC | Azhaar Group | B-well Clinic & Wellness | Baano Healthcare Technology
    Baraarug Consulting Firm | Baraawe Group Companies | Baraka Insurance Ltd | Bareeda Tuna Factory | Basiirah Travel Agency
    Blue Light Company | Bosaso International Airport Company | Burao International Hotel | BURN | Caafi Physiotherapy | CAPITAL HOSPITAL
    Central Sky International Trading Co. | Chromepay | Claysom Trading Company | Commercial Nominees Plc | CONSILIENT | Consilient Limited
    Core Consulting Firm | Cpi Agribusiness | Crop Productivity increase | CTG | CTG Global | Committed To Good
    Dahabshiil Electronics | Dahabshiil Group | Dahabshiil Motors | Dahabshil Bank International | DAI | DAI Global | Daldhis Group of companies
    Danab Electric | Dauus Company | Delta Engineering & Consulting Ltd | DESCON ARCHITECTURE ENGINEERING CONSULTANCY
    Development Aid Recruitment Solutions | Development Expertise Lab | Dilek Somalia | Dp World | Dr. JIBRIL MEDICAL CENTER | Drscent Somaliland
    Durdur Water Enterprise | Duudahab Investment Ltd | Duule Hotel | East Africa Bank | Emaad Construction | EMAAR Construction and Real Estate
    Ethio Hargeisa Speciality Center | Fair Construction | Farsight Africa Group | Fozi Pharmaceutical Wholesale | Friends Lounge Restaurant
    Gaalooge Agro Business Enterprise | Global Automotive | Global Fertility Center | GOLIS Real Estate | Golis Telecom Somalia
    Gorgor and Goodir Security (G2S) Group | Haaneed Consulting Ltd | Habeeye | Haji Abdalla General Hospital | Haldoor Multi-Specialty & Teaching Hospital
    Hargeisa Meat Company | Hiil Cafe | HIJRA BANK | Hill Development Inc | Himalaya Logistics Company | Himilo Physiotherapy & Rehab Center
    Holland Dairy | Horn Associates | Horn Ridge Engineering & Consultancy | IFFA HOSPITAL | IJAABO CONSULTANCY | Innovii | Ironhorn Integrated Services
    Jigjiga Central Mall | John Snow, Inc. | KALIL CONSULTING LTD | Kalkaal Maternity Care | Kifah Business Park | KIMS Solar Trading | Kobac Business Company
    Laas Architects | Lifecare Hospital | Maalco Foods Company | Malabsan Construction Company | Meisour Solutions | Merit Advisory Services
    Mogadishu Gastro Hospital | Moumin Pharma & Healthcare | Nafis Counselling and Therapy Center | National Electrical Engineering Company | NineOne Cafe
    No Pain Dental Clinic | NOVA GENERAL MACHINERY INSTALLATION AND MAINTENANCE PLC | Nugaal hotel & restaurant | Oasis Cancer Hospital | Ogal Consulting
    Path Rise Service | Pharo Ventures | Pioneer Diagnostic Center | Prime Care Hospital | Prime Veterinary Solutions | Puntland Petroleum Company
    QAAF PRINTING CO | Raagsan Consulting | RAAS MFI | Raqiis Electronics Mobiles and Computers | Rati Cargo | Recom Corp International | Royal Care Hospital
    Sabar Airlines | Sahal Branding Agency | Sahmiye Limited | Salaam Oil Terminal | SAMAALE TRADING COMPANY | Saytuun Sustainable Investment
    Serene Sarovar Premiere Hargeisa | Shaafi | Shaafici Pharmaceutical And Equipment Company | Shifo Natural Mineral Water Company | Smart Home Builders
    SO! Ltd | Soltelco | Som AgroVet Ltd | Somali Payment Switch | Somalijobs Recruitment Service | Somaliland Beverage Industries - SBI
    Sombader Transport & Logistics | SomFarm Fresh | Sompower | Somproperty Construction & Real Estate | Somtel | Student Medical Clinic | SUUQBAY
    Tawakal Express | TELESOM | Tiriig | Towba Travel Agency | Trailsearch Consulting | Tusmo Hospital | Wadaag Bank | WADAAG Insurance
    Wadani Pharma LLC | WaMax Consulting | Weris Clinic and Pharmacy | Xayaaysiis Online | Xeedho Building Material | ZamZam Bank S.C
  `,
  other: `
    Abaarso Network | Abaarso School Of Science & Technology | Acceptance and Change University | AMOUD UNIVERSITY | Benadir University | Benchmark Academy
    British International College | Burao Academy of Science and Technology | Cambridge International School | Darul Hikmah University | DUGSIGA SALAXLEY
    Jaamacadda Ummadda Soomaaliyeed | Jazeera University | Maandeeq University | Mount Kenya University | NEW HOPE INTERNATIONAL ACADEMY | Qamar Integrated School
    Tima-ade University | Tropical International Islamic School | University Of Burao | University Of Hargeisa | Vision International School | Wadajir Community Boarding School
    African Population and Health Research Center | Heritage Institute for Policy Studies | Horncenter Dialogue | Somali Public Agenda
    Somali Midwifery Association | Somali Real Estate and Construction Association | Somaliland Nursing And Midwifery Association SLNMA | Somaliland Women Lawyers Association
  `,
};

const EMPLOYER_TYPES = new Map<string, EmployerType>();
for (const [type, names] of Object.entries(EMPLOYERS) as Array<[EmployerType, string]>) {
  for (const name of names.split(/[|\n]/)) {
    const key = normalizeEmployerName(name);
    if (!key) continue;
    const existing = EMPLOYER_TYPES.get(key);
    if (existing && existing !== type) throw new Error(`Employer "${name.trim()}" is listed as both ${existing} and ${type}`);
    EMPLOYER_TYPES.set(key, type);
  }
}

/** The reviewed type of an employer, or undefined when it is not listed yet. */
export function classifyEmployer(organization: string | null | undefined): EmployerType | undefined {
  if (!organization) return undefined;
  return EMPLOYER_TYPES.get(normalizeEmployerName(organization))
    // "World Food Programme (WFP)" / "… Association [PAPDA]": drop the acronym.
    ?? EMPLOYER_TYPES.get(normalizeEmployerName(organization.replace(/[([][^()[\]]*[)\]]/g, " ")));
}

import { 
  Term, 
  GlossarySpace, 
  CommunitySuggestion, 
  ZeroResultGap, 
  EditQueueItem, 
  CourtroomHotspot,
  NotificationItem,
  SupportTicket,
  NewsArticle 
} from "../types";

export const INITIAL_GLOSSARIES: GlossarySpace[] = [
  {
    id: "general-terminology",
    domain: "General",
    title: "General & Universal Terminology",
    titleSpa: "Terminología General y Universal",
    termCount: 650,
    lastUpdated: "Today",
    owner: "Master Editorial Board",
    ownerAvatarBg: "bg-secondary/20 text-secondary",
    badge: "General",
    description: "Universal procedural terms, vital statistics, address verification, personal identity, and cross-domain intake standards applicable across all interpreting fields."
  },
  {
    id: "cardiology-essentials",
    domain: "Medical",
    title: "Cardiology Essentials",
    titleSpa: "Cardiología Esencial",
    termCount: 1240,
    lastUpdated: "2 days ago",
    owner: "Dr. Rivera (Owner)",
    ownerAvatarBg: "bg-primary-fixed text-on-primary-fixed",
    badge: "Medical",
    description: "Standard cardiovascular procedures, pathologies, and diagnostic jargon."
  },
  {
    id: "oncology-protocols",
    domain: "Medical",
    title: "Oncology",
    titleSpa: "Oncología",
    termCount: 895,
    lastUpdated: "1 week ago",
    owner: "S. Miller (Owner)",
    ownerAvatarBg: "bg-secondary-container text-on-secondary-container",
    badge: "Medical",
    description: "Cancer staging, chemotherapy regimens, and surgical oncology terminology."
  },
  {
    id: "pediatric-care",
    domain: "Medical",
    title: "Pediatrics",
    titleSpa: "Pediatría",
    termCount: 1450,
    lastUpdated: "Today",
    owner: "C. Garcia (Owner)",
    ownerAvatarBg: "bg-tertiary-fixed text-on-tertiary-fixed",
    badge: "Medical",
    imageUrl: "https://lh3.googleusercontent.com/aida-public/AB6AXuDCXkDP3rreSEGBM3N-5U2c4jVsrI8OshpohEjRgvd45W6_cik_QluSdjzpdWYA3p42VIW88J_BRlF5-ygymRvGLlREJ-Avh5zAx70BBpowPwU6mA5Ip6bD3u0d-K1s3UXvkn83HX2c3OhBZk_6WJ3NH5r999q5hlZjMA_p9QKJBegH0GomMt4v9XPGCBxTGiDQi4wzB5F06ITMjadazWUGfs3hRR39kjeU3QeKqWYnVbjqjKZrlWnW",
    description: "Developmental milestones, pediatric dosages, and anatomical guides."
  },
  {
    id: "neurology-glossary",
    domain: "Medical",
    title: "Neurology",
    titleSpa: "Neurología",
    termCount: 620,
    lastUpdated: "5 days ago",
    owner: "M. Vance (Owner)",
    ownerAvatarBg: "bg-surface-variant text-on-surface-variant",
    badge: "Medical",
    description: "Central nervous system disorders, cranial nerves, and neurosurgery terms."
  },
  {
    id: "wall-street-securities",
    domain: "Financial",
    title: "Wall Street & Securities",
    titleSpa: "Mercado de Valores y Bolsa",
    termCount: 1120,
    lastUpdated: "3 days ago",
    owner: "A. Rothschild (Owner)",
    ownerAvatarBg: "bg-tertiary-fixed text-on-tertiary-fixed",
    badge: "Financial",
    description: "Securities trading, derivatives, portfolio management, and stock market arbitration."
  },
  {
    id: "banking-mortgages",
    domain: "Financial",
    title: "Banking & Mortgages",
    titleSpa: "Banca e Hipotecas",
    termCount: 940,
    lastUpdated: "Yesterday",
    owner: "C. Sterling (Owner)",
    ownerAvatarBg: "bg-primary-fixed text-on-primary-fixed",
    badge: "Financial",
    description: "Mortgage escrow protocols, underwriting guidelines, and consumer credit agreements."
  },
  {
    id: "corporate-finance-tax",
    domain: "Financial",
    title: "Corporate Finance & Tax",
    titleSpa: "Finanzas Corporativas y Fiscalidad",
    termCount: 810,
    lastUpdated: "4 days ago",
    owner: "V. Vance, CPA",
    ownerAvatarBg: "bg-secondary-container text-on-secondary-container",
    badge: "Financial",
    description: "Financial audits, tax disclosures, EBITDA calculations, and cross-border M&A."
  },
  {
    id: "insurance-claims",
    domain: "Insurance",
    title: "Insurance & Claims Terminology",
    titleSpa: "Seguros y Reclamaciones",
    termCount: 960,
    lastUpdated: "Today",
    owner: "M. Sterling (Owner)",
    ownerAvatarBg: "bg-amber-600/20 text-amber-700",
    badge: "Insurance",
    description: "Auto, homeowner, casualty, and health claims, adjuster jargon, deductibles, subrogation, and liability coverages."
  },
  {
    id: "emergency-911-dispatch",
    domain: "Emergency",
    title: "911 & Emergency Dispatch Protocols",
    titleSpa: "Despacho 911 y Protocolos de Emergencia",
    termCount: 780,
    lastUpdated: "Yesterday",
    owner: "Capt. D. Martinez",
    ownerAvatarBg: "bg-red-600/20 text-red-700",
    badge: "Emergency",
    description: "Emergency caller triage, life-support protocols, CPR coaching, fire/rescue codes, and first responder radio commands."
  },
  {
    id: "law-enforcement-corrections",
    domain: "Law Enforcement",
    title: "Police & Corrections / Jail Intake",
    titleSpa: "Policía e Instituciones Penitenciarias",
    termCount: 1150,
    lastUpdated: "2 days ago",
    owner: "Lt. R. Kowalski",
    ownerAvatarBg: "bg-indigo-600/20 text-indigo-700",
    badge: "Law Enforcement",
    description: "Arrest bookings, Miranda warnings, holding cells, inmate classification, jail commissary, contraband, and bail hearings."
  },
  {
    id: "aviation-flight-operations",
    domain: "Aviation",
    title: "Flight & Airport Operations",
    titleSpa: "Operaciones de Vuelos y Aeropuertos",
    termCount: 840,
    lastUpdated: "3 days ago",
    owner: "Capt. J. Lindbergh",
    ownerAvatarBg: "bg-sky-600/20 text-sky-700",
    badge: "Aviation",
    description: "Gate agent procedures, boarding protocols, tarmac delays, TSA checkpoints, baggage claim, and CBP customs inspection."
  },
  {
    id: "federal-court-proceedings",
    domain: "Legal",
    title: "Federal Court Proceedings",
    titleSpa: "Procedimientos Judiciales Federales",
    termCount: 1204,
    lastUpdated: "1 day ago",
    owner: "Hon. E. Rodriguez",
    ownerAvatarBg: "bg-secondary-container text-on-secondary-container",
    badge: "Legal",
    description: "A comprehensive specialized terminology list spanning standard US Federal Court phases, including arraignment, discovery, and trial procedures."
  }
];

export const INITIAL_LEGAL_TERMS: Term[] = [
  {
    id: "t-1",
    domain: "Legal",
    glossaryId: "federal-court-proceedings",
    termEng: "Arraignment / Payment Arrangement",
    termSpa: "Lectura de cargos / Acuerdo de pago",
    altSpa: "Instrucción de cargos (Legal) | Plan de cuotas (Financiero)",
    pos: "N.",
    definition: "Depending on the context, this term denotes either a formal court appearance to read criminal charges (Legal) or a structured agreement for installment payments between a client and an institution (Financial/Social).",
    tags: ["MULTI-CONTEXT", "US FEDERAL", "CRIMINAL PROCEDURE"],
    isFavorite: false,
    isQuickPinned: false,
    contextualDefinitions: [
      {
        domain: "Legal",
        termEng: "Arraignment",
        termSpa: "Lectura de cargos / Instrucción de cargos",
        definition: "The initial formal court appearance where the defendant is read the criminal indictment or complaint and enters a plea (Guilty / Not Guilty / No Contest).",
        contextSentenceEng: "The defendant appeared at his arraignment in federal court accompanied by defense counsel.",
        contextSentenceSpa: "El acusado compareció a su lectura de cargos en el tribunal federal acompañado por su abogado defensor.",
        notes: "Courtroom setting: Presided over by a Magistrate or Judge."
      },
      {
        domain: "Financial",
        termEng: "Payment Arrangement",
        termSpa: "Acuerdo de pago / Plan de pagos estructurado",
        definition: "A legally binding agreement between a debtor and a banking or credit institution outlining specific installment dates and amounts to cure delinquency.",
        contextSentenceEng: "The homeowner established a monthly payment arrangement with the mortgage servicer to prevent foreclosure.",
        contextSentenceSpa: "El propietario estableció un acuerdo de pago mensual con la entidad servidora de la hipoteca para evitar el embargo.",
        notes: "Banking/Mortgage setting: Subject to interest accrual and escrow adjustments."
      },
      {
        domain: "Social",
        termEng: "Institutional Arrangement / Accommodation",
        termSpa: "Acuerdo asistencial / Convenio de apoyo social",
        definition: "A formal agreement or service plan between a citizen and a public agency or social service institution specifying support protocols.",
        contextSentenceEng: "The social care worker negotiated a temporary living arrangement for the affected family.",
        contextSentenceSpa: "El trabajador social negoció un acuerdo de vivienda temporal para la familia afectada.",
        notes: "Social care / Welfare setting: Focused on client stabilization."
      }
    ]
  },
  {
    id: "t-2",
    domain: "Legal",
    glossaryId: "federal-court-proceedings",
    termEng: "Bench Trial",
    termSpa: "Juicio sin jurado",
    altSpa: "Juicio por el juez",
    pos: "N. PHRASE",
    definition: "A trial held before a judge sitting without a jury.",
    culturalNotes: "MEXICANISMO: JUICIO DE AMPARO (Contextual)",
    tags: ["US FEDERAL"],
    isFavorite: false,
    isQuickPinned: false
  },
  {
    id: "t-3",
    domain: "Legal",
    glossaryId: "federal-court-proceedings",
    termEng: "Habeas Corpus",
    termSpa: "Habeas corpus",
    altSpa: "Recurso de amparo (en algunas regiones)",
    pos: "N. (LATIN)",
    definition: "A writ requiring a person under arrest to be brought before a judge or into court.",
    contextSentenceEng: "The defense filed a petition for a writ of habeas corpus.",
    contextSentenceSpa: "La defensa presentó una petición para un recurso de habeas corpus.",
    tags: ["LATIN", "CONSTITUTIONAL"],
    isFavorite: false,
    isQuickPinned: false
  },
  {
    id: "t-4",
    domain: "Legal",
    glossaryId: "federal-court-proceedings",
    termEng: "Plea Bargain",
    termSpa: "Acuerdo declaratorio",
    altSpa: "Arreglo extrajudicial",
    pos: "N. PHRASE",
    definition: "Agreement in a criminal case where defendant agrees to plead guilty to a particular charge.",
    contextSentenceEng: "The defendant accepted a plea bargain to reduce the charges.",
    contextSentenceSpa: "El acusado aceptó un acuerdo declaratorio para reducir los cargos.",
    warning: "CAUTION: FALSE COGNATE AVOIDANCE",
    tags: ["FALSE COGNATE", "CRIMINAL"],
    isFavorite: false,
    isQuickPinned: false
  },
  {
    id: "t-5",
    domain: "Legal",
    glossaryId: "federal-court-proceedings",
    termEng: "Subpoena duces tecum",
    termSpa: "Citación para presentar documentos",
    altSpa: "Subpoena duces tecum",
    pos: "N. (LATIN)",
    definition: "A court order requiring a witness to produce documents or evidentiary items.",
    contextSentenceEng: "The clerk issued a subpoena duces tecum for medical records.",
    contextSentenceSpa: "El secretario emitió una citación para presentar documentos médicos.",
    tags: ["US FEDERAL", "EVIDENCE"],
    isFavorite: false,
    isQuickPinned: false
  }
];

export const INITIAL_MEDICAL_TERMS: Term[] = [
  {
    id: "m-1",
    domain: "Medical",
    glossaryId: "cardiology-essentials",
    termEng: "Arrhythmia",
    termSpa: "Arritmia",
    pos: "noun",
    definition: "A condition in which the heart beats with an irregular or abnormal rhythm.",
    tags: ["CARDIOLOGY", "CLINICAL"],
    isFavorite: false,
    isQuickPinned: false
  },
  {
    id: "m-2",
    domain: "Medical",
    glossaryId: "cardiology-essentials",
    termEng: "Blood Pressure",
    termSpa: "Presión arterial",
    pos: "noun",
    definition: "The pressure of the blood in the circulatory system.",
    tags: ["INTAKE", "COMMON"],
    isFavorite: false,
    isQuickPinned: false
  },
  {
    id: "m-3",
    domain: "Medical",
    glossaryId: "cardiology-essentials",
    termEng: "Triage",
    termSpa: "Triage / Clasificación de urgencias",
    altSpa: "Clasificación de urgencias (Médico) | Priorización de incidencias (Técnico)",
    pos: "noun",
    definition: "The evaluation and sorting of individuals or items based on urgency or severity across clinical, technical, or emergency management domains.",
    tags: ["MULTI-CONTEXT", "EMERGENCY", "CLINICAL"],
    isFavorite: false,
    isQuickPinned: false,
    contextualDefinitions: [
      {
        domain: "Medical",
        termEng: "Clinical Triage",
        termSpa: "Clasificación de urgencias (Triage médico)",
        definition: "The screening process in emergency rooms where nursing staff assign priority codes (Red/Yellow/Green) based on vital signs.",
        contextSentenceEng: "The nurse performed triage immediately upon the patient's arrival in the ER.",
        contextSentenceSpa: "La enfermera realizó el triage inmediatamente a la llegada del paciente a la sala de urgencias."
      },
      {
        domain: "Technical",
        termEng: "Incident Triage",
        termSpa: "Priorización de incidencias / Bug triage",
        definition: "The process in software engineering and IT operations where engineers classify system outage reports by severity level.",
        contextSentenceEng: "The DevOps team conducted an incident triage to isolate the database latency.",
        contextSentenceSpa: "El equipo de DevOps realizó una priorización de incidencias para aislar la latencia de la base de datos."
      },
      {
        domain: "Social",
        termEng: "Disaster Assistance Triage",
        termSpa: "Clasificación de ayuda de emergencia social",
        definition: "Rapid assessment of displaced citizens to allocate immediate food, shelter, and medical relief supplies following a disaster.",
        contextSentenceEng: "Red Cross officers established a triage desk at the evacuation shelter.",
        contextSentenceSpa: "Los oficiales de la Cruz Roja establecieron una mesa de triage en el refugio de evacuación."
      }
    ]
  },
  {
    id: "m-4",
    domain: "Medical",
    glossaryId: "cardiology-essentials",
    termEng: "Numbness",
    termSpa: "Entumecimiento",
    pos: "noun",
    definition: "Loss of sensation or feeling in a part of the body.",
    tags: ["NEUROLOGY", "COMMON"],
    isFavorite: false,
    isQuickPinned: false
  }
];

export const INITIAL_FINANCIAL_TERMS: Term[] = [
  {
    id: "f-1",
    domain: "Financial",
    glossaryId: "wall-street-securities",
    termEng: "Yield Curve",
    termSpa: "Curva de rendimiento",
    altSpa: "Curva de tipos de interés",
    pos: "N. PHRASE",
    definition: "A line plotting interest rates of bonds having equal credit quality but differing maturity dates.",
    contextSentenceEng: "An inverted yield curve has historically signaled an impending economic recession.",
    contextSentenceSpa: "Una curva de rendimiento invertida históricamente ha señalado una recesión económica inminente.",
    tags: ["SECURITIES", "MACROECONOMICS", "FINANCIAL"],
    isFavorite: false,
    isQuickPinned: false
  },
  {
    id: "f-2",
    domain: "Financial",
    glossaryId: "banking-mortgages",
    termEng: "Escrow Account",
    termSpa: "Cuenta de depósito en garantía",
    altSpa: "Cuenta en plica (Legal) | Depósito de garantía hipotecaria (Bancario)",
    pos: "N. PHRASE",
    definition: "A financial or legal arrangement where a neutral third party holds money, deeds, or instruments until specified contractual conditions are satisfied.",
    contextSentenceEng: "The mortgage servicer holds property tax funds in an escrow account.",
    contextSentenceSpa: "La entidad servidora hipotecaria mantiene los fondos para impuestos en una cuenta de depósito en garantía.",
    culturalNotes: "FALSE COGNATE AVOIDANCE: Avoid translating 'Escrow' literally as 'Escritura' (Deed).",
    warning: "CAUTION: DO NOT CONFUSE WITH DEED (ESCRITURA)",
    tags: ["MULTI-CONTEXT", "MORTGAGE", "BANKING", "FIDUCIARY"],
    isFavorite: false,
    isQuickPinned: false,
    contextualDefinitions: [
      {
        domain: "Financial",
        termEng: "Mortgage Escrow Account",
        termSpa: "Cuenta de depósito en garantía hipotecaria",
        definition: "An account managed by a mortgage lender to pay property taxes and homeowner insurance on behalf of the borrower.",
        contextSentenceEng: "Your monthly mortgage payment includes $350 allocated to the escrow account for real estate taxes.",
        contextSentenceSpa: "Su pago hipotecario mensual incluye $350 destinados a la cuenta de depósito en garantía para impuestos sobre bienes raíces."
      },
      {
        domain: "Legal",
        termEng: "Escrow Agreement / In Plica",
        termSpa: "Contrato de plica / Depósito en pliego condicionado",
        definition: "A legal contract under which deeds, bonds, or title instruments are delivered to a third party to hold until condition performance.",
        contextSentenceEng: "The corporate acquisition funds were placed in escrow pending regulatory clearance.",
        contextSentenceSpa: "Los fondos de adquisición corporativa se depositaron en plica a la espera de la autorización regulatoria."
      }
    ]
  },
  {
    id: "f-3",
    domain: "Financial",
    glossaryId: "corporate-finance-tax",
    termEng: "Underwriting",
    termSpa: "Evaluación de riesgo crediticio / Suscripción",
    altSpa: "Suscripción de seguros (Médico) | Suscripción de valores (Bolsa)",
    pos: "N. / VERB",
    definition: "The systematic assessment of risk by financial institutions, insurance carriers, or investment banks to guarantee financial contracts.",
    tags: ["MULTI-CONTEXT", "BANKING", "CREDIT"],
    isFavorite: false,
    isQuickPinned: false,
    contextualDefinitions: [
      {
        domain: "Financial",
        termEng: "Mortgage Underwriting",
        termSpa: "Evaluación de riesgo crediticio hipotecario",
        definition: "The analysis of a loan applicant's credit score, pay stubs, and debt-to-income ratio prior to loan approval.",
        contextSentenceEng: "The underwriter requested two years of W-2 forms before approving the mortgage.",
        contextSentenceSpa: "El evaluador de riesgo crediticio solicitó dos años de formularios W-2 antes de aprobar la hipoteca."
      },
      {
        domain: "Medical",
        termEng: "Medical Insurance Underwriting",
        termSpa: "Suscripción médica de pólizas de salud",
        definition: "The evaluation of pre-existing conditions and medical records by an insurer to determine health coverage premiums.",
        contextSentenceEng: "Medical underwriting was required prior to issuing the term life policy.",
        contextSentenceSpa: "Se requirió una suscripción médica previa antes de emitir la póliza de vida a término."
      }
    ]
  },
  {
    id: "f-4",
    domain: "Financial",
    glossaryId: "corporate-finance-tax",
    termEng: "EBITDA",
    termSpa: "EBITDA (Beneficio antes de intereses, impuestos, depreciaciones y amortizaciones)",
    pos: "ACRONYM",
    definition: "An alternate measure of profitability to net income, removing financing costs and non-cash expenses.",
    tags: ["ACCOUNTING", "VALUATION"],
    isFavorite: false,
    isQuickPinned: false
  }
];

export const INITIAL_SOCIAL_TERMS: Term[] = [
  {
    id: "s-1",
    domain: "Social",
    glossaryId: "social-services",
    termEng: "Child Protective Services (CPS)",
    termSpa: "Servicios de Protección Infantil (CPS)",
    altSpa: "Procuraduría de Protección a la Infancia",
    pos: "N. PHRASE",
    definition: "Government agency responsible for investigating reports of child abuse, neglect, or endangerment.",
    contextSentenceEng: "The social worker submitted a case report to Child Protective Services.",
    contextSentenceSpa: "El trabajador social presentó un informe de caso a los Servicios de Protección Infantil.",
    tags: ["SOCIAL WORK", "FAMILY LAW", "PUBLIC ASSISTANCE"],
    isFavorite: false,
    isQuickPinned: false
  },
  {
    id: "s-2",
    domain: "Social",
    glossaryId: "social-services",
    termEng: "Food Stamps / SNAP / EBT",
    termSpa: "Programa de Asistencia Nutricional Suplementaria (SNAP)",
    altSpa: "Cupones de alimentos / Tarjeta EBT",
    pos: "N. PHRASE",
    definition: "Federal public assistance program providing nutrition benefits to low-income families.",
    contextSentenceEng: "She filed an application for SNAP food assistance at the welfare department.",
    contextSentenceSpa: "Presentó una solicitud para la asistencia nutricional SNAP en el departamento de asistencia social.",
    tags: ["PUBLIC BENEFITS", "WELFARE"],
    isFavorite: false,
    isQuickPinned: false
  },
  {
    id: "s-3",
    domain: "Social",
    glossaryId: "social-services",
    termEng: "Foster Care",
    termSpa: "Cuidado temporal / Crianza temporal",
    altSpa: "Hogar de acogida",
    pos: "N. PHRASE",
    definition: "A system in which a minor has been placed into a ward, group home, or private home of a state-certified caregiver.",
    contextSentenceEng: "The court ordered the children to be placed in foster care temporarily.",
    contextSentenceSpa: "El tribunal ordenó que los niños fueran colocados temporalmente en un hogar de acogida.",
    tags: ["FAMILY LAW", "SOCIAL SERVICES"],
    isFavorite: false,
    isQuickPinned: false
  },
  {
    id: "s-4",
    domain: "Social",
    glossaryId: "social-services",
    termEng: "Temporary Housing / Shelter",
    termSpa: "Albergue temporal / Refugio nocturno",
    altSpa: "Vivienda de transición",
    pos: "N. PHRASE",
    definition: "Emergency housing facilities provided to unhoused individuals or displaced disaster victims.",
    contextSentenceEng: "The caseworker arranged temporary shelter placement for the family.",
    contextSentenceSpa: "El trabajador social gestionó la reubicación en un albergue temporal para la familia.",
    tags: ["HOUSING", "EMERGENCY"],
    isFavorite: false,
    isQuickPinned: false
  }
];

export const INITIAL_GENERAL_TERMS: Term[] = [
  {
    id: "g-1",
    domain: "General",
    glossaryId: "general-terminology",
    termEng: "Address / Physical & Mailing Address",
    termSpa: "Dirección / Domicilio (físico y postal)",
    altSpa: "Lugar de residencia habitual",
    pos: "N.",
    definition: "The exact numerical and street location where an individual, business, or party resides, receives correspondence, or operates across all legal, clinical, financial, or social proceedings.",
    contextSentenceEng: "Please state your full current residential address for the official record.",
    contextSentenceSpa: "Por favor declare su dirección residencial actual completa para el expediente oficial.",
    tags: ["UNIVERSAL", "GENERAL", "IDENTIFICATION"],
    isFavorite: false,
    isQuickPinned: false
  },
  {
    id: "g-2",
    domain: "General",
    glossaryId: "general-terminology",
    termEng: "Full Legal Name",
    termSpa: "Nombre legal completo / Nombre y apellidos",
    altSpa: "Nombre completo de pila y apellidos",
    pos: "N. PHRASE",
    definition: "An individual's complete first name, middle name(s), and paternal/maternal surnames as registered on government vital records.",
    contextSentenceEng: "The interpreter verified the witness's full legal name against the identity document.",
    contextSentenceSpa: "El intérprete verificó el nombre legal completo del testigo contra el documento de identidad.",
    tags: ["GENERAL", "IDENTITY"],
    isFavorite: false,
    isQuickPinned: false
  },
  {
    id: "g-3",
    domain: "General",
    glossaryId: "general-terminology",
    termEng: "Identification Number / ID Card",
    termSpa: "Número de identificación / Cédula / Documento de identidad",
    altSpa: "Número de documento oficial",
    pos: "N. PHRASE",
    definition: "The unique alphanumerical sequence issued by government authorities on passports, driver licenses, or national identity cards.",
    contextSentenceEng: "Provide your government identification number to confirm intake eligibility.",
    contextSentenceSpa: "Proporcione su número de identificación oficial para confirmar la elegibilidad de ingreso.",
    tags: ["GENERAL", "REGISTRATION"],
    isFavorite: false,
    isQuickPinned: false
  },
  {
    id: "g-4",
    domain: "General",
    glossaryId: "general-terminology",
    termEng: "Date of Birth (DOB)",
    termSpa: "Fecha de nacimiento",
    altSpa: "Día, mes y año de nacimiento",
    pos: "N. PHRASE",
    definition: "The day, month, and year on which a person was born, used as a primary biometric authentication anchor in all public and private institutions.",
    contextSentenceEng: "State your date of birth starting with the month, day, and year.",
    contextSentenceSpa: "Indique su fecha de nacimiento comenzando por el mes, día y año.",
    tags: ["GENERAL", "INTAKE"],
    isFavorite: false,
    isQuickPinned: false
  },
  {
    id: "g-5",
    domain: "General",
    glossaryId: "general-terminology",
    termEng: "Next of Kin / Emergency Contact",
    termSpa: "Pariente más cercano / Contacto en caso de emergencia",
    altSpa: "Familiar directo de contacto",
    pos: "N. PHRASE",
    definition: "An individual's closest living relative or designated emergency liaison person to be contacted during critical incidents.",
    contextSentenceEng: "Please designate a next of kin to receive administrative or medical updates.",
    contextSentenceSpa: "Por favor designe a su pariente más cercano para recibir avisos administrativos o médicos.",
    tags: ["GENERAL", "SOCIAL", "EMERGENCY"],
    isFavorite: false,
    isQuickPinned: false
  },
  {
    id: "g-6",
    domain: "General",
    glossaryId: "general-terminology",
    termEng: "Signature / Handwritten or Electronic Signature",
    termSpa: "Firma / Rúbrica (manuscrita o digital)",
    altSpa: "Firma autógrafa",
    pos: "N.",
    definition: "A handwritten rendering or certified digital cryptographic authorization attesting consent or verification on official instruments.",
    contextSentenceEng: "Your signature on this form confirms you have understood the interpreter's rendering.",
    contextSentenceSpa: "Su firma en este formulario certifica que ha comprendido la interpretación brindada.",
    tags: ["GENERAL", "LEGAL INSTRUMENTS"],
    isFavorite: false,
    isQuickPinned: false
  }
];

export const INITIAL_INSURANCE_TERMS: Term[] = [
  {
    id: "ins-1",
    domain: "Insurance",
    glossaryId: "insurance-claims",
    termEng: "Claims Adjuster / Loss Adjuster",
    termSpa: "Ajustador de reclamos / Perito tasador de siniestros",
    altSpa: "Liquidador de siniestros (Cono Sur) | Tasador de seguros",
    pos: "N. PHRASE",
    definition: "A licensed professional who investigates insurance claims, inspects property or vehicle damage, reviews medical records, and determines the insurer's legal liability and payout amount.",
    contextSentenceEng: "The claims adjuster visited the repair shop to inspect the frame damage on the vehicle.",
    contextSentenceSpa: "El ajustador de reclamos visitó el taller de reparación para inspeccionar el daño en el chasis del vehículo.",
    culturalNotes: "CRITICAL: In many Latin American countries (Chile, Argentina, Colombia), 'Ajustador' is known as 'Liquidador de Siniestros' or 'Perito Tasador'.",
    warning: "CAUTION: DO NOT CONFUSE WITH APPRAISER (AVALÚO INMOBILIARIO)",
    tags: ["CLAIMS", "AUTO", "PROPERTY", "INSURANCE"],
    isFavorite: false,
    isQuickPinned: false
  },
  {
    id: "ins-2",
    domain: "Insurance",
    glossaryId: "insurance-claims",
    termEng: "Deductible",
    termSpa: "Deducible / Franquicia",
    altSpa: "Franquicia de seguro (España)",
    pos: "N.",
    definition: "The specified amount of money that the policyholder must pay out of pocket before the insurance company pays any expenses for a covered claim.",
    contextSentenceEng: "Your comprehensive auto policy has a five hundred dollar deductible for glass replacement.",
    contextSentenceSpa: "Su póliza de auto a todo riesgo tiene un deducible de quinientos dólares para el reemplazo del parabrisas.",
    tags: ["CLAIMS", "POLICY", "FINANCIAL"],
    isFavorite: false,
    isQuickPinned: false
  },
  {
    id: "ins-3",
    domain: "Insurance",
    glossaryId: "insurance-claims",
    termEng: "Subrogation",
    termSpa: "Subrogación de derechos de cobro",
    altSpa: "Acción de subrogación",
    pos: "N.",
    definition: "The legal right held by an insurance company to pursue a third party that caused an insurance loss to recover the amount paid to the insured.",
    contextSentenceEng: "Our subrogation department will pursue the at-fault driver's carrier for reimbursement of your deductible.",
    contextSentenceSpa: "Nuestro departamento de subrogación exigirá a la aseguradora del conductor culpable el reembolso de su deducible.",
    tags: ["LEGAL", "INSURANCE", "CLAIMS"],
    isFavorite: false,
    isQuickPinned: false
  },
  {
    id: "ins-4",
    domain: "Insurance",
    glossaryId: "insurance-claims",
    termEng: "Premium",
    termSpa: "Prima de la póliza / Cuota del seguro",
    altSpa: "Costo periódico de cobertura",
    pos: "N.",
    definition: "The specified amount charged by an insurer to maintain active insurance coverage over a designated policy term.",
    contextSentenceEng: "Your monthly insurance premium will increase if you add collision coverage.",
    contextSentenceSpa: "La prima mensual de su seguro aumentará si agrega cobertura por colisión.",
    culturalNotes: "FALSE COGNATE AVOIDANCE: 'Premium' does not mean 'prima' (female cousin) or 'premio' (prize).",
    warning: "CAUTION: FALSE COGNATE (NOT 'PREMIO' OR 'COUSIN')",
    tags: ["POLICY", "PAYMENTS"],
    isFavorite: false,
    isQuickPinned: false
  },
  {
    id: "ins-5",
    domain: "Insurance",
    glossaryId: "insurance-claims",
    termEng: "Out-of-Pocket Maximum",
    termSpa: "Desembolso máximo de bolsillo / Límite de gastos de su bolsillo",
    altSpa: "Gasto máximo anual del asegurado",
    pos: "N. PHRASE",
    definition: "The most a policyholder has to pay for covered services in a plan year, after which the health plan pays 100% of the allowed amount.",
    contextSentenceEng: "Once you meet your $4,000 out-of-pocket maximum, surgery costs are covered at one hundred percent.",
    contextSentenceSpa: "Una vez que alcance su desembolso máximo de bolsillo de $4,000, los costos quirúrgicos estarán cubiertos al cien por ciento.",
    tags: ["HEALTH", "CLAIMS", "BENEFITS"],
    isFavorite: false,
    isQuickPinned: false
  },
  {
    id: "ins-6",
    domain: "Insurance",
    glossaryId: "insurance-claims",
    termEng: "Comprehensive & Collision Coverage",
    termSpa: "Cobertura a todo riesgo y por colisión / Cobertura integral y choque",
    altSpa: "Cobertura amplia",
    pos: "N. PHRASE",
    definition: "Collision covers damage to your car from an accident with another vehicle or object; Comprehensive covers damage from incidents beyond your control (theft, vandalism, hail, fire, animal strike).",
    contextSentenceEng: "Because the vehicle is financed, the lienholder mandates both collision and comprehensive coverage.",
    contextSentenceSpa: "Dado que el vehículo está financiado, la entidad acreedora exige cobertura tanto por colisión como a todo riesgo.",
    tags: ["AUTO", "COVERAGE"],
    isFavorite: false,
    isQuickPinned: false
  },
  {
    id: "ins-7",
    domain: "Insurance",
    glossaryId: "insurance-claims",
    termEng: "Bodily Injury Liability",
    termSpa: "Responsabilidad civil por lesiones corporales",
    altSpa: "Responsabilidad por daños a terceros",
    pos: "N. PHRASE",
    definition: "The part of an auto liability insurance policy that pays medical, rehabilitation, and legal expenses for individuals injured in an accident where the insured is legally at fault.",
    contextSentenceEng: "State law requires minimum bodily injury liability limits of $25,000 per person and $50,000 per accident.",
    contextSentenceSpa: "La ley estatal exige límites mínimos de responsabilidad civil por lesiones corporales de $25,000 por persona y $50,000 por accidente.",
    tags: ["AUTO", "LIABILITY", "LEGAL"],
    isFavorite: false,
    isQuickPinned: false
  },
  {
    id: "ins-8",
    domain: "Insurance",
    glossaryId: "insurance-claims",
    termEng: "Loss of Use / Rental Reimbursement",
    termSpa: "Pérdida de uso / Reembolso de auto de alquiler",
    altSpa: "Indemnización por privación de uso",
    pos: "N. PHRASE",
    definition: "An insurance provision that covers the reasonable cost of a rental vehicle or alternative transportation while the insured vehicle is inoperable due to a covered loss.",
    contextSentenceEng: "The policy includes loss of use coverage up to thirty dollars per day for thirty days.",
    contextSentenceSpa: "La póliza incluye cobertura por pérdida de uso de hasta treinta dólares diarios durante treinta días.",
    tags: ["AUTO", "CLAIMS"],
    isFavorite: false,
    isQuickPinned: false
  },
  {
    id: "ins-9",
    domain: "Insurance",
    glossaryId: "insurance-claims",
    termEng: "Total Loss / Totaled Vehicle",
    termSpa: "Pérdida total / Vehículo declarado en pérdida total",
    altSpa: "Siniestro total",
    pos: "N. PHRASE",
    definition: "A determination made when the repair cost of a damaged vehicle plus its salvage value exceeds the vehicle's actual cash value (ACV) under state threshold formulas.",
    contextSentenceEng: "Because the airbag deployment bent the unibody frame, the appraiser declared the car a total loss.",
    contextSentenceSpa: "Debido a que la activación del airbag dobló el chasis monocasco, el tasador declaró el vehículo en pérdida total.",
    tags: ["AUTO", "CLAIMS", "SALVAGE"],
    isFavorite: false,
    isQuickPinned: false
  }
];

export const INITIAL_EMERGENCY_TERMS: Term[] = [
  {
    id: "emg-1",
    domain: "Emergency",
    glossaryId: "emergency-911-dispatch",
    termEng: "911 Dispatcher / Public Safety Telecommunicator",
    termSpa: "Despachador del 911 / Operador de telecomunicaciones de seguridad pública",
    altSpa: "Operador de emergencias",
    pos: "N. PHRASE",
    definition: "Emergency first responder who answers 911 calls, interrogates callers under high-stress protocols, prioritizes incidents, and dispatches police, fire, or EMS units.",
    contextSentenceEng: "The 911 dispatcher instructed the caller to remain on the line while paramedics were en route.",
    contextSentenceSpa: "El despachador del 911 le indicó a la persona que llamaba que permaneciera en la línea mientras los paramédicos iban en camino.",
    tags: ["911", "DISPATCH", "FIRST RESPONDERS"],
    isFavorite: false,
    isQuickPinned: false
  },
  {
    id: "emg-2",
    domain: "Emergency",
    glossaryId: "emergency-911-dispatch",
    termEng: "Chest Compressions / CPR Instructions",
    termSpa: "Compresiones torácicas / Instrucciones de RCP",
    altSpa: "Masaje cardíaco externo",
    pos: "N. PHRASE",
    definition: "Rhythmic external pushing on the center of a victim's chest at 100-120 beats per minute to pump oxygenated blood to the brain during cardiac arrest.",
    contextSentenceEng: "Place the heel of your hand in the center of their chest and pump hard and fast: 1, 2, 3, 4.",
    contextSentenceSpa: "Coloque el talón de la mano en el centro del pecho y presione fuerte y rápido: 1, 2, 3, 4.",
    tags: ["LIFE SAFETY", "CARDIAC", "911"],
    isFavorite: false,
    isQuickPinned: false
  },
  {
    id: "emg-3",
    domain: "Emergency",
    glossaryId: "emergency-911-dispatch",
    termEng: "Cross Streets / Nearest Intersection",
    termSpa: "Calles transversales / Intersección o cruce más cercano",
    altSpa: "Calles de referencia",
    pos: "N. PHRASE",
    definition: "The intersecting street names adjacent to an incident location, crucial for emergency vehicle GPS routing and staging.",
    contextSentenceEng: "What is your exact address, and what are the nearest cross streets?",
    contextSentenceSpa: "¿Cuál es su dirección exacta y cuáles son las calles transversales o el cruce más cercano?",
    tags: ["LOCATION", "911", "DISPATCH"],
    isFavorite: false,
    isQuickPinned: false
  },
  {
    id: "emg-4",
    domain: "Emergency",
    glossaryId: "emergency-911-dispatch",
    termEng: "Scene Safety",
    termSpa: "Seguridad del lugar / Seguridad de la escena",
    altSpa: "Evaluación de entorno seguro",
    pos: "N. PHRASE",
    definition: "The mandatory operational assessment by dispatchers and responders to confirm no active threats (weapons, live electrical wires, hazardous chemicals, structural collapse) endanger responders or victims.",
    contextSentenceEng: "For your safety, do not enter the building until police secure the scene.",
    contextSentenceSpa: "Por su seguridad, no ingrese al edificio hasta que la policía asegure el lugar de los hechos.",
    tags: ["SAFETY", "PROTOCOLS", "911"],
    isFavorite: false,
    isQuickPinned: false
  },
  {
    id: "emg-5",
    domain: "Emergency",
    glossaryId: "emergency-911-dispatch",
    termEng: "Heimlich Maneuver / Abdominal Thrusts",
    termSpa: "Maniobra de Heimlich / Compresiones abdominales para atragantamiento",
    altSpa: "Desobstrucción de la vía aérea",
    pos: "N. PHRASE",
    definition: "An emergency first-aid procedure used to treat upper airway obstructions by foreign objects in conscious choking victims.",
    contextSentenceEng: "Stand behind the person, wrap your arms around their waist, make a fist, and perform quick upward abdominal thrusts.",
    contextSentenceSpa: "Colóquese detrás de la persona, rodee su cintura con los brazos, forme un puño y realice compresiones abdominales rápidas hacia arriba.",
    tags: ["FIRST AID", "CHOKING", "911"],
    isFavorite: false,
    isQuickPinned: false
  },
  {
    id: "emg-6",
    domain: "Emergency",
    glossaryId: "emergency-911-dispatch",
    termEng: "Naloxone / Narcan Nasal Spray",
    termSpa: "Naloxona / Atomizador nasal Narcan",
    altSpa: "Antagonista opioide de rescate",
    pos: "N. PHRASE",
    definition: "A fast-acting opioid antagonist medication administered into the nostrils to rapidly reverse life-threatening respiratory depression caused by fentanyl or heroin overdose.",
    contextSentenceEng: "Insert the Narcan nozzle into one nostril and press the plunger firmly to administer the dose.",
    contextSentenceSpa: "Introduzca la boquilla de Narcan en una fosa nasal y presione el émbolo con firmeza para administrar la dosis.",
    tags: ["OVERDOSE", "TOXICOLOGY", "911"],
    isFavorite: false,
    isQuickPinned: false
  },
  {
    id: "emg-7",
    domain: "Emergency",
    glossaryId: "emergency-911-dispatch",
    termEng: "Automated External Defibrillator (AED)",
    termSpa: "Desfibrilador externo automático (DEA)",
    altSpa: "Desfibrilador portátil",
    pos: "N. PHRASE",
    definition: "A portable electronic device that automatically diagnoses life-threatening cardiac arrhythmias (ventricular fibrillation) and delivers therapeutic electrical shocks.",
    contextSentenceEng: "Send someone to grab the nearest AED while you continue CPR.",
    contextSentenceSpa: "Envíe a alguien a buscar el DEA más cercano mientras usted continúa con la RCP.",
    tags: ["EQUIPMENT", "CARDIAC", "EMS"],
    isFavorite: false,
    isQuickPinned: false
  },
  {
    id: "emg-8",
    domain: "Emergency",
    glossaryId: "emergency-911-dispatch",
    termEng: "Unresponsive / Level of Consciousness",
    termSpa: "No responde / Estado de consciencia (Inconsciente)",
    altSpa: "Persona sin respuesta a estímulos",
    pos: "N. / ADJ.",
    definition: "A medical state where a victim does not open their eyes, speak, or react to verbal commands or physical touch.",
    contextSentenceEng: "The caller stated that the victim is completely unresponsive and breathing very shallowly.",
    contextSentenceSpa: "La persona que llamó indicó que la víctima no responde en absoluto y tiene una respiración muy superficial.",
    tags: ["TRIAGE", "911", "CLINICAL"],
    isFavorite: false,
    isQuickPinned: false
  }
];

export const INITIAL_LAW_ENFORCEMENT_TERMS: Term[] = [
  {
    id: "le-1",
    domain: "Law Enforcement",
    glossaryId: "law-enforcement-corrections",
    termEng: "Booking / Jail Intake",
    termSpa: "Fichaje policial / Ingreso penitenciario",
    altSpa: "Registro y procesamiento de arresto",
    pos: "N. PHRASE",
    definition: "The administrative and biometric procedure following an arrest during which an arrestee's mugshot, fingerprints, medical intake, and personal property inventory are documented.",
    contextSentenceEng: "After the arrest, the suspect was transported to the central jail for booking and fingerprinting.",
    contextSentenceSpa: "Tras el arresto, el sospechoso fue trasladado a la cárcel central para el fichaje policial y la toma de huellas dactilares.",
    culturalNotes: "CRITICAL: 'Booking' is often called 'Fichaje' or 'Registro de Ingreso'. It is not 'reservación'.",
    warning: "CAUTION: DO NOT TRANSLATE AS 'RESERVACIÓN'",
    tags: ["POLICE", "JAIL", "INTAKE"],
    isFavorite: false,
    isQuickPinned: false
  },
  {
    id: "le-2",
    domain: "Law Enforcement",
    glossaryId: "law-enforcement-corrections",
    termEng: "Miranda Rights / Miranda Warning",
    termSpa: "Derechos Miranda / Advertencia de Miranda",
    altSpa: "Lectura de derechos constitucionales del detenido",
    pos: "N. PHRASE",
    definition: "The constitutional advisement required prior to custodial interrogation informing an arrestee of their right to remain silent and right to legal counsel.",
    contextSentenceEng: "You have the right to remain silent; anything you say can and will be used against you in a court of law.",
    contextSentenceSpa: "Tiene derecho a guardar silencio; todo lo que diga puede ser usado y será usado en su contra en un tribunal de justicia.",
    tags: ["CONSTITUTIONAL", "MIRANDA", "POLICE"],
    isFavorite: false,
    isQuickPinned: false
  },
  {
    id: "le-3",
    domain: "Law Enforcement",
    glossaryId: "law-enforcement-corrections",
    termEng: "Holding Cell / Intake Bullpen",
    termSpa: "Celda de detención preventiva / Celda de espera temporal",
    altSpa: "Calabozo de detención",
    pos: "N. PHRASE",
    definition: "A secure holding room inside a police precinct or jail where arrestees are held temporarily before initial appearance, classification, or bail posting.",
    contextSentenceEng: "The arrestee remained in the holding cell awaiting the morning magistrate calendar.",
    contextSentenceSpa: "El detenido permaneció en la celda de detención preventiva a la espera del calendario matutino del juez de instrucción.",
    tags: ["JAIL", "CUSTODY"],
    isFavorite: false,
    isQuickPinned: false
  },
  {
    id: "le-4",
    domain: "Law Enforcement",
    glossaryId: "law-enforcement-corrections",
    termEng: "Commissary / Inmate Trust Account",
    termSpa: "Comisaría de la cárcel / Tienda penitenciaria / Cuenta de depósito del recluso",
    altSpa: "Cantina de la prisión",
    pos: "N. PHRASE",
    definition: "An institutional store within a correctional facility where inmates can purchase approved hygiene products, stationery, food, and phone cards using funds deposited into their trust accounts.",
    contextSentenceEng: "Family members can deposit money into the inmate's commissary account through the automated kiosk.",
    contextSentenceSpa: "Los familiares pueden depositar dinero en la cuenta de comisaría del recluso a través del quiosco automatizado.",
    tags: ["CORRECTIONS", "FINANCIAL", "INMATE SERVICES"],
    isFavorite: false,
    isQuickPinned: false
  },
  {
    id: "le-5",
    domain: "Law Enforcement",
    glossaryId: "law-enforcement-corrections",
    termEng: "Contraband",
    termSpa: "Contrabando / Artículos no autorizados o prohibidos",
    altSpa: "Efectos prohibidos en prisión",
    pos: "N.",
    definition: "Any unauthorized item introduced, possessed, or trafficked within a correctional institution, including illicit narcotics, shanks/weapons, prepaid SIM cards, and unauthorized cash.",
    contextSentenceEng: "Correctional officers discovered hidden contraband inside the laundry cart.",
    contextSentenceSpa: "Los oficiales correccionales descubrieron artículos de contrabando ocultos dentro del carro de lavandería.",
    tags: ["SECURITY", "CORRECTIONS"],
    isFavorite: false,
    isQuickPinned: false
  },
  {
    id: "le-6",
    domain: "Law Enforcement",
    glossaryId: "law-enforcement-corrections",
    termEng: "Strip Search vs Pat-Down Search",
    termSpa: "Registro corporal minucioso (al desnudo) vs Cacheo o palpación superficial",
    altSpa: "Inspección corporal completa",
    pos: "N. PHRASE",
    definition: "A pat-down involves feeling outer clothing for weapons (Terry stop); a strip search involves removing all clothing for visual inspection of body cavities for concealed contraband upon jail intake.",
    contextSentenceEng: "Facility regulations require a mandatory visual strip search for all inmates returning from outside work detail.",
    contextSentenceSpa: "El reglamento de la institución exige un registro corporal minucioso obligatorio para todos los internos que regresan de cuadrillas de trabajo exterior.",
    tags: ["PROCEDURE", "CORRECTIONS", "POLICE"],
    isFavorite: false,
    isQuickPinned: false
  },
  {
    id: "le-7",
    domain: "Law Enforcement",
    glossaryId: "law-enforcement-corrections",
    termEng: "Probable Cause",
    termSpa: "Causa probable / Motivo fundado",
    altSpa: "Indicios racionales suficientes",
    pos: "N. PHRASE",
    definition: "The reasonable standard supported by articulable facts and circumstances leading a law enforcement officer to believe a crime has occurred or evidence will be found.",
    contextSentenceEng: "The officer established probable cause to search the vehicle after observing drug paraphernalia in plain view.",
    contextSentenceSpa: "El oficial estableció causa probable para registrar el vehículo tras observar parafernalia de drogas a simple vista.",
    tags: ["LEGAL", "POLICE", "CONSTITUTIONAL"],
    isFavorite: false,
    isQuickPinned: false
  },
  {
    id: "le-8",
    domain: "Law Enforcement",
    glossaryId: "law-enforcement-corrections",
    termEng: "Field Sobriety Test (FST)",
    termSpa: "Prueba de sobriedad en el campo / Evaluación de sobriedad en carretera",
    altSpa: "Examen psicomotor de alcoholemia",
    pos: "N. PHRASE",
    definition: "A battery of standardized psychomotor tests (Horizontal Gaze Nystagmus, Walk-and-Turn, One-Leg Stand) administered roadside to evaluate alcohol or drug impairment.",
    contextSentenceEng: "The driver failed the walk-and-turn field sobriety test and was taken into custody for driving under the influence.",
    contextSentenceSpa: "El conductor no superó la prueba de sobriedad en carretera de caminar y girar y fue detenido por conducir bajo los efectos de sustancias.",
    tags: ["DUI", "TRAFFIC", "POLICE"],
    isFavorite: false,
    isQuickPinned: false
  }
];

export const INITIAL_AVIATION_TERMS: Term[] = [
  {
    id: "av-1",
    domain: "Aviation",
    glossaryId: "aviation-flight-operations",
    termEng: "Boarding Pass",
    termSpa: "Tarjeta de embarque / Pase de abordar",
    altSpa: "Pase de abordaje",
    pos: "N. PHRASE",
    definition: "The official document or digital QR code issued by an airline giving a passenger permission to pass through airport security checkpoints and board a specific flight.",
    contextSentenceEng: "Please have your government photo ID and boarding pass ready for the TSA officer.",
    contextSentenceSpa: "Por favor tenga listos su documento de identidad oficial con fotografía y su tarjeta de embarque para el oficial de la TSA.",
    tags: ["AIRPORT", "PASSENGER", "SECURITY"],
    isFavorite: false,
    isQuickPinned: false
  },
  {
    id: "av-2",
    domain: "Aviation",
    glossaryId: "aviation-flight-operations",
    termEng: "Gate Agent",
    termSpa: "Agente de puerta de embarque / Agente de sala",
    altSpa: "Personal de tierra en puerta",
    pos: "N. PHRASE",
    definition: "The airline customer service representative stationed at the airport gate responsible for managing passenger boarding, seat reassignments, standby clearances, and baggage gate-checks.",
    contextSentenceEng: "The gate agent announced that boarding group 3 may now proceed down the jet bridge.",
    contextSentenceSpa: "El agente de puerta de embarque anunció que el grupo de abordaje 3 ya puede ingresar por la pasarela de embarque.",
    tags: ["AIRLINE", "BOARDING"],
    isFavorite: false,
    isQuickPinned: false
  },
  {
    id: "av-3",
    domain: "Aviation",
    glossaryId: "aviation-flight-operations",
    termEng: "Layover / Connecting Flight",
    termSpa: "Escala / Vuelo de conexión",
    altSpa: "Conexión intermedia",
    pos: "N. PHRASE",
    definition: "A planned transit stop between flight legs where passengers must deplane and wait in the transit airport before boarding a connecting aircraft.",
    contextSentenceEng: "We have a two-hour layover in Atlanta before our final connection to Madrid.",
    contextSentenceSpa: "Tenemos una escala de dos horas en Atlanta antes de nuestra conexión final hacia Madrid.",
    tags: ["ITINERARY", "TRAVEL"],
    isFavorite: false,
    isQuickPinned: false
  },
  {
    id: "av-4",
    domain: "Aviation",
    glossaryId: "aviation-flight-operations",
    termEng: "Baggage Claim / Carousel",
    termSpa: "Reclamo de equipaje / Banda o carrusel de entrega de equipaje",
    altSpa: "Recogida de equipajes",
    pos: "N. PHRASE",
    definition: "The designated arrivals area in an airport terminal where motorized conveyor carousels deliver checked passenger luggage from the aircraft cargo hold.",
    contextSentenceEng: "Proceed down the escalator to baggage claim carousel number 4 to collect your checked suitcases.",
    contextSentenceSpa: "Baje por las escaleras mecánicas hacia la banda de reclamo de equipaje número 4 para recoger sus maletas registradas.",
    tags: ["TERMINAL", "LUGGAGE"],
    isFavorite: false,
    isQuickPinned: false
  },
  {
    id: "av-5",
    domain: "Aviation",
    glossaryId: "aviation-flight-operations",
    termEng: "Customs & Border Protection (CBP) / Passport Control",
    termSpa: "Aduanas y Protección Fronteriza (CBP) / Control de pasaportes",
    altSpa: "Inspección migratoria y aduanera",
    pos: "N. PHRASE",
    definition: "The federal law enforcement checkpoint where arriving international travelers have their passports, visas, declarations, and baggage inspected prior to entering the country.",
    contextSentenceEng: "All non-citizens must present their declaration forms at the primary CBP passport control booth.",
    contextSentenceSpa: "Todos los viajeros no ciudadanos deben presentar sus formularios de declaración en la cabina principal de control de pasaportes de CBP.",
    tags: ["FEDERAL", "IMMIGRATION", "CUSTOMS"],
    isFavorite: false,
    isQuickPinned: false
  },
  {
    id: "av-6",
    domain: "Aviation",
    glossaryId: "aviation-flight-operations",
    termEng: "Tarmac Delay",
    termSpa: "Retraso en pista / Demora en la pista de rodaje",
    altSpa: "Permanencia prolongada en pista",
    pos: "N. PHRASE",
    definition: "A delay where an aircraft is on the ground with passengers onboard awaiting takeoff or gate assignment, subject to federal 3-hour / 4-hour passenger protection rules.",
    contextSentenceEng: "Federal regulations require airlines to provide snacks and water during an extended tarmac delay exceeding two hours.",
    contextSentenceSpa: "Las regulaciones federales obligan a las aerolíneas a suministrar refrigerios y agua durante un retraso en pista prolongado superior a dos horas.",
    tags: ["OPERATIONS", "REGULATION"],
    isFavorite: false,
    isQuickPinned: false
  },
  {
    id: "av-7",
    domain: "Aviation",
    glossaryId: "aviation-flight-operations",
    termEng: "Standby / Standby Passenger",
    termSpa: "En lista de espera (Standby) / Pasajero en espera",
    altSpa: "Viajero sujeto a espacio disponible",
    pos: "N. / ADJ.",
    definition: "A passenger who does not hold a confirmed seat on a specific flight but waits at the gate for unassigned seats, no-shows, or cancellations.",
    contextSentenceEng: "If your name appears on the standby clearance monitor, please approach the podium for your seat assignment.",
    contextSentenceSpa: "Si su nombre aparece en la pantalla de lista de espera, acérquese al podio para la asignación de su asiento.",
    tags: ["AIRLINE", "TICKETING"],
    isFavorite: false,
    isQuickPinned: false
  },
  {
    id: "av-8",
    domain: "Aviation",
    glossaryId: "aviation-flight-operations",
    termEng: "Unaccompanied Minor (UMNR)",
    termSpa: "Menor sin acompañar (UMNR) / Menor no acompañado",
    altSpa: "Menor viajando solo con custodia de aerolínea",
    pos: "N. PHRASE",
    definition: "A child traveling on a commercial flight without an adult guardian, requiring dedicated airline escort, identification verification at both origin and destination gates, and special custody wristbands.",
    contextSentenceEng: "The flight attendant escorted the unaccompanied minor directly to the designated guardian at the gate.",
    contextSentenceSpa: "La tripulante de cabina acompañó al menor sin acompañar directamente hasta el tutor designado en la puerta de desembarque.",
    tags: ["PASSENGER", "POLICY", "SAFETY"],
    isFavorite: false,
    isQuickPinned: false
  }
];

export const INITIAL_NOTIFICATIONS: NotificationItem[] = [
  {
    id: "notif-welcome-1",
    title: "Welcome to Master Interpreter!",
    message: "Explore specialized Legal, Medical, Financial, Social & Technical glossaries, search across employer terminology databases, pin terms to your Quick Glossary for live calls, and consult the AI Assistant.",
    time: "Just now",
    read: false,
    type: "system"
  },
  {
    id: "notif-beta-2",
    title: "Beta Testing Notice",
    message: "This is a beta testing web app. If you encounter any malfunctioning feature or terminology issue, please create a ticket in the Support Desk or submit a suggestion.",
    time: "Just now",
    read: false,
    type: "suggestion"
  }
];

export const INITIAL_SUPPORT_TICKETS: SupportTicket[] = [];

export const INITIAL_NEWS: NewsArticle[] = [];

export const INITIAL_SUGGESTIONS: CommunitySuggestion[] = [
  {
    id: "s-1",
    term: "Subpoena duces tecum",
    suggestedAlt: "Citación para presentar documentos",
    type: "alt",
    status: "pending",
    submittedBy: "Interpreter M. Lopez",
    submittedAt: "2 hours ago"
  },
  {
    id: "s-2",
    term: "Triage",
    regionalTag: "MX (Clasificación)",
    type: "regional",
    status: "pending",
    submittedBy: "Dr. E. Sanchez",
    submittedAt: "Yesterday"
  }
];

export const ZERO_RESULT_GAPS: ZeroResultGap[] = [];

export const EDIT_QUEUE_ITEMS: EditQueueItem[] = [
  {
    id: "q-1",
    term: "Motion in limine",
    proposedTranslation: "Moción in limine (Petición anticipada)",
    author: "J. Doe",
    authorInitials: "JD",
    authorCert: "Cert Level 4",
    status: "pending"
  },
  {
    id: "q-2",
    term: "Plea bargain",
    note: "Suggested contextual note added for NY jurisdiction.",
    author: "M. Ruiz",
    authorInitials: "MR",
    authorCert: "Cert Level 5",
    status: "pending"
  }
];

export const COURTROOM_HOTSPOTS: CourtroomHotspot[] = [
  {
    id: 1,
    title: "Judge's Bench",
    titleSpa: "Estrado del Juez",
    topPct: "15%",
    leftPct: "50%",
    description: "The raised desk where the presiding magistrate sits, overseeing the proceedings and ruling on motions."
  },
  {
    id: 2,
    title: "Witness Stand",
    titleSpa: "Banquillo de Testigos",
    topPct: "25%",
    leftPct: "25%",
    description: "The seat beside the judge where witnesses give sworn testimony during direct and cross-examination."
  },
  {
    id: 3,
    title: "Jury Box",
    titleSpa: "Tribuna del Jurado",
    topPct: "40%",
    leftPct: "82%",
    description: "The enclosed seating area reserved for the empaneled jurors and alternates."
  },
  {
    id: 4,
    title: "Counsel Tables",
    titleSpa: "Mesas de Abogados",
    topPct: "65%",
    leftPct: "35%",
    description: "Tables assigned to the prosecution/plaintiff and defense attorneys facing the bench."
  }
];

export const TRENDING_SEARCHES = [
  { rank: 1, term: "Arraignment / Payment Arrangement", category: "Multi-Context" },
  { rank: 2, term: "Habeas Corpus", category: "Legal" },
  { rank: 3, term: "Escrow Account", category: "Financial" },
  { rank: 4, term: "Arrhythmia", category: "Medical" }
];

export const INITIAL_RESOURCES: import("../types").InterpreterResource[] = [
  {
    id: "res-1",
    title: "Federal Court Interpreter Canons of Ethics & Professional Responsibility",
    titleSpa: "Cánones de Ética y Responsabilidad Profesional para Intérpretes Judiciales Federales",
    category: "Ethics & Standards",
    categorySpa: "Ética y Normas",
    type: "Official PDF Standard",
    typeSpa: "Norma Oficial en PDF",
    icon: "gavel",
    issuingBody: "Administrative Office of the US Courts (AOUSC)",
    yearOrVersion: "2026 Edition (Rev. 5)",
    description: "The mandatory 10-point Canon of Ethics covering accuracy, confidentiality, impartiality, scope of practice, and duty to report conflicts in US Federal Courts.",
    descriptionSpa: "El canon de ética de 10 puntos de cumplimiento obligatorio sobre exactitud, confidencialidad, imparcialidad y deber de declarar impedimentos en tribunales federales de EE. UU.",
    externalUrl: "https://www.uscourts.gov/services-forms/federal-court-interpreters",
    fileSizeOrFormat: "PDF (1.2 MB)",
    uploadedBy: "Admin Curator",
    uploadedAt: "Aug 2026"
  },
  {
    id: "res-2",
    title: "National Code of Ethics & Standards of Practice for Interpreters in Healthcare",
    titleSpa: "Código Nacional de Ética y Normas de Práctica para Intérpretes del Sector Salud",
    category: "Healthcare & Medical",
    categorySpa: "Salud y Medicina",
    type: "National Clinical Protocol",
    typeSpa: "Protocolo Clínico Nacional",
    icon: "medical_services",
    issuingBody: "National Council on Interpreting in Health Care (NCIHC)",
    yearOrVersion: "NCIHC / CCHI Guidelines 2025-2026",
    description: "Core standards governing patient autonomy, cultural mediation boundaries, multi-party hospital intakes, and direct address interpretation protocol.",
    descriptionSpa: "Normas fundamentales sobre autonomía del paciente, límites de mediación cultural, admisiones hospitalarias y protocolo de trato en primera persona.",
    externalUrl: "https://www.ncihc.org/ethics-and-standards",
    fileSizeOrFormat: "PDF (890 KB)",
    uploadedBy: "Admin Curator",
    uploadedAt: "Jul 2026"
  },
  {
    id: "res-3",
    title: "ASTM F2089 - Standard Guide for Language Interpreting Quality & Competency",
    titleSpa: "ASTM F2089 - Guía Estándar para la Calidad y Competencia en Interpretación de Lenguas",
    category: "Ethics & Standards",
    categorySpa: "Ética y Normas",
    type: "Industry Specification",
    typeSpa: "Especificación de la Industria",
    icon: "verified_user",
    issuingBody: "ASTM International & ISO Committee F43",
    yearOrVersion: "ASTM F2089-24 / ISO 13611",
    description: "Global consensus benchmark defining interpreter performance levels, equipment standards, working conditions, and quality assurance auditing.",
    descriptionSpa: "Parámetro global de consenso que define los niveles de rendimiento, especificaciones de equipamiento, condiciones laborales y auditorías de calidad.",
    externalUrl: "https://www.astm.org/f2089-24.html",
    fileSizeOrFormat: "PDF (2.4 MB)",
    uploadedBy: "Admin Curator",
    uploadedAt: "Jun 2026"
  },
  {
    id: "res-4",
    title: "NAJIT Professional Practice Guidelines for Court & Legal Interpreting",
    titleSpa: "Directrices de Práctica Profesional de NAJIT para Intérpretes Jurídicos y Judiciales",
    category: "Legal & Courtroom",
    categorySpa: "Legal y Tribunales",
    type: "Courtroom Practice Guide",
    typeSpa: "Guía de Práctica Judicial",
    icon: "policy",
    issuingBody: "National Association of Judiciary Interpreters & Translators (NAJIT)",
    yearOrVersion: "NAJIT Benchmarks 2025",
    description: "Detailed protocols for depositions, sight translation of Miranda waivers and plea agreements, audio evidence transcription-translation, and teaming.",
    descriptionSpa: "Protocolos detallados para declaraciones juradas, traducción a la vista de advertencias Miranda y acuerdos de culpabilidad, y trabajo en parejas.",
    externalUrl: "https://najit.org/guidelines",
    fileSizeOrFormat: "PDF (1.6 MB)",
    uploadedBy: "Admin Curator",
    uploadedAt: "May 2026"
  },
  {
    id: "res-5",
    title: "HIPAA & Confidentiality Security Protocol for Remote Interpreting (VRI / OPI)",
    titleSpa: "Protocolo de Seguridad y Confidencialidad HIPAA para Interpretación Remota (VRI / OPI)",
    category: "Healthcare & Medical",
    categorySpa: "Salud y Medicina",
    type: "Compliance Manual",
    typeSpa: "Manual de Cumplimiento",
    icon: "lock",
    issuingBody: "U.S. Department of Health & Human Services (HHS) / CCHI",
    yearOrVersion: "HHS Security Rule 2026",
    description: "Protected Health Information (PHI) safeguarding requirements for home-office workstations, shredding note paper, encrypted VPNs, and headset privacy.",
    descriptionSpa: "Requisitos de protección de Información de Salud Protegida (PHI) en estaciones de teletrabajo, destrucción de notas, VPNs y privacidad acústica.",
    externalUrl: "https://www.hhs.gov/hipaa/for-professionals/security",
    fileSizeOrFormat: "PDF (750 KB)",
    uploadedBy: "Admin Curator",
    uploadedAt: "Aug 2026"
  },
  {
    id: "res-6",
    title: "ISO 24019 & ISO 20108: Remote Simultaneous Interpreting (RSI) Technical Standards",
    titleSpa: "ISO 24019 e ISO 20108: Normas Técnicas de Interpretación Simultánea Remota (RSI)",
    category: "Technology & RSI",
    categorySpa: "Tecnología y RSI",
    type: "Technical ISO Standard",
    typeSpa: "Norma Técnica ISO",
    icon: "headset_mic",
    issuingBody: "International Organization for Standardization (ISO / AIIC)",
    yearOrVersion: "ISO 24019:2025 Edition",
    description: "Acoustic shock limits, 20Hz-20kHz frequency response requirements, minimum audio latency (<250ms), and dual-monitor platform configuration benchmarks.",
    descriptionSpa: "Límites de choque acústico, respuesta de frecuencia de 20Hz-20kHz, latencia de audio máxima (<250ms) y configuración de doble monitor para RSI.",
    externalUrl: "https://www.iso.org/standard/79019.html",
    fileSizeOrFormat: "ISO Specification (3.1 MB)",
    uploadedBy: "Admin Curator",
    uploadedAt: "Apr 2026"
  },
  {
    id: "res-7",
    title: "Top 100 False Cognates & Legal/Clinical Traps Field Manual (En ⇄ Es)",
    titleSpa: "Manual de Campo de los 100 Falsos Cognados y Trampas Clínico-Jurídicas (En ⇄ Es)",
    category: "Terminology & Cheat Sheets",
    categorySpa: "Terminología y Guías Rápidas",
    type: "Quick Reference Cheat Sheet",
    typeSpa: "Guía Rápida de Referencia",
    icon: "menu_book",
    issuingBody: "Master Interpreter Editorial Board",
    yearOrVersion: "2026 Field Master",
    description: "High-risk deceptive pairs (e.g. Disinterested vs Uninterested, Intoxicated vs Intoxicado, Sanity vs Sanidad, Actual vs Actual, Concurrence vs Concurrencia).",
    descriptionSpa: "Pares engañosos de alto riesgo con equivalentes recomendados y ejemplos de contexto judicial y hospitalario de uso crítico.",
    externalUrl: "#",
    fileSizeOrFormat: "PDF Field Guide (620 KB)",
    uploadedBy: "Admin Curator",
    uploadedAt: "Aug 2026"
  },
  {
    id: "res-8",
    title: "Social Services, Child Welfare & Immigration Hearing Protocols",
    titleSpa: "Protocolos para Servicios Sociales, Bienestar de Menores y Audiencias de Inmigración",
    category: "Legal & Courtroom",
    categorySpa: "Legal y Tribunales",
    type: "Specialized Field Manual",
    typeSpa: "Manual de Campo Especializado",
    icon: "family_restroom",
    issuingBody: "EOIR / Department of Justice & Child Welfare League",
    yearOrVersion: "2026 Practice Protocol",
    description: "Trauma-informed interpreting guidelines for vulnerable minors, CPS home visits, asylum master calendar hearings, and domestic relations mediation.",
    descriptionSpa: "Pautas de interpretación con enfoque en trauma para menores vulnerables, visitas de bienestar infantil y audiencias ante tribunales de inmigración.",
    externalUrl: "https://www.justice.gov/eoir",
    fileSizeOrFormat: "PDF (1.8 MB)",
    uploadedBy: "Admin Curator",
    uploadedAt: "Jul 2026"
  }
];


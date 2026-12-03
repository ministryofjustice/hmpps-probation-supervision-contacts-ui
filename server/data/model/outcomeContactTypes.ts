import { FeatureFlags } from './featureFlags'
import { ContactOutcome, ContactTypeDetail } from './noOutcomeContactTypes'

export const ET_ENTRIES = (flags: FeatureFlags = {}): ContactTypeDetail[] => [
  {
    code: 'ETRP',
    description: 'Early termination request',
    sensitive: false,
    relatesTo: ['Pre-CJA Events', 'CJA/ORA Events'],
    mandatoryOutcome: true,
    outcomes: flags.enableETAdditionalOutcomes20261117Squad3
      ? [...BASE_ET_OUTCOMES, ...ADD_ET_OUTCOMES]
      : BASE_ET_OUTCOMES,
  },
]

export const BASE_ET_OUTCOMES: ContactOutcome[] = [
  {
    label: 'Checklist in progress',
    value: 'ET01',
    systemLabel: 'Checklist in progress',
  },
  {
    label: 'Referred to panel',
    value: 'ET02',
    systemLabel: 'Referred to panel',
  },
  {
    label: 'Deferred by Practitioner',
    value: 'ET07',
    systemLabel: 'Deferred by Practitioner',
  },
]

export const ADD_ET_OUTCOMES: ContactOutcome[] = [
  {
    label: 'Panel decision approved',
    value: 'ET03',
    systemLabel: 'Panel Decision Approved',
  },
  {
    label: 'Approval letter sent',
    value: 'ET04',
    systemLabel: 'Approval Letter Sent',
  },
  {
    label: 'Panel decision declined – supervision package not delivered',
    value: 'ET05',
    systemLabel: 'Panel Decision Declined – SP not delivered',
  },
  {
    label: 'Panel decision declined – RMP not addressed',
    value: 'ET06',
    systemLabel: 'Panel Decision Declined – RMP not addressed',
  },
  {
    label: 'Panel decision declined – other (please state)',
    value: 'ET08',
    systemLabel: 'Panel Decision Declined – Other',
  },
  {
    label: 'Panel date confirmed',
    value: 'ET09',
    systemLabel: 'Panel Date Confirmed',
  },
]

export const INACTIVE_ET_OUTCOMES: ContactOutcome[] = [
  {
    label: 'Panel decision declined - further information required',
    value: 'ET10',
    systemLabel: 'Panel Decision Declined - Further information reqd',
  },
  {
    label: 'Not suitable for early termination - Impact/Reset',
    value: 'ET11',
    systemLabel: 'Not suitable for ET - Impact/Reset',
  },
]

export const BASE_ENTRIES: ContactTypeDetail[] = [
  {
    code: 'AAM1',
    description: 'Alcohol consumption',
    sensitive: false,
    relatesTo: ['Pre-CJA Events', 'CJA/ORA Events'],
    mandatoryOutcome: true,
    outcomes: [
      {
        label: 'Acceptable - Alcohol consumption but no breach',
        value: 'AAM01',
        systemLabel: 'Acceptable - Alcohol consumption no breach',
      },
      {
        label: 'Acceptable - Monitoring only',
        value: 'AAM13',
        systemLabel: 'Acceptable - Monitoring only',
      },
      {
        label: 'Unacceptable alcohol consumption',
        value: 'AAM02',
        systemLabel: 'Unacceptable Alcohol Consumption',
      },
    ],
  },
  {
    code: 'MAPLS',
    description: 'MAPPA level setting process',
    sensitive: true,
    relatesTo: ['Pre-CJA Events', 'CJA/ORA Events'],
    mandatoryOutcome: true,
    outcomes: [
      {
        label: 'Level 1 - SPO Endorsed',
        value: 'MAP4',
        systemLabel: 'Level 1 - SPO endorsed',
      },
      {
        label: 'Refer to Level 2 - SPO Endorsed',
        value: 'MAP5',
        systemLabel: 'Refer to level 2 - SPO endorsed',
      },
      {
        label: 'Refer to Level 3 - SPO Endorsed',
        value: 'MAP6',
        systemLabel: 'Refer to level 3 - SPO endorsed',
      },
    ],
    defaultHeading: 'Has the prison been notified of MAPPA Level?',
    guidance: "You must notify the prison of the MAPPA level, and record that you've done this.",
  },
  {
    code: 'CARR',
    description: 'Arrest incident',
    sensitive: false,
    relatesTo: ['Person', 'Pre-CJA Events', 'CJA/ORA Events'],
    mandatoryOutcome: false,
    showOutcomeBanner: true,
    outcomes: [
      {
        label: 'Risk review',
        value: 'CO29',
        systemLabel: 'Risk Review',
      },
    ],
  },
  {
    code: 'C053',
    description: 'Case decisions',
    sensitive: false,
    relatesTo: ['Pre-CJA Events', 'CJA/ORA Events'],
    mandatoryOutcome: true,
    outcomes: [
      { label: 'Contact frequency', value: 'CO11', systemLabel: 'Contact Frequency' },
      { label: 'OASys/Assessment', value: 'CO14', systemLabel: 'OASys/Assessment' },
      { label: 'Other - see notes', value: 'CO15', systemLabel: 'Other - see Notes' },
      {
        label: 'Referral or other agency contact',
        value: 'CO12',
        systemLabel: 'Referral/Other Agency Contact',
      },
      { label: 'Significant event', value: 'CO13', systemLabel: 'Significant Event' },
    ],
  },
  {
    code: 'AAM10',
    description: 'Critical communications',
    sensitive: false,
    relatesTo: ['Pre-CJA Events', 'CJA/ORA Events'],
    mandatoryOutcome: true,
    outcomes: [
      {
        label: 'Acceptable critical communications - no breach',
        value: 'AAM11',
        systemLabel: 'Acceptable - Critical Communications - no breach',
      },
      {
        label: 'Unacceptable critical communications',
        value: 'AAM12',
        systemLabel: 'Unacceptable Critical Communications',
      },
    ],
  },
  {
    code: 'DUS01',
    description: 'Death under supervision category and notification',
    sensitive: false,
    relatesTo: ['Person', 'Pre-CJA Events', 'CJA/ORA Events'],
    mandatoryOutcome: true,
    outcomes: [
      { label: 'Alcohol poisoning', value: 'DUS3A', systemLabel: 'Alcohol poisoning' },
      { label: 'Awaiting further information', value: 'DUS1A', systemLabel: 'Awaiting Further Information' },
      {
        label: "Coroner's conclusion - cause unascertained",
        value: 'DUS3B',
        systemLabel: "Coroner's conclusion of: cause unascertained",
      },
      {
        label: 'Drug poisoning - intent unknown',
        value: 'DUS3E',
        systemLabel: 'Drug poisoning: Intent undetermined',
      },
      {
        label: 'Drug poisoning - intentional',
        value: 'DUS3C',
        systemLabel: 'Drug poisoning: Intentional',
      },
      {
        label: 'Drug poisoning - unintentional',
        value: 'DUS3D',
        systemLabel: 'Drug poisoning: Unintentional',
      },
      {
        label: 'Fall from height - intent unknown',
        value: 'DUS3H',
        systemLabel: 'Fall from height: Intent undetermined',
      },
      {
        label: 'Fall from height - intentional',
        value: 'DUS3F',
        systemLabel: 'Fall from height: Intentional',
      },
      {
        label: 'Fall from height - unintentional',
        value: 'DUS3G',
        systemLabel: 'Fall from height: Unintentional',
      },
      { label: 'Homicide - other', value: 'DUS1D', systemLabel: 'Homicide: Other' },
      { label: 'Homicide - shooting', value: 'DUS1F', systemLabel: 'Homicide: Shooting' },
      { label: 'Homicide - stabbing', value: 'DUS1G', systemLabel: 'Homicide: Stabbing' },
      {
        label: 'Natural causes - cancer related',
        value: 'DUS1N',
        systemLabel: 'Natural Causes: Cancer Related',
      },
      {
        label: 'Natural causes - heart related',
        value: 'DUS1O',
        systemLabel: 'Natural Causes: Heart Related',
      },
      { label: 'Natural causes - other', value: 'DUS1B', systemLabel: 'Natural Causes: Other' },
      {
        label: 'Unnatural - accident or other',
        value: 'DUS3I',
        systemLabel: 'Non-natural: Accident / other',
      },
      {
        label: 'Unnatural - road traffic accident',
        value: 'DUS3J',
        systemLabel: 'Non-natural: Road Traffic Accident',
      },
      {
        label: 'Self-inflicted - hanging',
        value: 'DUS1R',
        systemLabel: 'Self-inflicted: Hanging',
      },
      {
        label: 'Self-inflicted - other',
        value: 'DUS1C',
        systemLabel: 'Self-inflicted: Other',
      },
    ],
  },
  {
    code: 'DAD1',
    description: 'Disclosure considered',
    sensitive: false,
    relatesTo: ['Person', 'Pre-CJA Events', 'CJA/ORA Events'],
    mandatoryOutcome: true,
    outcomes: [
      { label: 'Disclosure not required', value: 'DAD7', systemLabel: 'Disclosure not required' },
      {
        label: "Liaison with children's services",
        value: 'DAD4',
        systemLabel: "Liaison with Children's Services",
      },
      { label: 'MAPPA - other', value: 'DAD5', systemLabel: 'MAPPA - Other' },
      {
        label: 'MAPPA or probation disclosure - child sex offences',
        value: 'DAD12',
        systemLabel: 'MAPPA / Probation disclosure: Child Sex Offences',
      },
      {
        label: 'Other (provide detail in notes)',
        value: 'DAD13',
        systemLabel: 'Other (provide detail in notes)',
      },
      { label: 'Referral to DVDS', value: 'DAD3', systemLabel: 'Referral to DVDS' },
      {
        label: 'Referral to MARAC for further information sharing',
        value: 'DAD6',
        systemLabel: 'Referral to MARAC for further information sharing',
      },
    ],
  },
  {
    code: 'DAD2',
    description: 'Disclosure response or completion',
    sensitive: false,
    relatesTo: ['Person', 'Pre-CJA Events', 'CJA/ORA Events'],
    mandatoryOutcome: true,
    outcomes: [
      {
        label: 'Other disclosure completed',
        value: 'DAD10',
        systemLabel: 'Disclosure completed (other)',
      },
      { label: 'Other disclosure refused', value: 'DAD11', systemLabel: 'Disclosure refused (other)' },
      { label: 'DVDS disclosure complete', value: 'DAD9', systemLabel: 'DVDS Disclosure complete' },
      { label: 'DVDS referral refused', value: 'DAD8', systemLabel: 'DVDS Referral refused' },
      {
        label: 'Other - provide details in notes',
        value: 'DAD13',
        systemLabel: 'Other (provide detail in notes)',
      },
    ],
  },
  {
    code: 'ERFI',
    description: 'IOM referral',
    sensitive: false,
    relatesTo: ['Person', 'Pre-CJA Events', 'CJA/ORA Events'],
    mandatoryOutcome: true,
    outcomes: [
      { label: 'Referral decision - accepted', value: 'RACC', systemLabel: 'Referral Decision - Accepted' },
      { label: 'Referral decision - pending', value: 'RPEN', systemLabel: 'Referral Decision - Pending' },
      { label: 'Rejected - remain at level 1', value: 'RRJT', systemLabel: 'Rejected - Remain at Level 1' },
    ],
  },
  {
    code: 'IRP2',
    description: 'IPP progression panel',
    sensitive: false,
    relatesTo: ['Person'],
    mandatoryOutcome: true,
    outcomes: [
      {
        label: 'Community - amber RAG progression review',
        value: 'PNL15',
        systemLabel: 'Community Amber-RAG Progression Review',
      },
      {
        label: 'Consideration of terminating licence',
        value: 'PNL22',
        systemLabel: 'Consideration of Licence Termination',
      },
      { label: 'Consideration of recall', value: 'PNL21', systemLabel: 'Consideration of Recall' },
      {
        label: 'Consideration of reducing supervision frequency',
        value: 'PNL14',
        systemLabel: 'Consideration of Reducing Supervision Frequency',
      },
      {
        label: 'Consideration of reimposing supervision',
        value: 'PNL23',
        systemLabel: 'Consideration of Supervision Reimposition',
      },
      {
        label: 'Consideration of suspending supervision',
        value: 'PNL13',
        systemLabel: 'Consideration of Supervision Suspension',
      },
      { label: 'Escalation of risk in community', value: 'PNL20', systemLabel: 'Escalation of Risk in Community' },
      {
        label: 'Following a negative parole outcome',
        value: 'PNL18',
        systemLabel: 'Following Negative Parole Outcome',
      },
      { label: 'Following recall', value: 'PNL16', systemLabel: 'Following Recall' },
      { label: 'Following recategorisation', value: 'PNL17', systemLabel: 'Following Recategorisation' },
      {
        label: 'Following remission from secure hospital',
        value: 'PNL12',
        systemLabel: 'Following Remission from Secure Hospital',
      },
      { label: 'Initial panel following release', value: 'PNL19', systemLabel: 'Initial Panel Following Release' },
      { label: 'Panel not held', value: 'PNL02', systemLabel: 'Panel Not Held' },
      {
        label: 'Prison - amber RAG progression review',
        value: 'PNL11',
        systemLabel: 'Prison Amber-RAG Progression Review',
      },
      {
        label: 'Prison - red RAG progression review',
        value: 'PNL10',
        systemLabel: 'Prison Red-RAG Progression Review',
      },
    ],
  },
  {
    code: 'MO1',
    description: 'Management oversight',
    sensitive: false,
    relatesTo: ['Person'],
    mandatoryOutcome: true,
    outcomes: [
      { label: 'Home visit delayed', value: 'MO13', systemLabel: 'Delay of home visit' },
      { label: 'Follow-up action required', value: 'MO1', systemLabel: 'Follow-up Action Required' },
      { label: 'Follow-up action completed', value: 'MO28', systemLabel: 'Follow-up Action Completed' },
      { label: 'Home visit not carried out', value: 'MO12', systemLabel: 'Home Visit Not Undertaken' },
      { label: 'Management oversight decision', value: 'MO3', systemLabel: 'Management Oversight Decision' },
      {
        label: 'Probation practitioner recommendation endorsed',
        value: 'MO27',
        systemLabel: 'PP recommendation endorsed',
      },
    ],
  },
  {
    code: 'MO8',
    description: 'Management oversight – home visit risk assessment',
    sensitive: false,
    relatesTo: ['Person'],
    defaultHeading:
      'TO BE COMPLETED BY PP:\n- Specify RoSH level and nature of any risk to probation staff\n- Any known or relevant information regarding the address or area\n- Name of probation practitioner(s) undertaking visit\n- Specify type of visit (initial or repeat)\n- Duration of home visit (minutes)\n\nNOTE:\nWhere home visit is approved, all of the following must be completed.\n- Office home visit itinerary diary is completed, and car registration recorded\n- Personal safety device will be used\n- Nominated contact point will be contacted immediately before the visit to provide the estimated length of visit, and upon completion of visit\n- Mobile phone will be carried at all times\n- Individual has been advised to secure any pets, where required\n\nA further Management Oversight – HVRA entry is only required where there has been a significant change in circumstance or risk level which impacts safe facilitation of a home visit.\n\nTO BE COMPLETED BY SPO:\n- SPO rationale for decision',
    mandatoryOutcome: false,
    showOutcomeBanner: true,
    outcomes: [
      {
        label: 'Home visit - referred for SPO decision',
        value: 'MO26',
        systemLabel: 'Home Visit - Referred for SPO Decision',
      },
      { label: 'Home visit approved', value: 'MO23', systemLabel: 'Home Visit Approved' },
      { label: 'Home visit exempted', value: 'MO25', systemLabel: 'Home Visit Exempted' },
      { label: 'Home visit not approved', value: 'MO24', systemLabel: 'Home Visit Not Approved' },
    ],
  },
  {
    code: 'C281',
    description: 'MAPPA level 1 review',
    sensitive: true,
    relatesTo: ['Pre-CJA Events', 'CJA/ORA Events'],
    mandatoryOutcome: true,
    outcomes: [
      {
        label: 'Review complete - refer to Level 2 (SPO endorsed)',
        value: 'MAP9',
        systemLabel: 'Review complete - Refer to Level 2 - SPO endorsed',
      },
      {
        label: 'Review complete - refer to Level 3 (SPO endorsed)',
        value: 'MAP10',
        systemLabel: 'Review complete - Refer to Level 3 - SPO endorsed',
      },
      {
        label: 'Review complete - retain at Level 1 (management oversight not required)',
        value: 'MAP7',
        systemLabel: 'Review complete - Retain at Level 1 - MO not required',
      },
      {
        label: 'Review complete - retain at Level 1 (SPO endorsed)',
        value: 'MAP8',
        systemLabel: 'Review complete - Retain at Level 1 - SPO endorsed',
      },
    ],
  },
  {
    code: 'CCMR',
    description: 'MAPPA referral',
    sensitive: false,
    relatesTo: ['Person', 'Pre-CJA Events', 'CJA/ORA Events'],
    mandatoryOutcome: true,
    outcomes: [
      { label: 'Accepted - level 2', value: 'RDL2', systemLabel: 'Accepted - Level 2' },
      { label: 'Accepted - level 3', value: 'RDL3', systemLabel: 'Accepted - Level 3' },
      {
        label: 'Category 3 referral rejected - not MAPPA managed',
        value: 'RRJ2',
        systemLabel: 'Category 3 Referral Rejected - Not MAPPA Managed',
      },
      { label: 'Referral decision - pending', value: 'RPEN', systemLabel: 'Referral Decision - Pending' },
      { label: 'Rejected - remain at level 1', value: 'RRJT', systemLabel: 'Rejected - Remain at Level 1' },
    ],
  },
  {
    code: 'ERFM',
    description: 'MARAC referral',
    sensitive: true,
    relatesTo: ['Pre-CJA Events', 'CJA/ORA Events'],
    defaultHeading:
      'Before saving please check the "Sensitive" flag - these contacts should normally be marked as sensitive.',
    mandatoryOutcome: true,
    outcomes: [
      { label: 'Referral decision - accepted', value: 'RACC', systemLabel: 'Referral Decision - Accepted' },
      { label: 'Referral decision - pending', value: 'RPEN', systemLabel: 'Referral Decision - Pending' },
      { label: 'Rejected - remain at level 1', value: 'RRJT', systemLabel: 'Rejected - Remain at Level 1' },
    ],
  },
  {
    code: 'C369',
    description: 'Police intelligence enquiries - requested',
    sensitive: true,
    relatesTo: ['Pre-CJA Events', 'CJA/ORA Events'],
    mandatoryOutcome: false,
    showOutcomeBanner: true,
    outcomes: [
      { label: 'Domestic abuse', value: 'PIDA', systemLabel: 'Domestic Abuse' },
      { label: 'Domestic abuse and other check', value: 'PIDO', systemLabel: 'Domestic Abuse and Other Check' },
      { label: 'Other check (not domestic abuse)', value: 'PICO', systemLabel: 'Other Check (not DA)' },
      {
        label: 'Request not sent - up to date information already',
        value: 'PIDN',
        systemLabel: 'Request Not Sent - up to date information already',
      },
    ],
  },
  {
    code: 'C515',
    description: 'Police intelligence enquiries - response received',
    sensitive: true,
    relatesTo: ['Pre-CJA Events', 'CJA/ORA Events'],
    mandatoryOutcome: false,
    showOutcomeBanner: true,
    outcomes: [
      { label: 'Domestic abuse', value: 'PIDA', systemLabel: 'Domestic Abuse' },
      { label: 'Domestic abuse and other check', value: 'PIDO', systemLabel: 'Domestic Abuse and Other Check' },
      { label: 'Other check (not domestic abuse)', value: 'PICO', systemLabel: 'Other Check (not DA)' },
    ],
  },
  {
    code: 'CTPJ',
    description: 'Professional judgement',
    sensitive: false,
    relatesTo: ['Person', 'Pre-CJA Events', 'CJA/ORA Events'],
    mandatoryOutcome: true,
    outcomes: [
      { label: 'Enforcement action consideration', value: 'CO28', systemLabel: 'Enforcement Action Consideration' },
      { label: 'Reviewed assessment frequency', value: 'PJAS', systemLabel: 'Reviewed Assessment Frequency' },
      { label: 'Reviewed attendance frequency', value: 'PJAT', systemLabel: 'Reviewed Attendance Frequency' },
    ],
  },
  {
    code: 'CNPS',
    description: 'PS recall decision',
    sensitive: false,
    relatesTo: ['Pre-CJA Events', 'CJA/ORA Events'],
    mandatoryOutcome: true,
    outcomes: [
      { label: 'Recommendation declined', value: 'RRDD', systemLabel: 'Recommendation Declined' },
      { label: 'Recommendation endorsed', value: 'RRDE', systemLabel: 'Recommendation Endorsed' },
    ],
  },
  {
    code: 'CGRF',
    description: 'Referral',
    sensitive: false,
    relatesTo: ['Pre-CJA Events', 'CJA/ORA Events'],
    mandatoryOutcome: true,
    outcomes: [
      { label: 'Referral decision - accepted', value: 'RACC', systemLabel: 'Referral Decision - Accepted' },
      { label: 'Referral decision - pending', value: 'RPEN', systemLabel: 'Referral Decision - Pending' },
      { label: 'Rejected - remain at level 1', value: 'RRJT', systemLabel: 'Rejected - Remain at Level 1' },
    ],
  },
  {
    code: 'C507',
    description: 'Referral - children and families of person on probation',
    sensitive: false,
    relatesTo: ['Pre-CJA Events', 'CJA/ORA Events'],
    mandatoryOutcome: true,
    outcomes: [
      { label: 'Referral decision - accepted', value: 'RACC', systemLabel: 'Referral Decision - Accepted' },
      { label: 'Referral decision - pending', value: 'RPEN', systemLabel: 'Referral Decision - Pending' },
      { label: 'Rejected - remain at level 1', value: 'RRJT', systemLabel: 'Rejected - Remain at Level 1' },
    ],
  },
  {
    code: 'C347',
    description: 'Referral - finance, benefits or debt',
    sensitive: false,
    relatesTo: ['Pre-CJA Events', 'CJA/ORA Events'],
    mandatoryOutcome: true,
    outcomes: [
      { label: 'Referral decision - accepted', value: 'RACC', systemLabel: 'Referral Decision - Accepted' },
      { label: 'Referral decision - pending', value: 'RPEN', systemLabel: 'Referral Decision - Pending' },
      { label: 'Rejected - remain at level 1', value: 'RRJT', systemLabel: 'Rejected - Remain at Level 1' },
    ],
  },
  {
    code: 'SFRR',
    description: 'Safeguarding enquiries - response received',
    sensitive: true,
    relatesTo: ['Pre-CJA Events', 'CJA/ORA Events'],
    mandatoryOutcome: false,
    showOutcomeBanner: true,
    outcomes: [
      {
        label: 'Response received - known to social services',
        value: 'SFG1',
        systemLabel: 'Response Received - Known to Social Services',
      },
      {
        label: 'Response received - not known to social services',
        value: 'SFG2',
        systemLabel: 'Response Received - Not Known to Social Services',
      },
    ],
  },
  {
    code: 'SFGC',
    description: 'Safeguarding enquiries requested',
    sensitive: true,
    relatesTo: ['Pre-CJA Events', 'CJA/ORA Events'],
    mandatoryOutcome: true,
    outcomes: [
      {
        label: "Enquiry sent to local authority children's service",
        value: 'SFG3',
        systemLabel: "Enquiry sent to local authority children's service",
      },
      {
        label: 'Request not sent - up to date information already',
        value: 'PIDN',
        systemLabel: 'Request Not Sent - up to date information already',
      },
    ],
  },
]

export const OutcomeContactTypeDetails = (flags: FeatureFlags = {}): ContactTypeDetail[] =>
  flags?.enableEarlyTermination20261103Squad3 ? [...BASE_ENTRIES, ...ET_ENTRIES(flags)] : BASE_ENTRIES

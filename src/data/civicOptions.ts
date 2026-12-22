import { IssueDomain, PriorityLevel } from '../types/civic';

export const OTHER_ISSUE_OPTION = 'Other Issue (Specify Below)';

export interface DomainFormField {
  key: string;
  label: string;
  type: 'select' | 'text' | 'checkbox-group';
  placeholder?: string;
  required?: boolean;
  options?: string[];
  helperText?: string;
  /** If provided, this field is ONLY rendered for matching issue sub-types */
  showForSubTypes?: string[];
  /** If provided, this field is hidden for matching issue sub-types */
  hideForSubTypes?: string[];
}

export interface DomainConfig {
  id: IssueDomain;
  label: string;
  department: string;
  shortDesc: string;
  color: string;
  bgClass: string;
  textClass: string;
  borderClass: string;
  defaultUnit: string;
  defaultTarget: number;
  subTypes: string[];
  checklistOptions: string[];
  fields: DomainFormField[];
}

export const WARDS = [
  'Ward 1 - North Market',
  'Ward 2 - College Road',
  'Ward 3 - Old Bus Stand',
  'Ward 4 - Gandhi Nagar',
  'Ward 5 - Main Market Road',
  'Ward 6 - Venkateswara Street',
  'Ward 7 - Railway Station Road',
  'Ward 8 - Hospital Colony',
  'Ward 9 - Lakeview Extension',
  'Ward 10 - Industrial Estate',
  'Ward 11 - East Bypass',
  'Ward 12 - South Residential',
];

export const UNITS = ['Metres', 'Kilograms', 'Cubic Metres', 'Sq. Metres', 'Units', 'Locations'];

export const PRIORITY_OPTIONS: PriorityLevel[] = ['Low', 'Medium', 'High', 'Critical'];

export const INSPECTION_DECISIONS = [
  'Approved - Work Completed',
  'Work Incomplete - Needs More Work',
  'Verified - Ready for Contractor Assignment',
  'Escalated - Quality Issue Found',
  'Rejected - Duplicate or Invalid Report',
];

export const DOMAIN_CONFIGS: Record<IssueDomain, DomainConfig> = {
  Waste: {
    id: 'Waste',
    label: 'Waste',
    department: 'Sanitation & Solid Waste Department',
    shortDesc: 'Garbage pileups, overflowing bins, illegal dumping, and sweeping',
    color: '#0D9468',
    bgClass: 'bg-emerald-50',
    textClass: 'text-emerald-700',
    borderClass: 'border-emerald-200',
    defaultUnit: 'Kilograms',
    defaultTarget: 250,
    subTypes: [
      'Garbage Pileup / Uncollected Waste',
      'Overflowing Public Dustbin',
      'Illegal Waste Dumping',
      'Construction & Demolition Debris',
      'Open Burning of Waste',
      'Biomedical / Hazardous Waste',
      'Dead Animal Removal',
      'Street Sweeping Required',
      'Missed Door-to-Door Collection',
      'Plastic / E-Waste Accumulation',
      OTHER_ISSUE_OPTION,
    ],
    checklistOptions: [
      'Foul Odor Present',
      'Blocking Road or Footpath',
      'Stray Animals Scavenging',
      'Near School or Hospital',
      'Blocking Storm Drain Inlet',
      'Smoke / Air Pollution',
    ],
    fields: [
      {
        key: 'wasteSource',
        label: 'Source of Waste',
        type: 'select',
        required: true,
        hideForSubTypes: ['Dead Animal Removal'],
        options: [
          'Residential Household',
          'Commercial Shops / Market',
          'Restaurant / Food Stall',
          'Construction Site',
          'Hospital / Clinic',
          'Public Park / Event Ground',
          'Unknown / Roadside Dumping',
        ],
      },
      {
        key: 'wasteCategory',
        label: 'Primary Waste Type',
        type: 'select',
        required: true,
        hideForSubTypes: ['Dead Animal Removal', 'Biomedical / Hazardous Waste'],
        options: [
          'Mixed Municipal Waste',
          'Wet / Organic Waste',
          'Dry / Recyclable Plastic & Paper',
          'Construction Rubble & Sand',
          'Hazardous / Chemical / Medical',
          'Garden / Tree Cutting Waste',
          'Electronic Waste (E-Waste)',
        ],
      },
      {
        key: 'estimatedVolume',
        label: 'Estimated Volume / Quantity',
        type: 'select',
        required: true,
        hideForSubTypes: ['Dead Animal Removal'],
        options: [
          'Small (Under 25 kg — 1–2 bags)',
          'Medium (25–100 kg — Single bin overflow)',
          'Large (100–500 kg — Multiple heaps / Cartload)',
          'Critical (500+ kg — Full truckload required)',
        ],
      },
      {
        key: 'durationUnattended',
        label: 'How long has this issue existed?',
        type: 'select',
        required: true,
        options: [
          'Less than 24 hours',
          '1 to 3 days',
          '4 to 7 days',
          'More than 1 week',
          'Recurring Daily Problem',
        ],
      },
      {
        key: 'collectionFrequency',
        label: 'Usual Collection Status',
        type: 'select',
        showForSubTypes: [
          'Garbage Pileup / Uncollected Waste',
          'Overflowing Public Dustbin',
          'Missed Door-to-Door Collection',
          'Street Sweeping Required',
          'Plastic / E-Waste Accumulation',
        ],
        options: [
          'No dustbin installed here',
          'Collection vehicle missed scheduled pickup',
          'Dustbin is damaged / missing lid',
          'Irregular sweeping schedule',
        ],
        helperText: 'Shown only for routine pickup, sweeping, and bin-related issues.',
      },
      {
        key: 'binId',
        label: 'Public Dustbin ID (Optional)',
        type: 'text',
        placeholder: 'e.g., BIN-W05-14',
        showForSubTypes: [
          'Garbage Pileup / Uncollected Waste',
          'Overflowing Public Dustbin',
          'Missed Door-to-Door Collection',
        ],
        helperText: 'Enter the stenciled code on the nearest bin if visible.',
      },
      {
        key: 'animalType',
        label: 'Animal Type & Access Note',
        type: 'select',
        showForSubTypes: ['Dead Animal Removal'],
        options: [
          'Stray Dog / Small Animal',
          'Cattle / Large Animal (Tractor/Lift Needed)',
          'Roadkill on Main Traffic Lane',
          'Unknown / Inside Drain or Bush',
        ],
      },
      {
        key: 'burningScale',
        label: 'Burning Severity',
        type: 'select',
        showForSubTypes: ['Open Burning of Waste'],
        options: [
          'Active Fire & Heavy Smoke Right Now',
          'Smoldering / Light Smoke',
          'Repeated Nighttime Burning Spot',
        ],
      },
      {
        key: 'hazardHandling',
        label: 'Hazard Exposure Risk',
        type: 'select',
        showForSubTypes: ['Biomedical / Hazardous Waste'],
        options: [
          'Syringes / Medical Sharps Present',
          'Chemical Drums / Liquid Spill',
          'Bio-Waste Near Water Source',
          'Unsealed Infectious Bags',
        ],
      },
      {
        key: 'vehicleAccess',
        label: 'Loader / Truck Access',
        type: 'select',
        showForSubTypes: ['Construction & Demolition Debris', 'Illegal Waste Dumping'],
        options: [
          'Wide Road — Heavy Truck Can Enter',
          'Narrow Lane — Mini Tipper Only',
          'Footpath / Corner — Manual Clearing Required',
        ],
      },
    ],
  },
  Drainage: {
    id: 'Drainage',
    label: 'Drainage',
    department: 'Stormwater & Drainage Engineering',
    shortDesc: 'Blocked drains, waterlogging, open manholes, and sewage overflow',
    color: '#0284C7',
    bgClass: 'bg-sky-50',
    textClass: 'text-sky-700',
    borderClass: 'border-sky-200',
    defaultUnit: 'Metres',
    defaultTarget: 100,
    subTypes: [
      'Drainage Blockage / Clogged Culvert',
      'Sewage Overflow onto Road',
      'Stormwater Logging / Flooding',
      'Broken or Missing Manhole Cover',
      'Damaged Drain Wall / Slab',
      'Foul Smell from Open Drain',
      'Desilting Required',
      OTHER_ISSUE_OPTION,
    ],
    checklistOptions: [
      'Open Manhole Hazard',
      'Water Entering Homes / Shops',
      'Traffic Disruption',
      'Mosquito Breeding Risk',
      'Contaminated Drinking Water Risk',
    ],
    fields: [
      {
        key: 'drainType',
        label: 'Drainage Structure Type',
        type: 'select',
        required: true,
        options: [
          'Covered Stormwater Drain',
          'Open Roadside Drain',
          'Underground Sewer Line',
          'Roadside Culvert / Bridge Drain',
          'Manhole Chamber',
        ],
      },
      {
        key: 'waterDepth',
        label: 'Waterlogging / Overflow Level',
        type: 'select',
        required: true,
        options: [
          'No Standing Water (Dry Blockage)',
          'Ankle Deep (Under 15 cm)',
          'Knee Deep (15–45 cm)',
          'Severe Flooding (Above 45 cm)',
        ],
      },
      {
        key: 'affectedLength',
        label: 'Estimated Affected Stretch',
        type: 'select',
        required: true,
        options: [
          'Single Point / Manhole (< 10 m)',
          'Short Stretch (10–50 m)',
          'Medium Stretch (50–150 m)',
          'Entire Road Segment (150+ m)',
        ],
      },
      {
        key: 'durationUnattended',
        label: 'Duration of Issue',
        type: 'select',
        options: [
          'Started Today',
          '1 to 3 days',
          '4 to 7 days',
          'Over 1 week / Chronic Issue',
        ],
      },
    ],
  },
  Traffic: {
    id: 'Traffic',
    label: 'Traffic',
    department: 'Traffic & Road Infrastructure Cell',
    shortDesc: 'Broken signals, potholes, damaged signage, and road obstructions',
    color: '#D97706',
    bgClass: 'bg-amber-50',
    textClass: 'text-amber-700',
    borderClass: 'border-amber-200',
    defaultUnit: 'Sq. Metres',
    defaultTarget: 40,
    subTypes: [
      'Pothole / Damaged Road Surface',
      'Malfunctioning Traffic Signal',
      'Illegal Parking / Encroachment',
      'Missing or Damaged Road Sign',
      'Broken Speed Breaker / Divider',
      'Streetlight Outage Causing Hazard',
      'Severe Congestion Bottleneck',
      OTHER_ISSUE_OPTION,
    ],
    checklistOptions: [
      'Accident Risk Zone',
      'Peak Hour Gridlock',
      'Poor Night Visibility',
      'Pedestrian Crossing Blocked',
      'School Zone Impact',
    ],
    fields: [
      {
        key: 'roadCategory',
        label: 'Road Category',
        type: 'select',
        required: true,
        options: [
          'Main Arterial Road',
          'Market / Commercial Street',
          'Major Junction / Signal Point',
          'Residential Colony Road',
          'Highway Connector / Bypass',
        ],
      },
      {
        key: 'hazardSeverity',
        label: 'Commuter Safety Risk',
        type: 'select',
        required: true,
        options: [
          'Low — Minor Inconvenience',
          'Moderate — Slows Traffic Flow',
          'High — Risk of Vehicle Damage',
          'Critical — Immediate Accident Hazard',
        ],
      },
      {
        key: 'peakTime',
        label: 'Most Affected Time Window',
        type: 'select',
        options: [
          'Morning Peak (7 AM – 11 AM)',
          'Afternoon (11 AM – 4 PM)',
          'Evening Peak (4 PM – 9 PM)',
          'Night Hours (9 PM – 6 AM)',
          'All Day',
        ],
      },
      {
        key: 'laneBlocked',
        label: 'Lanes Affected',
        type: 'select',
        options: [
          'Shoulder / Footpath Only',
          'Single Lane Partially Blocked',
          'One Full Lane Blocked',
          'Both Directions Affected',
        ],
      },
    ],
  },
  'Government Land': {
    id: 'Government Land',
    label: 'Government Land',
    department: 'Revenue & Civic Land Protection',
    shortDesc: 'Encroachments, unauthorized construction, boundary disputes, and upkeep',
    color: '#6D28D9',
    bgClass: 'bg-violet-50',
    textClass: 'text-violet-700',
    borderClass: 'border-violet-200',
    defaultUnit: 'Sq. Metres',
    defaultTarget: 200,
    subTypes: [
      'Unauthorized Encroachment',
      'Illegal Permanent Construction',
      'Boundary Wall / Fence Damaged',
      'Public Park Land Misuse',
      'Government Plot Garbage Dumping',
      'Unauthorized Commercial Stalls',
      'Survey Marker Removed',
      OTHER_ISSUE_OPTION,
    ],
    checklistOptions: [
      'Active Construction Ongoing',
      'Blocks Public Right of Way',
      'Near Water Body / Lakebed',
      'Permanent Structure Erected',
      'Community Complaint Previously Filed',
    ],
    fields: [
      {
        key: 'landType',
        label: 'Type of Public Property',
        type: 'select',
        required: true,
        options: [
          'Municipal Reserve / Open Plot',
          'Public Park / Playground',
          'Roadside Government Margin',
          'Lakebed / Canal Buffer Zone',
          'Government School / Hospital Perimeter',
          'Public Parking / Bus Stand Land',
        ],
      },
      {
        key: 'encroachmentNature',
        label: 'Nature of Encroachment / Issue',
        type: 'select',
        required: true,
        options: [
          'Temporary Shed / Tarp Structure',
          'Brick / Concrete Construction',
          'Parking / Material Storage',
          'Commercial Kiosk / Vendor Stall',
          'Fencing / Boundary Alteration',
          'Neglected / Overgrown Vegetation',
        ],
      },
      {
        key: 'estimatedArea',
        label: 'Approximate Affected Area',
        type: 'select',
        required: true,
        options: [
          'Small (< 25 sq. metres)',
          'Medium (25–100 sq. metres)',
          'Large (100–500 sq. metres)',
          'Extensive (500+ sq. metres)',
        ],
      },
      {
        key: 'surveyNumber',
        label: 'Survey / Plot Number (Optional)',
        type: 'text',
        placeholder: 'e.g., SY-248/B',
      },
    ],
  },
};

export const DOMAIN_LIST: IssueDomain[] = ['Waste', 'Drainage', 'Traffic', 'Government Land'];

export const HELP_FAQS = [
  {
    q: 'Can someone use this website without knowing English?',
    a: 'Yes. Change the language from the top menu to Hindi, Telugu, Tamil, Marathi, Bengali, or Kannada, and click Listen to hear the instructions.',
  },
  {
    q: 'Why can I not upload photos from my phone gallery?',
    a: 'Only live camera photos are allowed so nobody can upload old, edited, or fake photos. Date, time, and location are added automatically.',
  },
  {
    q: 'What if a contractor says 90% work is done but citizens see only 50%?',
    a: 'The citizen can raise a dispute with a live photo. The municipality sends an inspector to check the spot, and the system compares all live photos and notes before final approval.',
  },
  {
    q: 'What if my problem is not listed in the Issue Type dropdown?',
    a: 'Pick "Other Issue (Specify Below)" inside any category and type your exact problem.',
  },
];

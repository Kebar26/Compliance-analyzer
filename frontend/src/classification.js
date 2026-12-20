// Single source of truth for the colour system used across the UI.
export const CLASSES = {
  prohibited: {
    label: 'Potentially prohibited / unlawful',
    short: 'Potentially prohibited',
    badge: 'bg-red-50 text-red-700 ring-red-200',
    border: 'border-l-red-500',
    bar: 'bg-red-500',
    tile: 'bg-red-50 text-red-700',
    dot: 'bg-red-500',
  },
  restricted: {
    label: 'Restricted / special licensing required',
    short: 'Licence required',
    badge: 'bg-orange-50 text-orange-700 ring-orange-200',
    border: 'border-l-orange-500',
    bar: 'bg-orange-500',
    tile: 'bg-orange-50 text-orange-700',
    dot: 'bg-orange-500',
  },
  regulated: {
    label: 'Regulated / additional approval required',
    short: 'Approval required',
    badge: 'bg-blue-50 text-blue-700 ring-blue-200',
    border: 'border-l-blue-500',
    bar: 'bg-blue-500',
    tile: 'bg-blue-50 text-blue-700',
    dot: 'bg-blue-500',
  },
  no_issue: {
    label: 'No apparent issue detected',
    short: 'No apparent issue',
    badge: 'bg-green-50 text-green-700 ring-green-200',
    border: 'border-l-green-500',
    bar: 'bg-green-500',
    tile: 'bg-green-50 text-green-700',
    dot: 'bg-green-500',
  },
}

export const OVERALL = {
  serious_concerns: { tone: 'prohibited' },
  licensing_required: { tone: 'restricted' },
  approvals_required: { tone: 'regulated' },
  no_issues: { tone: 'no_issue' },
  inconclusive: { tone: 'regulated' },
}

export const INVOLVEMENT_LABELS = {
  core_business_activity: 'Core business activity',
  supporting_activity: 'Supporting activity',
  passing_mention: 'Passing mention',
  hypothetical_or_example: 'Example / hypothetical',
  not_part_of_business: 'Not part of the business',
}

export const VERIFICATION_LABELS = {
  verified_official: 'Verified against official sources',
  partially_verified: 'Partially verified - confirm with the authority',
  unverified: 'Not verified against current legislation',
}

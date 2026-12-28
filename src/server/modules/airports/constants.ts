export const SCORED_REGION = 'New England';

export const MEASURED_FACTS = ['growth', 'seatsFilled', 'lastYear'] as const;
export const FACTS = ['passengersPerGate', ...MEASURED_FACTS] as const;


export type ScreeningRuleId = 'LARGE_AMOUNT' | 'HIGH_VELOCITY' | 'OFF_HOURS';
export interface ScreeningRuleSignal {
    flagged: boolean;
}
export interface ScreeningRuleSignals {
    largeAmount: ScreeningRuleSignal;
    velocity: ScreeningRuleSignal;
    offHours: ScreeningRuleSignal;
}
export interface ScreeningRuleDetail {
    id: ScreeningRuleId;
    fired: boolean;
    reason: string;
}

export function buildScreeningRuleDetails(signals: ScreeningRuleSignals): ScreeningRuleDetail[] {
    const rules: ScreeningRuleDetail[] = [];
    if (signals.largeAmount.flagged) {
        rules.push({
            id: 'LARGE_AMOUNT',
            fired: true,
            reason: 'The transaction amount is greater than the configured threshold',
        });
    }
    if (signals.velocity.flagged) {
        rules.push({
            id: 'HIGH_VELOCITY',
            fired: true,
            reason: 'The transaction occurred within the last 10 minutes',
        });
    }
    if (signals.offHours.flagged) {
        rules.push({
            id: 'OFF_HOURS',
            fired: true,
            reason: 'The transaction occurred outside of the working hours',
        });
    }
    return rules;
}
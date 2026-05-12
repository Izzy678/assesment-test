import { buildScreeningRuleDetails } from "./transaction.function";

describe('TransactionFunction', () => {
    it('should be defined', () => {
        expect(buildScreeningRuleDetails).toBeDefined();
    });

    it('should return the screening rule details', () => {
        const screeningRuleDetails = buildScreeningRuleDetails({
            largeAmount: { flagged: true },
            velocity: { flagged: true },
            offHours: { flagged: true },
        });
        expect(screeningRuleDetails).toEqual([{ id: 'LARGE_AMOUNT', fired: true, reason: 'The transaction amount is greater than the configured threshold' }, { id: 'HIGH_VELOCITY', fired: true, reason: 'The transaction occurred within the last 10 minutes' }, { id: 'OFF_HOURS', fired: true, reason: 'The transaction occurred outside of the working hours' }]);
    });

    it('should return the screening rule details', () => {
        const screeningRuleDetails = buildScreeningRuleDetails({
            largeAmount: { flagged: false },
            velocity: { flagged: false },
            offHours: { flagged: false },
        });
        expect(screeningRuleDetails).toEqual([]);
    });

    it('it should return the screening rule for only large amount', () => {
        const screeningRuleDetails = buildScreeningRuleDetails({
            largeAmount: { flagged: true },
            velocity: { flagged: false },
            offHours: { flagged: false },
        });
        expect(screeningRuleDetails).toEqual([{ id: 'LARGE_AMOUNT', fired: true, reason: 'The transaction amount is greater than the configured threshold' }]);
    });

    it('it should return the screening rule for only velocity', () => {
        const screeningRuleDetails = buildScreeningRuleDetails({
            largeAmount: { flagged: false },
            velocity: { flagged: true },
            offHours: { flagged: false },
        });
        expect(screeningRuleDetails).toEqual([{ id: 'HIGH_VELOCITY', fired: true, reason: 'The transaction occurred within the last 10 minutes' }]);
    });

    it('it should return the screening rule for only off hours', () => {
        const screeningRuleDetails = buildScreeningRuleDetails({
            largeAmount: { flagged: false },
            velocity: { flagged: false },
            offHours: { flagged: true },
        });
        expect(screeningRuleDetails).toEqual([{ id: 'OFF_HOURS', fired: true, reason: 'The transaction occurred outside of the working hours' }]);
    });
});
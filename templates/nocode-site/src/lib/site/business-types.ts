/**
 * schema.org types, so search engines show the business properly (hours, phone,
 * address in results). The renderer writes them as JSON-LD.
 */
export const BUSINESS_TYPES = [
	{ title: 'Business (general)', value: 'LocalBusiness' },
	{ title: 'Café', value: 'CafeOrCoffeeShop' },
	{ title: 'Restaurant', value: 'Restaurant' },
	{ title: 'Bakery', value: 'Bakery' },
	{ title: 'Bar', value: 'BarOrPub' },
	{ title: 'Hair salon', value: 'HairSalon' },
	{ title: 'Beauty salon', value: 'BeautySalon' },
	{ title: 'Day spa', value: 'DaySpa' },
	{ title: 'Gym', value: 'ExerciseGym' },
	{ title: 'Plumber', value: 'Plumber' },
	{ title: 'Electrician', value: 'Electrician' },
	{ title: 'Builder', value: 'GeneralContractor' },
	{ title: 'Roofer', value: 'RoofingContractor' },
	{ title: 'Locksmith', value: 'Locksmith' },
	{ title: 'Painter', value: 'HousePainter' },
	{ title: 'Cleaner or home services', value: 'HomeAndConstructionBusiness' },
	{ title: 'Mechanic', value: 'AutoRepair' },
	{ title: 'Medical clinic', value: 'MedicalClinic' },
	{ title: 'Dentist', value: 'Dentist' },
	{ title: 'Physio or allied health', value: 'MedicalBusiness' },
	{ title: 'Vet', value: 'VeterinaryCare' },
	{ title: 'Accountant', value: 'AccountingService' },
	{ title: 'Lawyer', value: 'LegalService' },
	{ title: 'Real estate', value: 'RealEstateAgent' },
	{ title: 'Shop', value: 'Store' },
	{ title: 'Software or online service', value: 'Organization' },
	{ title: 'Freelancer or creative', value: 'ProfessionalService' }
];

/** Whether a value is one of the types above, which are real schema.org types. */
export function isBusinessType(value: unknown): value is string {
	return BUSINESS_TYPES.some((type) => type.value === value);
}

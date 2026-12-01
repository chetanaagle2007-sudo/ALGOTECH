export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function cleanInput(value: string, maxLength = 2000): string {
  return value.replace(/[<>]/g, '').trim().slice(0, maxLength);
}

export function isValidEmail(email: string): boolean {
  return EMAIL_REGEX.test(email.trim());
}

export interface ContactFormValues {
  fullName: string;
  email: string;
  companyName: string;
  subject: string;
  message: string;
  websiteHp: string;
}

export type ContactFormErrors = Partial<Record<keyof ContactFormValues, string>>;

export function validateContactForm(values: ContactFormValues): ContactFormErrors {
  const errors: ContactFormErrors = {};
  if (values.fullName.trim().length < 2) {
    errors.fullName = 'Please enter your full name (at least 2 characters).';
  }
  if (!isValidEmail(values.email)) {
    errors.email = 'Please enter a valid email address.';
  }
  if (values.subject.trim().length < 3) {
    errors.subject = 'Please provide a brief subject (at least 3 characters).';
  }
  if (values.message.trim().length < 15) {
    errors.message = 'Please share a bit more detail in your message (at least 15 characters).';
  }
  return errors;
}

export interface QuoteFormValues {
  fullName: string;
  email: string;
  companyName: string;
  country: string;
  serviceRequired: string;
  projectTitle: string;
  projectDescription: string;
  currency: 'INR' | 'USD' | 'EUR' | 'GBP';
  estimatedBudget: string;
  expectedTimeline: string;
  additionalRequirements: string;
  websiteHp: string;
}

export type QuoteFormErrors = Partial<Record<keyof QuoteFormValues, string>>;

export function validateQuoteForm(values: QuoteFormValues): QuoteFormErrors {
  const errors: QuoteFormErrors = {};
  if (values.fullName.trim().length < 2) {
    errors.fullName = 'Please enter your full name.';
  }
  if (!isValidEmail(values.email)) {
    errors.email = 'Please enter a valid business email address.';
  }
  if (values.country.trim().length < 2) {
    errors.country = 'Please enter your country.';
  }
  if (!values.serviceRequired.trim()) {
    errors.serviceRequired = 'Please select the required service.';
  }
  if (values.projectTitle.trim().length < 3) {
    errors.projectTitle = 'Please provide a project title (at least 3 characters).';
  }
  if (values.projectDescription.trim().length < 20) {
    errors.projectDescription = 'Please describe your project goals and core requirements (at least 20 characters).';
  }
  if (!values.estimatedBudget.trim()) {
    errors.estimatedBudget = 'Please select an estimated budget range.';
  }
  if (!values.expectedTimeline.trim()) {
    errors.expectedTimeline = 'Please select an expected timeline.';
  }
  return errors;
}

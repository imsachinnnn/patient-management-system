export const validateEmail = (email: string): boolean => {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
};

export interface FieldErrors {
  [key: string]: string | undefined;
}

export const validateLoginFields = (
  email: string,
  password: string,
  isRegister: boolean,
  name: string,
): FieldErrors => {
  const errors: FieldErrors = {};
  if (isRegister && !name.trim()) {
    errors.name = 'Full name is required.';
  }
  if (!email.trim()) {
    errors.email = 'Email address is required.';
  } else if (!validateEmail(email)) {
    errors.email = 'Enter a valid email address.';
  }
  if (!password) {
    errors.password = 'Password is required.';
  } else if (password.length < 6) {
    errors.password = 'Must be at least 6 characters.';
  }
  return errors;
};

export const validatePatientFields = (form: {
  name: string;
  age: string;
  phone: string;
  email: string;
  address: string;
}): FieldErrors => {
  const errors: FieldErrors = {};
  if (!form.name.trim()) {
    errors.name = 'Patient name is required.';
  }
  const age = Number(form.age);
  if (!form.age.trim()) {
    errors.age = 'Age is required.';
  } else if (!Number.isInteger(age) || age <= 0 || age > 130) {
    errors.age = 'Enter a whole number between 1 and 130.';
  }
  if (!form.phone.trim()) {
    errors.phone = 'Phone number is required.';
  } else if (form.phone.trim().length < 7) {
    errors.phone = 'Enter a valid phone number.';
  }
  if (!form.email.trim()) {
    errors.email = 'Email address is required.';
  } else if (!validateEmail(form.email)) {
    errors.email = 'Enter a valid email address.';
  }
  if (!form.address.trim()) {
    errors.address = 'Address is required.';
  }
  return errors;
};

export const validateBillFields = (form: {
  patientId: string;
  amount: string;
  tax: string;
}): FieldErrors => {
  const errors: FieldErrors = {};
  if (!form.patientId) {
    errors.patientId = 'Please select a patient.';
  }
  const amount = Number(form.amount);
  if (!form.amount.trim()) {
    errors.amount = 'Amount is required.';
  } else if (isNaN(amount) || amount <= 0) {
    errors.amount = 'Enter an amount greater than 0.';
  }
  if (form.tax.trim() !== '') {
    const tax = Number(form.tax);
    if (isNaN(tax) || tax < 0) {
      errors.tax = 'Tax cannot be negative.';
    }
  }
  return errors;
};

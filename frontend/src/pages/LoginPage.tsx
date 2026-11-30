import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '../store/store';
import { loginUser, registerUser, clearAuthError } from '../store/slices/authSlice';
import { AlertBanner } from '../components/common/AlertBanner';
import { FieldErrors, validateLoginFields } from '../utils/validation';

export const LoginPage: React.FC = () => {
  const [isRegister, setIsRegister] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { isAuthenticated, loading, error } = useAppSelector((state) => state.auth);

  useEffect(() => {
    if (isAuthenticated) {
      navigate('/', { replace: true });
    }
  }, [isAuthenticated, navigate]);

  useEffect(() => {
    dispatch(clearAuthError());
    setFieldErrors({});
  }, [isRegister, dispatch]);

  const clearFieldError = (field: string) => {
    if (fieldErrors[field]) {
      setFieldErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const errors = validateLoginFields(email, password, isRegister, name);
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }
    setFieldErrors({});

    if (isRegister) {
      dispatch(registerUser({ email: email.trim(), password, name: name.trim() }));
    } else {
      dispatch(loginUser({ email: email.trim(), password }));
    }
  };

  const fillDemoCredentials = () => {
    setIsRegister(false);
    setEmail('admin@patientms.com');
    setPassword('Admin@123');
    setFieldErrors({});
  };

  return (
    <div className="auth-split">
      <aside className="auth-aside">
        <div className="auth-aside-brand">
          <span className="auth-aside-badge">P</span>
          <span>PatientCare</span>
        </div>

        <div className="auth-aside-copy">
          <h2>Clinical records and billing in one place.</h2>
          <p>
            Manage patient intake, review demographic records, generate itemized
            bills, and collect verified online payments.
          </p>
          <ul className="auth-aside-list">
            <li>Patient registration, search, and gender filtering</li>
            <li>Itemized billing with amount, tax, and status tracking</li>
            <li>Server-verified Razorpay checkout and payment ledger</li>
          </ul>
        </div>

        <div className="auth-aside-footer">
          Patient Management System · Staff Portal
        </div>
      </aside>

      <main className="auth-main">
        <div className="auth-card">
          <div className="auth-header">
            <h1 className="auth-title">
              {isRegister ? 'Create staff account' : 'Sign in to PatientCare'}
            </h1>
            <p className="auth-subtitle">
              {isRegister
                ? 'Enter your name, email, and password to get started.'
                : 'Enter your staff credentials to access the clinic portal.'}
            </p>
          </div>

          <AlertBanner
            type="danger"
            message={error}
            onClose={() => dispatch(clearAuthError())}
          />

          <form onSubmit={handleSubmit} noValidate>
            {isRegister && (
              <div className="form-group">
                <label className="form-label" htmlFor="auth-name">
                  Full Name<span className="required-mark">*</span>
                </label>
                <input
                  id="auth-name"
                  type="text"
                  className={`form-control ${fieldErrors.name ? 'is-invalid' : ''}`}
                  placeholder="Enter full name"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    clearFieldError('name');
                  }}
                  disabled={loading}
                />
                {fieldErrors.name && (
                  <div className="field-error">{fieldErrors.name}</div>
                )}
              </div>
            )}

            <div className="form-group">
              <label className="form-label" htmlFor="auth-email">
                Email Address<span className="required-mark">*</span>
              </label>
              <input
                id="auth-email"
                type="email"
                className={`form-control ${fieldErrors.email ? 'is-invalid' : ''}`}
                placeholder="Enter email address"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  clearFieldError('email');
                }}
                disabled={loading}
              />
              {fieldErrors.email && (
                <div className="field-error">{fieldErrors.email}</div>
              )}
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="auth-password">
                Password<span className="required-mark">*</span>
              </label>
              <input
                id="auth-password"
                type="password"
                className={`form-control ${fieldErrors.password ? 'is-invalid' : ''}`}
                placeholder="Enter password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  clearFieldError('password');
                }}
                disabled={loading}
              />
              {fieldErrors.password && (
                <div className="field-error">{fieldErrors.password}</div>
              )}
            </div>

            <button
              type="submit"
              className="btn btn-primary"
              style={{ width: '100%', padding: '10px 14px' }}
              disabled={loading}
            >
              {loading ? (
                <span className="spinner spinner-sm" />
              ) : isRegister ? (
                'Create Account'
              ) : (
                'Sign In'
              )}
            </button>
          </form>

          <div className="auth-footer">
            {isRegister ? (
              <>
                Already have an account?{' '}
                <button
                  type="button"
                  className="link-btn"
                  onClick={() => setIsRegister(false)}
                >
                  Sign In
                </button>
              </>
            ) : (
              <>
                Need a staff account?{' '}
                <button
                  type="button"
                  className="link-btn"
                  onClick={() => setIsRegister(true)}
                >
                  Register
                </button>
              </>
            )}
          </div>

          {!isRegister && (
            <div className="demo-hint">
              Demo: <strong>admin@patientms.com</strong> / <strong>Admin@123</strong>{' '}
              <button type="button" className="link-btn" onClick={fillDemoCredentials}>
                Fill
              </button>
            </div>
          )}
        </div>
      </main>
    </div>
  );
};

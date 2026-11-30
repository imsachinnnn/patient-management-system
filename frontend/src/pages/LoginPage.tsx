import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  CreditCard,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Mail,
  Receipt,
  User,
  Users,
} from 'lucide-react';
import { useAppDispatch, useAppSelector } from '../store/store';
import { loginUser, registerUser, clearAuthError } from '../store/slices/authSlice';
import { AlertBanner } from '../components/common/AlertBanner';
import { FieldErrors, validateLoginFields } from '../utils/validation';

type PreviewModule = 'intake' | 'billing' | 'payments';

const WORKFLOW_MODULES: Array<{
  key: PreviewModule;
  step: string;
  label: string;
  summary: string;
  icon: React.ReactNode;
}> = [
  {
    key: 'intake',
    step: '01',
    label: 'Patient Directory',
    summary: 'Register demographics, search records, and review visit history.',
    icon: <Users size={15} />,
  },
  {
    key: 'billing',
    step: '02',
    label: 'Itemized Billing',
    summary: 'Build consultation invoices with automatic tax and total checks.',
    icon: <Receipt size={15} />,
  },
  {
    key: 'payments',
    step: '03',
    label: 'Razorpay Settlement',
    summary: 'Collect online payments with cryptographic signature verification.',
    icon: <CreditCard size={15} />,
  },
];

export const LoginPage: React.FC = () => {
  const [isRegister, setIsRegister] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [activePreview, setActivePreview] = useState<PreviewModule>('billing');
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
    <div className="auth-canvas">
      <div className="auth-wrapper">
        <header className="auth-topbar">
          <div className="auth-brand">
            <span className="auth-brand-mark">
              <Activity size={16} />
            </span>
            <span className="auth-brand-name">PatientCare</span>
            <span className="auth-brand-tag">CLINIC DESK</span>
          </div>
          <span className="auth-topbar-meta">Reception &amp; Billing Portal</span>
        </header>

        <div className="auth-frame">
          <section className="auth-blueprint" aria-label="Portal overview">
            <div>
              <div className="auth-eyebrow">FRONT-DESK WORKSPACE</div>
              <h2 className="auth-blueprint-title">
                Intake, billing, and verified receipts under one roof.
              </h2>
              <p className="auth-blueprint-desc">
                Built for clinic reception and billing staff to register patients,
                issue itemized invoices, and reconcile Razorpay settlements.
              </p>

              <div className="auth-module-list" role="tablist" aria-label="Workflow preview">
                {WORKFLOW_MODULES.map((mod) => {
                  const selected = activePreview === mod.key;
                  return (
                    <button
                      key={mod.key}
                      type="button"
                      role="tab"
                      aria-selected={selected}
                      className={`auth-module-item ${selected ? 'active' : ''}`}
                      onClick={() => setActivePreview(mod.key)}
                    >
                      <span className="auth-module-step mono">{mod.step}</span>
                      <span className="auth-module-icon">{mod.icon}</span>
                      <span className="auth-module-text">
                        <strong>{mod.label}</strong>
                        <span>{mod.summary}</span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="auth-specimen">
              {activePreview === 'intake' && (
                <>
                  <div className="auth-specimen-head">
                    <span className="mono">OPD · PATIENT RECORD</span>
                    <span className="auth-specimen-pill">ACTIVE</span>
                  </div>
                  <div className="auth-specimen-row">
                    <span>Patient</span>
                    <strong>Aarav Sharma · 34 yrs · Male</strong>
                  </div>
                  <div className="auth-specimen-row">
                    <span>Contact</span>
                    <span className="mono">+91 98765 43210</span>
                  </div>
                </>
              )}

              {activePreview === 'billing' && (
                <>
                  <div className="auth-specimen-head">
                    <span className="mono">BILL-842109 · OPD</span>
                    <span className="auth-specimen-pill pending">PENDING</span>
                  </div>
                  <div className="auth-specimen-row">
                    <span>Consultation + Diagnostics</span>
                    <strong className="mono">₹1,450.00</strong>
                  </div>
                  <div className="auth-specimen-row">
                    <span>Tax Breakdown</span>
                    <span className="mono">₹1,250.00 + ₹200.00 tax</span>
                  </div>
                </>
              )}

              {activePreview === 'payments' && (
                <>
                  <div className="auth-specimen-head">
                    <span className="mono">RAZORPAY · VERIFIED</span>
                    <span className="auth-specimen-pill paid">PAID</span>
                  </div>
                  <div className="auth-specimen-row">
                    <span>Payment Reference</span>
                    <strong className="mono">pay_Q8xK29mL10</strong>
                  </div>
                  <div className="auth-specimen-row">
                    <span>Ledger Status</span>
                    <span>Signature matched &amp; settled</span>
                  </div>
                </>
              )}
            </div>
          </section>

          <main className="auth-panel">
            <div className="auth-mode-switch" role="tablist" aria-label="Authentication mode">
              <button
                type="button"
                role="tab"
                aria-selected={!isRegister}
                className={`auth-mode-btn ${!isRegister ? 'active' : ''}`}
                onClick={() => setIsRegister(false)}
              >
                Staff Sign In
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={isRegister}
                className={`auth-mode-btn ${isRegister ? 'active' : ''}`}
                onClick={() => setIsRegister(true)}
              >
                Create Account
              </button>
            </div>

            <div className="auth-header">
              <h1 className="auth-title">
                {isRegister ? 'Register staff profile' : 'Welcome back'}
              </h1>
              <p className="auth-subtitle">
                {isRegister
                  ? 'Set up a staff login to access clinic records and billing.'
                  : 'Sign in with your clinic staff email and password.'}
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
                  <div className="input-with-icon">
                    <User size={15} className="input-icon-left" />
                    <input
                      id="auth-name"
                      type="text"
                      className={`form-control input-pad-left ${fieldErrors.name ? 'is-invalid' : ''}`}
                      placeholder="Dr. Meera Nair"
                      value={name}
                      onChange={(e) => {
                        setName(e.target.value);
                        clearFieldError('name');
                      }}
                      disabled={loading}
                    />
                  </div>
                  {fieldErrors.name && (
                    <div className="field-error">{fieldErrors.name}</div>
                  )}
                </div>
              )}

              <div className="form-group">
                <label className="form-label" htmlFor="auth-email">
                  Email Address<span className="required-mark">*</span>
                </label>
                <div className="input-with-icon">
                  <Mail size={15} className="input-icon-left" />
                  <input
                    id="auth-email"
                    type="email"
                    className={`form-control input-pad-left ${fieldErrors.email ? 'is-invalid' : ''}`}
                    placeholder="staff@clinic.com"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      clearFieldError('email');
                    }}
                    disabled={loading}
                  />
                </div>
                {fieldErrors.email && (
                  <div className="field-error">{fieldErrors.email}</div>
                )}
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="auth-password">
                  Password<span className="required-mark">*</span>
                </label>
                <div className="input-with-icon">
                  <Lock size={15} className="input-icon-left" />
                  <input
                    id="auth-password"
                    type={showPassword ? 'text' : 'password'}
                    className={`form-control input-pad-left input-pad-right ${fieldErrors.password ? 'is-invalid' : ''}`}
                    placeholder="Minimum 6 characters"
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      clearFieldError('password');
                    }}
                    disabled={loading}
                  />
                  <button
                    type="button"
                    className="input-icon-toggle"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    tabIndex={-1}
                  >
                    {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
                {fieldErrors.password && (
                  <div className="field-error">{fieldErrors.password}</div>
                )}
              </div>

              <button
                type="submit"
                className="btn btn-primary auth-submit-btn"
                disabled={loading}
              >
                {loading ? (
                  <span className="spinner spinner-sm" />
                ) : (
                  <>
                    <span>{isRegister ? 'Create Staff Account' : 'Sign In to Desk'}</span>
                    <ArrowRight size={15} />
                  </>
                )}
              </button>
            </form>

            {!isRegister && (
              <div className="auth-demo-box">
                <div className="auth-demo-info">
                  <KeyRound size={14} />
                  <div>
                    <div className="auth-demo-label">Demo Staff Credentials</div>
                    <div className="auth-demo-creds mono">
                      admin@patientms.com · Admin@123
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={fillDemoCredentials}
                >
                  Fill
                </button>
              </div>
            )}
          </main>
        </div>
      </div>
    </div>
  );
};
